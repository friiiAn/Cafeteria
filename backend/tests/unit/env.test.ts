import { afterEach, describe, expect, it, vi } from "vitest";

type ValoresEnv = Record<string, string | undefined>;

const baseEnv: ValoresEnv = {
  NODE_ENV: "test",
  DATABASE_URL: "mysql://usuario:clave@127.0.0.1:3306/base",
  DATABASE_SSL: undefined,
  DATABASE_SSL_CA: undefined,
  DATABASE_SSL_REJECT_UNAUTHORIZED: "true",
  JWT_SECRET: "secreto-de-prueba-largo",
  CORS_ORIGIN: "http://localhost:5173",
};

async function cargarEnv(valores: ValoresEnv = {}) {
  vi.resetModules();
  for (const [nombre, valor] of Object.entries({ ...baseEnv, ...valores })) {
    vi.stubEnv(nombre, valor);
  }
  return import("../../src/config/env.js");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("config/env", () => {
  it("activa SSL por defecto en producción", async () => {
    const modulo = await cargarEnv({
      NODE_ENV: "production",
      DATABASE_SSL_CA: "-----BEGIN CERTIFICATE-----",
    });

    expect(modulo.env.DATABASE_SSL).toBe(true);
  });

  it("desactiva SSL por defecto fuera de producción", async () => {
    const modulo = await cargarEnv();

    expect(modulo.env.DATABASE_SSL).toBe(false);
  });

  it("respeta DATABASE_SSL=false en producción sin exigir CA", async () => {
    const modulo = await cargarEnv({
      NODE_ENV: "production",
      DATABASE_SSL: "false",
    });

    expect(modulo.env.DATABASE_SSL).toBe(false);
  });

  it("usa la CA empaquetada cuando DATABASE_SSL_CA no está definida", async () => {
    const modulo = await cargarEnv({ DATABASE_SSL: "true" });

    expect(modulo.env.DATABASE_SSL).toBe(true);
    expect(modulo.env.DATABASE_SSL_CA).toContain("BEGIN CERTIFICATE");
    expect(modulo.env.DATABASE_SSL_CA_ORIGEN).toBe("empaquetada");
  });

  it("prefiere la CA de la variable de entorno sobre la empaquetada", async () => {
    const modulo = await cargarEnv({
      DATABASE_SSL: "true",
      DATABASE_SSL_CA: "-----BEGIN CERTIFICATE-----",
    });

    expect(modulo.env.DATABASE_SSL_CA).toBe("-----BEGIN CERTIFICATE-----");
    expect(modulo.env.DATABASE_SSL_CA_ORIGEN).toBe("variable");
  });

  it("trata DATABASE_SSL_CA vacío o en blanco como ausente", async () => {
    const modulo = await cargarEnv({
      DATABASE_SSL: "true",
      DATABASE_SSL_CA: "   ",
    });

    expect(modulo.env.DATABASE_SSL_CA_ORIGEN).toBe("empaquetada");
    expect(modulo.env.DATABASE_SSL_CA).toContain("BEGIN CERTIFICATE");
  });

  it("no permite desactivar rejectUnauthorized con SSL activado", async () => {
    await expect(
      cargarEnv({
        DATABASE_SSL: "true",
        DATABASE_SSL_CA: "-----BEGIN CERTIFICATE-----",
        DATABASE_SSL_REJECT_UNAUTHORIZED: "false",
      }),
    ).rejects.toThrow(
      "La verificación de certificados TLS de MySQL no puede desactivarse",
    );
  });
});
