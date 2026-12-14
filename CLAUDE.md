# Guía de trabajo

Portal de proveedores de Excellence Freights. Solo pantallas: la API, las reglas y los datos viven en el repositorio
LAVADAS-Y-VAPORIZADAS (`/api/proveedor/...`, ver su `docs/PORTAL_PROVEEDORES.md`). Lee el `README.md` antes de cambiar algo.

## Reglas

- Todo en español de México: código, rutas, mensajes, documentos y commits.
- Toda llamada a la API pasa por `src/api.ts` (manda la cookie y el encabezado `X-Lavadas-Solicitud`; los errores llegan como `{ "mensaje": "..." }`).
- Los permisos se validan en el servidor; la pantalla solo oculta lo que no aplica. Nunca confiar en datos de la pantalla para filtrar por proveedor.
- Fechas y horas en hora del centro de México (`America/Mexico_City`); el servidor interpreta `fecha` del formulario así.
- Sin recursos externos (CDN, fuentes en línea, `data:`): el servidor exige `default-src 'self'`.
- Un cambio de pantalla que necesite datos nuevos se hace primero en la API de Lavadas, con sus pruebas.

## Comandos

```bash
npm ci
npm test && npm run lint && npm run build
```
