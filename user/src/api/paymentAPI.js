import API from "../axiosInstance";
export const createCheckoutSession = (courseId, coupon) =>
  API.post("/payments/create-checkout-session", { courseId, coupon });
