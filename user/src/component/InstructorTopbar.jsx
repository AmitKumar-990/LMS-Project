import { logout } from "../axiosInstance";
import { useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";
import Swal from "sweetalert2";
import { Bell, LogOut, User } from "lucide-react";

export default function InstructorTopbar({
  user = JSON.parse(localStorage.getItem("user") || "null"),
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const title = pathname.startsWith("/instructor/course-editor/")
    ? "Course editor"
    : {
        "/instructor/my-courses": "My courses",
        "/instructor/add-course": "Add course",
        "/profile": "Account & sales",
      }[pathname] || "Dashboard";
  const [openProfile, setOpenProfile] = useState(false);

  const handleLogout = () => {
    Swal.fire({
      title: "Logout?",
      text: "You will need to login again.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Logout",
    }).then((res) => {
      if (res.isConfirmed) {
        logout();
        navigate("/login");
      }
    });
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b shadow-sm px-6 py-4 flex items-center justify-between">
      <div className="text-sm text-slate-500">
        Instructor <span className="mx-2">/</span>{" "}
        <strong className="text-slate-900">{title}</strong>
      </div>{" "}
      {/* RIGHT */}
      <div className="flex items-center gap-5 relative">
        {/* Notification */}
        <button
          aria-label="Notifications"
          onClick={() => navigate("/profile#notifications")}
          className="relative hover:text-blue-600 transition"
        >
          <Bell size={22} />
        </button>

        {/* Profile */}
        <button
          aria-label="Instructor profile"
          aria-expanded={openProfile}
          onClick={() => setOpenProfile(!openProfile)}
          className="flex items-center gap-2 hover:bg-gray-100 px-2 py-1 rounded-lg transition"
        >
          <img
            src={user?.avatar || "/assets/5360344.png"}
            alt="profile"
            className="w-9 h-9 rounded-full object-cover"
          />
        </button>

        {/* Dropdown */}
        {openProfile && (
          <div className="absolute right-0 top-14 bg-white border shadow-lg rounded-xl w-48 overflow-hidden">
            <button
              onClick={() => navigate("/profile")}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-100 text-left"
            >
              <User size={18} />
              My Profile
            </button>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 text-left"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
