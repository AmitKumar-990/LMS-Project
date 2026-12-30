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
      confirmButtonText: "Archive course",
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
            text: err.response?.data?.message || "Archive failed",
            icon: "error",
          });
        }
      }
    });
  };

  return (
    <div className="panel">
      <h3 className="font-semibold text-lg">Course Settings</h3>

      <form
        className="fields"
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
          <select
            key={course.status}
            name="status"
            defaultValue={
              ["draft", "archived"].includes(course.status)
                ? course.status
                : "pending"
            }
          >
            <option value="pending">Submit for team review</option>
            <option value="draft">Save as draft</option>
            <option value="archived">Archive</option>
          </select>
        </label>
        <label>
          Difficulty{" "}
          <select name="difficulty" defaultValue={course.difficulty}>
            {["Beginner", "Intermediate", "Advanced"].map((v) => (
              <option value={v} key={v}>
                {v[0].toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="wide">
          Language
          <input
            name="language"
            defaultValue={course.language}
            placeholder="e.g. English"
          />
        </label>
        <label>
          Learning objectives
          <textarea
            name="objectives"
            defaultValue={course.objectives}
            placeholder="What will students learn?"
          />
        </label>
        <label>
          Prerequisites
          <textarea
            name="prerequisites"
            defaultValue={course.prerequisites}
            placeholder="What should students know first?"
          />
        </label>
        <label>
          Passing score (%)
          <input
            type="number"
            required
            min="1"
            max="100"
            name="passMark"
            defaultValue={course.passMark ?? 60}
          />
        </label>
        <label>
          Time limit (minutes)
          <input
            type="number"
            required
            min="1"
            max="180"
            name="minutes"
            defaultValue={course.minutes ?? 30}
          />
        </label>
        <div className="wide actions">
          <button>Save course settings</button>
          <a href={"/course/" + course._id}>Preview course</a>
          <a href={"/course/" + course._id + "/community"}>
            Students & assignments
          </a>
        </div>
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
