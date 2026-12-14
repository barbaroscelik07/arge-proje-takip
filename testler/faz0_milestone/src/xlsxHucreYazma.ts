// F0-19: xlsx dosyasında bir sayfanın belirli hücrelerine XML düzeyinde değer yazar ve
// sonucu yeni bir dosyaya kaydeder. Dosya bir kütüphaneyle baştan kaydedilmez:
// yalnızca sayfanın XML'i değişir; çizimler, biçimler ve diğer bütün parçalar olduğu gibi kalır.
// Formüllü bir hücreye yazılırsa formül silinir, sabit değer kalır (DENETIM H3); bu durumda
// calcChain.xml de kaldırılır (Excel onu kendisi yeniden kurar).
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { girdiIcerigi, zipOku, zipYaz, type ZipArsivi } from './zip'

export type HucreDegeri = string | number

/** Örnek: { B3: 'ÜRÜN ADI:', C9: 45000 } */
export type HucreYazimlari = Record<string, HucreDegeri>

/**
 * `kaynakYolu` dosyasını okur, `sayfaAdi` sayfasına değerleri yazar ve sonucu `hedefYolu`na kaydeder.
 * Kaynak dosyaya hiçbir zaman yazılmaz.
 */
export async function xlsxHucreYaz(
  kaynakYolu: string,
  hedefYolu: string,
  sayfaAdi: string,
  yazimlar: HucreYazimlari
): Promise<void> {
  if (ayniYol(kaynakYolu, hedefYolu)) {
    throw new Error('Hedef dosya kaynak dosyayla aynı olamaz; kaynak dosyaya yazılmaz.')
  }
  const kaynak = await readFile(kaynakYolu)
  const sonuc = xlsxHucreYazVeri(kaynak, sayfaAdi, yazimlar)
  await writeFile(hedefYolu, sonuc)
}

/** Aynı işi bellekte yapar: xlsx baytlarını alır, yeni xlsx baytlarını döndürür. */
export function xlsxHucreYazVeri(kaynak: Buffer, sayfaAdi: string, yazimlar: HucreYazimlari): Buffer {
  const arsiv = zipOku(kaynak)
  const oku = (ad: string): string => {
    const g = arsiv.girdiler.find((x) => x.ad === ad)
    if (!g) throw new Error(`xlsx içinde ${ad} bulunamadı.`)
    return girdiIcerigi(g).toString('utf8')
  }

  const kitapYolu = kitapYolunuBul(oku('_rels/.rels'))
  const kitapIliskiYolu = iliskiYolu(kitapYolu)
  const kitapIliskileri = oku(kitapIliskiYolu)
  const sayfaYolu = sayfaYolunuBul(oku(kitapYolu), kitapIliskileri, kitapYolu, sayfaAdi)

  const { xml, formulSilindi } = sayfayaYaz(oku(sayfaYolu), yazimlar)
  const degisenler = new Map<string, Buffer>([[sayfaYolu, Buffer.from(xml, 'utf8')]])
  const silinenler = new Set<string>()
  if (formulSilindi) calcChainKaldir(arsiv, oku, kitapYolu, kitapIliskiYolu, kitapIliskileri, degisenler, silinenler)

  return zipYaz(arsiv, degisenler, silinenler)
}

// ---------------------------------------------------------------- sayfa XML'i

interface Eleman {
  bas: number
  son: number
  nitelikler: string
  ic: string | null // kendiliğinden kapanan elemanda null
}

function sayfayaYaz(xml: string, yazimlar: HucreYazimlari): { xml: string; formulSilindi: boolean } {
  const onek = /<(\w+:)?worksheet\b/.exec(xml)?.[1] ?? ''
  const veriBolumu = new RegExp(`<${onek}sheetData\\b([^>]*?)(\\/>|>([\\s\\S]*?)<\\/${onek}sheetData>)`).exec(xml)
  if (!veriBolumu) throw new Error('Sayfada sheetData bölümü bulunamadı.')

  // Yazımları satır ve sütuna göre grupla.
  const satirlar = new Map<number, Map<number, { ref: string; deger: HucreDegeri }>>()
  for (const [adres, deger] of Object.entries(yazimlar)) {
    const { satir, sutun, ref } = adresCoz(adres)
    if (typeof deger === 'number' && !Number.isFinite(deger)) throw new Error(`${ref}: sayı geçersiz.`)
    if (typeof deger !== 'number' && typeof deger !== 'string') throw new Error(`${ref}: değer metin ya da sayı olmalı.`)
    if (!satirlar.has(satir)) satirlar.set(satir, new Map())
    satirlar.get(satir)!.set(sutun, { ref, deger })
  }

  let formulSilindi = false
  let ic = veriBolumu[3] ?? ''
  const mevcut = elemanlar(ic, onek + 'row')
  const yeniParcalar: string[] = []
  let imlec = 0
  const kullanilan = new Set<number>()

  for (const e of mevcut) {
    const no = Number(nitelik(e.nitelikler, 'r'))
    if (!no) throw new Error('Sayfada numarasız satır var; dosya desteklenmiyor.')
    // Bu satırdan önce gelmesi gereken yeni satırlar.
    for (const s of [...satirlar.keys()].sort((a, b) => a - b)) {
      if (s < no && !kullanilan.has(s)) {
        yeniParcalar.push(ic.slice(imlec, e.bas), yeniSatir(onek, s, satirlar.get(s)!))
        imlec = e.bas
        kullanilan.add(s)
      }
    }
    const istek = satirlar.get(no)
    if (istek) {
      const sonuc = satiraYaz(onek, e, istek)
      formulSilindi ||= sonuc.formulSilindi
      yeniParcalar.push(ic.slice(imlec, e.bas), sonuc.xml)
      imlec = e.son
      kullanilan.add(no)
    }
  }
  yeniParcalar.push(ic.slice(imlec))
  for (const s of [...satirlar.keys()].sort((a, b) => a - b)) {
    if (!kullanilan.has(s)) yeniParcalar.push(yeniSatir(onek, s, satirlar.get(s)!))
  }
  ic = yeniParcalar.join('')

  const yeniBolum = `<${onek}sheetData${veriBolumu[1]}>${ic}</${onek}sheetData>`
  return {
    xml: xml.slice(0, veriBolumu.index) + yeniBolum + xml.slice(veriBolumu.index + veriBolumu[0].length),
    formulSilindi
  }
}

function satiraYaz(
  onek: string,
  satir: Eleman,
  istek: Map<number, { ref: string; deger: HucreDegeri }>
): { xml: string; formulSilindi: boolean } {
  let formulSilindi = false
  let yeniHucreVar = false
  const ic = satir.ic ?? ''
  const hucreler = elemanlar(ic, onek + 'c')
  const parcalar: string[] = []
  let imlec = 0
  const yazilan = new Set<number>()
  const sirali = [...istek.keys()].sort((a, b) => a - b)

  for (const h of hucreler) {
    const ref = nitelik(h.nitelikler, 'r')
    if (!ref) throw new Error('Sayfada adressiz hücre var; dosya desteklenmiyor.')
    const sutun = adresCoz(ref).sutun
    for (const s of sirali) {
      if (s < sutun && !yazilan.has(s)) {
        parcalar.push(ic.slice(imlec, h.bas), hucreXml(onek, '', istek.get(s)!))
        imlec = h.bas
        yazilan.add(s)
        yeniHucreVar = true
      }
    }
    const yaz = istek.get(sutun)
    if (yaz) {
      if (h.ic && new RegExp(`<${onek}f\\b`).test(h.ic)) {
        const f = new RegExp(`<${onek}f\\b([^>]*?)\\/?>`).exec(h.ic)!
        if (nitelik(f[1], 't') === 'shared' && nitelik(f[1], 'ref') !== undefined) {
          throw new Error(`${ref}: paylaşılan bir formülün ana hücresi; üzerine yazılamaz.`)
        }
        formulSilindi = true
      }
      parcalar.push(ic.slice(imlec, h.bas), hucreXml(onek, h.nitelikler, yaz))
      imlec = h.son
      yazilan.add(sutun)
    }
  }
  parcalar.push(ic.slice(imlec))
  for (const s of sirali) {
    if (!yazilan.has(s)) {
      parcalar.push(hucreXml(onek, '', istek.get(s)!))
      yeniHucreVar = true
    }
  }

  // spans yalnızca bir ipucudur; yeni hücre eklenince yanlış kalmasın diye kaldırılır.
  const nitelikler = yeniHucreVar ? niteligiSil(satir.nitelikler, 'spans') : satir.nitelikler
  return { xml: `<${onek}row${nitelikler}>${parcalar.join('')}</${onek}row>`, formulSilindi }
}

function yeniSatir(onek: string, no: number, istek: Map<number, { ref: string; deger: HucreDegeri }>): string {
  const hucreler = [...istek.keys()].sort((a, b) => a - b).map((s) => hucreXml(onek, '', istek.get(s)!))
  return `<${onek}row r="${no}">${hucreler.join('')}</${onek}row>`
}

function hucreXml(onek: string, eskiNitelikler: string, yaz: { ref: string; deger: HucreDegeri }): string {
  // Biçim (s) gibi nitelikler korunur; tür ve değer meta verileri yeni değere göre yazılır.
  let n = eskiNitelikler || ` r="${yaz.ref}"`
  for (const ad of ['t', 'cm', 'vm']) n = niteligiSil(n, ad)
  n = n.replace(/\s*\/$/, '')
  if (typeof yaz.deger === 'number') {
    return `<${onek}c${n}><${onek}v>${String(yaz.deger)}</${onek}v></${onek}c>`
  }
  return `<${onek}c${n} t="inlineStr"><${onek}is><${onek}t xml:space="preserve">${metinKacir(yaz.deger, yaz.ref)}</${onek}t></${onek}is></${onek}c>`
}

/** `ad` adındaki üst düzey elemanları sırayla bulur (iç içe aynı ad yoktur: row ve c). */
function elemanlar(xml: string, ad: string): Eleman[] {
  const desen = new RegExp(`<${ad}\\b([^>]*?)(\\/>|>([\\s\\S]*?)<\\/${ad}>)`, 'g')
  const sonuc: Eleman[] = []
  for (const m of xml.matchAll(desen)) {
    sonuc.push({ bas: m.index!, son: m.index! + m[0].length, nitelikler: m[1], ic: m[2] === '/>' ? null : m[3] })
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
    const n = nitelikler(m[1])
    if (xmlCoz(n.get('name') ?? '') !== sayfaAdi) continue
    const kimlik = [...n.entries()].find(([k]) => /(^|:)id$/.test(k))?.[1]
    const iliski = iliskiler(kitapIliskileri).find((r) => r.kimlik === kimlik)
    if (!iliski) throw new Error(`"${sayfaAdi}" sayfasının dosyası bulunamadı.`)
    return hedefCoz(klasor(kitapYolu), iliski.hedef)
  }
  throw new Error(`"${sayfaAdi}" adında bir sayfa yok.`)
}

function calcChainKaldir(
  arsiv: ZipArsivi,
  oku: (ad: string) => string,
  kitapYolu: string,
  kitapIliskiYolu: string,
  kitapIliskileri: string,
  degisenler: Map<string, Buffer>,
  silinenler: Set<string>
): void {
  const desen = /<(?:\w+:)?Relationship\b[^>]*?\/>/g
  let yol: string | undefined
  const yeniIliskiler = kitapIliskileri.replace(desen, (eleman) => {
    const n = nitelikler(eleman)
    if (!(n.get('Type') ?? '').endsWith('/calcChain')) return eleman
    yol = hedefCoz(klasor(kitapYolu), n.get('Target') ?? '')
    return ''
  })
  if (!yol) return
  const parcaAdi = '/' + yol
  if (!arsiv.girdiler.some((g) => g.ad === yol)) return
  silinenler.add(yol)
  degisenler.set(kitapIliskiYolu, Buffer.from(yeniIliskiler, 'utf8'))
  const turler = oku('[Content_Types].xml').replace(/<(?:\w+:)?Override\b[^>]*?\/>/g, (eleman) =>
    xmlCoz(nitelikler(eleman).get('PartName') ?? '') === parcaAdi ? '' : eleman
  )
  degisenler.set('[Content_Types].xml', Buffer.from(turler, 'utf8'))
}

function iliskiler(xml: string): { kimlik: string; tur: string; hedef: string }[] {
  return [...xml.matchAll(/<(?:\w+:)?Relationship\b([^>]*?)\/?>/g)].map((m) => {
    const n = nitelikler(m[1])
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

function adresCoz(adres: string): { satir: number; sutun: number; ref: string } {
  const ref = adres.trim().toUpperCase()
  const m = /^([A-Z]{1,3})([1-9]\d*)$/.exec(ref)
  if (!m) throw new Error(`Geçersiz hücre adresi: ${adres}`)
  let sutun = 0
  for (const ch of m[1]) sutun = sutun * 26 + (ch.charCodeAt(0) - 64)
  const satir = Number(m[2])
  if (sutun > 16384 || satir > 1048576) throw new Error(`Geçersiz hücre adresi: ${adres}`)
  return { satir, sutun, ref }
}

function nitelikler(metin: string): Map<string, string> {
  const n = new Map<string, string>()
  for (const m of metin.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) n.set(m[1], m[2] ?? m[3])
  return n
}

function nitelik(metin: string, ad: string): string | undefined {
  return nitelikler(metin).get(ad)
}

function niteligiSil(metin: string, ad: string): string {
  return metin.replace(new RegExp(`\\s+${ad}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'g'), '')
}

function metinKacir(metin: string, ref: string): string {
  // XML 1.0'da izin verilmeyen denetim karakterleri dosyayı bozar.
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/.test(metin)) {
    throw new Error(`${ref}: metinde XML'de geçersiz karakter var.`)
  }
  return metin.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function xmlCoz(metin: string): string {
  return metin
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
}

function ayniYol(a: string, b: string): boolean {
  const x = resolve(a)
  const y = resolve(b)
  return process.platform === 'win32' ? x.toLowerCase() === y.toLowerCase() : x === y
}
