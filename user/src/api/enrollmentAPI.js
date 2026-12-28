import API from "../axiosInstance";
export const userIsEnrolled = (courseId) =>
  API.get(`/enrollments/check/${courseId}`);

export const getMyEnrollments = () => API.get(`/enrollments/my`);
