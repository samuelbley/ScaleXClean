import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { GuestRoute, ProtectedRoute } from "@/routes/middleware";
import { AdminAbsencesPage } from "@/pages/AdminAbsencesPage";
import { AdminCleaningsPage } from "@/pages/AdminCleaningsPage";
import { AdminHomePage } from "@/pages/AdminHomePage";
import { AdminJustificationsPage } from "@/pages/AdminJustificationsPage";
import { AdminSchedulesPage } from "@/pages/AdminSchedulesPage";
import { AdminStudentsPage } from "@/pages/AdminStudentsPage";
import { AdminVolunteeringsPage } from "@/pages/AdminVolunteeringsPage";
import { AdminWarningsPage } from "@/pages/AdminWarningsPage";
import { AuthRedirectPage } from "@/pages/AuthRedirectPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { StudentAbsencesPage } from "@/pages/StudentAbsencesPage";
import { StudentHistoryPage } from "@/pages/StudentHistoryPage";
import { StudentHomePage } from "@/pages/StudentHomePage";
import { StudentJustificationsPage } from "@/pages/StudentJustificationsPage";
import { StudentSchedulePage } from "@/pages/StudentSchedulePage";
import { StudentSubmitCleaningPage } from "@/pages/StudentSubmitCleaningPage";
import { StudentVolunteeringsPage } from "@/pages/StudentVolunteeringsPage";
import { StudentWarningsPage } from "@/pages/StudentWarningsPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        index: true,
        element: <AuthRedirectPage />,
      },
    ],
  },
  {
    element: <GuestRoute />,
    children: [
      {
        path: "/login",
        element: <LoginPage />,
      },
    ],
  },
  {
    path: "/admin",
    element: <ProtectedRoute allowedRoles={["admin"]} />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: <AdminHomePage />,
          },
          {
            path: "escalas",
            element: <AdminSchedulesPage />,
          },
          {
            path: "limpezas",
            element: <AdminCleaningsPage />,
          },
          {
            path: "justificativas",
            element: <AdminJustificationsPage />,
          },
          {
            path: "alunos",
            element: <AdminStudentsPage />,
          },
          {
            path: "advertencias",
            element: <AdminWarningsPage />,
          },
          {
            path: "faltas",
            element: <AdminAbsencesPage />,
          },
          {
            path: "voluntariados",
            element: <AdminVolunteeringsPage />,
          },
        ],
      },
    ],
  },
  {
    path: "/aluno",
    element: <ProtectedRoute allowedRoles={["student"]} />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: <StudentHomePage />,
          },
          {
            path: "escala",
            element: <StudentSchedulePage />,
          },
          {
            path: "enviar",
            element: <StudentSubmitCleaningPage />,
          },
          {
            path: "historico",
            element: <StudentHistoryPage />,
          },
          {
            path: "faltas",
            element: <StudentAbsencesPage />,
          },
          {
            path: "advertencias",
            element: <StudentWarningsPage />,
          },
          {
            path: "voluntariados",
            element: <StudentVolunteeringsPage />,
          },
          {
            path: "justificativas",
            element: <StudentJustificationsPage />,
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: "*",
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
]);
