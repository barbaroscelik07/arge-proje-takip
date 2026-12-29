import { bagliDosya, degerYazisi, KALDIRILMIS_DOKUMAN, type Miktar } from '../../../veri/src/index.js'
import { ayDegeri, BOS, formul, metinDegeri, miktarDegeri, sayiDegeri, tarihDegeri, type Deger } from './gorunum.js'

// F4-04: Programdaki bir değerin Proje Raporu'ndaki hücresi. Her bilgi tek yerde düzenlenir (E 21): düzenlenen hücre
// beyazdır ve "yol"u programdaki yeridir; hesaplanan ya da başka yerden gelen hücre gridir.

// Hücrenin geri aktarırken nasıl okunacağı: metin; tarih; ay (SKT); sayi; miktar (sayı ve birim); coklu (çoklu seçim);
// evet (onay kutusu); adres (internet adresi).
export type HucreTuru = 'metin' | 'tarih' | 'ay' | 'sayi' | 'miktar' | 'coklu' | 'evet' | 'adres'

export interface DuzenlenenHucre { deger: Deger; tur: HucreTuru; yol: string; ilk: unknown } // ilk: programdaki değer
export interface GriHucre { deger: Deger; gri: true }
export type Hucre = DuzenlenenHucre | GriHucre

export const gri = (deger: Deger): GriHucre => ({ deger, gri: true })
// Dosyanın başka bir hücresinden gelen bilgi. O satır Excel'de silinirse hücre boş kalır.
export const griBag = (adres: string, sonuc: Deger): GriHucre => gri(formul(`IFERROR(IF(${adres}="","",${adres}),"")`, sonuc))

const metinMi = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
// Kısa yazı "metin" biçimindedir: Excel "10-12" gibi bir lot numarasını tarihe çevirmesin.
const yaziDegeri = (m: string): Deger => (m.length > 255 || m.includes('\n') ? metinDegeri(m) : { ...metinDegeri(m), numFmt: '@' })

export function metinHucresi(v: unknown, yol: string): DuzenlenenHucre {
  const m = metinMi(v) ? v : v === null || v === undefined || typeof v === 'string' ? null : degerYazisi(v)
  return { deger: m === null ? { ...BOS, numFmt: '@' } : yaziDegeri(m), tur: 'metin', yol, ilk: m }
}
// Boş tarih hücresi de tarih biçimindedir: Excel'de yazılan tarih programdaki gibi görünür.
export const tarihHucresi = (v: unknown, yol: string): DuzenlenenHucre => ({ deger: metinMi(v) ? tarihDegeri(v) : { ...BOS, numFmt: 'dd.mm.yyyy' }, tur: 'tarih', yol, ilk: metinMi(v) ? v : null })
export const ayHucresi = (v: string | null, yol: string): DuzenlenenHucre => ({ deger: metinMi(v) ? ayDegeri(v) : { ...BOS, numFmt: 'mm.yyyy' }, tur: 'ay', yol, ilk: metinMi(v) ? v : null })
export const sayiHucresi = (v: unknown, yol: string): DuzenlenenHucre => {
  const s = typeof v === 'number' && Number.isFinite(v) ? v : null
  return { deger: sayiDegeri(s), tur: 'sayi', yol, ilk: s }
}
export const miktarHucresi = (v: unknown, yol: string): DuzenlenenHucre => {
  const m = typeof v === 'object' && v !== null && typeof (v as Miktar).sayi === 'number' ? { sayi: (v as Miktar).sayi, birim: String((v as Miktar).birim ?? '') } : null
  return { deger: miktarDegeri(m), tur: 'miktar', yol, ilk: m }
}

function dosyaHucresi(v: unknown, yol: string, dokumanlar: unknown): Hucre {
  const b = bagliDosya(v, dokumanlar)
  if (b?.tur === 'dosya') return gri({ value: b.ad })
  if (b?.tur === 'kaldirilmis') return gri({ value: KALDIRILMIS_DOKUMAN })
  return { deger: b === null ? BOS : { value: { text: b.ad || b.adres, hyperlink: b.adres } }, tur: 'adres', yol, ilk: b === null ? null : { adres: b.adres, ad: b.ad } }
}

// Bilgiler sekmesindeki alanın ya da sütunun türüne göre hücresi. dokumanlar: projenin dokumanlar bölümü.
export function bilgiHucresi(tur: string, v: unknown, yol: string, dokumanlar: unknown): Hucre {
  switch (tur) {
    case 'tarih':
      return tarihHucresi(v, yol)
    case 'sayi':
      return sayiHucresi(v, yol)
    case 'oncelik':
      return sayiHucresi(metinMi(v) ? Number(v) : v, yol)
    case 'sayi_birim':
      return miktarHucresi(v, yol)
    case 'coklu_secim': {
      const l = Array.isArray(v) && v.length > 0 ? v.map(String) : null
      return { deger: metinDegeri(l?.join('; ')), tur: 'coklu', yol, ilk: l }
    }
    case 'onay_kutusu':
      return { deger: v === true ? { value: 'Evet' } : BOS, tur: 'evet', yol, ilk: v === true }
    case 'dosya':
      return dosyaHucresi(v, yol, dokumanlar)
    case 'proje': // ana proje programda henüz seçilemiyor (Faz 6)
      return gri(metinDegeri(degerYazisi(v)))
    default:
      return metinHucresi(v, yol)
  }
}

// Hücrenin görünen yazısı (satır yüksekliği için).
export function gorunenYazi({ value }: Deger): string {
  const v = typeof value === 'object' && value !== null && 'result' in value ? value.result : value
  if (typeof v === 'object' && v !== null) return 'text' in v ? String(v.text) : '00.00.0000'
  return v === null || v === undefined ? '' : String(v)
}
