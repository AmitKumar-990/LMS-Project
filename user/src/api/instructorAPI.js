import axios from "axios";

const API = axios.create({
  baseURL: "/api/instructor",
});

const authHeader = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

export const getInstructorDashboard = () => {
  return API.get("/dashboard", authHeader());
};
