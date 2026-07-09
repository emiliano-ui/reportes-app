export type Role = "admin" | "user";

export interface AppUser {
  id: number;
  username: string;
  role: Role;
}

export type ParamType = "date" | "number" | "text" | "select";

export interface ReportParam {
  id: number;
  paramName: string;
  label: string;
  type: ParamType;
  required: boolean;
  defaultValue?: string | null;
  selectOptions?: string[] | null;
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

export interface RunResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
  truncated: boolean;
  durationMs: number;
}
