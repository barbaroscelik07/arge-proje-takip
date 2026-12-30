import { contextBridge, ipcRenderer, webUtils } from 'electron'
import { KOPRU_KANALLARI as K, OLAY_KANALLARI, SAYFA_KANALI, type ArgeKopru, type YaziIstegi } from '../kopru'

// F2-02: Arayüze açılan köprü. F2-04: bağlantı durumu. F2-21: veri işlevleri. F2-22: özetler ve değişiklik bildirimi. F2-23: program durumu (uyarılar). F2-24: otomatik kayıt. F2-25: çakışma sorusu. Preload korumalı alanda (sandbox) çalışır;
// arayüze yalnızca bu işlevler açılır, Node.js ya da ipcRenderer açılmaz. Her işlev ana süreçteki karşılığını çağırır.
// Ana süreçten gelen bildirimi dinler; olay nesnesi arayüze geçirilmez. Dönen işlev dinlemeyi bırakır.
function dinle<T = void>(kanal: string, dinleyici: (veri: T) => void): () => void {
  const f = (_olay: unknown, veri: T): void => dinleyici(veri)
  ipcRenderer.on(kanal, f)
  return () => ipcRenderer.removeListener(kanal, f)
}

// F4-16: Her istek sayfanın numarasını taşır (kurulum.ts → sayfaKapisi).
const sayfa: unknown = ipcRenderer.sendSync(SAYFA_KANALI)
const cagir = (kanal: string, ...a: unknown[]): Promise<any> => ipcRenderer.invoke(kanal, sayfa, ...a)

const kopru: ArgeKopru = {
  baglantiDurumu: () => cagir(K.baglantiDurumu),
  projeOku: (kimlik) => cagir(K.projeOku, kimlik),
  yeniProje: (urunAdi) => cagir(K.yeniProje, urunAdi),
  ozetler: () => cagir(K.ozetler),
  projeAcildi: (kimlik) => cagir(K.projeAcildi, kimlik),
  projeAyrintisi: (kimlik: string, ilk?: boolean) => cagir(K.projeAyrintisi, kimlik, ilk),
  projeKarti: (kimlik, ilk) => cagir(K.projeKarti, kimlik, ilk),
  bilgiDegistir: (istek) => cagir(K.bilgiDegistir, istek),
  kartiGeriAl: (istek) => cagir(K.kartiGeriAl, istek),
  gecmis: (kimlik, yil) => cagir(K.gecmis, kimlik, yil),
  dosyaSec: () => cagir(K.dosyaSec),
  dokumanHazirla: (istek) => cagir(K.dokumanHazirla, istek),
  dokumanVazgec: () => cagir(K.dokumanVazgec),
  dokumanDurumlari: (kimlik, dokumanlar) => cagir(K.dokumanDurumlari, kimlik, dokumanlar),
  dokumanAc: (kimlik, dokuman) => cagir(K.dokumanAc, kimlik, dokuman),
  adresAc: (adres) => cagir(K.adresAc, adres),
  filtreSecenekleri: () => cagir(K.filtreSecenekleri),
  ozetlerDegisti: (dinleyici) => dinle(OLAY_KANALLARI.ozetlerDegisti, dinleyici),
  programDurumu: () => cagir(K.programDurumu),
  durumDegisti: (dinleyici) => dinle(OLAY_KANALLARI.durumDegisti, dinleyici),
  hucreleriDegistir: (istek) => cagir(K.hucreleriDegistir, istek),
  copKutusu: (istek) => cagir(K.copKutusu, istek),
  degisiklik: (istek) => cagir(K.degisiklik, istek),
  cakismalar: (kimlik) => cagir(K.cakismalar, kimlik),
  cakismaYanitla: (yanit) => cagir(K.cakismaYanitla, yanit),
  aktarimAc: () => cagir(K.aktarimAc),
  aktarimDosyaSec: (tur) => cagir(K.aktarimDosyaSec, tur),
  aktarimDosyaEkle: (kutu, yollar) => cagir(K.aktarimDosyaEkle, kutu, yollar),
  aktarimDegistir: (d) => cagir(K.aktarimDegistir, d),
  aktarimOnizle: () => cagir(K.aktarimOnizle),
  aktarimCevapla: (satir, c) => cagir(K.aktarimCevapla, satir, c),
  aktarimKapat: () => cagir(K.aktarimKapat),
  aktarimBaslat: (satirlar) => cagir(K.aktarimBaslat, satirlar),
  aktarimDurdur: () => cagir(K.aktarimDurdur),
  aktarimYenidenDene: (satir) => cagir(K.aktarimYenidenDene, satir),
  aktarimBitir: () => cagir(K.aktarimBitir),
  kapanisYanitla: (kapat) => cagir(K.kapanisYanitla, kapat),
  ayrilanKayitlar: () => cagir(K.ayrilanKayitlar),
  ayrilanlariGizle: () => cagir(K.ayrilanlariGizle),
  yaziIstendi: (dinleyici) => dinle<YaziIstegi>(OLAY_KANALLARI.yaziIstendi, dinleyici),
  klasorDegisti: (dinleyici) => dinle<boolean>(OLAY_KANALLARI.klasorDegisti, dinleyici),
  yenidenYukle: () => window.location.reload(),
  yaziVerildi: (no, yanit) => cagir(K.yaziVerildi, no, yanit),
  saklananYazilar: () => cagir(K.saklananYazilar),
  yaziSakla: (yazi) => cagir(K.yaziSakla, yazi),
  yaziSil: (no) => cagir(K.yaziSil, no),
  acikYazilar: (liste) => cagir(K.acikYazilar, liste),
  tercihler: () => cagir(K.tercihler),
  tercihYaz: (t) => cagir(K.tercihYaz, t),
  klasorSorusu: () => cagir(K.klasorSorusu),
  klasorYanitla: (no, yanit) => cagir(K.klasorYanitla, no, yanit),
  klasorSorusuDegisti: (dinleyici) => dinle(OLAY_KANALLARI.klasorSorusuDegisti, dinleyici),
  ortakKlasor: () => cagir(K.ortakKlasor),
  klasorDegistir: () => cagir(K.klasorDegistir),
  yedekBilgisi: () => cagir(K.yedekBilgisi),
  yedekYeriSec: () => cagir(K.yedekYeriSec),
  raporKlasoru: () => cagir(K.raporKlasoru),
  raporKlasoruSec: () => cagir(K.raporKlasoruSec),
  raporAl: (istek) => cagir(K.raporAl, istek),
  raporDurumu: () => cagir(K.raporDurumu),
  raporAc: (ne) => cagir(K.raporAc, ne),
  raporKapat: () => cagir(K.raporKapat),
  raporDegisti: (dinleyici) => dinle(OLAY_KANALLARI.raporDegisti, dinleyici),
  dosyaYolu: (dosya) => webUtils.getPathForFile(dosya)
}
contextBridge.exposeInMainWorld('arge', kopru)
