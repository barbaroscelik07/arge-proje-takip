import { PROJE_DURUMLARI, tarihYaz } from '@arge/arayuz'
import type { HucreDegisikligi, OzetSatiri, TabloAlani, TabloDegeri } from '../../kopru'
import { BELIRLENMEDI, projeSatiri, type ProjeSatiri } from './projelerListesi'

// F2-29: Tabloda düzenlenen sütunlar. Ekranda gösterilen değer (alanDegeri) ile özetteki hali (ozetDegeri) ayrıdır:
// ör. durumu girilmemiş proje "Başlamadı" görünür. Kayda "görülen" olarak özetteki hal gönderilir.
export const DUZENLENEN_SUTUNLAR = {
  durum: 'Durum',
  oncelik: 'Öncelik',
  proje_turu: 'Tür',
  formulasyon_sorumlusu: 'Formülasyon',
  analitik_sorumlusu: 'Analitik',
  hedef_bitis_tarihi: 'Hedef bitiş'
} as const satisfies Record<TabloAlani, string>

export const duzenlenenMi = (sutun: string): sutun is TabloAlani => Object.hasOwn(DUZENLENEN_SUTUNLAR, sutun)

// Bir işlemde bir projede değişen hücreler.
export interface ProjeDegisikligi {
  kimlik: string
  hucreler: HucreDegisikligi[]
}

// Değişen sütunların adları, tablodaki sırayla (onay yazısı için).
export const sutunAdlari = (degisiklikler: readonly ProjeDegisikligi[]): string =>
  Object.entries(DUZENLENEN_SUTUNLAR)
    .filter(([alan]) => degisiklikler.some((d) => d.hucreler.some((h) => h.alan === alan)))
    .map(([, ad]) => ad)
    .join(', ')

export const DURUM_SECENEKLERI = Object.keys(PROJE_DURUMLARI)
export const ONCELIK_SECENEKLERI = ['1', '2', '3', '4', '5', BELIRLENMEDI]

export const oncelikYazisi = (o: ProjeSatiri['oncelik']): string => (o === null ? BELIRLENMEDI : String(o))
export const oncelikDegeri = (yazi: string): number | null => (yazi === '' || yazi === BELIRLENMEDI ? null : Number(yazi))

// Ekranda gösterilen değer; boşsa null.
export function alanDegeri(s: ProjeSatiri, alan: TabloAlani): TabloDegeri {
  switch (alan) {
    case 'durum':
      return s.durum
    case 'oncelik':
      return s.oncelik
    case 'proje_turu':
      return s.tur || null
    case 'formulasyon_sorumlusu':
      return s.formulasyon || null
    case 'analitik_sorumlusu':
      return s.analitik || null
    case 'hedef_bitis_tarihi':
      return s.hedefBitis
  }
}

// Özet kaydındaki değer.
export const ozetDegeri = (ozet: unknown, alan: TabloAlani): unknown => (ozet as Partial<Record<TabloAlani, unknown>> | null)?.[alan] ?? null

// Hücrenin değişikliği; gösterilen değer zaten yeni değerse null. Geçerli özeti olmayan proje tabloda değiştirilemez.
export function hucreDegisikligi(s: ProjeSatiri, alan: TabloAlani, yeni: TabloDegeri): HucreDegisikligi | null {
  return !s.ozetVar || alanDegeri(s, alan) === yeni ? null : { alan, gorulen: ozetDegeri(s.ozet, alan), yeni }
}

// Bir alan değerinin ekrandaki yazısı (uyarı ve onay yazıları için).
export function alanYazisi(alan: TabloAlani, deger: unknown): string {
  if (alan === 'oncelik') return deger === null ? BELIRLENMEDI : String(deger)
  if (alan === 'hedef_bitis_tarihi') return tarihYaz(typeof deger === 'string' ? deger : null)
  return typeof deger === 'string' ? deger : ''
}

// ─── Kaydı henüz özete yansımamış değerler ───
// Düzenlenen değer tabloda hemen görünür. Özet o alanda değişince (kayıt özete yansıdı) özetteki değere geçilir. Özet
// değişmeden (ör. değer başka bilgisayarda hemen geri alındı) sonsuza dek kalmasın diye, kaydı bekleyen projeler
// dışında USTTE_KALMA_MS sonra gelen ilk yenilemede de özete geçilir.
export const USTTE_KALMA_MS = 30_000

export interface UsttekiDeger {
  kimlik: string
  alan: TabloAlani
  taban: unknown // düzenleme sırasında özette duran değer
  deger: TabloDegeri
  zaman: number
}

const ozeti = (ozetler: readonly OzetSatiri[], kimlik: string): unknown => ozetler.find((s) => s.kimlik === kimlik)?.ozet ?? null

export function usttekileriSuz(ustteki: readonly UsttekiDeger[], ozetler: readonly OzetSatiri[], sonYenileme: number, kaydiBekleyen: (kimlik: string) => boolean): UsttekiDeger[] {
  return ustteki.filter((u) => ozetDegeri(ozeti(ozetler, u.kimlik), u.alan) === u.taban && (kaydiBekleyen(u.kimlik) || sonYenileme < u.zaman + USTTE_KALMA_MS))
}

export function tabloSatirlari(ozetler: readonly OzetSatiri[], ustteki: readonly UsttekiDeger[]): ProjeSatiri[] {
  return ozetler.map((o) => {
    const buProje = ustteki.filter((u) => u.kimlik === o.kimlik && ozetDegeri(o.ozet, u.alan) === u.taban)
    if (buProje.length === 0 || o.ozet === null) return projeSatiri(o)
    return projeSatiri({ ...o, ozet: { ...(o.ozet as object), ...Object.fromEntries(buProje.map((u) => [u.alan, u.deger])) } })
  })
}
