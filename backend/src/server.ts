import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./db/pool.js";
import { logger } from "./utils/logger.js";
import { iniciarNotificacionWorker } from "./workers/notificacionWorker.js";

async function main(): Promise<void> {
  if (env.DATABASE_SSL) {
    logger.info(
      `TLS de base de datos habilitado | DATABASE_SSL_CA bytes=${env.DATABASE_SSL_CA?.length ?? 0} (${env.DATABASE_SSL_CA_ORIGEN})`,
    );
  }
  await pool.query("SELECT 1");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API escuchando en http://localhost:${env.PORT}/api`);
  });

  const detenerWorker = iniciarNotificacionWorker();

  const apagar = (senal: string) => {
    logger.info(`Recibida señal ${senal}, cerrando...`);
    detenerWorker();
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => apagar("SIGINT"));
  process.on("SIGTERM", () => apagar("SIGTERM"));
}

main().catch((error) => {
  logger.error("No se pudo iniciar el servidor", error);
  if ((error as { code?: string }).code === "HANDSHAKE_SSL_ERROR") {
    logger.error(
      "Fallo el TLS hacia la base de datos: revisa DATABASE_SSL_CA (PEM completo con BEGIN/END CERTIFICATE; acepta una línea con \\n o multilínea) y DATABASE_SSL=true.",
    );
  }
  process.exit(1);
});
