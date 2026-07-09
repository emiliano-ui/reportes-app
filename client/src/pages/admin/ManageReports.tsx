import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import type { ReportSummary } from "../../types";

export default function ManageReports() {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  function load() {
    api
      .get<ReportSummary[]>("/reports")
      .then(setReports)
      .catch(() => setError("No se pudo cargar el listado de reportes."));
  }

  useEffect(load, []);

  async function handleDelete(id: number, name: string) {
    if (!confirm(`¿Eliminar el reporte "${name}"? Esta acción no se puede deshacer.`)) return;
    await api.delete(`/reports/${id}`);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-slate-800">Administrar reportes</h1>
        <Link
          to="/admin/reportes/nuevo"
          className="bg-indigo-600 text-white rounded px-3 py-2 text-sm font-medium hover:bg-indigo-700"
        >
          + Nuevo reporte
        </Link>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="bg-white border border-slate-200 rounded-lg divide-y">
        {reports.map((r) => (
          <div key={r.id} className="p-3 flex items-center justify-between">
            <div>
              <p className="font-medium text-slate-800">{r.name}</p>
              {r.description && <p className="text-sm text-slate-500">{r.description}</p>}
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Link to={`/admin/reportes/${r.id}/editar`} className="text-indigo-600 hover:underline">
                Editar
              </Link>
              <button onClick={() => handleDelete(r.id, r.name)} className="text-red-600 hover:underline">
                Eliminar
              </button>
            </div>
          </div>
        ))}
        {reports.length === 0 && <p className="p-3 text-sm text-slate-500">Todavía no hay reportes cargados.</p>}
      </div>
    </div>
  );
}
