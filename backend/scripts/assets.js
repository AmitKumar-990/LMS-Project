import "dotenv/config";
import mongoose from "mongoose";
import cloud from "../utils/cloudinary.js";
import Chapter from "../models/Chapter.js";
await mongoose.connect(process.env.MONGO_URI);
try {
  const referenced = new Set();
  for await (const c of Chapter.find().cursor())
    for (const value of [c.videoUrl, c.pdfUrl]) {
      if (!value) continue;
      if (!value.startsWith("asset:")) {
        console.log("Re-upload public media", c.id);
        continue;
      }
      referenced.add(value.split(":").slice(1, 3).join(":"));
    }
  for (const resource_type of ["image", "video"]) {
    let next_cursor;
    do {
      const page = await cloud.api.resources({
        resource_type,
        type: "authenticated",
        prefix: "lms/",
        max_results: 100,
        next_cursor,
      });
      for (const item of page.resources) {
        if (referenced.delete(resource_type + ":" + item.public_id)) continue;
        if (Date.parse(item.created_at) > Date.now() - 7 * 86400000) continue;
        console.log("Unreferenced", item.public_id);
        if (process.env.REMOVE_ASSET === item.public_id)
          await cloud.uploader.destroy(item.public_id, {
            resource_type,
            type: "authenticated",
            invalidate: true,
          });
      }
      next_cursor = page.next_cursor;
    } while (next_cursor);
  }
  for (const id of referenced) console.log("Missing", id);
} finally {
  await mongoose.disconnect();
}
