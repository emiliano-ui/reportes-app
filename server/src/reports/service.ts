import { appDb } from "../db/appDb";
import { env } from "../env";
import { getPool, sql } from "../db/sqlServer";

export type ParamType = "date" | "number" | "text" | "select";

export interface ReportParamInput {
  paramName: string;
  label: string;
  type: ParamType;
  required: boolean;
  defaultValue?: string | null;
  selectOptions?: string[] | null;
}

export interface ReportParam extends ReportParamInput {
  id: number;
}

export interface ReportSummary {
  id: number;
  name: string;
  description: string;
  createdAt: string;
}

export interface ReportDetail extends ReportSummary {
  sqlText: string;
  params: ReportParam[];
}

interface ReportRow {
  id: number;
  name: string;
  description: string;
  sql_text: string;
  created_by: number | null;
  created_at: string;
}

interface ParamRow {
  id: number;
  report_id: number;
  param_name: string;
  label: string;
  type: ParamType;
  required: number;
  default_value: string | null;
  select_options: string | null;
  sort_order: number;
}

function paramRowToParam(row: ParamRow): ReportParam {
  return {
    id: row.id,
    paramName: row.param_name,
    label: row.label,
    type: row.type,
    required: !!row.required,
    defaultValue: row.default_value,
    selectOptions: row.select_options ? JSON.parse(row.select_options) : null,
  };
}

export function listReports(): ReportSummary[] {
  const rows = appDb
    .prepare("SELECT id, name, description, created_at FROM reports ORDER BY name")
    .all() as Array<Pick<ReportRow, "id" | "name" | "description" | "created_at">>;
  return rows.map((r) => ({ id: r.id, name: r.name, description: r.description, createdAt: r.created_at }));
}

export function getReport(id: number): ReportDetail | undefined {
  const row = appDb.prepare("SELECT * FROM reports WHERE id = ?").get(id) as ReportRow | undefined;
  if (!row) return undefined;
  const paramRows = appDb
    .prepare("SELECT * FROM report_params WHERE report_id = ? ORDER BY sort_order, id")
    .all(id) as ParamRow[];
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    sqlText: row.sql_text,
    params: paramRows.map(paramRowToParam),
  };
}

export function createReport(input: {
  name: string;
  description: string;
  sqlText: string;
  createdBy: number;
  params: ReportParamInput[];
}): ReportDetail {
  const insertReport = appDb.prepare(
    "INSERT INTO reports (name, description, sql_text, created_by) VALUES (?, ?, ?, ?)"
  );
  const insertParam = appDb.prepare(
    `INSERT INTO report_params (report_id, param_name, label, type, required, default_value, select_options, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const reportId = appDb.transaction(() => {
    const info = insertReport.run(input.name, input.description, input.sqlText, input.createdBy);
    const id = Number(info.lastInsertRowid);
    input.params.forEach((p, idx) => {
      insertParam.run(
        id,
        p.paramName,
        p.label,
        p.type,
        p.required ? 1 : 0,
        p.defaultValue ?? null,
        p.selectOptions ? JSON.stringify(p.selectOptions) : null,
        idx
      );
    });
    return id;
  })();

  return getReport(reportId)!;
}

export function updateReport(
  id: number,
  input: { name: string; description: string; sqlText: string; params: ReportParamInput[] }
): ReportDetail | undefined {
  const exists = appDb.prepare("SELECT id FROM reports WHERE id = ?").get(id);
  if (!exists) return undefined;

  appDb.transaction(() => {
    appDb
      .prepare("UPDATE reports SET name = ?, description = ?, sql_text = ? WHERE id = ?")
      .run(input.name, input.description, input.sqlText, id);
    appDb.prepare("DELETE FROM report_params WHERE report_id = ?").run(id);
    const insertParam = appDb.prepare(
      `INSERT INTO report_params (report_id, param_name, label, type, required, default_value, select_options, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    input.params.forEach((p, idx) => {
      insertParam.run(
        id,
        p.paramName,
        p.label,
        p.type,
        p.required ? 1 : 0,
        p.defaultValue ?? null,
        p.selectOptions ? JSON.stringify(p.selectOptions) : null,
        idx
      );
    });
  })();

  return getReport(id);
}

export function deleteReport(id: number): void {
  appDb.prepare("DELETE FROM reports WHERE id = ?").run(id);
}

function mapSqlType(type: ParamType) {
  switch (type) {
    case "date":
      return sql.Date;
    case "number":
      return sql.Float;
    case "select":
    case "text":
    default:
      return sql.NVarChar;
  }
}

function coerceValue(type: ParamType, raw: unknown): unknown {
  if (raw === undefined || raw === null || raw === "") return null;
  if (type === "number") {
    const n = Number(raw);
    if (Number.isNaN(n)) throw new Error(`Valor numérico inválido: "${raw}"`);
    return n;
  }
  if (type === "date") {
    const d = new Date(String(raw));
    if (Number.isNaN(d.getTime())) throw new Error(`Fecha inválida: "${raw}"`);
    return d;
  }
  return String(raw);
}

export interface RunResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
}

export async function runReport(
  report: ReportDetail,
  paramValues: Record<string, unknown>,
  userId: number
): Promise<RunResult> {
  const started = Date.now();
  try {
    for (const p of report.params) {
      const value = paramValues[p.paramName];
      if (p.required && (value === undefined || value === null || value === "")) {
        throw new Error(`Falta el parámetro requerido "${p.label}"`);
      }
    }

    const pool = await getPool();
    const request = pool.request();

    for (const p of report.params) {
      const raw = paramValues[p.paramName] ?? p.defaultValue ?? null;
      const value = coerceValue(p.type, raw);
      request.input(p.paramName, mapSqlType(p.type), value);
    }

    const result = await request.query(report.sqlText);
    const recordset = result.recordset ?? [];
    const columns = recordset.length > 0 ? Object.keys(recordset[0]) : recordset.columns ? Object.keys(recordset.columns) : [];
    const truncated = recordset.length > env.reportRowLimit;
    const rows = truncated ? recordset.slice(0, env.reportRowLimit) : recordset;
    const durationMs = Date.now() - started;

    logExecution(report.id, userId, paramValues, rows.length, durationMs, null);

    return { columns, rows, rowCount: rows.length, truncated, durationMs };
  } catch (err) {
    const durationMs = Date.now() - started;
    const message = err instanceof Error ? err.message : String(err);
    logExecution(report.id, userId, paramValues, null, durationMs, message);
    throw err;
  }
}

function logExecution(
  reportId: number,
  userId: number,
  paramValues: Record<string, unknown>,
  rowCount: number | null,
  durationMs: number,
  error: string | null
) {
  appDb
    .prepare(
      `INSERT INTO execution_log (report_id, user_id, param_values, row_count, duration_ms, error)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(reportId, userId, JSON.stringify(paramValues), rowCount, durationMs, error);
}
