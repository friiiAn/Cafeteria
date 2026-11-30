import { writeFileSync } from "node:fs";
import mysql from "mysql2/promise";

const u = new URL(process.env.DATABASE_MIGRATIONS_URL!);
const c = await mysql.createConnection({
  host: u.hostname,
  port: Number(u.port || 4000),
  user: decodeURIComponent(u.username),
  password: decodeURIComponent(u.password),
  database: decodeURIComponent(u.pathname.slice(1)),
  charset: "utf8mb4",
  ssl: { rejectUnauthorized: false, verifyIdentity: false },
});

const promiseConn = c as unknown as {
  connection?: { stream?: { getPeerCertificate(chain: boolean): unknown } };
  stream?: { getPeerCertificate(chain: boolean): unknown };
};
const socket = promiseConn.connection?.stream ?? promiseConn.stream;
if (!socket || typeof socket.getPeerCertificate !== "function") {
  console.error("No se encontro el socket TLS");
  process.exit(1);
}

const cert = socket.getPeerCertificate(true) as {
  issuer: unknown;
  subject?: unknown;
  issuerCertificate?: { raw: Buffer; issuerCertificate?: unknown };
  raw: Buffer;
};
let leaf: unknown = cert;
const seen = new Set<unknown>();
for (let i = 0; i < 10; i++) {
  if (!leaf || typeof leaf !== "object") break;
  if (seen.has(leaf)) break;
  seen.add(leaf);
  const next = (leaf as { issuerCertificate?: unknown }).issuerCertificate;
  if (!next || next === leaf) break;
  leaf = next;
}
const root = leaf as { raw: Buffer };
const body = root.raw.toString("base64").replace(/(.{64})/g, "$1\n").trim();
const pem = `-----BEGIN CERTIFICATE-----\n${body}\n-----END CERTIFICATE-----\n`;
writeFileSync(process.env.CA_OUT!, pem, "utf8");
console.log("CA raiz escrito en", process.env.CA_OUT, "| bytes:", pem.length);
console.log("Emisor leaf:", JSON.stringify(cert.issuer));
await c.end();
process.exit(0);
