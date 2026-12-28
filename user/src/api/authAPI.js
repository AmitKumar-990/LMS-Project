import API from "../axiosInstance";
export const registerUser = (data) => API.post("/auth/register", data);

// LOGIN
export const loginUser = (data) => API.post("/auth/login", data);

// FORGOT PASSWORD
export const forgotPassword = (data) => API.post("/auth/forgot-password", data);

// RESET PASSWORD
export const resetPassword = (data) => API.post("/auth/reset-password", data);
