import Coupons from "./Coupons";
import Swal from "sweetalert2";
import { updateCourse, deleteCourse } from "../../api/courseAPI";
import { useNavigate } from "react-router-dom";

export default function SettingsTab({ course, refresh }) {
  const navigate = useNavigate();

  const handleDelete = async () => {
    Swal.fire({
      title: "Are you sure?",
      text: "Hide from catalog and preserve existing access.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      cancelButtonText: "Cancel",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteCourse(course._id);

          Swal.fire({
            title: "Archived",
            text: "The course has been archived.",
            icon: "success",
          });

          navigate("/instructor/my-courses");
        } catch (err) {
          Swal.fire({
            title: "Error",
            text: err.response?.data?.message || "Delete failed",
            icon: "error",
          });
        }
      }
    });
  };

  return (
    <div className="bg-white p-6 rounded shadow">
      <h3 className="font-semibold text-lg">Course Settings</h3>

      <form
        className="tools grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await updateCourse(
              course._id,
              Object.fromEntries(new FormData(e.target)),
            );
            await refresh();
            Swal.fire("Settings saved");
          } catch (err) {
            Swal.fire(err.response?.data?.message || "Save failed");
          }
        }}
      >
        <label>
          Visibility{" "}
          <select name="status" defaultValue={course.status || "published"}>
            {["draft", "published", "archived"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Difficulty{" "}
          <select name="difficulty" defaultValue={course.difficulty}>
            {["Beginner", "Intermediate", "Advanced"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        {["language", "objectives", "prerequisites", "passMark", "minutes"].map(
          (k) => (
            <label key={k}>
              {k}{" "}
              <input
                name={k}
                required={["minutes", "passMark"].includes(k)}
                defaultValue={
                  course[k] ??
                  (k === "minutes" ? 30 : k === "passMark" ? 60 : "")
                }
              />
            </label>
          ),
        )}
        <button>Save course settings</button>
        <a href={"/course/" + course._id}>Preview course</a>
        <a href={"/course/" + course._id + "/community"}>
          Students, assignments & question bank
        </a>
      </form>
      <Coupons id={course._id} />
      <div className="mt-6">
        <button
          onClick={handleDelete}
          className="px-4 py-2 bg-red-600 text-white rounded"
        >
          Archive course
        </button>
      </div>
    </div>
  );
}
