# Producción en Cloudflare Workers

## Destino preparado

- URL canónica: **https://montesanto.cl**.
- Entorno Wrangler: `production`.
- Worker: `himnario-montesanto`.
- Dominio personalizado: `montesanto.cl`, todas sus rutas.
- SPA de `dist/` con fallback; `/api/*` se ejecuta primero en Hono.
- `workers.dev` y URLs de preview deshabilitados para este entorno.
- No se agrega `www.montesanto.cl`; ese hostname requeriría configuración propia.

La configuración está en `wrangler.jsonc`. El entorno local usa otro nombre de
Worker (`himnario-montesanto-local`) y `http://localhost:5173` como origen.
Los tipos de bindings se regeneran con `pnpm cf:types`.

## Variables y secretos

| Nombre               | Ubicación de producción       | Valor o procedencia                            |
| -------------------- | ----------------------------- | ---------------------------------------------- |
| `BETTER_AUTH_URL`    | Variable Wrangler, versionada | `https://montesanto.cl`                        |
| `DATABASE_URL`       | Secreto del Worker            | Base Neon actual con himnos y administrador    |
| `BETTER_AUTH_SECRET` | Secreto del Worker            | Aleatorio, exclusivo y estable para producción |

`BETTER_AUTH_URL` es una URL pública y no se guarda como secreto. Better Auth usa
su origen exacto como trusted origin y deriva cookies Secure para HTTPS, HttpOnly,
SameSite=Lax y sin dominio compartido. El frontend conserva sus URLs relativas;
la interfaz y `/api` usan el mismo dominio. Las pruebas rechazan localhost y www
como orígenes de la instancia de producción.

Preparar una sola vez el archivo local ignorado `.secrets.production.json`:

```powershell
pnpm production:secrets:prepare
```

El comando toma exclusivamente la conexión de `.env`, genera un secreto nuevo y
no imprime valores. Si el archivo ya existe, lo valida y conserva; no rota secretos
en cada despliegue. Contiene solo DATABASE_URL y BETTER_AUTH_SECRET. Nunca copiarlo
a `public/`, `dist/`, Git ni un mensaje. Respaldarlo mediante el mecanismo privado
que utilice el administrador. Su eliminación no elimina los secretos remotos.

## Acceso a Cloudflare y primera publicación

1. Ejecutar `pnpm exec wrangler login` y autorizar la cuenta que administra
   `montesanto.cl`. Si la sesión venció, hay que renovarla antes de cualquier cambio remoto.
2. Comprobar `pnpm exec wrangler whoami` y que esa cuenta tenga la zona activa.
   Si hay varias cuentas, definir CLOUDFLARE_ACCOUNT_ID con la cuenta dueña de la zona.
3. Revisar que el dominio no tenga una asociación existente a otro servicio o registros
   incompatibles; no reemplazarlos automáticamente.
4. Preparar secretos y revisar el paquete mediante `pnpm worker:production:check`.
5. Publicar la configuración autorizada:

```powershell
pnpm deploy:production
```

El comando valida y compila antes de ejecutar
`wrangler deploy --env production --secrets-file .secrets.production.json`.
Wrangler recibe los dos secretos al crear la versión, junto con código y assets;
no hace falta publicar antes un Worker vacío ni ejecutar secret bulk contra código viejo.
No ejecuta migraciones ni crea usuarios. La base actual ya tiene esquema y registros.

Un Custom Domain hace que Cloudflare cree el DNS y emita el certificado necesario.
La zona debe estar activa en la cuenta autenticada. DNS y certificado pueden tardar
en quedar disponibles; la configuración local por sí sola no publica el sitio.

## Workflow manual de GitHub

Crear el environment `production` del repositorio y configurar sus secretos:

- DATABASE_URL: conexión de Neon de producción.
- BETTER_AUTH_SECRET: **el mismo** secreto estable del archivo local preparado.
- CLOUDFLARE_API_TOKEN: token para desplegar Workers y gestionar su dominio en la cuenta elegida.
- CLOUDFLARE_ACCOUNT_ID: cuenta que administra la zona montesanto.cl.

La autorización OAuth de Wrangler local no configura automáticamente los secretos de GitHub.
El workflow `Desplegar` se ejecuta manualmente desde main; comprueba código, construye
SPA y bundle de producción, prepara un archivo JSON en RUNNER_TEMP sin mostrar valores,
despliega con --env production y --secrets-file, comprueba salud y elimina el archivo
temporal aun si algo falla. Las migraciones se ejecutan solo si se selecciona la opción
`apply_migrations`, desactivada por defecto. El entorno incluye la URL de producción.

## Comprobación posterior

1. Abrir `https://montesanto.cl`, `/himnario` y un enlace directo a una letra.
2. GET `/api/v1/health` debe devolver 200; GET `/api/v1/hymns` debe leer Neon.
3. GET `/api/v1/identity/me` sin cookie debe devolver 401, no 503.
4. Iniciar sesión en `https://montesanto.cl/login` con la cuenta existente.
5. Comprobar cuenta, administración, sesión tras recargar y cierre de sesión.
6. Confirmar cookies Secure/HttpOnly y que los orígenes distintos reciban 403.

El health solo comprueba liveness; no demuestra por sí solo conexión a Neon ni login.
Si aparece Invalid origin, comprobar que la URL del navegador y BETTER_AUTH_URL son
exactamente https://montesanto.cl. No usar comodines ni desactivar la validación.
No reutilizar cookies de localhost para comprobar producción.

## Despliegue verificado

Publicado y verificado el **2027-01-02 (UTC)** en **https://montesanto.cl**.

- Cuenta Cloudflare: `1c9f63ec0ea33c0598978c8164922db6`.
- Zona activa: `a743fd5798f0513019fd6defc58ec509`.
- Worker: `himnario-montesanto`, entorno remoto `production`.
- Versión desplegada: `39814f76-f3bd-4cbd-beae-87f5b4288aff`.
- Custom Domain montesanto.cl asociado al Worker y certificado HTTPS funcional.
- Variable BETTER_AUTH_URL: https://montesanto.cl.
- DATABASE_URL y BETTER_AUTH_SECRET cargados como secretos con la versión.
- 248 pruebas, compilación de SPA y empaquetados local/producción aprobados.

Comprobaciones mediante HTTPS real contra producción:

| Comprobación                                     | Resultado                                  |
| ------------------------------------------------ | ------------------------------------------ |
| Salud, portada, login y rutas profundas SPA      | 200                                        |
| Catálogo desde Neon                              | 200; 444 registros                         |
| Identidad sin sesión                             | 401                                        |
| Inicio de sesión del administrador existente     | 200                                        |
| Cookie de sesión                                 | Secure, HttpOnly, SameSite=Lax y host-only |
| Identidad autenticada y rol admin                | 200                                        |
| Endpoint exclusivo de administrador              | 200                                        |
| Sesión persistida entre peticiones y get-session | Correcta                                   |
| Intento de logout desde origen localhost         | 403                                        |
| Logout desde el origen de producción             | 200                                        |
| Identidad posterior al logout                    | 401                                        |
| Reutilización de la cookie de la sesión cerrada  | 401                                        |

La sesión creada para la prueba quedó cerrada y revocada en el servidor. No se
crearon usuarios ni se ejecutaron migraciones en este despliegue. El ciclo completo
de autenticación se probó por API HTTPS; en navegador se verificaron la portada,
el catálogo y la redirección de Mi cuenta al formulario de login sin sesión.

El workflow de GitHub quedó preparado en el repositorio local. Sus secretos y el
environment de GitHub deben configurarse en GitHub antes de ejecutarlo; la publicación
verificada se hizo desde Wrangler con OAuth, no desde GitHub Actions.

## Referencias oficiales

- [Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
- [Configuración de Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- [Secretos de Workers](https://developers.cloudflare.com/workers/configuration/secrets/).
- [Comandos de Workers](https://developers.cloudflare.com/workers/wrangler/commands/workers/).
