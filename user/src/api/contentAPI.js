import api from "../axiosInstance";
export const uploadVideo = (data, onUploadProgress) =>
  api.post("/content/upload-video", data, { onUploadProgress });
export const uploadPDF = (data) => api.post("/content/upload-pdf", data);
export const uploadThumbnailFile = (data, onUploadProgress) =>
  api.post("/content/upload-thumbnail", data, { onUploadProgress });
