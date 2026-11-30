# Despliegue: Render + TiDB Cloud Serverless

## Arquitectura

- **Servicio único**: Render Web Service que compila `frontend/` (Vite) y `backend/` (Express); Express sirve la API en `/api` y el build estático del frontend con fallback SPA en el mismo origen (sin CORS).
- **Base de datos**: TiDB Cloud Serverless (MySQL-compatible), TLS requerido.

## 1. TiDB Cloud

1. Crear clúster **Serverless** y base `cafe_itsh` con `utf8mb4`.
2. Habilitar CHECK constraints si tu plan/rol lo permite:

```sql
SET GLOBAL tidb_enable_check_constraint = ON;
```

Si Serverless no permite `SET GLOBAL`, valida antes de migrar; las variantes TiDB incluyen CHECKs y `003` usa `DROP CONSTRAINT`.

3. Crear usuario de migración (DDL) y usuario de app (DML mínimo):

```sql
CREATE USER '<PREFIX>.cafeteria_migrator'@'%' IDENTIFIED BY '<PASSWORD_MIGRATOR>';
GRANT ALL PRIVILEGES ON cafe_itsh.* TO '<PREFIX>.cafeteria_migrator'@'%';

CREATE USER '<PREFIX>.cafeteria_app'@'%' IDENTIFIED BY '<PASSWORD_APP>';
GRANT SELECT, INSERT, UPDATE, DELETE ON cafe_itsh.* TO '<PREFIX>.cafeteria_app'@'%';
```

4. La CA ya está empaquetada en el repo: `backend/certs/tidb-ca.pem` (ISRG Root X1). `DATABASE_SSL_CA` es opcional; si defines la variable, tiene prioridad sobre la empaquetada.

## 2. Migraciones (desde tu PC)

Las migraciones MySQL originales están en `migrations/`. Para TiDB usa las variantes en `migrations/tidb/`:

- `001_crear_esquema_tidb.sql`: sin triggers (TiDB no soporta triggers); `actualizado_en` usa `ON UPDATE CURRENT_TIMESTAMP`.
- `003_pago_metodo_tarjeta.sql`: usa `DROP CONSTRAINT` (sintaxis TiDB).

Ejecutar:

```powershell
$seguro = Read-Host -Prompt 'DATABASE_MIGRATIONS_URL' -AsSecureString
$env:DATABASE_MIGRATIONS_URL = [System.Net.NetworkCredential]::new('', $seguro).Password
$env:DATABASE_SSL = 'true'
$env:DATABASE_SSL_CA = (Get-Content -Raw -Path '<RUTA_CA_PEM>').Replace("`r`n","\n").Replace("`n","\n")
$env:MIGRATION_DIALECT = 'tidb'
npm --prefix "C:\Users\frida\cafeteria\backend" run migrate
Remove-Item Env:DATABASE_MIGRATIONS_URL,Env:DATABASE_SSL,Env:DATABASE_SSL_CA,Env:MIGRATION_DIALECT -ErrorAction SilentlyContinue
```

`DATABASE_MIGRATIONS_URL` debe usar el usuario migrador, puerto `4000` y password URL-encoded. Ejemplo:

```text
mysql://<PREFIX>.cafeteria_migrator:<PASSWORD_URL_ENCODED>@<HOST>.tidbcloud.com:4000/cafe_itsh
```

Verificar:

```sql
SHOW TABLES;
SELECT COUNT(*) FROM rol;
SELECT COUNT(*) FROM estado_pedido;
```

## 3. Seed inicial

```powershell
$env:DATABASE_URL='mysql://<PREFIX>.cafeteria_app:<PASSWORD_URL_ENCODED>@<HOST>.tidbcloud.com:4000/cafe_itsh'
$env:DATABASE_SSL='true'
$env:DATABASE_SSL_CA=(Get-Content -Raw -Path '<RUTA_CA_PEM>').Replace("`r`n","\n").Replace("`n","\n")
$env:JWT_SECRET='<SECRETO_LARGO>'
$env:SEED_ADMIN_EMAIL='<EMAIL>'; $env:SEED_ADMIN_PASSWORD='<PASS>'
$env:SEED_CAJERO_EMAIL='<EMAIL>'; $env:SEED_CAJERO_PASSWORD='<PASS>'
$env:SEED_COCINERO_EMAIL='<EMAIL>'; $env:SEED_COCINERO_PASSWORD='<PASS>'
npm --prefix "C:\Users\frida\cafeteria\backend" run seed
```

Limpia las variables al terminar. El seed omite cuentas que ya existan.

## 4. Render

`render.yaml` define **un solo servicio** (backend + frontend en el mismo origen).

### Servicio

- Repo: `friiiAn/Cafeteria`, rama `deployment-preparation`.
- Root Directory: **vacío** (raíz del repo).
- Build: `npm --prefix frontend ci --include=dev && npm --prefix frontend run build && npm --prefix backend ci --include=dev && npm --prefix backend run build`
- Start: `npm --prefix backend start`
- Health: `/api/health`
- Plan: Free.

Vars:

| Var | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `mysql://<APP_USER>:<PASS_URLENCODED>@<TIDB_HOST>:4000/cafe_itsh` |
| `DATABASE_SSL` | `true` |
| `DATABASE_SSL_CA` | Opcional: por defecto se usa `backend/certs/tidb-ca.pem`; si defines la variable, pega el PEM completo (una línea con `\n` o multilínea) y tiene prioridad |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | `true` |
| `JWT_SECRET` | secreto largo |
| `VITE_API_URL` | `/api` (mismo origen) |
| `PAYMENT_PROVIDER` | `mock` |
| `MAIL_PROVIDER` | `console` |

`CORS_ORIGIN` no se necesita: frontend y API comparten dominio.

El build de frontend debe ocurrir **antes** del build de backend (`VITE_API_URL` se inyecta en tiempo de build y Express sirve `frontend/dist`).

## 5. Validación

- `GET https://<SERVICIO>.onrender.com/api/health` => `{"status":"ok","database":"ok"}`.
- `GET https://<SERVICIO>.onrender.com/` => HTML del frontend (SPA).
- Login admin/cajero/cocinero desde el mismo dominio.
- Crear pedido, cobrar, avanzar en cocina.
- Confirmar que el usuario app solo tiene DML.
- Rotar la contraseña expuesta en chat y eliminar usuarios no usados.

## Notas TiDB

- Triggers no soportados: no se usan; `actualizado_en` se actualiza por `ON UPDATE CURRENT_TIMESTAMP`.
- CHECK constraints: validar `tidb_enable_check_constraint` en tu clúster.
- Render Free duerme; workers/notificaciones no corren continuo.