import type { GuncellemeGerekiyor, KayitYazmaSonucu, YeniProjeSonucu } from '@arge/veri'

// F2-02: Ana süreç ile arayüz arasındaki köprü (kanal adları ve türler). Arayüz dosyalara doğrudan erişmez; her şey
// bu köprüdeki işlevlerle ana süreçte yapılır. Bu dosya arayüz ve preload tarafından da kullanıldığı için yalnızca
// sabit ve tür içerir (veri katmanından yalnızca tür alınır; Node.js kodu yoktur).
export const PENCERE_BASLIGI = 'ARGE Proje Takip Programı'

// F2-04: Bağlantı durumu (ağ klasörüne ulaşılıyor mu). Arayüz ağ yolunu görmez; yalnızca durumu alır.
export const BAGLANTI_DURUMU_KANALI = 'arge:baglanti-durumu'
export type ArayuzBaglantiDurumu = 'hazır' | 'ulaşılamıyor' | 'yol girilmedi' | 'ayar okunamadı' | 'ayar yazılamadı'

// F2-21: Köprünün kanalları. Her işlev ana süreçte, ipcMain.handle ile karşılanır.
export const KOPRU_KANALLARI = {
  baglantiDurumu: BAGLANTI_DURUMU_KANALI,
  projeOku: 'arge:proje-oku',
  kaydet: 'arge:kaydet',
  yeniProje: 'arge:yeni-proje',
  ozetler: 'arge:ozetler', // F2-22
  projeAcildi: 'arge:proje-acildi', // F2-22
  programDurumu: 'arge:program-durumu', // F2-23
  degisiklik: 'arge:degisiklik' // F2-24
} as const
export type KopruIslevi = keyof typeof KOPRU_KANALLARI

// F2-22: Ana süreçten arayüze giden bildirimler.
export const OLAY_KANALLARI = {
  ozetlerDegisti: 'arge:ozetler-degisti',
  durumDegisti: 'arge:durum-degisti' // F2-23
} as const

// F2-23: Uyarıların kaynağı olan durumlar (ana süreçte izlenir; uyarı metinleri arayüzde: renderer/src/uyariKurallari.ts).
export interface ProgramDurumu {
  baglanti: ArayuzBaglantiDurumu // ağ klasörüne ulaşılıyor mu (F2-04; düzenli denetlenir)
  bakim: 'kapalı' | 'açık' | 'bilinmiyor' // F1-22; bilinmiyor: sistem\ klasörü okunamıyor, hiçbir şey ağa yazılmıyor
  yerelDiskHatasi: string | null // bekleyen kayıtlar yerel diske yazılamadığı için duruyor (hata kodu)
  guncellemeGerekiyor: boolean // daha yeni şemalı veri görüldü (F1-13)
  bozukDosyaOlanProjeler: string[] // F1-16: açılan projelerde bozuk dosya var
  bekleyenProjeler: string[] // F2-24: ağa yazılamayıp bekleyen kaydı olan projeler ("kaydedilmeyi bekliyor")
}

// F2-22: Projeler listesinin (genel bakış) bir satırı: projenin özeti (F2-20).
export interface OzetSatiri {
  kimlik: string
  ozet: unknown | null // geçerli özet yoksa null
  cakismaVar: boolean
  bozukDosyaVar: boolean
}

// F2-21: Arayüze giden proje okuması (ağ yolu ve dosya adları dışında; kayıt adları dayanak olarak geri gönderilir).
export interface ArayuzBolumu {
  esas: { ad: string; veri: unknown } | null // en son geçerli kayıt; yoksa null
  cakismaVar: boolean // birleştirilmemiş dal ucu var
  bozukDosyaVar: boolean // F1-16
  sema: number // bölümün şema sürümü (en yüksek)
}

export interface ArayuzProje {
  kimlik: string
  bolumler: Record<string, ArayuzBolumu>
  okunamayanBolumler: string[]
  yereldenOkundu: boolean // ağ klasörüne ulaşılamadı: bölümler bilgisayardaki yerel kopyadan okundu
  hata?: string // proje hiç okunamadı (hata kodu)
}

// F2-21: Kaydetme isteği. dayanak: arayüzün düzenlediği kaydın adı (yeni bölümde null). Kayıt numarası, tarih, şema ve
// değişen alanlar ana süreçte üretilir.
export interface KaydetIstegi {
  kimlik: string // proje (P-0001)
  bolum: string
  dayanak: string | null
  veri: unknown
}

export type KaydetSonucu = KayitYazmaSonucu | GuncellemeGerekiyor | { durum: 'geçersiz istek'; hata: string } | { durum: 'kaydedilemedi'; hata: string } // F2-23: kaydedilemedi: bekleyen\ klasörüne de yazılamadı

// F2-24: Otomatik kayıt. Arayüz her değişiklikte bölümün yeni verisini ve dayandığı kaydın adını gönderir; kayıt yaklaşık
// 2 sn sonra ana süreçte yapılır (art arda değişiklikler tek kayıtta toplanır).
export type DegisiklikSonucu = { durum: 'alındı' } | { durum: 'geçersiz istek'; hata: string }

export type ArayuzYeniProjeSonucu = YeniProjeSonucu | { durum: 'geçersiz istek'; hata: string }

// Arayüze açılan işlevler (window.arge).
export interface ArgeKopru {
  baglantiDurumu: () => Promise<ArayuzBaglantiDurumu>
  projeOku: (kimlik: string) => Promise<ArayuzProje>
  kaydet: (istek: KaydetIstegi) => Promise<KaydetSonucu>
  yeniProje: () => Promise<ArayuzYeniProjeSonucu>
  ozetler: () => Promise<OzetSatiri[]> // F2-22: yerel kopyadaki özetler (hemen)
  projeAcildi: (kimlik: string) => Promise<void> // F2-22: açılan projenin özeti hemen denetlenir
  ozetlerDegisti: (dinleyici: () => void) => () => void // F2-22: liste değişince çağrılır; dönen işlev dinlemeyi bırakır
  programDurumu: () => Promise<ProgramDurumu> // F2-23
  durumDegisti: (dinleyici: () => void) => () => void // F2-23
  degisiklik: (istek: KaydetIstegi) => Promise<DegisiklikSonucu> // F2-24: otomatik kayıt
}
