import type { RunResult } from "../types";

export default function ResultsTable({ result }: { result: RunResult }) {
  if (result.rowCount === 0) {
    return <p className="text-sm text-slate-500">La consulta no devolvió filas.</p>;
  }

  return (
    <div>
      <p className="text-xs text-slate-500 mb-2">
        {result.rowCount} fila{result.rowCount === 1 ? "" : "s"} · {result.durationMs} ms
        {result.truncated && " · resultado truncado por el límite de filas configurado"}
      </p>
      <div className="overflow-auto border border-slate-200 rounded-lg max-h-[60vh]">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-100 sticky top-0">
            <tr>
              {result.columns.map((c) => (
                <th key={c} className="text-left px-3 py-2 font-medium text-slate-600 whitespace-nowrap">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, i) => (
              <tr key={i} className="odd:bg-white even:bg-slate-50">
                {result.columns.map((c) => (
                  <td key={c} className="px-3 py-1.5 whitespace-nowrap text-slate-700">
                    {formatCell(row[c])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  return String(value);
}
