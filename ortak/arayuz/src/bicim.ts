import type { Okunan } from './YaziliGiris'

// Ekrandaki yazılış ile kayıttaki değer arasındaki çeviri. Sayılar virgüllü yazılır ve number olarak verilir; tarihler
// GG.AA.YYYY yazılır ve "YYYY-AA-GG" metni olarak verilir.

export function sayiYaz(sayi: number | null): string {
  return sayi === null ? '' : sayi.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 20 })
}

// Nokta kabul edilmez: "1.250" bir kişi için 1250, başka biri için 1,25'tir. Program tahmin etmez, sorar.
export function sayiOku(metin: string): Okunan<number | null> {
  const m = metin.trim()
  if (m === '') return { deger: null }
  if (/^[-−]?\d+(,\d+)?$/.test(m)) return { deger: Number(m.replace('−', '-').replace(',', '.')) }
  return { hata: m.includes('.') ? 'Nokta kullanmayın; ondalığı virgülle yazın (ör. 2,5).' : 'Bir sayı yazın (ör. 2,5).' }
}

export function tarihYaz(tarih: string | null): string {
  if (tarih === null) return ''
  const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tarih)
  return p ? `${p[3]}.${p[2]}.${p[1]}` : tarih
}

export function tarihOku(metin: string): Okunan<string | null> {
  const m = metin.trim()
  if (m === '') return { deger: null }
  const p = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(m)
  if (p) {
    const [gun, ay, yil] = [Number(p[1]), Number(p[2]), Number(p[3])]
    // 31.02 gibi olmayan günler Date içinde sonraki aya kayar; kayan tarih kabul edilmez.
    const t = new Date(Date.UTC(yil, ay - 1, gun))
    if (yil >= 1900 && t.getUTCMonth() === ay - 1 && t.getUTCDate() === gun) return { deger: t.toISOString().slice(0, 10) }
  }
  return { hata: 'Tarihi GG.AA.YYYY olarak yazın (ör. 15.03.2027).' }
}

// Ay ve yıl (SKT): ekranda AA.YYYY, kayıtta "YYYY-AA".
export function ayYaz(ay: string | null): string {
  const p = /^(\d{4})-(\d{2})$/.exec(ay ?? '')
  return p ? `${p[2]}.${p[1]}` : (ay ?? '')
}

export function ayOku(metin: string): Okunan<string | null> {
  const m = metin.trim()
  if (m === '') return { deger: null }
  const p = /^(\d{1,2})\.(\d{4})$/.exec(m)
  if (p && Number(p[1]) >= 1 && Number(p[1]) <= 12 && Number(p[2]) >= 1900) return { deger: `${p[2]}-${p[1].padStart(2, '0')}` }
  return { hata: 'Ay ve yılı AA.YYYY olarak yazın (ör. 06.2029).' }
}

// Kayıt zamanı (ISO 8601) bilgisayarın saatine göre GG.AA.YYYY SS:DD yazılır. Okunamayan metin olduğu gibi gösterilir.
export function zamanYaz(zaman: string): string {
  const t = new Date(zaman)
  if (Number.isNaN(t.getTime())) return zaman
  const iki = (n: number) => String(n).padStart(2, '0')
  return `${iki(t.getDate())}.${iki(t.getMonth() + 1)}.${t.getFullYear()} ${iki(t.getHours())}:${iki(t.getMinutes())}`
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']

// "2026-12" → "Aralık 2026"
export function ayAdiYaz(ay: string): string {
  const p = /^(\d{4})-(\d{2})$/.exec(ay)
  return p && AYLAR[Number(p[2]) - 1] ? `${AYLAR[Number(p[2]) - 1]} ${p[1]}` : ay
}

// "2026-12" → "Ara"
export const kisaAyYaz = (ay: string): string => ayAdiYaz(ay).slice(0, 3)

// "2026-12-28" → "28 Aralık 2026 Pazartesi"
export function uzunTarihYaz(tarih: string): string {
  const t = new Date(`${tarih}T00:00:00Z`)
  return Number.isNaN(t.getTime()) ? tarih : `${t.getUTCDate()} ${ayAdiYaz(tarih.slice(0, 7))} ${GUNLER[t.getUTCDay()]}`
}
