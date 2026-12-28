import cloud from "../utils/cloudinary.js";
import { unlink } from "node:fs/promises";
import { check } from "../middleware/auth.js";
export function delivery(value) {
  if (!value?.startsWith("asset:")) return value;
  const [, type, id, format] = value.split(":");
  return cloud.utils.private_download_url(id, format, {
    resource_type: type,
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 7200,
  });
}
export const upload = (kind) => async (req, res) => {
  check(req.file);
  try {
    const type = kind === "video" ? "video" : "image";
    check(
      kind === "pdf"
        ? req.file.mimetype === "application/pdf"
        : req.file.mimetype.startsWith(type + "/"),
    );
    const protect = kind !== "thumbnail" && req.body.promo !== "true";
    const result = await cloud.uploader.upload(req.file.path, {
      resource_type: type,
      type: protect ? "authenticated" : "upload",
      folder: "lms/" + req.user.id,
    });
    res.json({
      url: protect
        ? ["asset", type, result.public_id, result.format].join(":")
        : result.secure_url,
      duration: result.duration,
    });
  } finally {
    await unlink(req.file.path).catch(() => {});
  }
};
