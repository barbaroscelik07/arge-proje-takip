import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { KOPRU_KANALLARI as K, OLAY_KANALLARI, type ArgeKopru } from '../kopru'

// F2-02: Arayüze açılan köprü. F2-04: bağlantı durumu. F2-21: veri işlevleri. F2-22: özetler ve değişiklik bildirimi. F2-23: program durumu (uyarılar). F2-24: otomatik kayıt. F2-25: çakışma sorusu. Preload korumalı alanda (sandbox) çalışır;
// arayüze yalnızca bu işlevler açılır, Node.js ya da ipcRenderer açılmaz. Her işlev ana süreçteki karşılığını çağırır.
// Ana süreçten gelen bildirimi dinler; olay nesnesi arayüze geçirilmez. Dönen işlev dinlemeyi bırakır.
function dinle(kanal: string, dinleyici: () => void): () => void {
  const f = (): void => dinleyici()
  ipcRenderer.on(kanal, f)
  return () => ipcRenderer.removeListener(kanal, f)
}

const kopru: ArgeKopru = {
  baglantiDurumu: () => ipcRenderer.invoke(K.baglantiDurumu),
  projeOku: (kimlik) => ipcRenderer.invoke(K.projeOku, kimlik),
  yeniProje: (urunAdi) => ipcRenderer.invoke(K.yeniProje, urunAdi),
  ozetler: () => ipcRenderer.invoke(K.ozetler),
  projeAcildi: (kimlik) => ipcRenderer.invoke(K.projeAcildi, kimlik),
  projeAyrintisi: (kimlik: string, ilk?: boolean) => ipcRenderer.invoke(K.projeAyrintisi, kimlik, ilk),
  projeKarti: (kimlik, ilk) => ipcRenderer.invoke(K.projeKarti, kimlik, ilk),
  bilgiDegistir: (istek) => ipcRenderer.invoke(K.bilgiDegistir, istek),
  kartiGeriAl: (istek) => ipcRenderer.invoke(K.kartiGeriAl, istek),
  gecmis: (kimlik, yil) => ipcRenderer.invoke(K.gecmis, kimlik, yil),
  dosyaSec: () => ipcRenderer.invoke(K.dosyaSec),
  dokumanHazirla: (istek) => ipcRenderer.invoke(K.dokumanHazirla, istek),
  dokumanVazgec: () => ipcRenderer.invoke(K.dokumanVazgec),
  dokumanDurumlari: (kimlik, dokumanlar) => ipcRenderer.invoke(K.dokumanDurumlari, kimlik, dokumanlar),
  dokumanAc: (kimlik, dokuman) => ipcRenderer.invoke(K.dokumanAc, kimlik, dokuman),
  filtreSecenekleri: () => ipcRenderer.invoke(K.filtreSecenekleri),
  ozetlerDegisti: (dinleyici) => dinle(OLAY_KANALLARI.ozetlerDegisti, dinleyici),
  programDurumu: () => ipcRenderer.invoke(K.programDurumu),
  durumDegisti: (dinleyici) => dinle(OLAY_KANALLARI.durumDegisti, dinleyici),
  hucreleriDegistir: (istek) => ipcRenderer.invoke(K.hucreleriDegistir, istek),
  copKutusu: (istek) => ipcRenderer.invoke(K.copKutusu, istek),
  degisiklik: (istek) => ipcRenderer.invoke(K.degisiklik, istek),
  cakismalar: (kimlik) => ipcRenderer.invoke(K.cakismalar, kimlik),
  cakismaYanitla: (yanit) => ipcRenderer.invoke(K.cakismaYanitla, yanit),
  aktarimAc: () => ipcRenderer.invoke(K.aktarimAc),
  aktarimDosyaSec: (tur) => ipcRenderer.invoke(K.aktarimDosyaSec, tur),
  aktarimDosyaEkle: (kutu, yollar) => ipcRenderer.invoke(K.aktarimDosyaEkle, kutu, yollar),
  aktarimDegistir: (d) => ipcRenderer.invoke(K.aktarimDegistir, d),
  aktarimOnizle: () => ipcRenderer.invoke(K.aktarimOnizle),
  aktarimCevapla: (satir, c) => ipcRenderer.invoke(K.aktarimCevapla, satir, c),
  aktarimKapat: () => ipcRenderer.invoke(K.aktarimKapat),
  aktarimBaslat: (satirlar) => ipcRenderer.invoke(K.aktarimBaslat, satirlar),
  aktarimDurdur: () => ipcRenderer.invoke(K.aktarimDurdur),
  aktarimYenidenDene: (satir) => ipcRenderer.invoke(K.aktarimYenidenDene, satir),
  aktarimBitir: () => ipcRenderer.invoke(K.aktarimBitir),
  kapanisYanitla: (kapat) => ipcRenderer.invoke(K.kapanisYanitla, kapat),
  dosyaYolu: (dosya) => webUtils.getPathForFile(dosya)
}
contextBridge.exposeInMainWorld('arge', kopru)
