import { adAnahtari } from './malzeme.js'

// Proje adını bulma ve iki dosyayı eşleştirme (TASARIM "Excel'den aktarma ekranları", 1. Dosyalar).

// Dosya adından ad çıkarırken atılan genel sözcükler ve dosyalar arasında ortak olan sözcükler.
const GENEL_SOZCUKLER = ['yeni', 'ürün', 'urun', 'detay', 'takip', 'timeline', 'durum', 'proje']

function sozcukler(metin: string): string[] {
  return metin.split(/[\s_\-.()\[\]]+/u).filter((x) => x !== '')
}

// Bütün dosyalarda ortak olan sözcükler (en az iki dosya varsa).
export function ortakSozcukler(dosyaAdlari: string[]): Set<string> {
  if (dosyaAdlari.length < 2) return new Set()
  const kumeler = dosyaAdlari.map((d) => new Set(sozcukler(d.replace(/\.xlsx?$/i, '')).map((x) => x.toLocaleLowerCase('tr-TR'))))
  const ilk = [...kumeler[0]!]
  return new Set(ilk.filter((x) => kumeler.every((k) => k.has(x))))
}

// Dosya adından ad: genel sözcükler ve ortak sözcükler çıkarılır. Kalan yoksa null.
export function dosyaAdindanAd(dosyaAdi: string, ortak: Set<string>): string | null {
  const kalan = sozcukler(dosyaAdi.replace(/\.xlsx?$/i, ''))
    .filter((x) => !GENEL_SOZCUKLER.includes(x.toLocaleLowerCase('tr-TR')) && !ortak.has(x.toLocaleLowerCase('tr-TR')))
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

// Eşleştirme: adlar aynıysa (büyük/küçük harf, Türkçe harf ve boşluk farkı sayılmaz) eşleşir.
// Biri ötekinin içinde geçiyorsa ve tek adaysa eşleşir ama "Adı kontrol edin" yazar. Kalanlar ayrı satır olur.
export function dosyalariEsle(timeline: EslesmeGirdisi[], durum: EslesmeGirdisi[], programdakiAdlar: string[] = []): EslesmeSatiri[] {
  const programda = new Set(programdakiAdlar.map(anahtar))
  const satirlar: EslesmeSatiri[] = []
  const kullanilanDurum = new Set<number>()

  const satirOlustur = (t: EslesmeGirdisi | null, d: EslesmeGirdisi | null, kontrol: boolean): EslesmeSatiri => {
    const ad = t?.ad ?? d?.ad ?? null
    return {
      timeline: t?.dosyaAdi ?? null,
      durum: d?.dosyaAdi ?? null,
      ad,
      adiKontrolEt: kontrol,
      programdaVar: ad !== null && programda.has(anahtar(ad))
    }
  }

  for (const t of timeline) {
    const ta = anahtar(t.ad)
    if (ta === '') { satirlar.push(satirOlustur(t, null, false)); continue }
    const tamAdaylar = durum.map((d, i) => ({ d, i })).filter(({ d, i }) => !kullanilanDurum.has(i) && anahtar(d.ad) === ta)
    if (tamAdaylar.length >= 1) {
      kullanilanDurum.add(tamAdaylar[0]!.i)
      satirlar.push(satirOlustur(t, tamAdaylar[0]!.d, false))
      continue
    }
    const icerenAdaylar = durum.map((d, i) => ({ d, i })).filter(({ d, i }) => {
      const da = anahtar(d.ad)
      return !kullanilanDurum.has(i) && da !== '' && (ta.includes(da) || da.includes(ta))
    })
    if (icerenAdaylar.length === 1) {
      kullanilanDurum.add(icerenAdaylar[0]!.i)
      satirlar.push(satirOlustur(t, icerenAdaylar[0]!.d, true))
      continue
    }
    satirlar.push(satirOlustur(t, null, false))
  }
  durum.forEach((d, i) => {
    if (!kullanilanDurum.has(i)) satirlar.push(satirOlustur(null, d, false))
  })
  return satirlar
}
