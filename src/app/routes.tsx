import { createBrowserRouter, Navigate } from "react-router-dom";
import { RootLayout } from "../layouts/RootLayout";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { StudentsPage } from "../pages/StudentsPage";
import { LecturersPage } from "../pages/LecturersPage";
import { CoursesPage } from "../pages/CoursesPage";
import { EnrollmentsPage } from "../pages/EnrollmentsPage";
import { AnalyticsPage } from "../pages/AnalyticsPage";
import { RequireAdmin } from "../components/RequireAdmin";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: (
      <RequireAdmin>
        <RootLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "students", element: <StudentsPage /> },
      { path: "lecturers", element: <LecturersPage /> },
      { path: "courses", element: <CoursesPage /> },
      { path: "enrollments", element: <EnrollmentsPage /> },
      { path: "analytics", element: <AnalyticsPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
