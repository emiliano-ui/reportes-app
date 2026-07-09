import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import type { ReportSummary } from "../types";

export default function ReportsList() {
  const [reports, setReports] = useState<ReportSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<ReportSummary[]>("/reports")
      .then(setReports)
      .catch(() => setError("No se pudo cargar el listado de reportes."));
  }, []);

  return (
    <div>
      <h1 className="text-lg font-semibold text-slate-800 mb-4">Reportes disponibles</h1>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {reports && reports.length === 0 && (
        <p className="text-sm text-slate-500">Todavía no hay reportes cargados.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {reports?.map((r) => (
          <Link
            key={r.id}
            to={`/reportes/${r.id}`}
            className="block bg-white border border-slate-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-sm transition"
          >
            <h2 className="font-medium text-slate-800">{r.name}</h2>
            {r.description && <p className="text-sm text-slate-500 mt-1">{r.description}</p>}
          </Link>
        ))}
      </div>
    </div>
  );
}
