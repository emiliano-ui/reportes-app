import sql from "mssql";
import { env } from "../env";

let pool: sql.ConnectionPool | null = null;
let connecting: Promise<sql.ConnectionPool> | null = null;

function buildConfig(): sql.config {
  if (!env.mssql.server || !env.mssql.database || !env.mssql.user) {
    throw new Error(
      "La conexion a SQL Server no esta configurada. Completa MSSQL_SERVER, MSSQL_DATABASE, MSSQL_USER y MSSQL_PASSWORD en server/.env"
    );
  }
  return {
    server: env.mssql.server,
    port: env.mssql.port,
    database: env.mssql.database,
    user: env.mssql.user,
    password: env.mssql.password,
    options: {
      trustServerCertificate: env.mssql.trustServerCertificate,
      encrypt: env.mssql.encrypt,
    },
    requestTimeout: env.reportQueryTimeoutMs,
    connectionTimeout: 10000,
  };
}

export async function getPool(): Promise<sql.ConnectionPool> {
  if (pool?.connected) return pool;
  if (!connecting) {
    connecting = new sql.ConnectionPool(buildConfig())
      .connect()
      .then((p) => {
        pool = p;
        return p;
      })
      .finally(() => {
        connecting = null;
      });
  }
  return connecting;
}

export async function checkConnection(): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const p = await getPool();
    await p.request().query("SELECT 1 AS ok");
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : String(err) };
  }
}

export { sql };
