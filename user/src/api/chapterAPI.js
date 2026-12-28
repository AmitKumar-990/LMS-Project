import API from "../axiosInstance";
export const createChapter = (data) => API.post("/chapter/create", data);
export const updateChapter = (id, data) =>
  API.put(`/chapter/update/${id}`, data);
export const deleteChapter = (id) => API.delete(`/chapter/delete/${id}`);
