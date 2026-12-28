import { girdiIcerigi, zipOku, zipYaz } from '../milestone/zip.js'

// exceljs dosyayı yazarken uzun metni 16 KB'lık parçalara böler; iki kod birimli bir karakter (ör. emoji) sınıra denk
// gelirse bozulur. Bu karakterler yazmadan önce özel kullanım alanındaki iki ayrı karaktere çevrilir, dosya hazır olunca
// geri konur. Böyle karakter yoksa (olağan durum) hiçbir şey yapılmaz. Türkçe harfler bundan etkilenmez.

const kaydir = (metin: string, fark: number): string => [...Array(metin.length).keys()].map((i) => String.fromCharCode(metin.charCodeAt(i) + fark)).join('')
const FARK = 0xe000 - 0xd800

export function genisleriCevir<T>(veri: T): { veri: T; cevrildi: boolean } {
  const metin = JSON.stringify(veri)
  if (metin === undefined || !/[\uD800-\uDBFF][\uDC00-\uDFFF]/.test(metin)) return { veri, cevrildi: false }
  return { veri: JSON.parse(metin.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, (c) => kaydir(c, FARK))) as T, cevrildi: true }
}

export function genisleriGeriKoy(dosya: Buffer): Buffer {
  const arsiv = zipOku(dosya)
  const degisenler = new Map<string, Buffer>()
  for (const g of arsiv.girdiler) {
    if (!g.ad.endsWith('.xml') && !g.ad.endsWith('.rels')) continue
    const eski = girdiIcerigi(g).toString('utf8')
    const yeni = eski.replace(/[\uE000-\uE3FF][\uE400-\uE7FF]/g, (c) => kaydir(c, -FARK))
    if (yeni !== eski) degisenler.set(g.ad, Buffer.from(yeni, 'utf8'))
  }
  return zipYaz(arsiv, degisenler, new Set())
}

// Metnin en çok "sinir" karakterlik başı; iki kod birimli karakter (çevrilmiş hali de) ortadan bölünmez.
export function basiniAl(metin: string, sinir: number): string {
  const son = metin.length > sinir && /[\uD800-\uDBFF\uE000-\uE3FF]/.test(metin[sinir - 1]!) ? sinir - 1 : sinir
  return metin.slice(0, son)
}
