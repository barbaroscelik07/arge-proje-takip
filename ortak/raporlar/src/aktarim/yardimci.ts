import type { HamDeger } from './sayfa.js'
import { bosTarihMi } from './bos.js'
import type { HamBolum } from './timeline.js'

// Boş ya da yer tutucu olmayan metin; boşsa null.
export function metinOku(v: HamDeger): string | null {
  if (v === null) return null
  const s = typeof v === 'string' ? v.trim() : String(v)
  if (s === '' || /^\[[^\]]*\]$/.test(s)) return null
  return s
}

// Tarih hücresi: 0 / 00:00 ve boş tarihler null; gerçek tarih yerel yyyy-aa-gg olarak.
export function tarihOku(v: HamDeger): string | null {
  if (!(v instanceof Date) || bosTarihMi(v)) return null
  const yil = v.getFullYear()
  const ay = String(v.getMonth() + 1).padStart(2, '0')
  const gun = String(v.getDate()).padStart(2, '0')
  return `${yil}-${ay}-${gun}`
}

// Sayı: sayı ya da virgüllü/noktalı sayı metni; değilse null.
export function sayiOku(v: HamDeger): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const n = Number(v.trim().replace(',', '.'))
  return v.trim() !== '' && Number.isFinite(n) ? n : null
}

// Bölüm başlığının önekiyle bölüm bulma (başlık satırı büyük harfle yazılı olduğu için önek yeterlidir).
export function bolumBul(bolumler: HamBolum[], onek: string): HamBolum | undefined {
  return bolumler.find((b) => b.baslik.startsWith(onek))
}

export interface TabloBasligi {
  satir: number                      // bölüm içindeki satır indeksi
  sutunlar: Map<string, number>      // başlık metni → A'dan başlayan indeks (0 = A)
}

// Bir bölümde en az iki bilinen başlığı taşıyan satır tablo başlığıdır.
export function tabloBasligi(bolum: HamBolum, bilinen: string[]): TabloBasligi | null {
  for (let i = 0; i < bolum.satirlar.length; i++) {
    const satir = bolum.satirlar[i]!
    const sutunlar = new Map<string, number>()
    satir.forEach((v, idx) => {
      if (typeof v === 'string' && bilinen.includes(v.trim())) sutunlar.set(v.trim(), idx)
    })
    if (sutunlar.size >= 2) return { satir: i, sutunlar }
  }
  return null
}

// Tablo başlığının altındaki satırlar (başlığın kendisi hariç).
export function tabloVeriSatirlari(bolum: HamBolum, baslik: TabloBasligi): HamDeger[][] {
  return bolum.satirlar.slice(baslik.satir + 1)
}

// Satırdaki bir başlığın değeri; başlık yoksa ya da hücre boşsa null (yer tutucu da boş sayılır).
export function hucre(satir: HamDeger[], baslik: TabloBasligi, ad: string): HamDeger {
  const idx = baslik.sutunlar.get(ad)
  return idx === undefined ? null : (satir[idx] ?? null)
}
