# Administración del himnario

Iniciar sesión y abrir **Mi cuenta → Administrar himnario**. El enlace aparece para
cuentas con rol admin. `/admin` abre la sección de himnos.

| Pantalla            | Funciones                                                                               |
| ------------------- | --------------------------------------------------------------------------------------- |
| `/admin/himnos`     | Buscar por título/letra, filtrar por categoría, paginar, crear, leer, editar y eliminar |
| `/admin/categorias` | Buscar por nombre, paginar, crear, leer, renombrar y eliminar                           |

Los listados muestran 20 registros por página. Los filtros se envían a los endpoints;
no se filtra una página parcial en el cliente. Si una eliminación deja una página
vacía, se ajusta la página al último resultado disponible.

## Formularios y errores

Los himnos permiten editar título, número original opcional, página, categoría, letra
y etiquetas. Dejar el número original vacío lo envía como null. Las etiquetas se
ingresan una por línea; un campo vacío envía un arreglo vacío. Las comas dentro de una
etiqueta se conservan. Se mantienen exactamente los espacios y saltos de línea de la letra.
El ID interno no es editable. El selector de categoría permite buscar y paginar,
incluyendo una selección existente aunque esté fuera de la página cargada.

Los editores consultan el detalle mediante GET antes de editar. React Hook Form y Zod
validan entradas; el servidor valida nuevamente. Los errores de API se muestran sin
cerrar el formulario ni perder lo ingresado. El borrado requiere confirmación en un
diálogo; una categoría con himnos asociados conserva el registro y muestra el conflicto.
Los botones se deshabilitan mientras se guarda/elimina. Los diálogos usan Radix para
foco, navegación por teclado, Escape y devolución del foco al cerrar.

## Acceso y sesión

El layout autenticado exige sesión. El layout de administración consulta
`/api/v1/identity/me` antes de entrar y exige rol admin, sin confiar en un rol del
formulario o de parámetros del navegador. Sesión expirada redirige al login con un
destino interno; un miembro recibe un rechazo de acceso. Un error de verificación
impide mostrar las pantallas y permite reintentar.

El layout también verifica que la sesión actual corresponda al usuario del contexto.
Reconsulta el rol al recuperar foco y cada 60 segundos con la ventana activa. Ante
401/403 de una mutación, invalida la consulta del usuario para volver a comprobar acceso.
La autorización de cada escritura sigue siendo responsabilidad de la API; la pantalla
no sustituye esa protección. Las lecturas de himnos/categorías siguen siendo públicas.

## Datos y caché

`frontend/api` consume los contratos con el cliente Axios centralizado; no importa
dominio, casos de uso ni persistencia. Los GET de administración envían no-store para
consultar datos frescos aun sin una cookie presente. Admiten AbortSignal para cancelar
consultas al desmontar o cambiar de sesión.

TanStack Query identifica el catálogo con `admin-catalog` y el ID del usuario, seguido
del recurso, filtros/página o ID. Una escritura exitosa invalida ese catálogo, incluidas
listas, detalles y selectores. El cambio de sesión limpia la caché mediante la frontera
de identidad existente. La caché HTTP pública de los endpoints conserva su política.

No se requieren dependencias, migraciones ni variables de entorno adicionales.

## Verificación

Pruebas de componentes con APIs simuladas cubren CRUD, validación, conservación del
formato de letra, confirmación/cancelación de borrado, conflictos, búsqueda y paginación.
También se prueban el guard de rol, la frontera de sesión y selectores con más de
100 categorías. Las pruebas no crean registros en Neon. Se comprobó en navegador la
redirección de una visita anónima a `/admin/himnos` hacia login con el destino conservado.
