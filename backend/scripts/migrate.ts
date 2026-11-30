import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { databaseSslOptions } from "../src/config/databaseSsl.js";
import { logger } from "../src/utils/logger.js";

const migraciones = [
  "../../migrations/001_crear_esquema.sql",
  "../../migrations/002_seed_inicial.sql",
  "../../migrations/003_pago_metodo_tarjeta.sql",
  "../../migrations/004_notificacion_seguimiento.sql",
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
  return databaseSslOptions({ enabled: valor === "true" });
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
    for (const ruta of migraciones) {
      const sql = await readFile(new URL(ruta, import.meta.url), "utf8");
      await conexion.query(sql);
      logger.info(`[migrate] aplicado ${ruta.split("/").at(-1)}`);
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
