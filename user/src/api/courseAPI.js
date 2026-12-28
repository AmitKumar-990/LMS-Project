import API from "../axiosInstance";
export const createCourse = (data) => API.post("/course/create", data);

export const getMyCourses = () => API.get("/course/my-courses");

export const getCourseById = (id) => API.get(`/course/${id}`);

export const getAllCourses = (params) => API.get("/course/all", { params });

export const updateCourse = (id, data) => API.put(`/course/update/${id}`, data);

export const deleteCourse = (id) => API.delete(`/course/delete/${id}`);
