import { cartKey, items } from "../cart";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getCourseById } from "../api/courseAPI";
import { createCheckoutSession } from "../api/paymentAPI";
import { ShieldCheck, CreditCard, CheckCircle } from "lucide-react";
import Navbar from "../component/home/Navbar";

export default function BuyCourse() {
  const { courseId } = useParams();
  const [coupon, setCoupon] = useState("");
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCourseById(courseId)
      .then((res) => setCourse(res.data))
      .catch(() => setCourse(false));
  }, [courseId]);

  const handleCheckout = async () => {
    try {
      setLoading(true);
      const res = await createCheckoutSession(course._id, coupon);

      window.location.href = res.data.url;
    } catch (err) {
      console.error(err);
      Swal.fire(err.response?.data?.message || "Payment initialization failed");
      setLoading(false);
    }
  };

  if (course === false) return <p>Course unavailable.</p>;
  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center text-lg text-gray-600">
        Loading course details…
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <br></br>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 py-12 px-4">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT – Course Info */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-lg p-6">
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="w-full h-64 object-cover rounded-xl"
            />

            <h1 className="text-3xl font-bold text-gray-800 mt-6">
              {course.title}
            </h1>

            <p className="text-gray-600 mt-2">
              By <span className="font-medium">{course.instructor?.name}</span>
            </p>

            <p className="text-gray-700 mt-4 leading-relaxed">
              {course.description ||
                "Learn industry-ready skills with this professionally designed course."}
            </p>

            {/* Course Highlights */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                "Full lifetime access",
                "Certificate of completion",
                "Hands-on projects",
                "Beginner friendly",
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 text-gray-700"
                >
                  <CheckCircle className="text-green-600" size={18} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT – Payment Card */}
          <div className="bg-white rounded-2xl shadow-xl p-6 h-fit sticky top-24">
            <h2 className="text-xl font-semibold text-gray-800">
              Course Price
            </h2>

            <p className="text-4xl font-bold text-blue-600 mt-4">
              ₹{course.price}
            </p>

            <p className="text-sm text-gray-500 mt-1">
              One-time payment · No subscription
            </p>

            {course.price > 0 && (
              <input
                className="border rounded p-2 mt-4"
                placeholder="Discount code (optional)"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
              />
            )}
            {course.price > 0 && (
              <button
                className="block mt-4 text-blue-700"
                onClick={() => {
                  const ids = [...new Set([...items(), courseId])];
                  if (ids.length > 8) return Swal.fire("Your cart is full");
                  localStorage.setItem(cartKey(), JSON.stringify(ids));
                  location.assign("/cart");
                }}
              >
                Add to cart
              </button>
            )}
            <button
              onClick={handleCheckout}
              disabled={loading}
              className="mt-6 w-full py-4 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 transition shadow-lg flex items-center justify-center gap-2"
            >
              {loading
                ? "Redirecting…"
                : course.price
                  ? "Proceed to Secure Payment"
                  : "Enroll for free"}
              <CreditCard size={20} />
            </button>

            {course.price > 0 && (
              <>
                <div className="mt-6 space-y-3 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="text-green-600" size={18} />
                    <span>100% Secure payment via Stripe</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="text-green-600" size={18} />
                    <span>Verified checkout</span>
                  </div>
                </div>

                <p className="text-xs text-center text-gray-500 mt-6">
                  🔒 Powered by Stripe Checkout
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
