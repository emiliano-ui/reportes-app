import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { api, downloadCsv } from "../api/client";
import { isApiError } from "../context/AuthContext";
import DynamicParamForm from "../components/DynamicParamForm";
import ResultsTable from "../components/ResultsTable";
import type { ReportDetail, RunResult } from "../types";

export default function ReportRun() {
  const { id } = useParams();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setReport(null);
    setResult(null);
    setValues({});
    api
      .get<ReportDetail>(`/reports/${id}`)
      .then((r) => {
        setReport(r);
        const defaults: Record<string, string> = {};
        r.params.forEach((p) => {
          if (p.defaultValue) defaults[p.paramName] = p.defaultValue;
        });
        setValues(defaults);
      })
      .catch(() => setLoadError("No se pudo cargar el reporte."));
  }, [id]);

  async function handleRun(e: FormEvent) {
    e.preventDefault();
    if (!report) return;
    setError(null);
    setRunning(true);
    setResult(null);
    try {
      const r = await api.post<RunResult>(`/reports/${report.id}/run`, { params: values });
      setResult(r);
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudo ejecutar el reporte.");
    } finally {
      setRunning(false);
    }
  }

  async function handleExport() {
    if (!report) return;
    setError(null);
    setExporting(true);
    try {
      await downloadCsv(report.id, values, report.name);
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudo exportar el reporte.");
    } finally {
      setExporting(false);
    }
  }

  if (loadError) return <p className="text-sm text-red-600">{loadError}</p>;
  if (!report) return <p className="text-sm text-slate-500">Cargando...</p>;

  return (
    <div>
      <Link to="/" className="text-sm text-indigo-600 hover:underline">
        ← Volver al listado
      </Link>
      <h1 className="text-lg font-semibold text-slate-800 mt-2">{report.name}</h1>
      {report.description && <p className="text-sm text-slate-500 mb-4">{report.description}</p>}

      <form onSubmit={handleRun} className="bg-white border border-slate-200 rounded-lg p-4 mt-4">
        <DynamicParamForm
          params={report.params}
          values={values}
          onChange={(name, value) => setValues((v) => ({ ...v, [name]: value }))}
        />

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={running}
            className="bg-indigo-600 text-white rounded px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {running ? "Ejecutando..." : "Ejecutar reporte"}
          </button>
          {result && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="border border-slate-300 rounded px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {exporting ? "Exportando..." : "Exportar CSV"}
            </button>
          )}
        </div>

        {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
      </form>

      {result && (
        <div className="mt-4">
          <ResultsTable result={result} />
        </div>
      )}
    </div>
  );
}
