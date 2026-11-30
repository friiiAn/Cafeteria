import mysql from "mysql2/promise";
import { databaseSslOptions } from "../config/databaseSsl.js";
import { env } from "../config/env.js";

const databaseUrl = new URL(env.DATABASE_URL);
const host = databaseUrl.hostname.replace(/^\[|\]$/g, "");

const ssl = databaseSslOptions({
  enabled: env.DATABASE_SSL,
  ca: env.DATABASE_SSL_CA,
  rejectUnauthorized: env.DATABASE_SSL_REJECT_UNAUTHORIZED,
});

export const pool = mysql.createPool({
  host,
  port: Number(databaseUrl.port || "3306"),
  user: decodeURIComponent(databaseUrl.username),
  password: decodeURIComponent(databaseUrl.password),
  database: decodeURIComponent(databaseUrl.pathname.replace(/^\//, "")) || undefined,
  waitForConnections: true,
  ssl,
});

export type DbExecutor = Pick<mysql.Pool, "query" | "execute">;

export async function q<T = mysql.RowDataPacket[]>(
  db: DbExecutor,
  sql: string,
  params: unknown[] = [],
): Promise<T> {
  const [rows] = await db.query(sql, params);
  return rows as T;
}

export async function e(
  db: DbExecutor,
  sql: string,
  params: unknown[] = [],
): Promise<mysql.ResultSetHeader> {
  const [result] = await db.execute(sql, params as never[]);
  return result as mysql.ResultSetHeader;
}

export async function query<T = mysql.RowDataPacket[]>(
  sql: string,
  params: unknown[] = [],
): Promise<T> {
  return q<T>(pool, sql, params);
}

export async function execute(
  sql: string,
  params: unknown[] = [],
): Promise<mysql.ResultSetHeader> {
  return e(pool, sql, params);
}

export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const resultado = await fn(conn);
    await conn.commit();
    return resultado;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
