import API from "../axiosInstance";
export const toggleWishlist = (courseId, saved) =>
  API.post("/wishlist/toggle", { courseId, saved });

export const getMyWishlist = () => API.get("/wishlist/my");
