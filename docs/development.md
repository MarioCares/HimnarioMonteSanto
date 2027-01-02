# Desarrollo y operación

## Entorno

`.dev.vars` configura Wrangler; `.env` configura Drizzle y scripts locales. Sus
valores deben coincidir. Ningún secreto lleva prefijo `VITE_`. La URL de Better Auth
en desarrollo es `http://localhost:5173`; acceder a la interfaz con ese mismo host.
Los ejemplos se versionan; los archivos con credenciales están ignorados por Git.

## Endpoints iniciales

| Ruta                                | Requisito                   | Resultado                   |
| ----------------------------------- | --------------------------- | --------------------------- |
| `GET /api/v1/health`                | Ninguno                     | Liveness, no comprueba Neon |
| `/api/v1/auth/*`                    | Entorno y base configurados | Protocolo Better Auth       |
| `GET /api/v1/identity/me`           | Sesión                      | Usuario de la aplicación    |
| `GET /api/v1/identity/admin/status` | Sesión admin                | Verifica autorización       |

Una respuesta de salud correcta no implica que las migraciones estén aplicadas.
Sin credenciales, la portada y el health funcionan; los servicios que necesitan
persistencia responden 503 con un mensaje de configuración.

## API de himnos

La [API HTTP](hymns-api.md) expone GET del listado y GET por ID de forma pública.
POST, PATCH y DELETE requieren sesión de administrador. El cuerpo de POST/PATCH
debe ser JSON. Las pruebas HTTP usan casos de uso reales y repositorios en memoria.

## Esquema y migraciones

1. Cambiar configuración de identidad si corresponde.
2. Ejecutar `pnpm auth:generate` al cambiar campos de Better Auth.
3. Ejecutar `pnpm db:generate`.
4. Revisar el SQL generado.
5. Aplicar `pnpm db:migrate` solo contra la base elegida.

La generación no necesita base ni secreto reales. Aplicar migraciones sí altera la
base indicada por `DATABASE_URL`. El esquema inicial solo contiene identidad.
No borrar migraciones ya aplicadas. Los cambios deben ser compatibles con el Worker
que sigue ejecutándose durante el despliegue (expandir, migrar y después retirar).

## Despliegue

Producción se configura con `--env production` para **https://montesanto.cl**.
Ver la [guía de producción](production.md) para autenticación de Cloudflare,
secretos, dominio, comandos locales y workflow manual de GitHub.

BETTER_AUTH_URL es una variable pública del entorno; DATABASE_URL y
BETTER_AUTH_SECRET son secretos de runtime. `pnpm production:secrets:prepare`
prepara un archivo local ignorado y `pnpm deploy:production` valida, compila y
despliega con ese archivo. No se ejecutan migraciones en este comando.

El workflow `Desplegar` admite main y el environment production; sus migraciones
son optativas y están desactivadas por defecto. Dry-run no publica cambios ni
comprueba credenciales remotas. La publicación requiere una sesión de Cloudflare
vigente y acceso a la zona del dominio.

## Verificación real de autenticación

Con una base de desarrollo configurada: migrar, crear usuario, iniciar Vite y
Wrangler, comprobar login, `/cuenta`, logout, rechazo 401 y acceso admin/member.
En este proyecto se verificaron manualmente la conexión con Neon, la migración inicial,
el alta del administrador, login, persistencia al recargar, acceso admin y logout.
El aprovisionamiento no abre sesiones automáticamente; se comprobó la revocación de las
sesiones de la prueba.

Los tests automatizados no usan credenciales ni bases remotas. No incluyen aún
una suite E2E de navegador ni pruebas de persistencia contra Neon.

CRUD de categorías disponible: [contrato HTTP y caché](categories-api.md).

## Administración

Con `pnpm dev`, iniciar sesión y abrir Mi cuenta → Administrar himnario.
Las rutas son `/admin/himnos` y `/admin/categorias`. La cuenta debe tener rol admin;
un miembro no puede abrir el layout ni ejecutar escrituras en la API.
Ver [operación de la interfaz](admin-ui.md).

## Login: Invalid origin / 403 FORBIDDEN

`BETTER_AUTH_URL` en `.env` y `.dev.vars` usa `http://localhost:5173`.
El comando `pnpm dev:web` anuncia ese mismo origen. Abrir
`http://localhost:5173/login`; `http://127.0.0.1:5173` es otro origen para el navegador.
El puerto 8787 es del Worker y no es la dirección de acceso habitual a la interfaz.

Si Vite estaba abierto con el comando anterior, detener `pnpm dev` y volver a
ejecutarlo para aplicar el cambio. Mantener el mismo host durante login y navegación;
las cookies son propias de cada host. Si cambia el origen del proyecto, actualizar
ambos archivos de entorno y reiniciar el Worker. En producción usar el origen HTTPS
definitivo. La validación de origen permanece activa y no se añaden comodines.

## Catálogo público

Abrir `http://localhost:5173/himnario` con `pnpm dev`. No necesita sesión.
Ver [rutas, filtros y lector](public-hymnal.md). Las comprobaciones contra Neon
pueden hacerse con GET sin crear usuarios ni cambiar datos.
