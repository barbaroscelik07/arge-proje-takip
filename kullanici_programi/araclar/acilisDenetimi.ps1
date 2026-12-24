# F2-44: Zip'ten açılmış programı Windows'ta açar (build.yml).
# 1. Bağlantı ayarı dosyası yokken program ortak klasörün yolunu soruyor mu (F2-04, BT-021); vazgeçilmeden kapanınca dosya
#    yazılmıyor. Soru penceresi program penceresinin önünde (F2-48).
# 2. Dosya varken yol sorulmadan program penceresi açılıyor mu.
# 3. Menü olmadan kısayollar çalışıyor mu (F2-54): arama kutusunda Ctrl+A, C, V, X ve Z gerçek tuşlarla denenir.
# 4. Program açıkken yeniden başlatılınca ikinci pencere açılıyor mu; çarpıyla kapatılınca hemen kapanıyor mu (F2-63).
# Her açılışta program penceresinin menüsü (File, Edit, View…) yok (F2-54).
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

# Kısayollar menüye bağlı olmadan çalışıyor mu. Sonuç panodan okunur: kutudaki yazı Ctrl+A ve Ctrl+C ile panoya alınır.
# Çalıştırıcıda pano geç yazıldığı için her kopyalamadan sonra beklenir.
function KisayollariDene {
  Add-Type -AssemblyName System.Windows.Forms
  Start-Process -FilePath (Join-Path $Klasor 'arge-proje-takip.exe')
  for ($i = 0; $i -lt 30 -and @([Pencereler]::Basliklar([int[]]@(Surecler | ForEach-Object Id))) -notcontains $program; $i++) { Start-Sleep -Seconds 2 }
  Start-Sleep -Seconds 5
  if (-not (New-Object -ComObject WScript.Shell).AppActivate($program)) { throw 'Program penceresi öne getirilemedi.' }
  Start-Sleep -Seconds 1
  function Bas([string]$tuslar) { [System.Windows.Forms.SendKeys]::SendWait($tuslar); Start-Sleep -Milliseconds 400 }
  function Kutu { Set-Clipboard -Value 'bos'; Bas '^a'; Bas '^c'; Start-Sleep -Seconds 2; [string](Get-Clipboard -Raw) }
  function Bekle([string]$is, [string]$beklenen) {
    $bulunan = Kutu
    Write-Host "$is -> '$bulunan'"
    if ($bulunan -ne $beklenen) { throw "$is çalışmıyor: kutuda '$beklenen' olmalı (F2-54)." }
  }
  # Arama kutusuna Tab ile gidilir.
  $bulundu = $false
  for ($i = 1; $i -le 20 -and -not $bulundu; $i++) { Bas '{TAB}'; Bas 'qa1'; $bulundu = (Kutu) -eq 'qa1' }
  if (-not $bulundu) { throw 'Ctrl+A ve Ctrl+C ile yazı kutusundan kopyalanamadı (F2-54).' }
  Write-Host "Ctrl+A, Ctrl+C -> 'qa1' ($($i - 1). Tab)"
  Bas '{END}'; Bas '^v'
  Bekle 'Ctrl+V' 'qa1qa1'
  Set-Clipboard -Value 'bos'
  Bas '^a'; Bas '^x'
  Start-Sleep -Seconds 2
  if ((Get-Clipboard -Raw) -ne 'qa1qa1') { throw 'Ctrl+X panoya almıyor (F2-54).' }
  Bekle 'Ctrl+X' 'bos' # kutu boşaldı, kopyalanacak yazı yok
  Bas '^z'
  Bekle 'Ctrl+Z' 'qa1qa1'
}

# Program açıkken çağrılır (F2-63).
function TekPencereVeKapanis {
  function Acik { @([Pencereler]::Basliklar([int[]]@(Surecler | ForEach-Object Id)) | Where-Object { $_ -eq $program }).Count }
  Start-Process -FilePath (Join-Path $Klasor 'arge-proje-takip.exe')
  Start-Sleep -Seconds 8
  Write-Host "Yeniden başlatınca pencere sayısı: $(Acik)"
  if ((Acik) -ne 1) { throw 'Program ikinci kez açıldı (F2-63).' }
  $sure = [Diagnostics.Stopwatch]::StartNew()
  Surecler | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { [void]$_.CloseMainWindow() }
  while (@(Surecler).Count -gt 0 -and $sure.Elapsed.TotalSeconds -lt 15) {
    if ((Acik) -gt 1) { throw 'Kapanışta yeni pencere açıldı (F2-63).' }
    Start-Sleep -Milliseconds 100
  }
  Write-Host "Kapanış: $([Math]::Round($sure.Elapsed.TotalSeconds, 1)) sn"
  if (@(Surecler).Count -gt 0) { throw 'Program kaydedilecek bir şey yokken kapanmadı (F2-63).' }
}

if (Test-Path -LiteralPath $ayar) { throw "Zip'te bağlantı ayarı dosyası var (BT-021)." }
$ilk = @(ProgramiAc $soru) # öndeki pencere önce gelir
if ($ilk -contains $program -and [array]::IndexOf($ilk, $soru) -gt [array]::IndexOf($ilk, $program)) { throw 'Yol sorusu program penceresinin arkasında kalıyor (F2-48).' }
if (Test-Path -LiteralPath $ayar) { throw 'Yol girilmeden bağlantı ayarı dosyası yazıldı.' }
@{ agYolu = $AgKlasoru } | ConvertTo-Json | Set-Content -Encoding utf8 -LiteralPath $ayar
if ((ProgramiAc $program) -contains $soru) { throw 'Bağlantı ayarı dosyası varken yol yeniden soruldu.' }
KisayollariDene
TekPencereVeKapanis
Write-Host 'Açılış denetimi geçti.'
