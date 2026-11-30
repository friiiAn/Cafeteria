import express from "express";
import cors from "cors";
import helmet from "helmet";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler.js";

function resolverFrontendDist(): string | null {
  const desdeModulo = dirname(fileURLToPath(import.meta.url));
  const candidatos = [
    resolve(desdeModulo, "../../../frontend/dist"),
    resolve(desdeModulo, "../../frontend/dist"),
    resolve(process.cwd(), "frontend/dist"),
    resolve(process.cwd(), "../frontend/dist"),
  ];
  return candidatos.find((ruta) => existsSync(resolve(ruta, "index.html"))) ?? null;
}

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", routes);

  const frontendDist = resolverFrontendDist();
  if (frontendDist) {
    app.use(express.static(frontendDist));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        next();
        return;
      }
      res.sendFile(resolve(frontendDist, "index.html"));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
