# Despliegue: Render + TiDB Cloud Serverless

## Arquitectura

- **Backend**: Render Web Service, `backend/`, Node.
- **Frontend**: Render Static Site, `frontend/`, Vite build a `dist`.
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

4. Descargar el **CA bundle** de TiDB Cloud (Connect → CA). Lo usarás en `DATABASE_SSL_CA`.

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
$env:CORS_ORIGIN='https://<FRONTEND_ONRENDER>.onrender.com'
$env:SEED_ADMIN_EMAIL='<EMAIL>'; $env:SEED_ADMIN_PASSWORD='<PASS>'
$env:SEED_CAJERO_EMAIL='<EMAIL>'; $env:SEED_CAJERO_PASSWORD='<PASS>'
$env:SEED_COCINERO_EMAIL='<EMAIL>'; $env:SEED_COCINERO_PASSWORD='<PASS>'
npm --prefix "C:\Users\frida\cafeteria\backend" run seed
```

Limpia las variables al terminar. El seed omite cuentas que ya existan.

## 4. Render

`render.yaml` ya define backend y frontend.

### Backend

- Root: `backend`
- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Health: `/api/health`

Vars:

| Var | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `mysql://<APP_USER>:<PASS_URLENCODED>@<TIDB_HOST>:4000/cafe_itsh` |
| `DATABASE_SSL` | `true` |
| `DATABASE_SSL_CA` | PEM de TiDB en una línea con `\n` |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | `true` |
| `JWT_SECRET` | secreto largo |
| `CORS_ORIGIN` | `https://<frontend>.onrender.com` |
| `PAYMENT_PROVIDER` | `mock` |
| `MAIL_PROVIDER` | `console` |

### Frontend

- Root: `frontend`
- Build: `npm ci && npm run build`
- Publish: `dist`
- Rewrite SPA: `/* -> /index.html`

Var: `VITE_API_URL=https://<backend>.onrender.com/api` (antes del build).

## 5. Validación

- `GET https://<backend>/api/health` => `{"status":"ok","database":"ok"}`.
- Login admin/cajero/cocinero.
- Crear pedido, cobrar, avanzar en cocina.
- Confirmar que el usuario app solo tiene DML.
- Rotar la contraseña expuesta en chat y eliminar usuarios no usados.

## Notas TiDB

- Triggers no soportados: no se usan; `actualizado_en` se actualiza por `ON UPDATE CURRENT_TIMESTAMP`.
- CHECK constraints: validar `tidb_enable_check_constraint` en tu clúster.
- Render Free duerme; workers/notificaciones no corren continuo.