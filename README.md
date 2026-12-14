# Portal de proveedores · Excellence Freights

Web que usan los proveedores de lavado de Excellence Freights de México (EFM) para:

- ver sus órdenes de lavado aprobadas y descargar el PDF;
- marcar el lavado como realizado, con foto o certificado opcional;
- ver si EFM ya recibió el lavado o lo objetó (y por qué);
- consultar los datos que EFM tiene registrados y cambiar su contraseña.

Vienen después: facturas (XML + PDF del CFDI, una por orden) y solicitudes de cambio de datos.

## Cómo está armado

Este repositorio solo tiene las **pantallas** (React + Vite + TypeScript). La API, las reglas, la base de datos y los
archivos son los del sistema de Lavadas (repositorio LAVADAS-Y-VAPORIZADAS), en las rutas `/api/proveedor/...`.

El mismo sitio de IIS de Lavadas sirve esta web cuando la petición entra por la dirección del portal:

| Ambiente   | En la laptop             | Internet (Cloudflare)                     | Carpeta de la web                 |
|------------|--------------------------|-------------------------------------------|-----------------------------------|
| QA         | https://localhost:9446   | https://proveedoresqa.desarrollos-ef.com  | `C:\inetpub\LavadasQAProveedores` |
| Producción | https://localhost:8446   | https://proveedores.desarrollos-ef.com    | `C:\inetpub\LavadasProveedores`   |

Seguridad (la aplica el servidor, no esta web):

- Cada cuenta de proveedor está ligada a su proveedor; solo ve y toca sus propias órdenes.
- Una cuenta de proveedor solo llega a `/api/proveedor`, `/api/sesion` y `/api/salud`; lo demás responde 403.
- Un proveedor no entra por la dirección de EFM, ni el personal de EFM por la del portal.
- TI crea la cuenta desde Catálogos → proveedor → «Acceso al portal»; al proveedor le llega una liga que vence
  (72 horas) y sirve una vez para crear su contraseña (`/activar?u=...&t=...`).

## Comandos

```bash
npm ci
npm run dev        # http://localhost:5173, con /api hacia Lavadas en http://localhost:5227
npm test
npm run lint
npm run build      # deja la web en dist
```

Para desarrollar, Lavadas debe escuchar también en el puerto del portal y tenerlo en su configuración, por ejemplo:

```bash
cd LAVADAS-Y-VAPORIZADAS/src/Lavadas.Api
dotnet run --urls "http://localhost:5226;http://localhost:5227" --PortalProveedores:Puertos:0=5227 --PortalProveedores:UrlPublica=http://localhost:5173
```

## Publicar

En la laptop, en PowerShell como administrador y desde la raíz de este repositorio:

```powershell
git pull
powershell -ExecutionPolicy Bypass -File .\scripts\publicar-portal.ps1 -Ambiente QA
# cuando QA quede probado:
powershell -ExecutionPolicy Bypass -File .\scripts\publicar-portal.ps1 -Ambiente Produccion
```

El script corre las pruebas, compila y copia `dist` a la carpeta del ambiente. No toca la API, la base ni los PDF.
