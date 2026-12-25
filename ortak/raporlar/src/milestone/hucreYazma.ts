// F4-01: xlsx içindeki bir sayfanın belirli hücrelerine XML düzeyinde değer yazar (yöntem F0-19'da denendi). Dosya bir
// kütüphaneyle baştan kaydedilmez: yalnızca sayfanın XML'i değişir; çizimler, biçimler ve öteki bütün parçalar bayt bayt
// aynı kalır (DENETIM H2). Hücrenin biçimi korunur; istenirse şablonun başka bir hücre biçimi verilir.
// Formüllü hücreye yazılmaz: şablonda formül yoktur (H3), varsa şablon bozulmuştur ve hata verilir.
import { girdiIcerigi, zipOku, zipYaz, type ZipArsivi } from './zip.js'

export interface HucreYazimi {
  deger: string | number
  bicim?: number // styles.xml'deki hücre biçiminin sırası; verilmezse hücrenin biçimi kalır
}

/** Örnek: { C3: { deger: 'Ürün A' }, C9: { deger: 45000, bicim: 26 } } */
export type HucreYazimlari = Readonly<Record<string, HucreYazimi>>

/** xlsx baytlarını alır, hücreleri yazılmış yeni xlsx baytlarını döndürür; girdi değişmez. */
export function xlsxHucreYaz(kaynak: Buffer, sayfaAdi: string, yazimlar: HucreYazimlari): Buffer {
  const { arsiv, yol, xml } = sayfayiBul(kaynak, sayfaAdi)
  return zipYaz(arsiv, new Map([[yol, Buffer.from(sayfayaYaz(xml, yazimlar), 'utf8')]]), new Set())
}

/** Adı verilen sayfanın xlsx içindeki yeri ve ham XML'i. */
export function sayfayiBul(kaynak: Buffer, sayfaAdi: string): { arsiv: ZipArsivi; yol: string; xml: string } {
  const arsiv = zipOku(kaynak)
  const oku = (ad: string): string => {
    const g = arsiv.girdiler.find((x) => x.ad === ad)
    if (!g) throw new Error(`xlsx içinde ${ad} bulunamadı.`)
    return girdiIcerigi(g).toString('utf8')
  }
  const kitapYolu = kitapYolunuBul(oku('_rels/.rels'))
  const yol = sayfaYolunuBul(oku(kitapYolu), oku(iliskiYolu(kitapYolu)), kitapYolu, sayfaAdi)
  return { arsiv, yol, xml: oku(yol) }
}

// ---------------------------------------------------------------- sayfa XML'i

interface Eleman {
  bas: number
  son: number
  nitelikler: string
  ic: string | null // kendiliğinden kapanan elemanda null
}

type Istek = { ref: string } & HucreYazimi

// Yazılacak hücreler şablonda (biçimli, boş) vardır; olmayan hücre ya da satır şablonun değiştiğini gösterir.
function sayfayaYaz(xml: string, yazimlar: HucreYazimlari): string {
  const veri = /<sheetData\b[^>]*>([\s\S]*?)<\/sheetData>/d.exec(xml)
  if (!veri) throw new Error('Sayfada sheetData bölümü bulunamadı.')
  const istekler = new Map<string, Istek>()
  for (const [adres, yazim] of Object.entries(yazimlar)) {
    if (typeof yazim.deger === 'number' && !Number.isFinite(yazim.deger)) throw new Error(`${adres}: sayı geçersiz.`)
    istekler.set(adres, { ref: adres, ...yazim })
  }

  const [bas, son] = veri.indices![1]!
  const parcalar: string[] = []
  let imlec = 0
  const ic = xml.slice(bas, son)
  for (const satir of elemanlar(ic, 'row')) {
    if (satir.ic === null) continue
    const icBasi = ic.indexOf('>', satir.bas) + 1
    for (const h of elemanlar(satir.ic, 'c')) {
      const ref = nitelikler(h.nitelikler).get('r') ?? ''
      const istek = istekler.get(ref)
      if (!istek) continue
      if (h.ic !== null && /<f\b/.test(h.ic)) throw new Error(`${ref}: şablonda formül var; üzerine yazılamaz.`)
      parcalar.push(ic.slice(imlec, icBasi + h.bas), hucreXml(h.nitelikler, istek))
      imlec = icBasi + h.son
      istekler.delete(ref)
    }
  }
  if (istekler.size > 0) throw new Error(`Şablonda bulunmayan hücre: ${[...istekler.keys()].join(', ')}`)
  return xml.slice(0, bas) + parcalar.join('') + ic.slice(imlec) + xml.slice(son)
}

function hucreXml(eskiNitelikler: string, yaz: Istek): string {
  let n = niteligiSil(eskiNitelikler, 't')
  if (yaz.bicim !== undefined) n = `${niteligiSil(n, 's')} s="${yaz.bicim}"`
  if (typeof yaz.deger === 'number') return `<c${n}><v>${yaz.deger}</v></c>`
  return `<c${n} t="inlineStr"><is><t xml:space="preserve">${metinKacir(yaz.deger)}</t></is></c>`
}

/** `ad` adındaki üst düzey elemanları sırayla bulur (iç içe aynı ad yoktur: row ve c). */
function elemanlar(xml: string, ad: string): Eleman[] {
  const desen = new RegExp(`<${ad}\\b([^>]*?)(\\/>|>([\\s\\S]*?)<\\/${ad}>)`, 'g')
  const sonuc: Eleman[] = []
  for (const m of xml.matchAll(desen)) {
    sonuc.push({ bas: m.index!, son: m.index! + m[0].length, nitelikler: m[1]!, ic: m[2] === '/>' ? null : m[3]! })
  }
  return sonuc
}

// ---------------------------------------------------------------- kitap ve ilişkiler

function kitapYolunuBul(koksIliskiler: string): string {
  for (const r of iliskiler(koksIliskiler)) {
    if (r.tur.endsWith('/officeDocument')) return hedefCoz('', r.hedef)
  }
  throw new Error('xlsx içinde çalışma kitabı bulunamadı.')
}

function sayfaYolunuBul(kitap: string, kitapIliskileri: string, kitapYolu: string, sayfaAdi: string): string {
  for (const m of kitap.matchAll(/<(?:\w+:)?sheet\b([^>]*?)\/?>/g)) {
    const n = nitelikler(m[1]!)
    if (xmlCoz(n.get('name') ?? '') !== sayfaAdi) continue
    const kimlik = [...n.entries()].find(([k]) => /(^|:)id$/.test(k))?.[1]
    const iliski = iliskiler(kitapIliskileri).find((r) => r.kimlik === kimlik)
    if (!iliski) throw new Error(`"${sayfaAdi}" sayfasının dosyası bulunamadı.`)
    return hedefCoz(klasor(kitapYolu), iliski.hedef)
  }
  throw new Error(`"${sayfaAdi}" adında bir sayfa yok.`)
}

function iliskiler(xml: string): { kimlik: string; tur: string; hedef: string }[] {
  return [...xml.matchAll(/<(?:\w+:)?Relationship\b([^>]*?)\/?>/g)].map((m) => {
    const n = nitelikler(m[1]!)
    return { kimlik: n.get('Id') ?? '', tur: n.get('Type') ?? '', hedef: xmlCoz(n.get('Target') ?? '') }
  })
}

function iliskiYolu(parca: string): string {
  const k = klasor(parca)
  return `${k}_rels/${parca.slice(k.length)}.rels`
}

function klasor(yol: string): string {
  return yol.slice(0, yol.lastIndexOf('/') + 1)
}

function hedefCoz(taban: string, hedef: string): string {
  const parcalar = (hedef.startsWith('/') ? hedef.slice(1) : taban + hedef).split('/')
  const sonuc: string[] = []
  for (const p of parcalar) {
    if (p === '..') sonuc.pop()
    else if (p !== '.' && p !== '') sonuc.push(p)
  }
  return sonuc.join('/')
}

// ---------------------------------------------------------------- yardımcılar

function nitelikler(metin: string): Map<string, string> {
  const n = new Map<string, string>()
  for (const m of metin.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) n.set(m[1]!, m[2] ?? m[3]!)
  return n
}

function niteligiSil(metin: string, ad: string): string {
  return metin.replace(new RegExp(`\\s+${ad}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'g'), '')
}

// XML 1.0'da izin verilmeyen denetim karakterleri dosyayı bozar; yapıştırılmış metinden gelebilir, atılır.
function metinKacir(metin: string): string {
  return metin
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function xmlCoz(metin: string): string {
  return metin
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
}
