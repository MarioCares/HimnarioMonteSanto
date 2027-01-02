# Himnario MonteSanto

Esqueleto técnico del himnario web: React SPA y API Hono desplegables juntas en
Cloudflare Workers, con Better Auth y Neon PostgreSQL mediante Drizzle.

## Desarrollo

Requisitos: Node.js 24.16 y pnpm 11.23 (`corepack enable`).

```powershell
pnpm install --frozen-lockfile
Copy-Item .env.example .env
Copy-Item .dev.vars.example .dev.vars
```

Completar ambos archivos con la URL de una base Neon y el mismo secreto aleatorio.
Los ejemplos son inválidos intencionalmente; nunca se usan como credenciales predeterminadas.

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
pnpm db:migrate
pnpm dev
```

Abrir <http://localhost:5173>. Vite atiende la interfaz y envía `/api` a Wrangler
en `127.0.0.1:8787`. El endpoint de salud funciona sin configurar credenciales.
`/login` y `/cuenta` requieren configurar y migrar la base para usar sesiones reales.

## Primer usuario

El registro público está deshabilitado. El comando local usa `.env`, no publica
un endpoint de registro, no inicia sesiones y no recibe contraseñas como argumentos.

```powershell
$env:BOOTSTRAP_USER_EMAIL = Read-Host 'Correo'
$env:BOOTSTRAP_USER_NAME = Read-Host 'Nombre'
$env:BOOTSTRAP_USER_ROLE = 'admin'
$env:BOOTSTRAP_USER_PASSWORD = Read-Host 'Contraseña (mínimo 12 caracteres)' -MaskInput
try { pnpm user:create } finally { Remove-Item Env:BOOTSTRAP_USER_PASSWORD -ErrorAction SilentlyContinue }
```

Usar PowerShell 7 para `-MaskInput`. El rol por defecto es `member`.
Si falla la asignación de rol después del alta, puede existir un usuario `member`;
revisar su registro antes de reintentar. Este comando está destinado al aprovisionamiento inicial.

## Comandos

| Comando              | Función                                                 |
| -------------------- | ------------------------------------------------------- |
| `pnpm dev`           | Vite y Wrangler locales                                 |
| `pnpm check`         | Biome, tipos y pruebas                                  |
| `pnpm build`         | Generar rutas, comprobar tipos y compilar SPA           |
| `pnpm worker:check`  | Empaquetar Worker sin desplegar                         |
| `pnpm auth:generate` | Regenerar esquema de Better Auth sin acceder a una base |
| `pnpm db:generate`   | Generar migraciones desde el esquema                    |
| `pnpm db:migrate`    | Aplicar migraciones a `DATABASE_URL`                    |
| `pnpm cf:types`      | Regenerar tipos de Cloudflare                           |
| `pnpm user:create`   | Crear un usuario con las variables de aprovisionamiento |

## Estado inicial

- Inicio público, login y cuenta protegida con cierre de sesión.
- API de salud, usuario actual y comprobación de rol administrador.
- Contratos de errores, normalización de campos opcionales y paginación acotada.
- Caché remota aislada por sesión; autenticación y llamadas de negocio separadas.
- Esquema y migración iniciales de identidad.
- Pruebas unitarias, de componentes, de composición HTTP y de límites de arquitectura.
- CI y workflow manual de despliegue para montesanto.cl; ver el estado en la guía de producción.

El módulo de himnos define las tablas de himnos y categorías mediante una migración.
La capa de aplicación permite crear, editar parcialmente, eliminar, obtener por ID y
listar himnos con paginación y filtros. La [API HTTP de himnos](docs/hymns-api.md)
ofrece lecturas públicas con caché HTTP de 60 segundos y escrituras protegidas para administradores.
La administración de himnos y categorías está en `/admin/himnos` y `/admin/categorias`,
con acceso para administradores desde Mi cuenta. El catálogo público está en `/himnario`, con búsqueda por número o título, filtros
por categoría/etiquetas y lector de letras sin iniciar sesión. Ver [guía pública](docs/public-hymnal.md).
Ver el [modelo de persistencia](src/modules/hymns/README.md).
No hay usuarios de muestra, credenciales compartidas ni datos precargados.

La [base técnica y arquitectura reutilizable](ARQUITECTURA_BASE_WEB.md) reúne las decisiones,
las correcciones y el proceso para iniciar otros proyectos sin analizar otro repositorio.

Ver también [arquitectura del proyecto](docs/architecture.md) y [operación](docs/development.md).

CRUD de categorías disponible: [contrato HTTP y caché](docs/categories-api.md).

## Producción

Publicado en **https://montesanto.cl**. Despliegue y login verificados; comandos para próximas publicaciones:

```powershell
pnpm production:secrets:prepare
pnpm worker:production:check
pnpm deploy:production
```

El despliegue requiere autenticación de Cloudflare y acceso a la zona del dominio.
Secretos, workflow y comprobaciones: [guía de producción](docs/production.md).
