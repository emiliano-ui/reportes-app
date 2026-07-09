import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded text-sm font-medium ${
    isActive ? "bg-indigo-100 text-indigo-700" : "text-slate-600 hover:bg-slate-100"
  }`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <NavLink to="/" className="font-semibold text-slate-800 mr-4">
              Reportes
            </NavLink>
            <NavLink to="/" end className={navLinkClass}>
              Reportes
            </NavLink>
            {user?.role === "admin" && (
              <>
                <NavLink to="/admin/reportes" className={navLinkClass}>
                  Administrar reportes
                </NavLink>
                <NavLink to="/admin/usuarios" className={navLinkClass}>
                  Usuarios
                </NavLink>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">{user?.username}</span>
            <button onClick={handleLogout} className="text-sm text-slate-600 hover:text-slate-900">
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
