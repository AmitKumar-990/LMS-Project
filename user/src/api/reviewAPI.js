import API from "../axiosInstance";
export const addReview = (data) => API.post("/reviews/add", data);
export const getCourseReviews = (courseId) => API.get(`/reviews/${courseId}`);
