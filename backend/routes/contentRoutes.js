import { Router } from "express";
import multer from "multer";
import { tmpdir } from "node:os";
import { upload } from "../controllers/contentController.js";
const router = Router();
for (const type of ["thumbnail", "video", "pdf"]) {
  const form = multer({
    dest: tmpdir(),
    limits: {
      fileSize: (type === "video" ? 95 : 10) * 1024 * 1024,
      files: 1,
      fields: 2,
    },
  });
  router.post("/upload-" + type, form.single("file"), upload(type));
}
export default router;
