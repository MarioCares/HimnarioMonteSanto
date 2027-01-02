# Módulo de himnos

## Persistencia inicial

El módulo es dueño de las tablas `hymns` y `categories`.

| Campo de himno  | Columna SQL       | Tipo    | Regla                                            |
| --------------- | ----------------- | ------- | ------------------------------------------------ |
| ID interno      | `id`              | UUID    | PK con valor por defecto en PostgreSQL           |
| Número original | `original_number` | integer | Opcional; positivo cuando existe                 |
| Título          | `title`           | text    | Obligatorio, no vacío                            |
| Letra           | `lyrics`          | text    | Obligatoria, no vacía                            |
| Página          | `page`            | integer | Página inicial de origen, positiva y obligatoria |
| Categoría       | `category_id`     | UUID    | FK obligatoria a `categories.id`                 |
| Etiquetas       | `tags`            | text[]  | Arreglo PostgreSQL, por defecto vacío, no nulo   |

`categories` tiene `id` UUID y `name` obligatorio. Los nombres son únicos
ignorando mayúsculas y espacios exteriores. No se puede eliminar una categoría
que esté asociada a himnos (`ON DELETE RESTRICT`).

El número original es independiente de la PK y no se exige que sea único.
La página conserva la página inicial del documento, aunque la letra continúe en otra.
No se crea una tabla de etiquetas: se guardan como `text[]`, con índice GIN.
Existe un índice de `category_id` para consultas por categoría.

## Casos de uso

La entidad de dominio valida UUID, título/letra no vacíos y números positivos dentro
del rango integer de PostgreSQL. Conserva exactamente el contenido de la letra.
Las etiquetas se recortan, normalizan a Unicode NFC y minúsculas, y se deduplican;
una etiqueta vacía es inválida. El número original puede ser null.

| Caso de uso         | Entrada                                                         | Resultado                                        |
| ------------------- | --------------------------------------------------------------- | ------------------------------------------------ |
| `CreateHymnUseCase` | Título, letra, página, categoría; número y etiquetas opcionales | Himno creado con UUID asignado en la composición |
| `UpdateHymnUseCase` | ID y campos a cambiar                                           | Himno actualizado; conserva campos omitidos      |
| `DeleteHymnUseCase` | ID                                                              | Eliminación física; error si no existe           |
| `GetHymnUseCase`    | ID                                                              | Un himno; error si no existe                     |
| `ListHymnsUseCase`  | Página/tamaño, búsqueda, categoría y etiquetas opcionales       | Items y total antes de paginar                   |

En edición, `originalNumber: null` quita el número y `tags: []` limpia etiquetas.
La categoría de creación o de cambio debe existir. La FK protege frente a borrados
concurrentes de categorías; su violación se transforma en un error de aplicación.
Si el himno desaparece antes de actualizarlo, se informa como inexistente y no se recrea.
Las ediciones simultáneas siguen la última escritura; todavía no hay control por versión.

Listado: página 1/tamaño 20 por defecto, máximo 100 resultados por página.
Filtros y paginación se ejecutan en SQL. La búsqueda es parcial en título y letra,
sin distinguir mayúsculas; `%`, `_` y barras invertidas son literales. El filtro de
etiquetas requiere todas las etiquetas indicadas. El orden es título e ID, estable
para paginar. Conteo y filas se consultan mediante un lote del driver Neon HTTP.

Los puertos de persistencia viven en `application/ports`; los casos de uso no
dependen de Hono, Drizzle, contratos HTTP ni variables de entorno. Sus pruebas usan
repositorios en memoria y datos ficticios, sin escribir en Neon.

La composición de infraestructura se obtiene con `createHymnUseCases(db)` en
`backend/composition/hymns.composition.ts`. Los IDs se generan en esa frontera;
la PK también mantiene su default para inserciones directas en PostgreSQL.

## Endpoints HTTP

La API `/api/v1/hymns` permite listar y consultar por ID públicamente. POST, PATCH
y DELETE requieren una sesión con rol admin y ejecutan los casos de uso existentes.
POST devuelve 201 y Location; PATCH devuelve 200; DELETE devuelve 204 sin cuerpo.
Los contratos validan JSON, UUID, campos editables y filtros antes del caso de uso.
Los GET públicos usan caché de Cloudflare con TTL de 60 segundos y ETag/304.
Las peticiones con cookies o autorización leen datos frescos. Las escrituras exitosas
invalidan por revisión la caché del centro de datos; en otros centros rige el TTL.
Ver la [documentación HTTP](../../../docs/hymns-api.md).

Las pantallas de administración están en `/admin/himnos` y `/admin/categorias`.
Ver la [guía de administración](../../../docs/admin-ui.md).
Los registros del PDF se importaron por separado en la base configurada; no se
incluyen letras reales en el repositorio. El catálogo y lector públicos están en
`/himnario`; ver [guía pública](../../../docs/public-hymnal.md).

Los listados futuros deberán filtrar y paginar en PostgreSQL; las escrituras
auditables se persistirán de forma atómica según la arquitectura del proyecto.

## CRUD de categorías

`createCategoryUseCases(db)` compone crear, renombrar, eliminar, consultar y listar
categorías dentro del módulo de himnos. Los repositorios garantizan la traducción
de unicidad y FK a conflictos de aplicación. Las rutas públicas de lectura y las
escrituras para admin usan contratos estrictos y caché GET de 60 segundos.
El middleware de caché es compartido; las revisiones de categorías e himnos son
independientes. Ver [API de categorías](../../../docs/categories-api.md).
