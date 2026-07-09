import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import ReportsList from "./pages/ReportsList";
import ReportRun from "./pages/ReportRun";
import ManageReports from "./pages/admin/ManageReports";
import ReportEditor from "./pages/admin/ReportEditor";
import ManageUsers from "./pages/admin/ManageUsers";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Cargando...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== "admin") return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<ReportsList />} />
        <Route path="/reportes/:id" element={<ReportRun />} />
        <Route
          path="/admin/reportes"
          element={
            <RequireAdmin>
              <ManageReports />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/reportes/nuevo"
          element={
            <RequireAdmin>
              <ReportEditor />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/reportes/:id/editar"
          element={
            <RequireAdmin>
              <ReportEditor />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/usuarios"
          element={
            <RequireAdmin>
              <ManageUsers />
            </RequireAdmin>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
