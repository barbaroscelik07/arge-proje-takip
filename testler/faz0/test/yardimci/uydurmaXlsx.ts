import { deflateRawSync } from 'node:zlib'
import { crc32 } from '../../../faz0_milestone/src/zip'

// F0-20 testi için uydurma bir MILESTONE.xlsx: "PM Şablon" sayfası (B3'te "ÜRÜN ADIı:", C9 ve C10'da
// tarih yerine sayı) ve sayfaya bağlı bir çizim (faz oku yerine). Gerçek MILESTONE.xlsx repoya konmaz.
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PR = 'http://schemas.openxmlformats.org/package/2006/relationships'
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

export const UYDURMA_CIZIM = `${XML}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><xdr:twoCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>5</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>4</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>6</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:sp><xdr:nvSpPr><xdr:cNvPr id="2" name="Faz 1"/><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr><a:prstGeom prst="homePlate"><a:avLst/></a:prstGeom></xdr:spPr></xdr:sp><xdr:clientData/></xdr:twoCellAnchor></xdr:wsDr>`

const PARCALAR: [string, string][] = [
  ['[Content_Types].xml', `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/></Types>`],
  ['_rels/.rels', `${XML}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml', `${XML}<workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="PM Şablon" sheetId="1" r:id="rId1"/></sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
  ['xl/sharedStrings.xml', `${XML}<sst xmlns="${NS}" count="1" uniqueCount="1"><si><t>ÜRÜN ADIı:</t></si></sst>`],
  ['xl/worksheets/sheet1.xml', `${XML}<worksheet xmlns="${NS}" xmlns:r="${R}"><sheetData><row r="3"><c r="B3" t="s"><v>0</v></c></row><row r="9"><c r="C9"><v>46000</v></c></row><row r="10"><c r="C10"><v>46010</v></c></row></sheetData><drawing r:id="rId1"/></worksheet>`],
  ['xl/worksheets/_rels/sheet1.xml.rels', `${XML}<Relationships xmlns="${PR}"><Relationship Id="rId1" Type="${R}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`],
  ['xl/drawings/drawing1.xml', UYDURMA_CIZIM]
]

// Parçaları deflate ile sıkıştırılmış bir zip (xlsx) dosyasına koyar.
export function uydurmaMilestoneXlsx(): Buffer {
  const yerel: Buffer[] = []
  const merkez: Buffer[] = []
  let konum = 0
  for (const [ad, metin] of PARCALAR) {
    const icerik = Buffer.from(metin, 'utf8')
    const sikismis = deflateRawSync(icerik)
    const crc = crc32(icerik)
    const adB = Buffer.from(ad, 'utf8')
    const b = Buffer.alloc(30)
    b.writeUInt32LE(0x04034b50, 0)
    b.writeUInt16LE(20, 4)
    b.writeUInt16LE(0x0800, 6)
    b.writeUInt16LE(8, 8)
    b.writeUInt32LE(crc, 14)
    b.writeUInt32LE(sikismis.length, 18)
    b.writeUInt32LE(icerik.length, 22)
    b.writeUInt16LE(adB.length, 26)
    const m = Buffer.alloc(46)
    m.writeUInt32LE(0x02014b50, 0)
    m.writeUInt16LE(20, 4)
    m.writeUInt16LE(20, 6)
    m.writeUInt16LE(0x0800, 8)
    m.writeUInt16LE(8, 10)
    m.writeUInt32LE(crc, 16)
    m.writeUInt32LE(sikismis.length, 20)
    m.writeUInt32LE(icerik.length, 24)
    m.writeUInt16LE(adB.length, 28)
    m.writeUInt32LE(konum, 42)
    yerel.push(b, adB, sikismis)
    merkez.push(m, adB)
    konum += b.length + adB.length + sikismis.length
  }
  const merkezB = Buffer.concat(merkez)
  const son = Buffer.alloc(22)
  son.writeUInt32LE(0x06054b50, 0)
  son.writeUInt16LE(PARCALAR.length, 8)
  son.writeUInt16LE(PARCALAR.length, 10)
  son.writeUInt32LE(merkezB.length, 12)
  son.writeUInt32LE(konum, 16)
  return Buffer.concat([...yerel, merkezB, son])
}
