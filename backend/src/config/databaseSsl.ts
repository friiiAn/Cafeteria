import type { SslOptions } from "mysql2";

interface OpcionesSsl {
  enabled: boolean;
  ca?: string;
  rejectUnauthorized?: boolean;
}

export function databaseSslOptions(opciones: OpcionesSsl): SslOptions | undefined {
  if (!opciones.enabled) {
    return undefined;
  }

  const ca = opciones.ca?.replace(/\\n/gm, "\n");

  return {
    ...(ca ? { ca } : {}),
    rejectUnauthorized: opciones.rejectUnauthorized ?? true,
    verifyIdentity: true,
  };
}
