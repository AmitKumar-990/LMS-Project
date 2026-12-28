import axios from "axios";
export const origin = import.meta.env?.VITE_API_URL || "http://localhost:5000";
const api = axios.create({ baseURL: origin + "/api" });
export function logout() {
  for (const key of ["user", "userId", "role", "token", "purchasedCourse"])
    localStorage.removeItem(key);
}
export function session(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("role", user.role);
}
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config.headers.Authorization &&
      error.config.url !== "/auth/login"
    ) {
      logout();
      location.replace("/login");
    }
    return Promise.reject(error);
  },
);
export default api;
