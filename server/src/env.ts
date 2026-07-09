import "dotenv/config";

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Falta la variable de entorno ${name}. Revisa tu archivo .env (copia .env.example).`);
  }
  return value;
}

function bool(name: string, fallback: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value.toLowerCase() === "true";
}

export const env = {
  port: Number(required("PORT", "4000")),
  jwtSecret: required("JWT_SECRET"),
  appDbPath: required("APP_DB_PATH", "./data/app.db"),

  // Los datos de conexion a SQL Server tienen fallback vacio: el server debe poder arrancar
  // (para administrar usuarios/reportes) aunque todavia no este configurada la base real.
  // La conexion se intenta recién cuando se ejecuta un reporte o se llama al healthcheck.
  mssql: {
    server: required("MSSQL_SERVER", ""),
    port: Number(required("MSSQL_PORT", "1433")),
    database: required("MSSQL_DATABASE", ""),
    user: required("MSSQL_USER", ""),
    password: required("MSSQL_PASSWORD", ""),
    trustServerCertificate: bool("MSSQL_TRUST_SERVER_CERTIFICATE", true),
    encrypt: bool("MSSQL_ENCRYPT", false),
  },

  reportRowLimit: Number(required("REPORT_ROW_LIMIT", "5000")),
  reportQueryTimeoutMs: Number(required("REPORT_QUERY_TIMEOUT_MS", "30000")),
};
