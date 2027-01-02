# Arquitectura técnica

La referencia autocontenida para iniciar otros proyectos está en
[ARQUITECTURA_BASE_WEB.md](../ARQUITECTURA_BASE_WEB.md). Este documento resume su aplicación local.

## Decisión

Monolito modular: una SPA React compilada por Vite y una API Hono en un Worker.
Cloudflare Static Assets entrega `dist/`; `/api/*` se ejecuta primero en el Worker.
La interfaz se renderiza en el cliente. No hay SSR, microservicios ni CORS entre
la interfaz y su API en la topología prevista.

## Stack

TypeScript estricto, React, Vite, TanStack Router/Query, Axios, React Hook Form,
Zod, Tailwind CSS, componentes locales con el patrón shadcn/ui y Radix UI,
Hono, Better Auth, Drizzle ORM y Neon PostgreSQL por HTTP. Versiones exactas
en `package.json` y resolución reproducible mediante `pnpm-lock.yaml`.
`components.json` permite ampliar los componentes con la CLI de shadcn.

## Módulos y dependencias

Cada módulo crece en cinco áreas:

- `domain`: entidades, objetos de valor y reglas puras.
- `application`: casos de uso, entradas, salidas e interfaces (`ports`).
- `contracts`: esquemas Zod y tipos de transporte compartidos por cliente y servidor.
- `backend`: Hono, adaptadores, persistencia Drizzle, mappers y composición.
- `frontend`: páginas, componentes, formularios, hooks y funciones de API.

`domain` depende solo de dominio. `application` depende de aplicación/dominio.
Los contratos no importan infraestructura ni modelos de dominio. Los adaptadores
implementan los puertos; la composición inyecta implementaciones concretas.
El frontend solo consume contratos y código de frontend. Las pruebas de arquitectura
comprueban estos límites. No se crean carpetas sin implementación real.

`app/backend` ensambla el Worker. `app/frontend` ensambla router, proveedores y caché.
`shared` contiene piezas transversales y conserva las mismas fronteras.

## Transporte y errores

Éxito: `{ success: true, data }`.
Error de negocio: `{ success: false, error: { code, message, details? } }`.
Las capas puras no conocen códigos HTTP. La frontera Hono traduce errores:
validación/dominio 400, sesión 401, permisos 403, ausencia 404, conflicto 409,
configuración faltante 503 e incidentes imprevistos 500 sin detalles internos.
Axios normaliza exactamente este contrato. Better Auth conserva su protocolo nativo
porque su cliente oficial gestiona login, logout y sesiones.

Campos opcionales: vacío se normaliza a `undefined`; `null` solo representa borrado
si el contrato de una operación lo permite expresamente. Los contratos futuros deben
componer validadores específicos de correo/fecha, además de normalizar.

## Identidad

Better Auth está encapsulado en `identity`. `BetterAuthProvider` convierte la sesión
al modelo propio `AuthenticatedUser`. `requireAuth` obtiene la sesión y `requireRole`
evalúa roles propios (`admin`, `member`). La configuración del servidor prohíbe que
el registro asigne roles y deshabilita el registro público. El aprovisionamiento
inicial es un comando local separado, sin ruta accesible desde el Worker.

El layout protegido comprueba sesión; la API decide permisos. Al entrar, salir o
cambiar de usuario se limpia TanStack Query. Las consultas privadas incluyen el
identificador del usuario. Los endpoints de identidad responden con `Cache-Control: no-store`.
Las redirecciones de login se restringen a rutas internas.

## Datos y auditoría

Cada módulo es dueño de su esquema en `backend/persistence`. El esquema global
se compone en `shared/backend/database/schema.ts`. Drizzle usa Neon HTTP.
El cliente se crea por solicitud que necesita identidad, no para salud ni archivos estáticos.

Los listados futuros deben filtrar y paginar en SQL. El contrato admite entre 1 y
100 elementos por página. Las restricciones de unicidad e integridad también deben
existir en PostgreSQL; comprobar primero y escribir después no garantiza concurrencia.

No se implementa todavía un repositorio de auditoría. Cuando una operación de
negocio exija auditoría, ambos cambios deberán persistirse de forma atómica.
Con Neon HTTP, emplear un lote transaccional soportado por el driver cuando todas
las escrituras puedan prepararse juntas. Si una operación necesita lecturas y
decisiones dentro de una transacción interactiva, habrá que aprobar una decisión
de arquitectura sobre el transporte antes de implementarla; no usar callbacks de
transacción interactiva sobre Neon HTTP. No capturar errores de auditoría y continuar.

## Módulo de himnos

Las tablas `hymns` y `categories` pertenecen al módulo `hymns`. La entidad valida
el contenido; cinco casos de uso cubren crear, editar parcialmente, eliminar,
obtener por ID y listar. Los repositorios se inyectan mediante puertos de aplicación.
La composición `createHymnUseCases(db)` conecta las implementaciones Drizzle y
asigna UUID mediante una función inyectada. Las rutas `/api/v1/hymns` consumen estos
casos de uso mediante servicios inyectados. GET es público; POST, PATCH y DELETE
requieren sesión y rol admin antes de validar entradas. Los contratos HTTP usan Zod,
rechazan campos desconocidos y mantienen la letra sin normalizar sus espacios.
Ver el [contrato HTTP](hymns-api.md).

Los GET públicos tienen caché de Cloudflare durante 60 segundos y ETag/304. El cliente
revalida mediante `max-age=0`; los accesos con cookies o autorización omiten la caché.
Una revisión por centro de datos invalida todas las variantes tras escrituras exitosas.
No hay purga global: fuera de ese centro, o ante fallos, rige la caducidad de 60 segundos.
La caché es infraestructura HTTP y no altera dominio, casos de uso ni el esquema SQL.

El listado filtra y pagina en PostgreSQL; devuelve un total antes de paginar.
La eliminación es física. El número original admite null; la página conserva
la página inicial del documento. La auditoría de estas escrituras no está implementada.
Ver el [modelo y los casos de uso](../src/modules/hymns/README.md).

## Pruebas y herramientas

Unitarios junto al código; integración en `tests/integration`; utilidades en `tests/support`.
Vitest usa Node y los componentes activan jsdom por archivo. Los tests HTTP utilizan
sesiones simuladas, no Neon. No sustituyen una prueba real de login con una base configurada.

Biome se ocupa del código propio. `routeTree.gen.ts`, `auth.schema.ts`, migraciones,
tipos Wrangler y componentes base de UI se regeneran o personalizan deliberadamente.
El precommit usa lint-staged y conserva el staging parcial. El prepush verifica tipos y tests.
CI incluye Biome, pruebas, tipos, compilación SPA y empaquetado del Worker.

## Fuentes de integración

- [Hono y Better Auth](https://better-auth.com/docs/integrations/hono)
- [Adaptador Drizzle](https://better-auth.com/docs/adapters/drizzle)
- [Drizzle y Neon](https://orm.drizzle.team/docs/connect-neon)

El código queda fijado a las versiones instaladas; la documentación externa puede evolucionar.

## CRUD de categorías

`createCategoryUseCases(db)` compone crear, renombrar, eliminar, consultar y listar
categorías dentro del módulo de himnos. Los repositorios garantizan la traducción
de unicidad y FK a conflictos de aplicación. Las rutas públicas de lectura y las
escrituras para admin usan contratos estrictos y caché GET de 60 segundos.
El middleware de caché es compartido; las revisiones de categorías e himnos son
independientes. Ver [API de categorías](categories-api.md).

## Interfaz de administración

Rutas anidadas bajo `_authenticated/admin` separan la comprobación de sesión del
guard de administrador, que consulta el usuario actual en el servidor. El layout
reactivo comprueba también el ID de sesión y revalida el rol. Los componentes de
`hymns/frontend` consumen contratos mediante Axios y hooks TanStack Query por usuario.
Formularios con React Hook Form/Zod convierten entradas de UI a DTO sin modificar
el formato de la letra. Radix Dialog gestiona los editores y confirmaciones.
Ver [interfaz de administración](admin-ui.md).

## Catálogo y lector públicos

Las rutas `/himnario` y `/himnario/:hymnId` no usan guards de sesión. El módulo
`hymns/frontend` separa cliente HTTP y hooks públicos de los administrativos;
conserva filtros en la URL y usa consultas públicas con frescura de 60 s. La API
añade filtros explícitos de título/número y un caso de uso para listar etiquetas
únicas, buscadas y paginadas en SQL mediante un puerto propio. Las categorías
conservan sus endpoints. No se calcula el catálogo de filtros descargando letras.
Ver [himnario público](public-hymnal.md).

## Producción

Wrangler define un entorno production con el Worker himnario-montesanto, el Custom
Domain montesanto.cl y BETTER_AUTH_URL=https://montesanto.cl. La SPA y la API
comparten origen. Local usa otro nombre de Worker y origen localhost. DATABASE_URL
y BETTER_AUTH_SECRET permanecen como secretos; el secreto de producción es distinto
del local y estable entre despliegues. Se sube con código y assets mediante
--secrets-file. Las migraciones del workflow manual requieren selección explícita.
Ver [producción](production.md).
