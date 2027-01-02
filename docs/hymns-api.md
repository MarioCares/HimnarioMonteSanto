# API HTTP de himnos

Base: `/api/v1/hymns`.

| Método | Ruta                | Acceso        | Resultado exitoso                     |
| ------ | ------------------- | ------------- | ------------------------------------- |
| GET    | `/api/v1/hymns`     | Público       | 200: listado paginado                 |
| GET    | `/api/v1/hymns/:id` | Público       | 200: un himno                         |
| POST   | `/api/v1/hymns`     | Administrador | 201: himno creado y cabecera Location |
| PATCH  | `/api/v1/hymns/:id` | Administrador | 200: himno actualizado                |
| DELETE | `/api/v1/hymns/:id` | Administrador | 204: sin cuerpo                       |

## Autenticación y autorización

Las escrituras usan la sesión de Better Auth y aplican `requireAuth` seguido de
`requireRole(["admin"])`, antes de interpretar parámetros o leer el cuerpo.
Una petición sin sesión recibe 401; una sesión con rol member recibe 403.
El rol procede de la sesión del servidor, nunca del cuerpo o de una cabecera del cliente.
El navegador envía la cookie de sesión; el cliente HTTP de negocio utiliza credenciales.
Las lecturas no requieren sesión y no consultan al proveedor de identidad.

Las escrituras y los errores responden `Cache-Control: no-store`. Los GET públicos
utilizan la política de caché descrita abajo. El servicio necesita las variables
del backend configuradas; la falta de configuración devuelve 503.

## Caché de lecturas

Solo se almacenan respuestas GET exitosas (200) de listado y detalle en la Cache API
de Cloudflare, en el namespace `hymn-reads-v1`, con un TTL de **60 segundos**.
La clave incluye el origen, la ruta, todos los filtros/paginación y una revisión.
El orden de los nombres de parámetros se normaliza, sin eliminar valores repetidos.

Al cliente se envía `Cache-Control: public, max-age=0, must-revalidate`: el navegador
revalida, mientras el Worker puede responder desde su caché sin consultar Neon.
Cada representación tiene un ETag SHA-256. `If-None-Match` permite recibir
**304 Not Modified**, sin cuerpo, conservando ETag y la política de caché.
Se admiten ETags débiles, listas de ETags y el comodín de existencia `*`.

Peticiones con `Cookie`, `Authorization`, `Range` o `Cache-Control: no-store` omiten
la caché compartida y responden `private, no-store`. Así una sesión administrativa
consulta datos frescos. `Cache-Control: no-cache`, `max-age=0` o `Pragma: no-cache`
fuerzan una lectura y refrescan la entrada compartida. No se almacenan errores,
escrituras ni respuestas con Set-Cookie, Vary o directivas privadas/no-store/no-cache.

POST, PATCH y DELETE exitosos cambian una revisión compartida en la Cache API del
centro de datos que procesa la escritura. Eso invalida allí las variantes de listados
y detalles sin enumerarlas. Una petición ya iniciada conserva su revisión anterior;
su respuesta no repuebla la nueva generación. Las entradas antiguas caducan por TTL.

**Alcance de consistencia:** la invalidación es local y de mejor esfuerzo; no es una
purga global. Otro centro de datos, una expulsión de metadatos o un fallo de caché
pueden conservar lecturas anónimas antiguas durante hasta 60 segundos. Si el proveedor
de caché falla o no existe, las consultas continúan usando Neon; una escritura ya
confirmada no se convierte en fallo por problemas de invalidación.

La revisión tiene TTL de un día; los datos conservan siempre su TTL de 60 segundos.
No hay persistencia en memoria del proceso ni dependencias de Redis, KV o tablas nuevas.
Los paths internos son claves de la Cache API, no endpoints HTTP públicos.

La cabecera `X-Hymn-Cache` indica `MISS`, `HIT` o `BYPASS`. El TTL se configura con
`HYMN_CACHE_TTL_SECONDS` en `backend/cache/hymn-read-cache.ts`.
Ver el [alcance de la Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/).

## Crear

Enviar `Content-Type: application/json` y un objeto como este:

```json
{
	"originalNumber": 1,
	"title": "Título de ejemplo",
	"lyrics": "Texto del himno.",
	"page": 10,
	"categoryId": "11111111-1111-4111-8111-111111111111",
	"tags": ["adoración", "servicio"]
}
```

El UUID de categoría es ilustrativo: debe reemplazarse por una categoría existente.
No hay categorías precargadas ni endpoints de categorías en esta etapa.

- Título, letra, página y categoría son obligatorios.
- Número original es opcional y admite null. Si existe, debe ser un entero positivo.
- Página es un entero positivo; ambos números respetan el rango integer de PostgreSQL.
- Etiquetas es un arreglo de textos no vacíos; omitido se convierte en un arreglo vacío.
- El caso de uso asigna el ID interno. No se permite enviar `id`, `role` u otros campos desconocidos.
- El título se recorta. La letra conserva sus espacios y saltos de línea.
- Las etiquetas se recortan, normalizan a Unicode NFC y minúsculas y se deduplican.

La respuesta usa `{ "success": true, "data": <himno> }` y `Location` señala
`/api/v1/hymns/<id-creado>`. Un himno contiene los siete campos definidos en el modelo,
incluido `id`; el número ausente se representa como null.

## Editar parcialmente

Enviar PATCH con JSON y al menos un campo editable. Los campos omitidos se conservan.

```json
{
	"title": "Título revisado",
	"originalNumber": null,
	"tags": []
}
```

`originalNumber: null` quita la numeración y `tags: []` limpia las etiquetas.
No se permite null en título, letra, página o categoría. El ID se obtiene de la ruta
y no puede cambiarse mediante el cuerpo. Una categoría nueva debe existir.
Un objeto vacío, campos desconocidos o contenido inválido devuelven 400 sin actualizar.
La respuesta es `{ "success": true, "data": <himno-actualizado> }`.

## Leer

GET por ID devuelve un himno. Un UUID mal formado produce 400; un UUID válido sin
registro produce 404.

GET del listado acepta los siguientes parámetros:

| Parámetro    | Valor por defecto | Regla                                           |
| ------------ | ----------------- | ----------------------------------------------- |
| `page`       | 1                 | Entero entre 1 y 1.000.000                      |
| `pageSize`   | 20                | Entero entre 1 y 100                            |
| `search`     | Sin filtro        | Texto parcial en título y letra                 |
| `categoryId` | Sin filtro        | UUID válido                                     |
| `tags`       | Sin filtro        | Parámetro repetible, una etiqueta por aparición |

Ejemplo de consulta:

```text
/api/v1/hymns?page=1&pageSize=20&search=texto&tags=servicio&tags=comunidad
```

Los filtros se combinan y se aplican antes de paginar. Las etiquetas requieren todas
las etiquetas indicadas. La búsqueda ignora mayúsculas; `%`, `_` y barras invertidas
son literales. El orden es título e ID.

Los parámetros numéricos de la URL se convierten a números y se validan. Repetir
un parámetro escalar, enviar una etiqueta vacía o parámetros desconocidos devuelve 400.

Formato del listado:

```json
{
	"success": true,
	"data": {
		"items": [],
		"page": 1,
		"pageSize": 20,
		"total": 0
	}
}
```

`total` se calcula antes de paginar. Una página fuera de los resultados devuelve
items vacío y conserva el total del filtro.

## Eliminar

DELETE realiza eliminación física del himno indicado. No necesita cuerpo.
Responde 204 sin JSON ni contenido; un registro inexistente devuelve 404.

## Errores

Formato: `{ "success": false, "error": { "code", "message", "details?" } }`.

| HTTP | Código habitual         | Motivo                                       |
| ---- | ----------------------- | -------------------------------------------- |
| 400  | VALIDATION_ERROR        | UUID, campos, filtros o paginación inválidos |
| 400  | HTTP_400                | JSON mal formado o vacío                     |
| 401  | UNAUTHENTICATED         | No hay sesión válida para una escritura      |
| 403  | FORBIDDEN               | El usuario no es administrador               |
| 404  | HYMN_NOT_FOUND          | El himno no existe                           |
| 404  | HYMN_CATEGORY_NOT_FOUND | La categoría indicada no existe              |
| 415  | HTTP_415                | POST/PATCH sin Content-Type application/json |
| 503  | SERVICE_UNAVAILABLE     | Falta configurar el servicio                 |
| 500  | INTERNAL_SERVER_ERROR   | Fallo interno sin detalles privados          |

No se aceptan cadenas numéricas en el cuerpo JSON. Solo los números de parámetros
de consulta se convierten desde texto. La autenticación precede a los errores de
entrada en escrituras, por lo que un visitante anónimo recibe 401 aunque el cuerpo sea inválido.

## Implementación y pruebas

Los contratos Zod viven en `src/modules/hymns/contracts/hymn.contracts.ts`.
Las rutas están en `src/modules/hymns/backend/routes/hymns.routes.ts` y consumen
los casos de uso de `AppServices.hymns`; no ejecutan consultas SQL ni contienen reglas de negocio.
La composición real conecta los repositorios Drizzle existentes.

`tests/integration/hymns-api.test.ts` usa Hono `.request()`, casos de uso reales,
repositorios en memoria y sesiones simuladas. Verifica el ciclo CRUD, lecturas públicas,
401/403, errores de categoría y recurso, validación y preservación de datos ante fallos.
Estas pruebas no escriben en Neon. Se mantienen las validaciones de arquitectura.

Comprobar cambios con `pnpm check`, `pnpm build` y `pnpm worker:check`.

## Consultas del catálogo público

El listado admite `originalNumber` (entero positivo exacto) y `title` (texto parcial
sin distinguir mayúsculas), combinables con categoría y etiquetas. `search` conserva
la búsqueda por título/letra de administración. Las etiquetas se comparan en SQL
con `lower(btrim(...))` para incluir valores importados con capitalización distinta.
GET `/api/v1/hymns/tags` lista etiquetas distintas con `page`, `pageSize` y `search`;
responde con items de texto, total, page y pageSize. Es público y comparte la caché
de himnos, incluida invalidación tras escrituras. Ver [interfaz pública](public-hymnal.md).
