import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { databaseSslOptions } from "../src/config/databaseSsl.js";
import { logger } from "../src/utils/logger.js";

const migracionesMysql = [
  "../../migrations/001_crear_esquema.sql",
  "../../migrations/002_seed_inicial.sql",
  "../../migrations/003_pago_metodo_tarjeta.sql",
  "../../migrations/004_notificacion_seguimiento.sql",
];

const migracionesTidb = [
  "../../migrations/tidb/001_crear_esquema_tidb.sql",
  "../../migrations/tidb/002_seed_inicial.sql",
  "../../migrations/tidb/003_pago_metodo_tarjeta.sql",
  "../../migrations/tidb/004_notificacion_seguimiento.sql",
];

function variableRequerida(nombre: string): string {
  const valor = process.env[nombre]?.trim();
  if (!valor) {
    throw new Error(`${nombre} es obligatorio para ejecutar las migraciones`);
  }
  return valor;
}

function sslDesdeEntorno() {
  const valor = variableRequerida("DATABASE_SSL");
  if (valor !== "true" && valor !== "false") {
    throw new Error("DATABASE_SSL debe ser true o false");
  }
  const ca = process.env.DATABASE_SSL_CA?.trim();
  const reject = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED?.trim();
  if (reject && reject !== "true" && reject !== "false") {
    throw new Error("DATABASE_SSL_REJECT_UNAUTHORIZED debe ser true o false");
  }
  return databaseSslOptions({
    enabled: valor === "true",
    ca: ca || undefined,
    rejectUnauthorized: reject ? reject === "true" : undefined,
  });
}

function migracionesSeleccionadas(): string[] {
  const dialecto = (process.env.MIGRATION_DIALECT ?? "mysql").trim().toLowerCase();
  if (dialecto === "mysql") return migracionesMysql;
  if (dialecto === "tidb") return migracionesTidb;
  throw new Error("MIGRATION_DIALECT debe ser mysql o tidb");
}

async function main(): Promise<void> {
  const databaseUrl = new URL(variableRequerida("DATABASE_MIGRATIONS_URL"));
  const ssl = sslDesdeEntorno();

  const conexion = await mysql.createConnection({
    host: databaseUrl.hostname.replace(/^\[|\]$/g, ""),
    port: Number(databaseUrl.port || "3306"),
    user: decodeURIComponent(databaseUrl.username),
    password: decodeURIComponent(databaseUrl.password),
    database: decodeURIComponent(databaseUrl.pathname.replace(/^\//, "")) || undefined,
    charset: "utf8mb4",
    multipleStatements: true,
    ssl,
  });

  try {
    await conexion.query("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    await conexion.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (archivo VARCHAR(255) NOT NULL PRIMARY KEY, aplicado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)",
    );
    const migraciones = migracionesSeleccionadas();
    logger.info(`[migrate] dialecto=${process.env.MIGRATION_DIALECT ?? "mysql"} archivos=${migraciones.length}`);
    for (const ruta of migraciones) {
      const nombre = ruta.split("/").at(-1)!;
      const [aplicadas] = await conexion.query(
        "SELECT COUNT(*) AS n FROM schema_migrations WHERE archivo = ?",
        [nombre],
      );
      if (Number((aplicadas as Array<{ n: number }>)[0].n) > 0) {
        logger.info(`[migrate] omitido ${nombre} (ya aplicado)`);
        continue;
      }
      const sql = await readFile(new URL(ruta, import.meta.url), "utf8");
      await conexion.query(sql);
      await conexion.query("INSERT INTO schema_migrations (archivo) VALUES (?)", [nombre]);
      logger.info(`[migrate] aplicado ${nombre}`);
    }
  } finally {
    await conexion.end();
  }
}

main().catch((error: unknown) => {
  logger.error(
    "[migrate] Error",
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
