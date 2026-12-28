import API from "../axiosInstance";
export const toggleWishlist = (courseId) =>
  API.post("/wishlist/toggle", { courseId });

export const getMyWishlist = () => API.get("/wishlist/my");
