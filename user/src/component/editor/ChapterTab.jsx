import { courseNotice } from "../../courseNotice";
import { useState } from "react";
// import { useMemo } from "react";
import Swal from "sweetalert2";
import {
  createChapter,
  updateChapter,
  deleteChapter,
} from "../../api/chapterAPI";
import { updateCourse } from "../../api/courseAPI";
import { uploadVideo, uploadPDF } from "/src/api/contentAPI.js";

export default function ChaptersTab({ course, refresh }) {
  const [chapters, setChapters] = useState(course.chapters || []);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [editingDesc, setEditingDesc] = useState("");
  const [uploadState, setUploadState] = useState({});

  const setUploading = (chapterId, data) => {
    setUploadState((prev) => ({
      ...prev,
      [chapterId]: { ...(prev[chapterId] || {}), ...data },
    }));
  };

  /* ========= ADD ========= */
  const handleAdd = async () => {
    if (!newTitle) return Swal.fire("Enter chapter title");

    try {
      const { data } = await createChapter({
        courseId: course._id,
        title: newTitle,
        description: newDesc,
      });

      const updated = [...chapters, data];
      setChapters(updated);
      setNewTitle("");
      setNewDesc("");

      await refresh();
      Swal.fire({
        icon: "success",
        title: "Chapter added",
        text: courseNotice,
      });
    } catch (err) {
      Swal.fire(err.response?.data?.message || "Add failed");
    }
  };

  /* ========= EDIT ========= */
  const startEdit = (ch) => {
    setEditingId(ch._id);
    setEditingTitle(ch.title);
    setEditingDesc(ch.description || "");
  };

  const saveEdit = async () => {
    try {
      await updateChapter(editingId, {
        title: editingTitle,
        description: editingDesc,
      });

      const updated = chapters.map((c) =>
        c._id === editingId
          ? { ...c, title: editingTitle, description: editingDesc }
          : c,
      );

      setChapters(updated);
      setEditingId(null);
      await refresh();

      Swal.fire("Updated", "Chapter updated", "success");
    } catch (err) {
      Swal.fire(err.response?.data?.message || "Update failed");
    }
  };

  /* ========= DELETE ========= */
  const handleDelete = async (id) => {
    const ok = await Swal.fire({
      title: "Delete Chapter?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });

    if (!ok.isConfirmed) return;

    try {
      await deleteChapter(id);
      const updated = chapters.filter((c) => c._id !== id);
      setChapters(updated);

      await refresh();
      Swal.fire("Deleted", "Chapter removed", "success");
    } catch (err) {
      Swal.fire(err.response?.data?.message || "Delete failed");
    }
  };

  /* ========= ORDER ========= */
  const moveChapter = async (index, dir) => {
    const updated = [...chapters];
    const to = dir === "up" ? index - 1 : index + 1;
    if (to < 0 || to >= updated.length) return;

    const [moved] = updated.splice(index, 1);
    updated.splice(to, 0, moved);
    setChapters(updated);

    try {
      await updateCourse(course._id, {
        chapters: updated.map((c) => c._id),
      });
      await refresh();
    } catch {
      Swal.fire("Order update failed");
    }
  };

  /* ========= VIDEO ========= */
  const handleVideoUpload = async (chapterId, file) => {
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      setUploading(chapterId, { uploading: true, progress: 0 });

      const res = await uploadVideo(form, (evt) => {
        const p = Math.round((evt.loaded * 100) / evt.total);
        setUploading(chapterId, { progress: p });
      });

      const { url, thumbnailUrl, duration } = res.data;

      await updateChapter(chapterId, {
        videoUrl: url,
        thumbnailUrl,
        videoDuration: duration,
      });

      setUploading(chapterId, { uploading: false, progress: 100 });
      await refresh();
      Swal.fire("Video uploaded", courseNotice, "success");
    } catch (err) {
      setUploading(chapterId, { uploading: false });
      Swal.fire(err.response?.data?.message || "Video upload failed");
    }
  };

  /* ========= PDF ========= */
  const handlePDFUpload = async (chapterId, file) => {
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    try {
      setUploading(chapterId, { uploadingPdf: true });

      const res = await uploadPDF(form);
      await updateChapter(chapterId, { pdfUrl: res.data.url });

      setUploading(chapterId, { uploadingPdf: false });
      await refresh();
      Swal.fire("PDF uploaded", courseNotice, "success");
    } catch (err) {
      setUploading(chapterId, { uploadingPdf: false });
      Swal.fire(err.response?.data?.message || "PDF upload failed");
    }
  };

  return (
    <div className="space-y-10">
      {/* ADD CHAPTER */}
      <div className="bg-white p-6 rounded-xl shadow">
        <h3 className="text-xl font-semibold mb-4">Add New Chapter</h3>

        <div className="grid gap-3">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Chapter title"
            className="p-3 border rounded-lg"
          />

          <textarea
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Chapter description"
            rows={3}
            className="p-3 border rounded-lg"
          />

          <button
            onClick={handleAdd}
            className="justify-self-start px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Add Chapter
          </button>
        </div>
      </div>

      {/* CHAPTER LIST */}
      <div className="space-y-6">
        {chapters.map((ch, index) => {
          const st = uploadState[ch._id] || {};

          return (
            <div key={ch._id} className="bg-white rounded-xl shadow p-6">
              {/* HEADER */}
              <div className="lesson">
                <div>
                  <p className="text-sm text-gray-500">Chapter {index + 1}</p>

                  {editingId === ch._id ? (
                    <>
                      <input
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className="mt-1 p-2 border rounded w-full"
                      />
                      <textarea
                        value={editingDesc}
                        onChange={(e) => setEditingDesc(e.target.value)}
                        rows={2}
                        className="mt-2 p-2 border rounded w-full"
                      />
                    </>
                  ) : (
                    <>
                      <h3 className="text-lg font-semibold mt-1">{ch.title}</h3>
                      <p className="text-gray-600 text-sm">{ch.description}</p>
                      <form
                        className="fields lesson-fields"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          try {
                            await updateChapter(ch._id, {
                              section: f.get("section"),
                              transcript: f.get("transcript"),
                              preview: f.has("preview"),
                            });
                            await refresh();
                            Swal.fire({
                              icon: "success",
                              title: "Lesson saved",
                              timer: 1100,
                              showConfirmButton: false,
                            });
                          } catch {
                            Swal.fire("Update failed");
                          }
                        }}
                      >
                        <label>
                          Section name
                          <input
                            name="section"
                            placeholder="Section name"
                            defaultValue={ch.section}
                          />
                        </label>
                        <label>
                          Lesson transcript
                          <textarea
                            name="transcript"
                            placeholder="Lesson transcript for assessments"
                            defaultValue={ch.transcript}
                          />
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            name="preview"
                            defaultChecked={ch.preview}
                          />{" "}
                          Free preview
                        </label>
                        <button>Save lesson settings</button>
                      </form>
                    </>
                  )}
                </div>

                {/* ACTIONS */}
                <div className="flex gap-2">
                  {editingId === ch._id ? (
                    <>
                      <button
                        onClick={saveEdit}
                        className="px-4 py-1 bg-green-600 text-white rounded"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-4 py-1 bg-gray-300 rounded"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(ch)}
                        className="px-4 py-1 bg-blue-50 text-blue-700 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(ch._id)}
                        className="px-4 py-1 bg-red-50 text-red-700 rounded-lg"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* CONTENT UPLOAD */}
              <div className="mt-6 grid sm:grid-cols-2 gap-4 border-t pt-4">
                {/* VIDEO */}
                <div>
                  <p className="font-medium text-gray-700 mb-2">Video</p>
                  <label className="inline-block px-4 py-2 bg-blue-600 text-white rounded cursor-pointer">
                    Upload Video
                    <input
                      type="file"
                      accept="video/*"
                      hidden
                      onChange={(e) =>
                        handleVideoUpload(ch._id, e.target.files[0])
                      }
                    />
                  </label>

                  {st.uploading && (
                    <div className="mt-2">
                      <div className="h-2 bg-gray-200 rounded">
                        <div
                          className="h-2 bg-blue-600 rounded"
                          style={{ width: `${st.progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {st.progress}%
                      </p>
                    </div>
                  )}
                </div>

                {/* PDF */}
                <div>
                  <p className="font-medium text-gray-700 mb-2">PDF</p>
                  <label className="inline-block px-4 py-2 bg-blue-600 text-white rounded cursor-pointer">
                    Upload PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      hidden
                      onChange={(e) =>
                        handlePDFUpload(ch._id, e.target.files[0])
                      }
                    />
                  </label>

                  {ch.pdfUrl && (
                    <a
                      href={ch.pdfUrl}
                      target="_blank"
                      className="block mt-2 text-blue-600 text-sm"
                    >
                      View PDF →
                    </a>
                  )}
                </div>
              </div>

              {/* ORDER */}
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  onClick={() => moveChapter(index, "up")}
                  className="px-3 py-2 border rounded-lg text-sm"
                >
                  ↑ Move Up
                </button>
                <button
                  onClick={() => moveChapter(index, "down")}
                  className="px-3 py-2 border rounded-lg text-sm"
                >
                  ↓ Move Down
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
