import { lazy } from "react";
const Cart = lazy(() => import("../Pages/Cart"));
const Verify = lazy(() => import("../Pages/Verify"));
const Wishlist = lazy(() => import("../Pages/Wishlist"));
const Workspace = lazy(() => import("../Pages/Workspace"));
import { Routes, Route } from "react-router-dom";

const Login = lazy(() => import("../Pages/login"));
const Register = lazy(() => import("../Pages/register"));
const ForgotPassword = lazy(() => import("../Pages/ForgotPassword"));
const ResetPassword = lazy(() => import("../Pages/ResetPassword"));
const Home = lazy(() => import("../Pages/Home"));

const AboutUs = lazy(() => import("../Pages/footer/AboutUs"));
const Careers = lazy(() => import("../Pages/footer/Careers"));
const Blog = lazy(() => import("../Pages/footer/Blog"));
const Reviews = lazy(() => import("../Pages/footer/Reviews"));
const HelpCenter = lazy(() => import("../Pages/footer/HelpCenter"));
const Terms = lazy(() => import("../Pages/footer/Term"));
const Privacy = lazy(() => import("../Pages/footer/Privacy"));

const ExploreCourses = lazy(() => import("../Pages/ExploreCourses"));

const InstructorDashboard = lazy(() => import("../Pages/instructor/Dashboard"));
const MyCourses = lazy(() => import("../Pages/instructor/MyCourse"));
const AddCourse = lazy(() => import("../Pages/instructor/AddCourse"));
const CourseEditor = lazy(() => import("../Pages/instructor/CourseEditor"));
const CourseDetails = lazy(() => import("../Pages/CourseDetails"));
const BuyCourse = lazy(() => import("../Pages/BuyCourses"));
const PaymentSuccess = lazy(() => import("../Pages/PaymentSuccess"));
const MyEnrollments = lazy(() => import("../Pages/MyEnrollment"));
const CoursePlayer = lazy(() => import("../Pages/CoursePlayer"));
const TestPage = lazy(() => import("../Pages/TestPage"));
const GoogleSuccess = lazy(() => import("../Pages/googlesuccess"));

import ProtectedRoute from "./ProtectedRoute";
import InstructorRoute from "./InstructorRoute";
// import Home from "../Pages/Home";
export default function AppRouter() {
  return (
    <Routes>
      <Route
        path="/cart"
        element={
          <ProtectedRoute>
            <Cart />
          </ProtectedRoute>
        }
      />
      <Route path="/verify/:code" element={<Verify />} />
      <Route
        path="/my-wishlist"
        element={
          <ProtectedRoute>
            <Wishlist />
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/home" element={<Home />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/google-success" element={<GoogleSuccess />} />

      <Route path="/course/:id" element={<CourseDetails />} />
      <Route
        path="/course/:id/content"
        element={
          <ProtectedRoute>
            <CoursePlayer />
          </ProtectedRoute>
        }
      />
      <Route
        path="/course/:id/start-test"
        element={
          <ProtectedRoute>
            <TestPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/buy/:courseId"
        element={
          <ProtectedRoute>
            <BuyCourse />
          </ProtectedRoute>
        }
      />

      <Route
        path="/payment-success"
        element={
          <ProtectedRoute>
            <PaymentSuccess />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-courses"
        element={
          <ProtectedRoute>
            <MyEnrollments />
          </ProtectedRoute>
        }
      />

      <Route path="/about" element={<AboutUs />} />
      <Route path="/careers" element={<Careers />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/reviews" element={<Reviews />} />
      <Route path="/help" element={<HelpCenter />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />

      <Route
        path="/ExploreCourses"
        element={
          <ProtectedRoute>
            <ExploreCourses />
          </ProtectedRoute>
        }
      />

      <Route
        path="/instructor/dashboard"
        element={
          <InstructorRoute>
            <InstructorDashboard />
          </InstructorRoute>
        }
      />

      <Route
        path="/instructor/my-courses"
        element={
          <InstructorRoute>
            <MyCourses />
          </InstructorRoute>
        }
      />

      <Route
        path="/instructor/add-course"
        element={
          <InstructorRoute>
            <AddCourse />
          </InstructorRoute>
        }
      />

      <Route
        path="/instructor/course-editor/:id"
        element={
          <InstructorRoute>
            <CourseEditor />
          </InstructorRoute>
        }
      />
      {[
        "/profile",
        "/transactions",

        "/course/:id/reviews",
        "/course/:id/community",
        "/admin",
      ].map((path) => (
        <Route
          key={path}
          path={path}
          element={
            <ProtectedRoute>
              <Workspace />
            </ProtectedRoute>
          }
        />
      ))}
      <Route
        path="*"
        element={
          <main className="p-16">
            Page not found. <a href="/home">Home</a>
          </main>
        }
      />
    </Routes>
  );
}
