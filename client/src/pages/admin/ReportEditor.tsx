import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";
import { isApiError } from "../../context/AuthContext";
import type { ParamType, ReportDetail, ReportParam } from "../../types";

type EditableParam = Omit<ReportParam, "id"> & { id?: number };

const TYPE_LABELS: Record<ParamType, string> = {
  date: "Fecha",
  number: "Número",
  text: "Texto",
  select: "Lista (selección)",
};

export default function ReportEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sqlText, setSqlText] = useState("");
  const [params, setParams] = useState<EditableParam[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit) return;
    api.get<ReportDetail>(`/reports/${id}`).then((r) => {
      setName(r.name);
      setDescription(r.description);
      setSqlText(r.sqlText);
      setParams(r.params);
    });
  }, [id, isEdit]);

  async function handleDetect() {
    setError(null);
    setNotice(null);
    if (!sqlText.trim()) {
      setError("Pegá primero el texto del script SQL.");
      return;
    }
    setDetecting(true);
    try {
      const { params: detected } = await api.post<{ params: string[] }>("/reports/detect-params", { sqlText });
      setParams((prev) => {
        const existingByName = new Map(prev.map((p) => [p.paramName, p]));
        const merged = detected.map(
          (paramName) =>
            existingByName.get(paramName) ?? {
              paramName,
              label: paramName,
              type: "text" as ParamType,
              required: true,
              defaultValue: "",
              selectOptions: null,
            }
        );
        return merged;
      });
      if (detected.length === 0) {
        setNotice("No se detectaron parámetros de entrada: este reporte se ejecuta sin pedir datos.");
      } else {
        setNotice(`Se detectaron ${detected.length} parámetro(s). Completá etiqueta y tipo de cada uno.`);
      }
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudieron detectar los parámetros.");
    } finally {
      setDetecting(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      setSqlText(String(reader.result ?? ""));
      setFileName(file.name);
      setName((prev) => (prev.trim() ? prev : file.name.replace(/\.sql$/i, "")));
    };
    reader.onerror = () => setError("No se pudo leer el archivo.");
    reader.readAsText(file);
  }

  function updateParam(idx: number, patch: Partial<EditableParam>) {
    setParams((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        sqlText,
        params: params.map((p) => ({
          paramName: p.paramName,
          label: p.label,
          type: p.type,
          required: p.required,
          defaultValue: p.defaultValue || null,
          selectOptions:
            p.type === "select"
              ? (p.selectOptions ?? []).filter((o) => o.trim().length > 0)
              : null,
        })),
      };
      if (isEdit) {
        await api.put(`/reports/${id}`, payload);
      } else {
        await api.post("/reports", payload);
      }
      navigate("/admin/reportes");
    } catch (err) {
      setError(isApiError(err) ? err.message : "No se pudo guardar el reporte.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-lg font-semibold text-slate-800 mb-4">
        {isEdit ? "Editar reporte" : "Nuevo reporte"}
      </h1>

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">Nombre</label>
            <input
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">Descripción</label>
            <input
              className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-700">Script SQL</label>
          <div className="flex items-center gap-3">
            <label className="border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer">
              Elegir archivo .sql
              <input type="file" accept=".sql,text/plain" onChange={handleFileChange} className="hidden" />
            </label>
            {fileName && <span className="text-sm text-slate-500">{fileName}</span>}
          </div>
          <textarea
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono h-48"
            value={sqlText}
            onChange={(e) => {
              setSqlText(e.target.value);
              setFileName(null);
            }}
            placeholder="Pegá el script SQL acá, o elegí un archivo .sql arriba"
            required
          />
          <button
            type="button"
            onClick={handleDetect}
            disabled={detecting}
            className="mt-1 border border-slate-300 rounded px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {detecting ? "Detectando..." : "Detectar parámetros"}
          </button>
        </div>

        {notice && <p className="text-sm text-indigo-700">{notice}</p>}

        {params.length > 0 && (
          <div className="border border-slate-200 rounded-lg divide-y">
            {params.map((p, idx) => (
              <div key={p.paramName} className="p-3 grid gap-3 sm:grid-cols-5 items-start">
                <div className="text-sm font-mono text-slate-500 pt-2">@{p.paramName}</div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">Etiqueta</label>
                  <input
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                    value={p.label}
                    onChange={(e) => updateParam(idx, { label: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">Tipo</label>
                  <select
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                    value={p.type}
                    onChange={(e) => updateParam(idx, { type: e.target.value as ParamType })}
                  >
                    {Object.entries(TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500">Valor por defecto</label>
                  <input
                    className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                    value={p.defaultValue ?? ""}
                    onChange={(e) => updateParam(idx, { defaultValue: e.target.value })}
                  />
                </div>
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    checked={p.required}
                    onChange={(e) => updateParam(idx, { required: e.target.checked })}
                  />
                  <label className="text-xs text-slate-500">Requerido</label>
                </div>
                {p.type === "select" && (
                  <div className="sm:col-span-5 space-y-1">
                    <label className="text-xs text-slate-500">Opciones (separadas por coma)</label>
                    <input
                      className="w-full border border-slate-300 rounded px-2 py-1.5 text-sm"
                      value={(p.selectOptions ?? []).join(", ")}
                      onChange={(e) =>
                        updateParam(idx, {
                          selectOptions: e.target.value.split(",").map((s) => s.trim()),
                        })
                      }
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 text-white rounded px-4 py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar reporte"}
        </button>
      </form>
    </div>
  );
}
