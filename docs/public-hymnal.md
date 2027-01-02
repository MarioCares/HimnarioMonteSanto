# Himnario público

La portada y la navegación incluyen **Himnario**, accesible sin iniciar sesión.

| Ruta                | Contenido                                             |
| ------------------- | ----------------------------------------------------- |
| `/himnario`         | Catálogo con búsqueda, filtros y paginación           |
| `/himnario/:hymnId` | Título, número original, categoría, etiquetas y letra |

## Búsqueda y filtros

El buscador interpreta un entero positivo como número original exacto: 7 no devuelve
70. Otros textos buscan parcialmente en el título, sin distinguir mayúsculas. La
búsqueda pública no incluye la letra. Los espacios consecutivos en títulos del PDF
se consideran equivalentes a uno durante la comparación, conservando el título original. Los filtros de categoría y etiquetas se combinan
con la búsqueda; un himno debe tener todas las etiquetas seleccionadas (máximo 20).
La búsqueda por título admite títulos que contienen dígitos cuando el texto no sea
exclusivamente un entero positivo válido.

Los resultados se ordenan alfabéticamente por título e ID, 20 por página. Categorías
y etiquetas disponibles se consultan con búsqueda y paginación, 10 por página, sin
limitar el catálogo a los primeros 100 elementos ni descargar todas las letras para
construir filtros. Las etiquetas se comparan sin distinguir mayúsculas y se muestran
con capitalización visual; se incluyen etiquetas importadas como `Todas`.

Los parámetros de navegación `q`, `categoryId`, `tags` y `page` se guardan en la URL.
Cambiar búsqueda/filtros vuelve a página 1. Abrir una letra y volver conserva ese
estado, y los enlaces se pueden compartir o abrir directamente. En pantallas estrechas
los filtros se despliegan con un botón. Se puede limpiar toda la búsqueda y los filtros.

## Lectura

La letra se presenta como texto React, sin interpretar HTML, manteniendo espacios y
saltos de línea mediante `white-space: pre-wrap`. El visitante puede ajustar el tamaño
entre 16 y 32 px. Los himnos sin número original se indican como “Sin número”. No se
muestra la página provisional del documento. Una etiqueta enlaza al catálogo filtrado.
Un himno eliminado muestra un mensaje de no disponible con retorno al catálogo.

## API y caché

GET `/api/v1/hymns` añade `originalNumber` (entero positivo, coincidencia exacta) y
`title` (coincidencia parcial). El parámetro `search` conserva la búsqueda previa por
título y letra, utilizada por administración; estos filtros se combinan mediante AND.

GET `/api/v1/hymns/tags` devuelve etiquetas únicas normalizadas y paginadas:
`{ success: true, data: { items: string[], total, page, pageSize } }`.
Admite `search`, `page` y `pageSize` con las mismas cotas de paginación. La ruta fija
se declara antes de `/:id`. Su caso de uso usa un puerto de lectura propio; Drizzle
deduplica, filtra, cuenta y pagina en SQL. La lista contiene etiquetas globales del
catálogo, no solo las presentes en la página de resultados.

Las lecturas siguen siendo públicas. Los GET usan la caché HTTP existente de 60 s y
ETag/304; el listado de etiquetas comparte la revisión de himnos y se invalida tras
escrituras. Los filtros son parte de la clave. El frontend público no añade no-store;
TanStack Query usa claves `public-hymnal` y frescura de 60 s, con AbortSignal. Las
escrituras de administración invalidan también las consultas públicas del navegador.
Las peticiones con cookies conservan el bypass de caché compartida del servidor.

No se cambian registros importados, permisos de escritura, migraciones ni dependencias.
El filtro de etiquetas tolera diferencias de capitalización existentes mediante SQL;
no hace falta actualizar `Todas` en la base para consultar `todas`.

## Verificación

Pruebas unitarias, SQL, HTTP y de componentes verifican números exactos, títulos,
etiquetas, filtros combinados, paginación, enlaces con estado, formato de lectura,
errores y lectura sin sesión. Se comprobó en navegador el catálogo real, el número 7
con Alabanza/Todas, el lector, el aumento de texto y el regreso conservando filtros,
así como los controles en pantalla estrecha. Las comprobaciones reales son de lectura.
