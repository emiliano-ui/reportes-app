import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../../api/client";
import { isApiError } from "../../context/AuthContext";
import type { AppUser, Role } from "../../types";

export default function ManageUsers() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("user");
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  function load() {
    api.get<AppUser[]>("/users").then(setUsers);
  }

  useEffect(load, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await api.post("/users", { username, password, role });
      setUsername("");
      setPassword("");
      setRole("user");
      load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudo crear el usuario.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: number, name: string) {
    if (!confirm(`¿Eliminar el usuario "${name}"?`)) return;
    try {
      await api.delete(`/users/${id}`);
      load();
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudo eliminar el usuario.");
    }
  }

  return (
    <div>
      <h1 className="text-lg font-semibold text-slate-800 mb-4">Usuarios</h1>

      <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-lg p-4 mb-4 flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Usuario</label>
          <input
            className="border border-slate-300 rounded px-2 py-1.5 text-sm"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Contraseña</label>
          <input
            type="password"
            className="border border-slate-300 rounded px-2 py-1.5 text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-500">Rol</label>
          <select
            className="border border-slate-300 rounded px-2 py-1.5 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="user">Usuario</option>
            <option value="admin">Administrador</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {creating ? "Creando..." : "Crear usuario"}
        </button>
      </form>

      {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

      <div className="bg-white border border-slate-200 rounded-lg divide-y">
        {users.map((u) => (
          <div key={u.id} className="p-3 flex items-center justify-between">
            <div>
              <span className="font-medium text-slate-800">{u.username}</span>{" "}
              <span className="text-xs text-slate-500">({u.role === "admin" ? "administrador" : "usuario"})</span>
            </div>
            <button onClick={() => handleDelete(u.id, u.username)} className="text-red-600 hover:underline text-sm">
              Eliminar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
