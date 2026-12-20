<#
.SYNOPSIS
  Deploy repetible y seguro de softify-web al droplet (nginx 1.22.1, /var/www).

.DESCRIPTION
  Sincroniza las carpetas de sitios del repo hacia /var/www/<carpeta> en el droplet:
  eboletas.softify.cl, freshstockfifo.softify.cl, softify.cl, sami.softify.cl,
  bot.softify.cl y docs (docs/sami). NO borra archivos que existan solo en vivo
  (tar extract sin --delete) y NO usa git pull.

  Antes de copiar crea un backup en el servidor:
    /root/backups/softify-web-<timestamp>.tar.gz (sitios + /etc/nginx/sites-*).

  Al terminar valida sha256 de cada archivo local contra su copia remota.

  La configuración nginx (vhosts, TLS con certbot) es un paso aparte y no se
  modifica por este script.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\deploy-softify-web.ps1
  powershell -ExecutionPolicy Bypass -File scripts\deploy-softify-web.ps1 -DryRun
#>
[CmdletBinding()]
param(
    [string]$Server = 'root@159.223.98.208',
    [string]$KeyPath,
    [string[]]$Sites = @('eboletas.softify.cl', 'freshstockfifo.softify.cl', 'softify.cl', 'sami.softify.cl', 'bot.softify.cl', 'docs'),
    [switch]$SkipBackup,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
if (-not $KeyPath) {
    $KeyPath = [System.IO.Path]::GetFullPath((Join-Path $repoRoot '..\..\.secrets\luis_digitalocean_ed25519'))
}
if (-not (Test-Path -LiteralPath $KeyPath)) { throw "No existe la llave SSH: $KeyPath" }
foreach ($s in $Sites) {
    if (-not (Test-Path -LiteralPath (Join-Path $repoRoot $s))) { throw "Falta la carpeta local: $s" }
}

$ts = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = "/root/backups/softify-web-$ts.tar.gz"
$tmpTar = Join-Path $env:TEMP "softify-web-$ts.tar.gz"
$manifest = Join-Path $env:TEMP "softify-web-$ts.sha256"
$remoteManifest = "/tmp/softify-web-$ts.sha256"

function Invoke-Remote([string]$Command) {
    & ssh -i $KeyPath -o BatchMode=yes -o ConnectTimeout=20 $Server $Command
    if ($LASTEXITCODE -ne 0) { throw "ssh fallo (exit $LASTEXITCODE): $Command" }
}

Write-Host "[1/5] Probando conexión SSH con $Server"
Invoke-Remote 'hostname && nginx -v 2>&1'

if (-not $DryRun) {
    if (-not $SkipBackup) {
        Write-Host "[2/5] Backup remoto en $backupPath"
        $backupCmd = 'set -e; mkdir -p /root/backups; tar czf ' + $backupPath + ' -C / $(for d in var/www/eboletas.softify.cl var/www/freshstockfifo.softify.cl var/www/softify.cl var/www/sami.softify.cl var/www/bot.softify.cl var/www/docs; do [ -e /$d ] && echo $d; done) etc/nginx/sites-available etc/nginx/sites-enabled; ls -lh ' + $backupPath
        Invoke-Remote $backupCmd
    } else {
        Write-Host "[2/5] Backup omitido (-SkipBackup)"
    }

    Write-Host "[3/5] Empaquetando y subiendo $($Sites -join ', ')"
    & tar -czf $tmpTar -C $repoRoot @Sites
    if ($LASTEXITCODE -ne 0) { throw "tar local fallo" }
    & scp -i $KeyPath -o BatchMode=yes -o ConnectTimeout=20 $tmpTar "${Server}:/tmp/softify-web-$ts.tar.gz"
    if ($LASTEXITCODE -ne 0) { throw "scp fallo" }
    Invoke-Remote "set -e; tar xzf /tmp/softify-web-$ts.tar.gz -C /var/www --no-same-permissions; chmod -R go-w /var/www/eboletas.softify.cl /var/www/freshstockfifo.softify.cl /var/www/softify.cl /var/www/sami.softify.cl /var/www/bot.softify.cl /var/www/docs; rm -f /tmp/softify-web-$ts.tar.gz; echo EXTRACT_OK"

    Write-Host "[4/5] Verificando hashes sha256 (local vs /var/www)"
    $lines = New-Object System.Collections.Generic.List[string]
    $count = 0
    foreach ($s in $Sites) {
        $root = Join-Path $repoRoot $s
        Get-ChildItem -LiteralPath $root -Recurse -File | ForEach-Object {
            $rel = $_.FullName.Substring($repoRoot.Length + 1).Replace('\', '/')
            $hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash.ToLower()
            $lines.Add("$hash  $rel")
            $count++
        }
    }
    [System.IO.File]::WriteAllText($manifest, (($lines -join "`n") + "`n"), [System.Text.UTF8Encoding]::new($false))
    & scp -i $KeyPath -o BatchMode=yes -o ConnectTimeout=20 $manifest "${Server}:$remoteManifest"
    if ($LASTEXITCODE -ne 0) { throw "scp manifest fallo" }
    Invoke-Remote "set -e; cd /var/www && sha256sum -c $remoteManifest --quiet && echo ALL_MATCH; rm -f $remoteManifest"
    Remove-Item -LiteralPath $tmpTar, $manifest -ErrorAction SilentlyContinue
    Write-Host "OK: $count archivos verificados en /var/www"
} else {
    Write-Host "[DryRun] Se omiten backup, copia y verificación. Sitios: $($Sites -join ', ')"
}

Write-Host "[5/5] Nota: si cambiaste nginx/TLS, aplica manualmente en el droplet (nginx -t && systemctl reload nginx)."
