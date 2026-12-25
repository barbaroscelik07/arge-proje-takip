import type { HamDeger } from './sayfa.js'
import { bosTarihMi, EN_ERKEN_YIL } from './bos.js'
import type { AktarimMiktar } from './model.js'
import { birimYaz } from '../../../veri/src/index.js'
import type { HamBolum } from './timeline.js'

// Boş ya da yer tutucu olmayan metin; boşsa null.
export function metinOku(v: HamDeger): string | null {
  if (v === null) return null
  const s = typeof v === 'string' ? v.trim() : String(v)
  if (s === '' || /^\[[^\]]*\]$/.test(s)) return null
  return s
}

// Tarih hücresi: 0 / 00:00 ve boş tarihler null; gerçek tarih yerel yyyy-aa-gg olarak. "27.04.2026" ya da "27,04,2026"
// gibi metin olarak yazılmış tam tarih ve tarih biçimi verilmemiş hücredeki Excel gün sayısı da okunur; başka değer null
// döner (notlara gider).
export function tarihOku(v: HamDeger): string | null {
  if (typeof v === 'number') return v >= ILK_GUN_SAYISI && v < SON_GUN_SAYISI ? tarihOku(new Date(1899, 11, 30 + Math.floor(v))) : null
  if (typeof v === 'string') {
    const m = /^(\d{1,2})[.,/-](\d{1,2})[.,/-](\d{4})$/.exec(v.trim())
    return m ? takvimTarihi(Number(m[3]), Number(m[2]), Number(m[1])) : null
  }
  if (!(v instanceof Date) || bosTarihMi(v)) return null
  const yil = v.getFullYear()
  const ay = String(v.getMonth() + 1).padStart(2, '0')
  const gun = String(v.getDate()).padStart(2, '0')
  return `${yil}-${ay}-${gun}`
}

const ILK_GUN_SAYISI = 36_526 // 01.01.2000
const SON_GUN_SAYISI = 73_051 // 01.01.2100

// Takvimde olan tarih yyyy-aa-gg olarak; 31.02 gibi olmayan tarih null.
export function takvimTarihi(yil: number, ay: number, gun: number): string | null {
  const t = new Date(yil, ay - 1, gun)
  if (yil < EN_ERKEN_YIL || t.getFullYear() !== yil || t.getMonth() !== ay - 1 || t.getDate() !== gun) return null
  return `${yil}-${String(ay).padStart(2, '0')}-${String(gun).padStart(2, '0')}`
}

// Son kullanma tarihi: tarih ya da "03.2028" gibi ay ve yıl. Programda SKT ay ve yıldır: yyyy-aa döner.
export function sktOku(v: HamDeger): string | null {
  const m = typeof v === 'string' ? /^(\d{1,2})[.,/-](\d{4})$/.exec(v.trim()) : null
  return (m ? takvimTarihi(Number(m[2]), Number(m[1]), 1) : tarihOku(v))?.slice(0, 7) ?? null
}

// Sayı: sayı ya da virgüllü/noktalı sayı metni; değilse null.
export function sayiOku(v: HamDeger): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  const n = Number(v.trim().replace(',', '.'))
  return v.trim() !== '' && Number.isFinite(n) ? n : null
}

// Miktar hücresi: "2 kg" → {deger: 2, birim: 'kg'}; birim yazılmamışsa birim null (çağıran uyarır).
// Sayı ya da sayı metni değilse null.
export function miktarOku(v: HamDeger): AktarimMiktar | null {
  if (typeof v === 'number') return Number.isFinite(v) ? { deger: v, birim: null } : null
  if (typeof v !== 'string') return null
  const m = v.trim().match(/^(\d+(?:[.,]\d+)?)\s*([^\d\s].*)?$/)
  if (!m) return null
  return { deger: Number(m[1]!.replace(',', '.')), birim: m[2] ? birimYaz(m[2].trim()) : null }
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

// Model değerinin soru ve notlardaki yazılışı: tarih gg.aa.yyyy, miktar "2 kg", sayı virgüllü.
export function degerYazisi(v: unknown, alan = ''): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'number') return String(v).replace('.', ',')
  // Yalnızca tarih alanları çevrilir: "2024-05" gibi bir lot ya da belge no olduğu gibi kalır.
  if (typeof v === 'string') return /(Tarihi|Baslangic|Bitis|skt)$/.test(alan) ? v.split('-').reverse().join('.') : v
  if (Array.isArray(v)) return v.map((x) => degerYazisi(x)).join(', ')
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('deger' in o) return [o['deger'], o['birim']].map((x) => degerYazisi(x)).filter((x) => x !== '').join(' ')
    if ('belgeNo' in o) return o['var'] ? degerYazisi(o['belgeNo']) || 'Var' : 'Yok'
    if ('d10' in o) return ['d10', 'd50', 'd90'].map((k) => degerYazisi(o[k]) || '—').join(' / ')
    if ('rol' in o) return degerYazisi(o['ad'])
  }
  return String(v)
}
