import { adAnahtari } from './malzeme.js'

// Proje adını bulma ve iki dosyayı eşleştirme (TASARIM "Excel'den aktarma ekranları", 1. Dosyalar).

// Dosya adından ad çıkarırken atılan genel sözcükler ve dosyalar arasında ortak olan sözcükler.
// Karşılaştırma adAnahtari iledir: "TIMELINE", "TAKIP" ve "ÜRÜN" de bulunur.
const GENEL_SOZCUKLER = ['yeni', 'urun', 'detay', 'takip', 'timeline', 'durum', 'proje']

function sozcukler(metin: string): string[] {
  return metin.split(/[\s_\-.()\[\]]+/u).filter((x) => x !== '')
}

// Bütün dosyalarda ortak olan sözcükler (en az iki dosya varsa).
export function ortakSozcukler(dosyaAdlari: string[]): Set<string> {
  if (dosyaAdlari.length < 2) return new Set()
  const kumeler = dosyaAdlari.map((d) => new Set(sozcukler(d.replace(/\.xlsx?$/i, '')).map(adAnahtari)))
  const ilk = [...kumeler[0]!]
  return new Set(ilk.filter((x) => kumeler.every((k) => k.has(x))))
}

// Dosya adından ad: genel sözcükler ve ortak sözcükler çıkarılır. Kalan yoksa null.
export function dosyaAdindanAd(dosyaAdi: string, ortak: Set<string>): string | null {
  const kalan = sozcukler(dosyaAdi.replace(/\.xlsx?$/i, ''))
    .filter((x) => !GENEL_SOZCUKLER.includes(adAnahtari(x)) && !ortak.has(adAnahtari(x)))
  return kalan.length > 0 ? kalan.join(' ') : null
}

export type AdKaynagi = 'timeline-urun' | 'timeline-baslik' | 'durum-ilk-hucre' | 'dosya-adi'

// Sırayla: Timeline Ürün Adı, Timeline başlığı (yer tutucu değilse), durum dosyasının ilk hücresi, dosya adı.
export function projeAdiBul(girdi: {
  timelineUrunAdi?: string | null
  timelineBaslik?: string | null
  durumIlkHucre?: string | null
  dosyaAdi: string
}, ortak: Set<string>): { ad: string | null; kaynak: AdKaynagi | null } {
  const adaYaz = (v: string | null | undefined) => (v && v.trim() !== '' && !/^\[.*\]$/.test(v.trim()) ? v.trim() : null)
  const urun = adaYaz(girdi.timelineUrunAdi)
  if (urun) return { ad: urun, kaynak: 'timeline-urun' }
  const baslik = adaYaz(girdi.timelineBaslik)
  if (baslik) return { ad: baslik, kaynak: 'timeline-baslik' }
  const durum = adaYaz(girdi.durumIlkHucre)
  if (durum) return { ad: durum, kaynak: 'durum-ilk-hucre' }
  // Tek ürünün iki dosyasında ad ortak sözcük sayılıp silinebilir; o zaman ortak sözcüksüz denenir.
  const dosya = dosyaAdindanAd(girdi.dosyaAdi, ortak) ?? dosyaAdindanAd(girdi.dosyaAdi, new Set())
  return dosya ? { ad: dosya, kaynak: 'dosya-adi' } : { ad: null, kaynak: null }
}

export interface EslesmeGirdisi {
  dosyaAdi: string
  ad: string | null
}

export interface EslesmeSatiri {
  timeline: string | null     // Timeline dosya adı
  durum: string | null        // durum dosya adı
  ad: string | null           // gösterilen proje adı (Timeline'dan ya da durum'dan)
  adiKontrolEt: boolean       // "Adı kontrol edin" yazılır
  programdaVar: boolean       // aynı adlı proje programda varsa "Programda var" ve Atla seçili
}

function anahtar(ad: string | null): string {
  return ad === null ? '' : adAnahtari(ad).replace(/\s+/g, '')
}

// Eşleştirme: önce bütün aynı adlar eşleşir (büyük/küçük harf, Türkçe harf ve boşluk farkı sayılmaz). Sonra kalanlarda
// biri ötekinin içinde geçiyorsa ve iki dosya da birbirinin tek adayıysa eşleşir ama "Adı kontrol edin" yazar.
// Ötekiler ayrı satır olur. Aynı ad birden çok dosyada varsa sırayla eşleşir ve adı kontrol edilir.
export function dosyalariEsle(timeline: EslesmeGirdisi[], durum: EslesmeGirdisi[], programdakiAdlar: string[] = []): EslesmeSatiri[] {
  const programda = new Set(programdakiAdlar.map(anahtar))
  const eslesen = new Map<EslesmeGirdisi, { durum: EslesmeGirdisi; kontrol: boolean }>()
  const bostaT = new Set(timeline.filter((t) => anahtar(t.ad) !== ''))
  const bostaD = new Set(durum.filter((d) => anahtar(d.ad) !== ''))
  const esle = (t: EslesmeGirdisi, d: EslesmeGirdisi, kontrol: boolean) => {
    eslesen.set(t, { durum: d, kontrol })
    bostaT.delete(t)
    bostaD.delete(d)
  }
  const ayniAdli = (liste: EslesmeGirdisi[], ad: string | null) => liste.filter((x) => anahtar(x.ad) === anahtar(ad)).length

  for (const t of timeline) {
    const d = bostaT.has(t) ? [...bostaD].find((x) => anahtar(x.ad) === anahtar(t.ad)) : undefined
    if (d) esle(t, d, ayniAdli(timeline, t.ad) > 1 || ayniAdli(durum, t.ad) > 1)
  }

  const icerir = (a: EslesmeGirdisi, b: EslesmeGirdisi) => anahtar(a.ad).includes(anahtar(b.ad)) || anahtar(b.ad).includes(anahtar(a.ad))
  const tekAdaylar = [...bostaT].flatMap((t) => {
    const adaylar = [...bostaD].filter((d) => icerir(t, d))
    return adaylar.length === 1 && [...bostaT].filter((x) => icerir(x, adaylar[0]!)).length === 1 ? [[t, adaylar[0]!] as const] : []
  })
  tekAdaylar.forEach(([t, d]) => esle(t, d, true))

  const satir = (t: EslesmeGirdisi | null, d: EslesmeGirdisi | null, adiKontrolEt: boolean): EslesmeSatiri => {
    const ad = t?.ad ?? d?.ad ?? null
    return { timeline: t?.dosyaAdi ?? null, durum: d?.dosyaAdi ?? null, ad, adiKontrolEt, programdaVar: ad !== null && programda.has(anahtar(ad)) }
  }
  const eslesenDurum = new Set([...eslesen.values()].map((e) => e.durum))
  return [
    ...timeline.map((t) => satir(t, eslesen.get(t)?.durum ?? null, eslesen.get(t)?.kontrol ?? false)),
    ...durum.filter((d) => !eslesenDurum.has(d)).map((d) => satir(null, d, false))
  ]
}
