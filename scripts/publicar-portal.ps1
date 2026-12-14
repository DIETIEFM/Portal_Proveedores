# Compila la web del portal de proveedores y la copia a la carpeta que sirve el sitio de Lavadas.
# Ejecutar en PowerShell COMO ADMINISTRADOR, desde la raíz de este repositorio:
#   powershell -ExecutionPolicy Bypass -File .\scripts\publicar-portal.ps1 -Ambiente QA
#   powershell -ExecutionPolicy Bypass -File .\scripts\publicar-portal.ps1 -Ambiente Produccion
#
# Antes, el sitio de Lavadas debe tener el portal configurado (instalar-qa.ps1, o instalar-iis.ps1 con
# -PuertoPortal y -HostPortal). Este script solo reemplaza la web: no toca la API, la base ni los PDF.

param(
    [ValidateSet('QA', 'Produccion')]
    [string]$Ambiente = 'QA',
    # Vacío = C:\inetpub\LavadasQAProveedores (QA) o C:\inetpub\LavadasProveedores (producción).
    [string]$Carpeta = '',
    # Usa la compilación que ya está en dist (no corre npm).
    [switch]$SinCompilar
)

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Carpeta) { $Carpeta = if ($Ambiente -eq 'QA') { 'C:\inetpub\LavadasQAProveedores' } else { 'C:\inetpub\LavadasProveedores' } }
$puerto = if ($Ambiente -eq 'QA') { 9446 } else { 8446 }

Push-Location $raiz
try {
    if (-not $SinCompilar) {
        Write-Host '== Compilando (npm ci, pruebas y build)' -ForegroundColor Cyan
        npm ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'npm ci falló.' }
        npm test
        if ($LASTEXITCODE -ne 0) { throw 'Las pruebas fallaron: no se publica.' }
        npm run build
        if ($LASTEXITCODE -ne 0) { throw 'La compilación falló.' }
    }
    $dist = Join-Path $raiz 'dist'
    if (-not (Test-Path (Join-Path $dist 'index.html'))) { throw "No existe $dist\index.html. Compila primero." }

    Write-Host "== Copiando a $Carpeta" -ForegroundColor Cyan
    New-Item $Carpeta -ItemType Directory -Force | Out-Null
    # /MIR deja la carpeta igual que dist (quita los archivos de versiones anteriores). Solo toca la carpeta del portal.
    robocopy $dist $Carpeta /MIR /R:1 /W:1 /NFL /NDL /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "robocopy falló con código $LASTEXITCODE" }

    $respuesta = & curl.exe -sk --max-time 30 "https://localhost:$puerto/"
    if ($respuesta -match 'Portal de proveedores') {
        Write-Host "Listo: https://localhost:$puerto responde con la web nueva." -ForegroundColor Green
    } else {
        Write-Host "Se copió la web, pero https://localhost:$puerto no respondió como se esperaba. Revisa que el sitio tenga el portal configurado." -ForegroundColor Yellow
    }
} finally {
    Pop-Location
}
