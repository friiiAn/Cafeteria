# Despliegue gratuito: Vercel + Render + MySQL HeatWave + OCI NLB

Este documento describe la preparación del repositorio y los pasos manuales necesarios para desplegar la aplicación sin cambiar MySQL, `mysql2`, migraciones, triggers, transacciones ni lógica de negocio.

El repositorio **no crea recursos externos**. Todos los valores marcados con `<...>` deben obtenerse o decidirse en la consola correspondiente y configurarse como secretos; no se inventan valores por defecto.

## Arquitectura

- **Frontend:** Vercel, carpeta `frontend`.
- **Backend:** Render Web Service, carpeta `backend`, plan Free.
- **Base de datos:** Oracle MySQL HeatWave Always Free DB System, endpoint privado, puerto TCP `3306`.
- **Conectividad:** OCI Network Load Balancer público, listener TCP `3306`, con el endpoint privado del DB System como backend.

## Referencias oficiales

- MySQL HeatWave + Network Load Balancer: <https://docs.oracle.com/en-us/iaas/mysql-database/doc/network-load-balancer.html>
- Opciones de conexión y certificado del DB System: <https://docs.oracle.com/en-us/iaas/mysql-database/doc/advanced-options.html>
- Actualización del certificado de seguridad: <https://docs.oracle.com/en-us/iaas/mysql-database/doc/updating-security-certificate.html>
- Ver el certificado del DB System: <https://docs.oracle.com/en-us/iaas/mysql-database/doc/troubleshooting-networking.html>
- Creación de un Network Load Balancer: <https://docs.oracle.com/en-us/iaas/Content/NetworkLoadBalancer/NetworkLoadBalancers/create-network-load-balancer.htm>
- Introducción al Network Load Balancer: <https://docs.oracle.com/en-us/iaas/Content/NetworkLoadBalancer/introducton.htm>
- Recursos Always Free: <https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm>
- Precio de Flexible Network Load Balancer: <https://www.oracle.com/cloud/price-list>
- Rangos IP de salida de Render: <https://render.com/docs/outbound-ip-addresses>
- Opciones SSL de `mysql2`: <https://sidorares.github.io/node-mysql2/docs/documentation/ssl>

## Costos y límites: no asumir “gratis” sin verificar

La documentación oficial de Oracle indica que:

- Los recursos Always Free aplican en la **home region** y mientras dure la cuenta.
- Hay **un DB System MySQL HeatWave Always Free** por tenancy: sistema standalone, clúster HeatWave de un nodo, 50 GB para datos/logs y 50 GB adicionales de backup.
- Hay **un Network Load Balancer Always Free** por tenancy, con 50 listeners y 50 backend sets.
- Hay **cinco CA y 150 certificados** incluidos en Always Free.
- Las tenancies Free Tier no pagadas pueden tener hasta dos VCN.
- El price list de Oracle marca Flexible Network Load Balancer como “Free”, sin cargo por hora ni por byte procesado; la página comercial también indica “no additional fee”, pero advierte que el servicio puede requerir cuenta pagada. Antes de crear nada, verifica en **Governance & Administration → Limits, Quotas and Usage** que tu tenancy tiene el recurso Always Free disponible.

Pueden generar cargo:

- DB Systems con shape, HA, réplicas, almacenamiento o backups fuera de Always Free.
- Más de un NLB o recursos de red fuera de los límites de la tenancy.
- IPs reservadas que queden sin usar o fuera de la cuota aplicable.
- Certificados o CA fuera de la cuota Always Free.
- Salida de datos o servicios de Render/Vercel fuera de sus planes gratuitos.
- Uso de opciones pagas de Render, como IPs de salida dedicadas.

Usa etiquetas y presupuestos en OCI, y revisa la consola antes y después de crear recursos.

## Configuración manual en OCI

### 1. DB System MySQL HeatWave

Crear el DB System en la **home region**, con shape Always Free y endpoint privado. En **Advanced options → Connections**:

- *Database port:* `3306`.
- *Hostname / IP privada:* decidirlos manualmente; no copiar valores de ejemplo.
- *Security certificate:* usar **User defined** si se requiere validación estricta de identidad. El certificado *Service defined* de Oracle es self-signed y Oracle advierte que no hay una CA confiable; no es adecuado para `VERIFY_IDENTITY`.

Si el DB System ya existe, el certificado puede cambiarse desde **Connections → Security certificate → Edit**. Oracle advierte que actualizarlo reinicia el DB System.

### 2. DNS, SAN, CA e identidad TLS

El NLB es passthrough de capa 4: no termina TLS. El certificado presentado por MySQL debe ser válido para el host al que se conecta Render.

Requisitos:

1. Reservar la IP pública del NLB o crear un alias DNS estable apuntando a esa IP. No usar una IP efímera si el certificado depende de ella.
2. Crear/importar un certificado en OCI Certificates con:
   - SAN DNS igual al hostname exacto usado en `DATABASE_URL`, o
   - SAN IP igual a la IP pública reservada si `DATABASE_URL` usa la IP.
   - El `CN` por sí solo no basta para la validación moderna de identidad.
3. Asignar ese certificado al DB System como *User defined security certificate*.
4. Obtener el PEM de la CA emisora, o la cadena completa si hace falta, y guardarlo en Render como `DATABASE_SSL_CA`. En una variable de entorno de una sola línea, los saltos se escriben como `\n`; la aplicación los normaliza antes de pasárselos a `mysql2`.
5. La aplicación usa `rejectUnauthorized: true` y `verifyIdentity: true`. No se admite `DATABASE_SSL_REJECT_UNAUTHORIZED=false`: la validación falla en arranque.
6. El host de `DATABASE_URL` debe coincidir con el SAN. Si conectas por IP, el certificado debe tener IP SAN; si conectas por DNS, debe tener DNS SAN.

Verificación manual desde una máquina con acceso:

```bash
openssl s_client -starttls mysql -connect <NLB_HOST>:3306 \
  -CAfile <CA_PEM_FILE> -verify_hostname <NLB_DNS_HOST>
```

Si conectas por IP:

```bash
openssl s_client -starttls mysql -connect <NLB_IP>:3306 \
  -CAfile <CA_PEM_FILE> -verify_ip <NLB_IP>
```

La salida debe indicar `Verify return code: 0 (ok)`. También puedes conectarte con el cliente MySQL usando `--ssl-mode=VERIFY_IDENTITY --ssl-ca=<CA_PEM_FILE> -h <NLB_HOST> -P 3306` y comprobar:

```sql
SHOW STATUS LIKE 'Ssl_cipher';
```

### 3. Network Load Balancer

Configuración requerida, siguiendo la documentación oficial de MySQL HeatWave para NLB:

- NLB público en una subnet pública.
- IP pública reservada, para que DNS y SAN sigan siendo estables.
- Listener: protocolo **TCP**, puerto de ingress **3306**.
- Backend set: apuntar al **endpoint privado del DB System** en puerto **3306**.
- Reglas de seguridad/NSG: permitir TCP `3306` desde los rangos de salida de Render hacia el NLB y desde el NLB hacia el endpoint privado del DB System.
- Usar un solo DB System como backend para evitar inconsistencias, tal como recomienda Oracle.
- No exponer el DB System directamente a internet.

## Configuración en Render

Crear un Web Service desde este repositorio:

- Root directory: `backend`.
- Runtime: Node.
- Build command: `npm ci && npm run build`.
- Start command: `npm start`.
- Health check path: `/api/health`.
- Plan: Free.

Variables de entorno:

| Variable | Origen | Notas |
|---|---|---|
| `NODE_ENV` | Valor fijo | `production` |
| `DATABASE_URL` | Secreto | `mysql://<USUARIO>:<PASSWORD_CODIFICADO>@<NLB_HOST>:3306/<BD>` |
| `DATABASE_SSL_CA` | Secreto | PEM de la CA con `\n` escapados |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | Valor fijo | `true`; `false` hace fallar el arranque |
| `JWT_SECRET` | Secreto | No commitear |
| `CORS_ORIGIN` | Secreto o valor | Dominio real de Vercel; se permiten varios separados por coma |
| `PAYMENT_PROVIDER`, `MAIL_PROVIDER` | Según entorno | No usar proveedores reales sin credenciales |

El endpoint `/api/health` ejecuta `SELECT 1` y devuelve `503` si la base no está disponible.

### Rangos de salida compartidos de Render

Render publica rangos CIDR de salida por región y documenta que son **compartidos por todos los servicios de Render en esa región**. Permitir esos rangos en OCI es necesario para la conectividad, pero **no garantiza acceso exclusivo**:

- Otros servicios de Render pueden salir desde el mismo rango.
- Un rango permitido no identifica a tu aplicación.
- La autenticación real la constituyen el usuario MySQL, la contraseña, TLS con validación de CA/identidad y las reglas de CORS.
- Si se necesitara IP de salida dedicada, sería una opción de Render probablemente de pago y queda fuera de este despliegue gratuito.
- Consultar siempre la documentación vigente: <https://render.com/docs/outbound-ip-addresses>.

Render Free puede dormir el servicio tras inactividad: el primer request puede tardar y el worker de notificaciones no corre de forma continua mientras la instancia está dormida.

## Configuración en Vercel

Importar el repositorio con:

- Root directory: `frontend`.
- Framework: Vite.
- Build command: `npm run build`.
- Output directory: `dist`.

Variable de entorno:

- `VITE_API_URL=https://<SERVICIO_RENDER>/api`

`frontend/vercel.json` reescribe las rutas SPA a `/index.html`. La aplicación ya no usa `http://localhost:3000/api` como fallback en producción; si falta `VITE_API_URL`, la petición falla con un mensaje explícito.

## Base de datos y migraciones

La conexión para migraciones debe ir por el NLB y usar TLS con verificación de identidad. No reutilices credenciales de ejemplo. Crea un usuario con privilegios mínimos y ejecuta los scripts en orden `001` → `002` → `003` → `004`. Los detalles están en `docs/ejecutar-migraciones.md`.

No migrar a otro motor ni reemplazar `mysql2`: las migraciones y triggers dependen de MySQL 8.0.16+.

## Verificación final

1. `GET https://<SERVICIO_RENDER>/api/health` → `{ "status": "ok", "database": "ok" }`.
2. `openssl s_client` con `-verify_hostname` o `-verify_ip` → `Verify return code: 0 (ok)`.
3. `SHOW STATUS LIKE 'Ssl_cipher'` → valor de cipher no vacío.
4. Login y flujo de pedido desde el dominio de Vercel sin errores CORS.
5. Revisar en OCI que DB System, NLB, IP reservada y certificados estén dentro de Always Free.

## Valores manuales pendientes

- `<NLB_IP>` / `<NLB_DNS_HOST>` y su registro DNS.
- Certificado y CA emitidos/importados en OCI Certificates.
- Usuario, contraseña y base de datos MySQL.
- Dominio del servicio Render y dominio de Vercel.
- Secretos de Render y Vercel.
- Comprobación de cuotas/costos en la consola de OCI.
