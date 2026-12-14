// F0-19 testi. Uydurma xlsx dosyası testin içinde üretilir (gerçek veri yok).
// Dosyada faz oklarına benzeyen iki çizim şekli (homePlate ve chevron) vardır.
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import ExcelJS from 'exceljs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { crc32 } from '../src/zip'
import { xlsxHucreYaz, xlsxHucreYazVeri } from '../src/xlsxHucreYazma'

// ------------------------------------------------------------------ uydurma xlsx

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PR = 'http://schemas.openxmlformats.org/package/2006/relationships'

const cizim = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
<xdr:twoCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>5</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>7</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="2" name="Faz 1"/><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr><a:prstGeom prst="homePlate"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="22B8CF"/></a:solidFill></xdr:spPr><xdr:txBody><a:bodyPr/><a:p><a:r><a:t>FAZ 1</a:t></a:r></a:p></xdr:txBody></xdr:sp><xdr:clientData/></xdr:twoCellAnchor>
<xdr:twoCellAnchor><xdr:from><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>5</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>5</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>7</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="3" name="Faz 2"/><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr><a:prstGeom prst="chevron"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="1F2933"/></a:solidFill></xdr:spPr><xdr:txBody><a:bodyPr/><a:p><a:r><a:t>FAZ 2</a:t></a:r></a:p></xdr:txBody></xdr:sp><xdr:clientData/></xdr:twoCellAnchor>
</xdr:wsDr>`

function uydurmaParcalar(sayfa1Ek = ''): [string, string][] {
  return [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/calcChain.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.calcChain+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="Diğer" sheetId="2" r:id="rId2"/><sheet name="PM Şablon" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId4" Type="${R}/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId5" Type="${R}/calcChain" Target="calcChain.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`],
    ['xl/sharedStrings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="${NS}" count="2" uniqueCount="2"><si><t>ÜRÜN ADIı:</t></si><si><t>✔</t></si></sst>`],
    ['xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${NS}" xmlns:r="${R}"><dimension ref="B3:D9"/><sheetData><row r="3" spans="2:4"><c r="B3" s="1" t="s"><v>0</v></c><c r="D3"><v>7</v></c></row><row r="9" spans="2:3"><c r="B9"><v>45000</v></c><c r="C9" t="str"><f>IF(B9&lt;TODAY(),"✔","")</f><v>✔</v></c></row>${sayfa1Ek}</sheetData><drawing r:id="rId1"/></worksheet>`],
    ['xl/worksheets/_rels/sheet1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`],
    ['xl/worksheets/sheet2.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="${NS}"><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>`],
    ['xl/drawings/drawing1.xml', cizim],
    ['xl/calcChain.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<calcChain xmlns="${NS}"><c r="C9" i="1"/></calcChain>`]
  ]
}

/** Testin kendi küçük zip yazıcısı. Çizim girdisi veri tanımlayıcısıyla (bayrak 3) yazılır. */
function zipUret(parcalar: [string, string][]): Buffer {
  const yerel: Buffer[] = []
  const merkez: Buffer[] = []
  let konum = 0
  for (const [ad, metin] of parcalar) {
    const icerik = Buffer.from(metin, 'utf8')
    const sikismis = deflateRawSync(icerik)
    const crc = crc32Bagimsiz(icerik)
    const adB = Buffer.from(ad, 'utf8')
    const tanimlayici = ad.startsWith('xl/drawings/')
    const bayrak = tanimlayici ? 0x0808 : 0x0800
    const b = Buffer.alloc(30)
    b.writeUInt32LE(0x04034b50, 0)
    b.writeUInt16LE(20, 4)
    b.writeUInt16LE(bayrak, 6)
    b.writeUInt16LE(8, 8)
    b.writeUInt16LE(0x6000, 10)
    b.writeUInt16LE(0x5b8e, 12)
    if (!tanimlayici) {
      b.writeUInt32LE(crc, 14)
      b.writeUInt32LE(sikismis.length, 18)
      b.writeUInt32LE(icerik.length, 22)
    }
    b.writeUInt16LE(adB.length, 26)
    const parca = [b, adB, sikismis]
    if (tanimlayici) {
      const d = Buffer.alloc(16)
      d.writeUInt32LE(0x08074b50, 0)
      d.writeUInt32LE(crc, 4)
      d.writeUInt32LE(sikismis.length, 8)
      d.writeUInt32LE(icerik.length, 12)
      parca.push(d)
    }
    const m = Buffer.alloc(46)
    m.writeUInt32LE(0x02014b50, 0)
    m.writeUInt16LE(20, 4)
    m.writeUInt16LE(20, 6)
    m.writeUInt16LE(bayrak, 8)
    m.writeUInt16LE(8, 10)
    m.writeUInt16LE(0x6000, 12)
    m.writeUInt16LE(0x5b8e, 14)
    m.writeUInt32LE(crc, 16)
    m.writeUInt32LE(sikismis.length, 20)
    m.writeUInt32LE(icerik.length, 24)
    m.writeUInt16LE(adB.length, 28)
    m.writeUInt32LE(konum, 42)
    merkez.push(m, adB)
    for (const x of parca) {
      yerel.push(x)
      konum += x.length
    }
  }
  const merkezB = Buffer.concat(merkez)
  const son = Buffer.alloc(22)
  son.writeUInt32LE(0x06054b50, 0)
  son.writeUInt16LE(parcalar.length, 8)
  son.writeUInt16LE(parcalar.length, 10)
  son.writeUInt32LE(merkezB.length, 12)
  son.writeUInt32LE(konum, 16)
  return Buffer.concat([...yerel, merkezB, son])
}

/** Testin kendi zip okuyucusu: ad → { açılmış içerik, sıkıştırılmış ham veri }. */
function zipAc(veri: Buffer): Map<string, { icerik: Buffer; ham: Buffer }> {
  let s = veri.length - 22
  while (veri.readUInt32LE(s) !== 0x06054b50) s--
  const sayi = veri.readUInt16LE(s + 10)
  let p = veri.readUInt32LE(s + 16)
  const sonuc = new Map<string, { icerik: Buffer; ham: Buffer }>()
  for (let i = 0; i < sayi; i++) {
    const yontem = veri.readUInt16LE(p + 10)
    const crc = veri.readUInt32LE(p + 16)
    const boyut = veri.readUInt32LE(p + 20)
    const adU = veri.readUInt16LE(p + 28)
    const ad = veri.subarray(p + 46, p + 46 + adU).toString('utf8')
    const yerel = veri.readUInt32LE(p + 42)
    const bas = yerel + 30 + veri.readUInt16LE(yerel + 26) + veri.readUInt16LE(yerel + 28)
    const ham = Buffer.from(veri.subarray(bas, bas + boyut))
    const icerik = yontem === 8 ? inflateRawSync(ham) : ham
    expect(crc32Bagimsiz(icerik), `${ad} CRC`).toBe(crc)
    sonuc.set(ad, { icerik, ham })
    p += 46 + adU + veri.readUInt16LE(p + 30) + veri.readUInt16LE(p + 32)
  }
  return sonuc
}

function crc32Bagimsiz(b: Buffer): number {
  let c = ~0
  for (const x of b) {
    c ^= x
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

async function exceljsIleOku(veri: Buffer, sayfa: string) {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load(veri as unknown as ExcelJS.Buffer)
  const ws = kitap.getWorksheet(sayfa)
  if (!ws) throw new Error('sayfa yok')
  return ws
}

// ------------------------------------------------------------------ testler

const YAZIMLAR = { B3: 'ÜRÜN ADI:', B9: 45123, C9: '✔', E12: 'Yeni & <satır>', A3: 2.5 }

describe('F0-19 · xlsx hücrelerine XML düzeyinde değer yazma', () => {
  let klasor: string
  beforeEach(async () => {
    klasor = await mkdtemp(join(tmpdir(), 'f0-19-'))
  })
  afterEach(async () => {
    await rm(klasor, { recursive: true, force: true })
  })

  it('hücre değerleri değişiyor, çizim dosyaları bayt bayt aynı kalıyor', async () => {
    const kaynakYolu = join(klasor, 'kaynak.xlsx')
    const hedefYolu = join(klasor, 'cikti.xlsx')
    const kaynak = zipUret(uydurmaParcalar())
    await writeFile(kaynakYolu, kaynak)
    const once = await stat(kaynakYolu)

    await xlsxHucreYaz(kaynakYolu, hedefYolu, 'PM Şablon', YAZIMLAR)

    // Kaynak dosyaya dokunulmadı.
    expect((await readFile(kaynakYolu)).equals(kaynak)).toBe(true)
    expect((await stat(kaynakYolu)).mtimeMs).toBe(once.mtimeMs)

    const cikti = await readFile(hedefYolu)
    const g = zipAc(kaynak)
    const c = zipAc(cikti)

    // Çizim dosyaları: hem açılmış içerik hem sıkıştırılmış veri bayt bayt aynı.
    for (const ad of ['xl/drawings/drawing1.xml', 'xl/worksheets/_rels/sheet1.xml.rels']) {
      expect(c.get(ad)!.icerik.equals(g.get(ad)!.icerik), ad).toBe(true)
      expect(c.get(ad)!.ham.equals(g.get(ad)!.ham), ad).toBe(true)
    }
    // Biçimler ve diğer sayfa da aynı.
    for (const ad of ['xl/styles.xml', 'xl/sharedStrings.xml', 'xl/worksheets/sheet2.xml', 'xl/workbook.xml']) {
      expect(c.get(ad)!.ham.equals(g.get(ad)!.ham), ad).toBe(true)
    }

    // Hücre değerleri, bağımsız bir okuyucuyla (exceljs) bakıldığında değişmiş.
    const ws = await exceljsIleOku(cikti, 'PM Şablon')
    expect(ws.getCell('B3').value).toBe('ÜRÜN ADI:')
    expect(ws.getCell('B9').value).toBe(45123)
    expect(ws.getCell('C9').value).toBe('✔') // formül değil, sabit değer
    expect(ws.getCell('E12').value).toBe('Yeni & <satır>')
    expect(ws.getCell('A3').value).toBe(2.5)
    expect(ws.getCell('D3').value).toBe(7) // dokunulmayan hücre

    // Sayfa XML'i: biçim korunmuş, formül yok, hücre ve satır sırası doğru.
    const sayfa = c.get('xl/worksheets/sheet1.xml')!.icerik.toString('utf8')
    expect(sayfa).toContain('<c r="B3" s="1" t="inlineStr">')
    expect(sayfa).not.toContain('<f>')
    expect(sayfa).toContain('<drawing r:id="rId1"/>')
    expect(sayfa.indexOf('r="A3"')).toBeLessThan(sayfa.indexOf('r="B3"'))
    expect(sayfa.indexOf('<row r="9"')).toBeLessThan(sayfa.indexOf('<row r="12"'))

    // Formül silindiği için calcChain.xml ve ona yapılan bağlantılar kaldırıldı.
    expect(c.has('xl/calcChain.xml')).toBe(false)
    expect(c.get('xl/_rels/workbook.xml.rels')!.icerik.toString()).not.toContain('calcChain')
    expect(c.get('[Content_Types].xml')!.icerik.toString()).not.toContain('calcChain')
    expect(c.size).toBe(g.size - 1)
  })

  it('formüle dokunulmazsa calcChain.xml ve diğer bütün parçalar aynı kalıyor', async () => {
    const kaynak = zipUret(uydurmaParcalar())
    const cikti = xlsxHucreYazVeri(kaynak, 'PM Şablon', { B3: 'ÜRÜN ADI:' })
    const g = zipAc(kaynak)
    const c = zipAc(cikti)
    expect([...c.keys()]).toEqual([...g.keys()])
    for (const [ad, v] of g) {
      if (ad === 'xl/worksheets/sheet1.xml') continue
      expect(c.get(ad)!.ham.equals(v.ham), ad).toBe(true)
    }
  })

  it('adla seçilen sayfaya yazıyor (Türkçe karakterli sayfa adı)', async () => {
    const kaynak = zipUret(uydurmaParcalar())
    const cikti = xlsxHucreYazVeri(kaynak, 'Diğer', { A1: 99 })
    expect((await exceljsIleOku(cikti, 'Diğer')).getCell('A1').value).toBe(99)
    expect((await exceljsIleOku(cikti, 'PM Şablon')).getCell('B9').value).toBe(45000)
  })

  it('hedef kaynakla aynıysa yazmıyor', async () => {
    const yol = join(klasor, 'kaynak.xlsx')
    const kaynak = zipUret(uydurmaParcalar())
    await writeFile(yol, kaynak)
    await expect(xlsxHucreYaz(yol, yol, 'PM Şablon', { B3: 'x' })).rejects.toThrow('kaynak dosyaya yazılmaz')
    expect((await readFile(yol)).equals(kaynak)).toBe(true)
  })

  it('paylaşılan formülün ana hücresine yazmıyor, hedef dosya oluşmuyor', async () => {
    const ek = '<row r="20"><c r="B20"><f t="shared" ref="B20:B21" si="0">A20*2</f><v>0</v></c></row><row r="21"><c r="B21"><f t="shared" si="0"/><v>0</v></c></row>'
    const kaynakYolu = join(klasor, 'kaynak.xlsx')
    const hedefYolu = join(klasor, 'cikti.xlsx')
    await writeFile(kaynakYolu, zipUret(uydurmaParcalar(ek)))
    await expect(xlsxHucreYaz(kaynakYolu, hedefYolu, 'PM Şablon', { B20: 1 })).rejects.toThrow('paylaşılan')
    await expect(stat(hedefYolu)).rejects.toThrow()
    // Paylaşılan formülün alt hücresine yazmak sorun değil.
    const cikti = xlsxHucreYazVeri(zipUret(uydurmaParcalar(ek)), 'PM Şablon', { B21: 5 })
    expect((await exceljsIleOku(cikti, 'PM Şablon')).getCell('B21').value).toBe(5)
  })

  it('olmayan sayfa ve geçersiz adres için açık hata veriyor', () => {
    const kaynak = zipUret(uydurmaParcalar())
    expect(() => xlsxHucreYazVeri(kaynak, 'Yok', { A1: 1 })).toThrow('"Yok" adında bir sayfa yok.')
    expect(() => xlsxHucreYazVeri(kaynak, 'PM Şablon', { '3B': 1 })).toThrow('Geçersiz hücre adresi')
  })

  it('üretim kodundaki crc32 bağımsız hesapla aynı', () => {
    const b = Buffer.from('ÜRÜN ADI: ✔ 123', 'utf8')
    expect(crc32(b)).toBe(crc32Bagimsiz(b))
  })
})
