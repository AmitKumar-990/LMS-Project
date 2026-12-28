import { useState } from "react";
import Swal from "sweetalert2";
import { uploadVideo as uploadVideoFile } from "../../api/contentAPI";
import { updateCourse } from "../../api/courseAPI";

export default function MediaTab({ course, refresh }) {
  const [promoFile, setPromoFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const handlePromUpload = async () => {
    if (!promoFile) return Swal.fire("Choose a promo video");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("promo", "true");
      form.append("file", promoFile);
      const res = await uploadVideoFile(form);
      await updateCourse(course._id, { promoUrl: res.data.url });
      Swal.fire("Promo uploaded and linked to course");
      await refresh();
    } catch (err) {
      console.error(err);
      Swal.fire("Upload failed");
    }
    setUploading(false);
  };

  return (
    <div className="panel mt-6">
      <div>
        <h3>Promotional video</h3>{" "}
        <input
          type="file"
          accept="video/*"
          onChange={(e) => setPromoFile(e.target.files[0])}
          className="mt-2 max-w-full"
        />
        <div className="mt-3">
          <button
            onClick={handlePromUpload}
            disabled={uploading}
            className={`px-4 py-2 rounded text-white ${
              uploading ? "bg-gray-400" : "bg-blue-600"
            }`}
          >
            {uploading ? "Uploading..." : "Upload Promo Video"}
          </button>
        </div>
      </div>
    </div>
  );
}
