// import axios from "axios";

// const API =
//     import.meta.env.VITE_API_URL;

// export const startTest = (courseId) =>
//     axios.get(`${API}/test/start/${courseId}`, {
//         headers: {
//             Authorization: `Bearer ${localStorage.getItem("token")}`,
//         },
//     });

import axios from "../axiosInstance";

export const startTest = (courseId) =>
    axios.post(`/api/test/start/${courseId}`);