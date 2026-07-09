import type { ReportParam } from "../types";

interface Props {
  params: ReportParam[];
  values: Record<string, string>;
  onChange: (paramName: string, value: string) => void;
}

export default function DynamicParamForm({ params, values, onChange }: Props) {
  if (params.length === 0) return null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 mb-4">
      {params.map((p) => (
        <div key={p.id} className="space-y-1">
          <label className="text-sm font-medium text-slate-700">
            {p.label}
            {p.required && <span className="text-red-500"> *</span>}
          </label>
          {p.type === "select" ? (
            <select
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
              value={values[p.paramName] ?? ""}
              onChange={(e) => onChange(p.paramName, e.target.value)}
              required={p.required}
            >
              <option value="">Seleccionar...</option>
              {(p.selectOptions ?? []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <input
              type={p.type === "date" ? "date" : p.type === "number" ? "number" : "text"}
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
              value={values[p.paramName] ?? ""}
              onChange={(e) => onChange(p.paramName, e.target.value)}
              required={p.required}
            />
          )}
        </div>
      ))}
    </div>
  );
}
