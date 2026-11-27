<#
  Convierte una pieza exportada de Autodesk Fusion (o Blender) a un archivo .js que la guía puede cargar con doble
  clic (file://): sin fetch, sin librerías. No modifica el archivo de entrada.

  Acepta: STL binario, STL ASCII y OBJ (solo geometría; materiales y texturas se ignoran).
  Hace:   centra la pieza, pone su eje más largo en X, el siguiente en Y y el más corto en Z (sin reflejarla),
          y guarda los triángulos como Float32 en base64.

  Uso (PowerShell, desde la carpeta Archivo-De-La-PáginaW):
    .\scripts\convertir-pieza.ps1 -Entrada "C:\ruta\probeta.stl" -Id p3 -Nombre "Probeta de tracción" `
        -Material "Titanio 6Al-4V" -Color "#8e9196"
  Opcionales:
    -Escala 10      multiplica las medidas (p. ej. si el OBJ salió en cm y se quiere mm)
    -Salida ruta    por omisión: materias\materiales-aeronauticos\piezas\<Id>.js
  Después: agregar  <Id>: '<Id>.js'  en materias\materiales-aeronauticos\piezas\indice.js
  Si Windows no deja correr el script:  powershell -ExecutionPolicy Bypass -File .\scripts\convertir-pieza.ps1 ...
#>
param(
  [Parameter(Mandatory = $true)][string]$Entrada,
  [Parameter(Mandatory = $true)][ValidatePattern('^[a-z0-9-]+$')][string]$Id,
  [string]$Nombre = '',
  [string]$Material = '',
  [ValidatePattern('^#[0-9a-fA-F]{6}$')][string]$Color = '#9a9da2',
  [double]$Escala = 1.0,
  [string]$Salida = ''
)
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
$raiz = Split-Path -Parent $PSScriptRoot
if (-not $Salida) { $Salida = Join-Path $raiz "materias\materiales-aeronauticos\piezas\$Id.js" }
if (-not (Test-Path -LiteralPath $Entrada)) { throw "No existe el archivo: $Entrada" }

$ext = [IO.Path]::GetExtension($Entrada).ToLower()
$pos = New-Object System.Collections.Generic.List[single]

function Leer-StlBinario([byte[]]$b) {
  $n = [BitConverter]::ToUInt32($b, 80)
  $o = 84
  for ($i = 0; $i -lt $n; $i++) {
    $p = $o + 12
    for ($k = 0; $k -lt 9; $k++) { $pos.Add([BitConverter]::ToSingle($b, $p + 4 * $k)) }
    $o += 50
  }
}

if ($ext -eq '.stl') {
  $b = [IO.File]::ReadAllBytes($Entrada)
  $esBinario = $false
  if ($b.Length -ge 84) { $n = [BitConverter]::ToUInt32($b, 80); $esBinario = ($b.Length -eq 84 + 50 * [long]$n) }
  if ($esBinario) { Leer-StlBinario $b }
  else {
    $txt = [Text.Encoding]::ASCII.GetString($b)
    foreach ($m in [regex]::Matches($txt, 'vertex\s+(\S+)\s+(\S+)\s+(\S+)')) {
      for ($k = 1; $k -le 3; $k++) { $pos.Add([single]::Parse($m.Groups[$k].Value, $inv)) }
    }
  }
} elseif ($ext -eq '.obj') {
  $v = New-Object System.Collections.Generic.List[single[]]
  foreach ($linea in [IO.File]::ReadLines($Entrada)) {
    if ($linea.StartsWith('v ')) {
      $c = $linea.Split((' ', "`t"), [StringSplitOptions]::RemoveEmptyEntries)
      $v.Add([single[]]@([single]::Parse($c[1], $inv), [single]::Parse($c[2], $inv), [single]::Parse($c[3], $inv)))
    } elseif ($linea.StartsWith('f ')) {
      $c = $linea.Split((' ', "`t"), [StringSplitOptions]::RemoveEmptyEntries)
      $idx = @()
      for ($k = 1; $k -lt $c.Length; $k++) {
        $i = [int]($c[$k].Split('/')[0]); if ($i -lt 0) { $i = $v.Count + $i + 1 }; $idx += ($i - 1)
      }
      for ($k = 1; $k -lt $idx.Count - 1; $k++) {   # abanico: polígonos de n lados → triángulos
        foreach ($j in @($idx[0], $idx[$k], $idx[$k + 1])) { $pos.AddRange($v[$j]) }
      }
    }
  }
} else { throw "Formato no soportado ($ext). Exporta STL u OBJ desde Fusion." }

$nv = $pos.Count / 3
if ($nv -lt 3) { throw 'El archivo no tiene triángulos.' }
$a = $pos.ToArray()

# Caja envolvente y centro
$min = @([double]::MaxValue, [double]::MaxValue, [double]::MaxValue); $max = @([double]::MinValue, [double]::MinValue, [double]::MinValue)
for ($i = 0; $i -lt $a.Length; $i += 3) { for ($k = 0; $k -lt 3; $k++) { $q = $a[$i + $k]; if ($q -lt $min[$k]) { $min[$k] = $q }; if ($q -gt $max[$k]) { $max[$k] = $q } } }
$ext3 = @(0, 1, 2 | ForEach-Object { $max[$_] - $min[$_] }); $cen = @(0, 1, 2 | ForEach-Object { ($max[$_] + $min[$_]) / 2 })
$orden = @(0, 1, 2 | Sort-Object { - $ext3[$_] })      # ejes de mayor a menor
# ¿Permutación impar? Entonces se invierte Z para no reflejar la pieza (conserva el sentido de los triángulos).
$par = @(@(0,1,2), @(1,2,0), @(2,0,1)) | Where-Object { ($_ -join ',') -eq ($orden -join ',') }
$signoZ = if ($par) { 1.0 } else { -1.0 }

$out = New-Object single[] $a.Length
for ($i = 0; $i -lt $a.Length; $i += 3) {
  $out[$i]     = [single](($a[$i + $orden[0]] - $cen[$orden[0]]) * $Escala)
  $out[$i + 1] = [single](($a[$i + $orden[1]] - $cen[$orden[1]]) * $Escala)
  $out[$i + 2] = [single](($a[$i + $orden[2]] - $cen[$orden[2]]) * $Escala * $signoZ)
}
$bytes = New-Object byte[] ($out.Length * 4)
[Buffer]::BlockCopy($out, 0, $bytes, 0, $bytes.Length)
$b64 = [Convert]::ToBase64String($bytes)

function Js([string]$s) { "'" + ($s -replace '\\', '\\' -replace "'", "\'") + "'" }
$medidas = ($orden | ForEach-Object { ($ext3[$_] * $Escala).ToString('0.##', $inv) }) -join ', '
$js = @"
/* Pieza 3D generada con scripts/convertir-pieza.ps1 el $(Get-Date -Format 'yyyy-MM-dd') a partir de: $([IO.Path]::GetFileName($Entrada))
   No editar a mano: volver a convertir. Medidas de la caja (largo, ancho, espesor): $medidas (unidades del archivo × $Escala). */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.piezas = window.BID_DATA.piezas || {};
window.BID_DATA.piezas[$(Js $Id)] = {
  nombre: $(Js $Nombre),
  material: $(Js $Material),
  color: $(Js $Color),
  triangulos: $($nv / 3),
  medidas: [$medidas],
  posiciones: '$b64'
};
"@
New-Item -ItemType Directory -Force (Split-Path -Parent $Salida) | Out-Null
[IO.File]::WriteAllText($Salida, $js, (New-Object Text.UTF8Encoding($false)))
"Listo: $Salida"
"Triángulos: $($nv / 3) · caja (largo, ancho, espesor): $medidas · tamaño: $([int]((Get-Item -LiteralPath $Salida).Length / 1024)) KB"
"Falta: agregar  $Id`: '$Id.js'  en materias\materiales-aeronauticos\piezas\indice.js"
