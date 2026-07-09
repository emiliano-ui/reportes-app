import { Router } from "express";
import { z } from "zod";
import { requireAdmin, requireAuth } from "../auth/middleware";
import { detectParams } from "../reports/paramDetector";
import {
  createReport,
  deleteReport,
  getReport,
  listReports,
  ReportParamInput,
  runReport,
  updateReport,
} from "../reports/service";
import { checkConnection } from "../db/sqlServer";

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get("/health/db", async (_req, res) => {
  const result = await checkConnection();
  res.status(result.ok ? 200 : 503).json(result);
});

reportsRouter.get("/", (_req, res) => {
  res.json(listReports());
});

const detectSchema = z.object({ sqlText: z.string().min(1) });

reportsRouter.post("/detect-params", requireAdmin, (req, res) => {
  const parsed = detectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Falta el texto SQL a analizar." });
    return;
  }
  res.json({ params: detectParams(parsed.data.sqlText) });
});

const paramInputSchema = z.object({
  paramName: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["date", "number", "text", "select"]),
  required: z.boolean(),
  defaultValue: z.string().nullable().optional(),
  selectOptions: z.array(z.string()).nullable().optional(),
}) satisfies z.ZodType<ReportParamInput>;

const reportInputSchema = z.object({
  name: z.string().min(1),
  description: z.string().default(""),
  sqlText: z.string().min(1),
  params: z.array(paramInputSchema),
});

reportsRouter.get("/:id", (req, res) => {
  const report = getReport(Number(req.params.id));
  if (!report) {
    res.status(404).json({ error: "Reporte no encontrado." });
    return;
  }
  res.json(report);
});

reportsRouter.post("/", requireAdmin, (req, res) => {
  const parsed = reportInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Datos de reporte inválidos.", details: parsed.error.flatten() });
    return;
  }
  const report = createReport({ ...parsed.data, createdBy: req.user!.id });
  res.status(201).json(report);
});

reportsRouter.put("/:id", requireAdmin, (req, res) => {
  const parsed = reportInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Datos de reporte inválidos.", details: parsed.error.flatten() });
    return;
  }
  const updated = updateReport(Number(req.params.id), parsed.data);
  if (!updated) {
    res.status(404).json({ error: "Reporte no encontrado." });
    return;
  }
  res.json(updated);
});

reportsRouter.delete("/:id", requireAdmin, (req, res) => {
  deleteReport(Number(req.params.id));
  res.json({ ok: true });
});

reportsRouter.post("/:id/run", async (req, res) => {
  const report = getReport(Number(req.params.id));
  if (!report) {
    res.status(404).json({ error: "Reporte no encontrado." });
    return;
  }
  try {
    const result = await runReport(report, req.body?.params ?? {}, req.user!.id);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error al ejecutar el reporte." });
  }
});

reportsRouter.post("/:id/export", async (req, res) => {
  const report = getReport(Number(req.params.id));
  if (!report) {
    res.status(404).json({ error: "Reporte no encontrado." });
    return;
  }
  try {
    const result = await runReport(report, req.body?.params ?? {}, req.user!.id);
    const csv = toCsv(result.columns, result.rows);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${sanitizeFilename(report.name)}.csv"`);
    res.send("﻿" + csv);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "Error al exportar el reporte." });
  }
});

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-z0-9_\-]+/gi, "_");
}

function toCsv(columns: string[], rows: Record<string, unknown>[]): string {
  const escape = (value: unknown) => {
    if (value === null || value === undefined) return "";
    const str = value instanceof Date ? value.toISOString() : String(value);
    if (/[";\n,]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const header = columns.map(escape).join(";");
  const body = rows.map((row) => columns.map((c) => escape(row[c])).join(";")).join("\n");
  return [header, body].filter(Boolean).join("\n");
}
