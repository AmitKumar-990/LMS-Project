import { useEffect } from "react";
import api, { session, logout } from "../axiosInstance";
export default function GoogleSuccess() {
  useEffect(() => {
    const token = location.hash.slice(1);
    if (!token) return;
    history.replaceState({}, "", location.pathname);
    logout();
    localStorage.setItem("token", token);
    api
      .get("/auth/me")
      .then(({ data }) => {
        session(token, data);
        location.replace(
          data.role === "instructor"
            ? "/instructor/dashboard"
            : data.applicationStatus
              ? "/profile#verification"
              : "/",
        );
      })
      .catch(() => {
        logout();
        location.replace("/login");
      });
  }, []);
  return <p>Signing in…</p>;
}
