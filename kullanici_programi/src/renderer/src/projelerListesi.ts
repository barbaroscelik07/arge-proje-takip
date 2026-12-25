import type { OzetSatiri, ProjeOzeti } from '../../kopru'
import { ONCELIKLER, PROJE_DURUMLARI, type Oncelik, type OzetNoktasi, type ProjeDurumu, type TabloSirasi } from '@arge/arayuz'

// F2-26: Projeler ekranının listesi: özetlerden satırlar, durum sayıları, arama ve sıralama. İlerleme burada
// hesaplanmaz; özetten okunur (E6).

export interface IlerlemeDegeri {
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null
}

export const BELIRLENMEDI = 'Belirlenmedi' // önceliği girilmemiş proje

export interface ProjeSatiri {
  kimlik: string
  ozet: unknown // özet kaydındaki hali (F2-29)
  ozetVar: boolean // geçerli özet yoksa proje numarasıyla görünür, yalnızca Toplam'da sayılır
  ad: string // ürün adı; yazılmamışsa proje numarası
  form: string
  etkinMaddeler: string[]
  durum: ProjeDurumu | null
  oncelik: Oncelik
  tur: string
  genel: IlerlemeDegeri | null
  pm: IlerlemeDegeri | null
  formulasyon: string
  analitik: string
  analist: string
  hedefBitis: string | null
  copte: string | null // F3-24: çöp kutusundaysa taşındığı zaman (ISO 8601)
}

export const metin = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const ilerleme = (v: unknown): IlerlemeDegeri | null => {
  const i = v as Partial<IlerlemeDegeri> | null | undefined
  return typeof i?.tamamlanan === 'number' && typeof i.uygulanabilir === 'number' ? { tamamlanan: i.tamamlanan, uygulanabilir: i.uygulanabilir, yuzde: i.yuzde ?? null } : null
}

export function oncelikOku(v: unknown): Oncelik {
  return ONCELIKLER.find((o) => o === Number(metin(v) || v)) ?? null
}

// Durumu henüz girilmemiş proje "Başlamadı"dır (görevlerdeki kural, F2-18).
export function durumOku(v: unknown): ProjeDurumu | null {
  const m = metin(v)
  if (m === '') return 'Başlamadı'
  return Object.hasOwn(PROJE_DURUMLARI, m) ? (m as ProjeDurumu) : null
}

export function projeSatiri({ kimlik, ozet }: OzetSatiri): ProjeSatiri {
  const ozetVar = typeof ozet === 'object' && ozet !== null
  const o = (ozetVar ? ozet : {}) as Partial<ProjeOzeti>
  return {
    kimlik,
    ozet,
    ozetVar,
    ad: metin(o.urun_adi) || kimlik,
    form: metin(o.farmasotik_form),
    etkinMaddeler: Array.isArray(o.etkin_maddeler) ? o.etkin_maddeler.map(metin).filter((m) => m !== '') : [],
    durum: ozetVar ? durumOku(o.durum) : null,
    oncelik: oncelikOku(o.oncelik),
    tur: metin(o.proje_turu),
    genel: ilerleme(o.genel_ilerleme),
    pm: ilerleme(o.pm_ilerlemesi),
    formulasyon: metin(o.formulasyon_sorumlusu),
    analitik: metin(o.analitik_sorumlusu),
    analist: metin(o.analist),
    hedefBitis: metin(o.hedef_bitis_tarihi) || null,
    copte: metin(o.copte) || null
  }
}

// Durum özet kartları (TASARIM.md "Proje durumları, öncelik ve menü"): Yarım kaldı ve İptal tek karttadır.
const KARTLAR: { ad: string; nokta: OzetNoktasi; durumlar: ProjeDurumu[] }[] = [
  { ad: 'Başlamadı', nokta: 'baslamadi', durumlar: ['Başlamadı'] },
  { ad: 'Devam ediyor', nokta: 'suruyor', durumlar: ['Devam ediyor'] },
  { ad: 'Beklemede', nokta: 'beklemede', durumlar: ['Beklemede'] },
  { ad: 'Tamamlandı', nokta: 'tamamlandi', durumlar: ['Tamamlandı'] },
  { ad: 'Yarım kaldı / İptal', nokta: 'pasif', durumlar: ['Yarım kaldı', 'İptal edildi'] }
]

export function durumKartlari(satirlar: readonly ProjeSatiri[]): { ad: string; sayi: number; nokta?: OzetNoktasi }[] {
  return [
    { ad: 'Toplam proje', sayi: satirlar.length },
    ...KARTLAR.map(({ ad, nokta, durumlar }) => ({ ad, nokta, sayi: satirlar.filter((s) => s.durum !== null && durumlar.includes(s.durum)).length }))
  ]
}

const kucuk = (m: string): string => m.trim().toLocaleLowerCase('tr-TR')

// Arama: ürün adı, etkin madde, farmasötik form ve üç sorumlu.
export function ara(satirlar: readonly ProjeSatiri[], aranan: string): ProjeSatiri[] {
  const a = kucuk(aranan)
  return satirlar.filter((s) => a === '' || [s.ad, s.form, ...s.etkinMaddeler, s.formulasyon, s.analitik, s.analist].some((m) => kucuk(m).includes(a)))
}

const no = (s: ProjeSatiri): number => Number(s.kimlik.replace(/^P-/, ''))
const DURUM_SIRASI = Object.keys(PROJE_DURUMLARI)
const SIRALAMA_DEGERI: Record<string, (s: ProjeSatiri) => string | number | null> = {
  proje: (s) => (s.ozetVar ? s.ad : null),
  durum: (s) => (s.durum === null ? null : DURUM_SIRASI.indexOf(s.durum)),
  oncelik: (s) => s.oncelik,
  proje_turu: (s) => s.tur || null,
  genel: (s) => s.genel?.yuzde ?? null,
  pm: (s) => s.pm?.yuzde ?? null,
  formulasyon_sorumlusu: (s) => s.formulasyon || null,
  analitik_sorumlusu: (s) => s.analitik || null,
  hedef_bitis_tarihi: (s) => s.hedefBitis,
  copte: (s) => s.copte
}

// Sıralama seçilmemişse proje numarasına göre. Boş değerler iki yönde de sonda; eşitlikte proje numarası.
export function sirala(satirlar: readonly ProjeSatiri[], siralama: TabloSirasi | null): ProjeSatiri[] {
  const deger = siralama === null ? undefined : SIRALAMA_DEGERI[siralama.sutun]
  const yon = siralama?.yon === 'azalan' ? -1 : 1
  return [...satirlar].sort((x, y) => {
    const a = deger?.(x) ?? null
    const b = deger?.(y) ?? null
    if (a !== b) {
      if (a === null) return 1
      if (b === null) return -1
      const fark = typeof a === 'string' ? a.localeCompare(String(b), 'tr-TR', { numeric: true, sensitivity: 'base' }) : a - Number(b)
      if (fark !== 0) return fark * yon
    }
    return no(x) - no(y)
  })
}

// Hedef bitişi geçmiş ve sürmesi beklenen proje (A4: tamamlanan ve iptal edilen projede kırmızı yazılmaz).
export function gecikti(s: ProjeSatiri, bugun: string): boolean {
  return s.hedefBitis !== null && s.hedefBitis < bugun && s.durum !== 'Tamamlandı' && s.durum !== 'İptal edildi'
}

// Bugünün tarihi (bilgisayarın saatine göre), "YYYY-AA-GG".
export function bugunTarihi(simdi = new Date()): string {
  const iki = (n: number): string => String(n).padStart(2, '0')
  return `${simdi.getFullYear()}-${iki(simdi.getMonth() + 1)}-${iki(simdi.getDate())}`
}
