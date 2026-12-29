import type ExcelJS from 'exceljs'
import { degerYazisi, internetAdresiGecerli, type Miktar } from '../../../veri/src/index.js'
import { miktarOku, sayiOku, sktOku, takvimTarihi } from '../aktarim/yardimci.js'
import { adAnahtari } from '../aktarim/malzeme.js'
import type { HucreTuru } from './deger.js'

// F5-43: Excel'de değiştirilmiş hücrenin programdaki değere çevrilmesi (deger.ts'in tersi). Okunamayan değer null değil
// undefined döner: hücre boşaltılmış sayılmasın, uyarı yazılsın (E 23).

export interface HamHucre {
  v: string | number | boolean | Date | null // formülde sonuç
  hata: string | null // "#AD?" gibi
  formul: string | null
  adres: string | null // köprü
  bicim: string // sayı biçimi
}
const BOS_HUCRE: HamHucre = { v: null, hata: null, formul: null, adres: null, bicim: '' }

const metne = (v: unknown): string => (typeof v === 'object' && v !== null && 'richText' in v ? (v.richText as Array<{ text: string }>).map((t) => t.text).join('') : String(v ?? ''))

export function hamHucre(h: ExcelJS.Cell): HamHucre {
  if (h.isMerged && h.master.address !== h.address) return BOS_HUCRE // birleşik alanın değeri sol üst hücrededir
  const formul = h.formula ? h.formula : null
  let v: unknown = formul === null ? h.value : h.result
  const ham = { ...BOS_HUCRE, formul, bicim: h.numFmt ?? '' }
  if (typeof v === 'object' && v !== null && !(v instanceof Date)) {
    if ('error' in v) return { ...ham, hata: String(v.error) }
    if ('hyperlink' in v) return { ...ham, v: metne((v as unknown as ExcelJS.CellHyperlinkValue).text), adres: String(v.hyperlink) }
    v = metne(v)
  }
  if (v instanceof Date && Number.isNaN(v.getTime())) return { ...ham, hata: 'tarih değil' }
  return { ...ham, v: (v ?? null) as HamHucre['v'] }
}

export const bosHucre = ({ v, hata }: HamHucre): boolean => hata === null && (v === null || (typeof v === 'string' && v.trim() === ''))

const gunYazisi = (iso: string): string => iso.split('-').reverse().join('.')
// Hücrede yazan (uyarılarda gösterilir).
export const hucreYazisi = ({ v, hata }: HamHucre): string => hata ?? (v instanceof Date ? gunYazisi(v.toISOString().slice(0, 10)) : degerYazisi(v).trim())

// Tarih denetiminin aralığı (gorunum.ts); Excel gün sayısı olarak 01.01.1990 – 31.12.2199.
const [ILK_YIL, SON_YIL, ILK_GUN, SON_GUN] = [1990, 2199, 32_874, 109_575]
const yilTamam = (iso: string | null): string | undefined => (iso !== null && Number(iso.slice(0, 4)) >= ILK_YIL && Number(iso.slice(0, 4)) <= SON_YIL ? iso : undefined)

function tarih(v: HamHucre['v']): string | undefined {
  if (v instanceof Date) return yilTamam(v.toISOString().slice(0, 10))
  if (typeof v === 'number') return v >= ILK_GUN && v < SON_GUN + 1 ? new Date((Math.floor(v) - 25_569) * 86_400_000).toISOString().slice(0, 10) : undefined
  if (typeof v !== 'string') return undefined
  const [a, b] = [/^(\d{1,2})[.,/-](\d{1,2})[.,/-](\d{4})$/.exec(v.trim()), /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim())]
  return yilTamam(a ? takvimTarihi(Number(a[3]), Number(a[2]), Number(a[1])) : b ? takvimTarihi(Number(b[1]), Number(b[2]), Number(b[3])) : null)
}

function ay(v: HamHucre['v']): string | undefined {
  // "03.2028" Excel'de 3,2028 sayısına dönebilir.
  if (typeof v === 'number' && v < 13) return yilTamam(takvimTarihi(Math.round((v % 1) * 10_000), Math.floor(v), 1))?.slice(0, 7)
  return typeof v === 'string' ? (yilTamam(sktOku(v)) ?? tarih(v)?.slice(0, 7)) : tarih(v)?.slice(0, 7)
}

const BINLIK = /^\d{1,3}(?:\.\d{3})+(?!\d)/ // "1.000 g": bin mi bir mi, bilinemez
const sayi = (v: HamHucre['v']): number | undefined => (typeof v === 'number' || (typeof v === 'string' && !BINLIK.test(v.trim())) ? (sayiOku(v) ?? undefined) : undefined)

// Miktarın birimi hücrenin biçimindedir: General" kg".
const bicimdekiBirim = (bicim: string): string => [...bicim.split(';')[0]!.matchAll(/"([^"]*)"|\\(.)/g)].map((m) => m[1] ?? m[2]).join('').trim()
function miktar(h: HamHucre, ilk: Miktar | null): Miktar | undefined {
  const birimsiz = bicimdekiBirim(h.bicim) || (ilk?.birim ?? '')
  if (typeof h.v === 'number') return { sayi: h.v, birim: birimsiz }
  if (typeof h.v !== 'string' || BINLIK.test(h.v.trim())) return undefined
  const m = miktarOku(h.v)
  return m === null ? undefined : { sayi: m.deger, birim: m.birim ?? birimsiz }
}

const adresler = (a: string) => a.trim().replace(/\/$/, '')
function internet(h: HamHucre): { adres: string; ad: string } | undefined {
  const yazi = String(h.v ?? '').trim()
  // Köprülü hücreye yeni adres yazılmışsa yazılan geçerlidir.
  if (internetAdresiGecerli(yazi)) return { adres: h.adres !== null && adresler(h.adres) === adresler(yazi) ? h.adres : yazi, ad: '' }
  return h.adres !== null && internetAdresiGecerli(h.adres) ? { adres: h.adres, ad: yazi } : undefined
}

export function hucreDegeri(tur: HucreTuru, h: HamHucre, ilk: unknown = null): unknown {
  if (bosHucre(h)) return tur === 'evet' ? false : null
  if (h.hata !== null) return undefined
  switch (tur) {
    case 'metin':
      return hucreYazisi(h).replace(/\r\n?/g, '\n')
    case 'tarih':
      return tarih(h.v)
    case 'ay':
      return ay(h.v)
    case 'sayi':
      return sayi(h.v)
    case 'miktar':
      return miktar(h, ilk as Miktar | null)
    case 'coklu': {
      const l = hucreYazisi(h).split(/[;\n]/).map((x) => x.trim()).filter((x) => x !== '')
      return l.length === 0 ? null : l
    }
    case 'evet': {
      const ad = adAnahtari(hucreYazisi(h))
      return ad === 'evet' ? true : ad === 'hayir' ? false : undefined
    }
    case 'adres':
      return internet(h)
  }
}

const duz = (v: unknown): unknown => {
  if (typeof v === 'string') return v.replace(/\r\n?/g, '\n').trim() || null
  if (typeof v === 'number') return Number(v.toPrecision(12))
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return v ?? null
  const x = v as Record<string, unknown>
  if ('adres' in x) return { adres: adresler(String(x['adres'])), ad: String(x['ad'] ?? '').trim() }
  return 'sayi' in x ? { sayi: duz(x['sayi']), birim: x['birim'] } : v
}
// Programdaki iki değer aynı mı: satır sonu, baştaki ve sondaki boşluk ve son basamaktaki yuvarlama fark sayılmaz.
export const ayniDeger = (a: unknown, b: unknown): boolean => JSON.stringify(duz(a)) === JSON.stringify(duz(b))

// Değerin ekranda görünen yazısı; boş değer ''.
export function degerMetni(tur: HucreTuru, v: unknown): string {
  if (v === null || v === undefined || v === false) return ''
  if (tur === 'tarih' || tur === 'ay') return gunYazisi(String(v))
  if (tur === 'coklu') return (v as string[]).join(', ')
  if (tur === 'miktar') return degerYazisi(v).trim()
  if (tur === 'adres') { const { ad, adres } = v as { ad: string; adres: string }; return ad === '' ? adres : `${ad} (${adres})` }
  return degerYazisi(v)
}
