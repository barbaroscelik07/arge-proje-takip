# F2-44: Zip'ten açılmış programı Windows'ta iki kez açar (build.yml).
# 1. Bağlantı ayarı dosyası yokken program ortak klasörün yolunu soruyor mu (F2-04, BT-021); vazgeçilmeden kapanınca dosya
#    yazılmıyor. Soru penceresi program penceresinin önünde (F2-48).
# 2. Dosya varken yol sorulmadan program penceresi açılıyor mu.
# İki açılışta da program penceresinin menüsü (File, Edit, View…) yok (F2-54).
param([Parameter(Mandatory)][string]$Klasor, [Parameter(Mandatory)][string]$AgKlasoru)
$ErrorActionPreference = 'Stop'
$ayar = Join-Path $Klasor 'baglanti.json'
$soru = 'Ortak ağ klasörünü seçin'
$program = 'ARGE Proje Takip Programı'

Add-Type @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class Pencereler {
  delegate bool Her(IntPtr pencere, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Her her, IntPtr p);
  [DllImport("user32.dll")] static extern IntPtr GetMenu(IntPtr pencere);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr pencere);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr pencere, out uint surec);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr pencere, StringBuilder metin, int uzunluk);
  public static bool MenuVar;
  public static string[] Basliklar(int[] surecler) {
    var sonuc = new List<string>();
    EnumWindows((pencere, p) => {
      uint surec;
      GetWindowThreadProcessId(pencere, out surec);
      if (!IsWindowVisible(pencere) || Array.IndexOf(surecler, (int)surec) < 0) return true;
      var metin = new StringBuilder(256);
      if (GetWindowText(pencere, metin, 256) > 0) {
        sonuc.Add(metin.ToString());
        if (GetMenu(pencere) != IntPtr.Zero) MenuVar = true;
      }
      return true;
    }, IntPtr.Zero);
    return sonuc.ToArray();
  }
}
'@

function Surecler { @(Get-Process -Name 'arge-proje-takip' -ErrorAction SilentlyContinue) }

# Programı açar, beklenen başlık görününce açık pencerelerin başlıklarını döndürür ve programı kapatır.
function ProgramiAc([string]$beklenen) {
  Start-Process -FilePath (Join-Path $Klasor 'arge-proje-takip.exe')
  $basliklar = @()
  for ($i = 0; $i -lt 30 -and $basliklar -notcontains $beklenen; $i++) {
    Start-Sleep -Seconds 2
    $basliklar = @([Pencereler]::Basliklar([int[]]@(Surecler | ForEach-Object Id)))
  }
  if ($beklenen -eq $program) { Start-Sleep -Seconds 3; $basliklar = @([Pencereler]::Basliklar([int[]]@(Surecler | ForEach-Object Id))) } # soru penceresi sonradan da açılmıyor
  Surecler | Stop-Process -Force
  Start-Sleep -Seconds 2
  Write-Host "Pencereler: $($basliklar -join ' | ')"
  if ([Pencereler]::MenuVar) { throw 'Pencerenin menüsü var (F2-54).' }
  if ($basliklar -notcontains $beklenen) { throw "'$beklenen' penceresi açılmadı." }
  $basliklar
}

if (Test-Path -LiteralPath $ayar) { throw "Zip'te bağlantı ayarı dosyası var (BT-021)." }
$ilk = @(ProgramiAc $soru) # öndeki pencere önce gelir
if ($ilk -contains $program -and [array]::IndexOf($ilk, $soru) -gt [array]::IndexOf($ilk, $program)) { throw 'Yol sorusu program penceresinin arkasında kalıyor (F2-48).' }
if (Test-Path -LiteralPath $ayar) { throw 'Yol girilmeden bağlantı ayarı dosyası yazıldı.' }
@{ agYolu = $AgKlasoru } | ConvertTo-Json | Set-Content -Encoding utf8 -LiteralPath $ayar
if ((ProgramiAc $program) -contains $soru) { throw 'Bağlantı ayarı dosyası varken yol yeniden soruldu.' }
Write-Host 'Açılış denetimi geçti.'
