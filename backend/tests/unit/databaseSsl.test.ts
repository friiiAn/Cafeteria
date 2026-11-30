import { describe, expect, it } from "vitest";
import { databaseSslOptions } from "../../src/config/databaseSsl.js";

describe("config/databaseSsl", () => {
  it("devuelve undefined cuando SSL está desactivado", () => {
    const opciones = databaseSslOptions({
      enabled: false,
      ca: "-----BEGIN CERTIFICATE-----",
      rejectUnauthorized: false,
    });

    expect(opciones).toBeUndefined();
  });

  it("normaliza la CA y mantiene verificación estricta cuando SSL está activado", () => {
    const opciones = databaseSslOptions({
      enabled: true,
      ca: "linea1\\nlinea2",
      rejectUnauthorized: true,
    });

    expect(opciones).toEqual({
      ca: "linea1\nlinea2",
      rejectUnauthorized: true,
      verifyIdentity: true,
    });
  });

  it("rejectUnauthorized por defecto es true", () => {
    expect(databaseSslOptions({ enabled: true })).toEqual({
      rejectUnauthorized: true,
      verifyIdentity: true,
    });
  });
});
