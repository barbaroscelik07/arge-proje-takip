import { bilgiAlaniDegeri, projeTurunuDegistir, type BilgiDosyasiVerisi } from './bilgiBolumleri'

// F2-29: Projeler tablosunda düzenlenen altı alan (TASARIM.md "Projeler tablosunda düzenleme"). Hepsi genel dosyasındadır.
// Adlar özetteki (ozetIcerigi.ts) adlarla aynıdır.
export const TABLO_ALANLARI = {
  durum: 'genel',
  oncelik: 'genel',
  proje_turu: 'genel',
  formulasyon_sorumlusu: 'sorumlular',
  analitik_sorumlusu: 'sorumlular',
  hedef_bitis_tarihi: 'genel'
} as const // alan → Bilgiler bölümü
export type TabloAlani = keyof typeof TABLO_ALANLARI
export type TabloDegeri = string | number | null

const DURUMLAR = ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı', 'Tamamlandı', 'İptal edildi'] // TASARIM.md "Proje durumları, öncelik ve menü"

export const tabloAlaniMi = (alan: unknown): alan is TabloAlani => typeof alan === 'string' && Object.hasOwn(TABLO_ALANLARI, alan)

// Yazılabilir değer mi. Boş değer null'dur: durum girilmemiş, öncelik "Belirlenmedi", öteki alanlar boş.
export function tabloDegeriGecerli(alan: TabloAlani, deger: unknown): deger is TabloDegeri {
  if (deger === null) return true
  if (alan === 'oncelik') return typeof deger === 'number' && Number.isInteger(deger) && deger >= 1 && deger <= 5
  if (typeof deger !== 'string') return false
  if (alan === 'durum') return DURUMLAR.includes(deger)
  if (alan === 'hedef_bitis_tarihi') return /^\d{4}-\d{2}-\d{2}$/.test(deger)
  return deger.trim() !== ''
}

// İki değer aynı mı. Boş metin, null ve olmayan alan aynıdır; öncelik "1" metni 1 sayısıyla aynıdır.
export function ayniTabloDegeri(alan: TabloAlani, a: unknown, b: unknown): boolean {
  const duz = (v: unknown): unknown => {
    const m = typeof v === 'string' ? v.trim() : v
    if (m === '' || m === undefined || m === null) return null
    return alan === 'oncelik' ? Number(m) : m
  }
  return duz(a) === duz(b)
}

export const tabloAlaniDegeri = (genel: unknown, alan: TabloAlani): unknown => bilgiAlaniDegeri(genel, TABLO_ALANLARI[alan], alan)

// Alanın değerini değiştirir; girdi değişmez. Alan projede yoksa (kullanıcı silmiş) null döner. Proje türü eski projede
// yoksa oluşturulur (F2-12a).
export function tabloAlaniniDegistir(genel: BilgiDosyasiVerisi, alan: TabloAlani, deger: unknown): BilgiDosyasiVerisi | null {
  const yeni = alan === 'proje_turu' ? projeTurunuDegistir(genel, null) : structuredClone(genel)
  const a = yeni.bilgiBolumleri?.[TABLO_ALANLARI[alan]]?.alanlar?.[alan]
  if (a === undefined) return null
  a.deger = deger ?? null
  return yeni
}
