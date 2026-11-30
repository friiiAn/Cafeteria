import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const corsOrigins = z.preprocess(
  (valor) => {
    if (valor === undefined) {
      return ["http://localhost:5173"];
    }
    if (Array.isArray(valor)) {
      return valor;
    }
    return String(valor)
      .split(",")
      .map((origen) => origen.trim())
      .filter(Boolean);
  },
  z.array(z.string().url()).nonempty("CORS_ORIGIN debe contener al menos un origen"),
);

const booleanoEnv = z
  .enum(["true", "false"])
  .default("true")
  .transform((valor) => valor === "true");

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatorio"),
  DATABASE_SSL: z.enum(["true", "false"]).optional(),
  DATABASE_SSL_CA: z.string().optional(),
  DATABASE_SSL_REJECT_UNAUTHORIZED: booleanoEnv,
  JWT_SECRET: z.string().min(8, "JWT_SECRET debe tener al menos 8 caracteres"),
  JWT_EXPIRES_IN: z.string().default("8h"),
  CORS_ORIGIN: corsOrigins,
  PAYMENT_PROVIDER: z.enum(["mock", "stripe"]).default("mock"),
  PAYMENT_API_KEY: z.string().default(""),
  MIN_LEAD_MINUTES: z.coerce.number().int().nonnegative().default(10),
  MAIL_PROVIDER: z.enum(["console", "fail"]).default("console"),
  MAIL_FROM: z.string().default("Cafetería ITSH <no-reply@itsh.edu.mx>"),
  NOTIFICACION_MAX_INTENTOS: z.coerce.number().int().positive().default(5),
  NOTIFICACION_POLL_MS: z.coerce.number().int().nonnegative().default(15000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const detalles = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Configuración de entorno inválida -> ${detalles}`);
}

function caEmpaquetada(): string | null {
  const desdeModulo = dirname(fileURLToPath(import.meta.url));
  const candidatos = [
    resolve(desdeModulo, "../../../certs/tidb-ca.pem"),
    resolve(desdeModulo, "../../certs/tidb-ca.pem"),
    resolve(process.cwd(), "certs/tidb-ca.pem"),
    resolve(process.cwd(), "backend/certs/tidb-ca.pem"),
  ];
  const ruta = candidatos.find((candidata) => existsSync(candidata));
  return ruta ? readFileSync(ruta, "utf8") : null;
}

const databaseSsl =
  parsed.data.DATABASE_SSL === undefined
    ? parsed.data.NODE_ENV === "production"
    : parsed.data.DATABASE_SSL === "true";

if (databaseSsl && !parsed.data.DATABASE_SSL_REJECT_UNAUTHORIZED) {
  throw new Error(
    "La verificación de certificados TLS de MySQL no puede desactivarse",
  );
}

const caVariable = parsed.data.DATABASE_SSL_CA?.trim() || undefined;
const caResuelta =
  caVariable ?? (databaseSsl ? (caEmpaquetada() ?? undefined) : undefined);
const caOrigen = caVariable
  ? "variable"
  : caResuelta
    ? "empaquetada"
    : "ausente";

if (databaseSsl && !caResuelta) {
  throw new Error(
    parsed.data.NODE_ENV === "production"
      ? "DATABASE_SSL_CA es obligatorio en producción"
      : "DATABASE_SSL_CA es obligatorio cuando DATABASE_SSL=true",
  );
}

if (parsed.data.NODE_ENV === "production" && parsed.data.CORS_ORIGIN.includes("*")) {
  throw new Error("CORS_ORIGIN no admite '*' en producción");
}

export const env = {
  ...parsed.data,
  DATABASE_SSL: databaseSsl,
  DATABASE_SSL_CA: caResuelta,
  DATABASE_SSL_CA_ORIGEN: caOrigen,
};
