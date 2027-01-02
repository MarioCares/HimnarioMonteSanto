# API de categorías

Las categorías pertenecen al módulo `hymns` y contienen `id` (UUID interno) y `name`.
No se necesita otra migración: se usa la tabla `categories` existente.

| Método | Ruta                     | Acceso  | Resultado                  |
| ------ | ------------------------ | ------- | -------------------------- |
| GET    | `/api/v1/categories`     | Público | 200: listado paginado      |
| GET    | `/api/v1/categories/:id` | Público | 200: categoría             |
| POST   | `/api/v1/categories`     | Admin   | 201 y cabecera Location    |
| PATCH  | `/api/v1/categories/:id` | Admin   | 200: categoría actualizada |
| DELETE | `/api/v1/categories/:id` | Admin   | 204 sin cuerpo             |

POST y PATCH reciben `Content-Type: application/json` y este cuerpo:

```json
{ "name": "Nombre de la categoría" }
```

Se rechazan nombres vacíos, null, campos desconocidos y PATCH sin nombre.
Se recortan los extremos y se normaliza Unicode NFC; se conserva la capitalización.
PostgreSQL garantiza nombres únicos con `lower(btrim(name))`, incluso ante concurrencia.

GET de listado admite `page` (1 por defecto, máximo 1000000), `pageSize` (20 por
defecto, máximo 100) y `search` opcional. Búsqueda parcial por nombre sin distinguir
mayúsculas; `%`, `_` y barras invertidas se buscan literalmente. Los parámetros
desconocidos o repetidos se rechazan. Filtro, conteo y paginación se ejecutan en SQL,
con orden por nombre e ID y filas/conteo en un lote transaccional de Neon.

Respuesta de detalle/escritura: `{ success: true, data: { id, name } }`.
Listado: `{ success: true, data: { items, total, page, pageSize } }`.
Errores: `{ success: false, error: { code, message, details? } }`.

- 400: UUID, JSON, nombre o consulta inválidos.
- 401/403: falta sesión/rol admin. Se verifica antes de procesar el cuerpo.
- 404 `CATEGORY_NOT_FOUND`: categoría inexistente.
- 409 `CATEGORY_NAME_CONFLICT`: nombre duplicado.
- 409 `CATEGORY_IN_USE`: existen himnos asociados; la FK impide borrado en cascada.
- 415: el cuerpo no es application/json.

## Caché de GET

Ambas lecturas públicas usan Cloudflare Cache API durante 60 segundos, ETag y
If-None-Match/304. El navegador recibe `public, max-age=0, must-revalidate`.
`X-Category-Cache` indica HIT, MISS o BYPASS. La clave incluye ruta y consulta completa.
Cookies, Authorization, Range y solicitudes no-store omiten la caché compartida y
reciben `private, no-store`. no-cache/max-age=0 fuerzan una lectura fresca.
Errores, escrituras y respuestas con Set-Cookie/Vary no se almacenan.

Crear, renombrar o eliminar exitosamente cambia una revisión compartida que invalida
todas las variantes de listado/detalle en ese centro de datos. La invalidación es de
mejor esfuerzo: otros centros o fallos de caché pueden conservar resultados hasta el
TTL. Los fallos de caché no convierten una escritura exitosa en un error HTTP.
Sin Cache API, se consulta directamente y se conserva ETag/304.

El middleware se comparte con himnos en `shared/backend/http/public-read-cache.ts`.
Cada recurso tiene namespace y caché independientes. Renombrar una categoría no
modifica respuestas de himnos, que contienen solo `categoryId`; eliminar una categoría
en uso está prohibido. Por ello sus escrituras no invalidan la caché de himnos.

Las pruebas usan repositorios en memoria y caché simulada con TTL; no escriben en Neon.
