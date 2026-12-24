import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'
import { milestoneRaporu, milestoneRaporuHucreleri, xlsxHucreYaz } from '../../../ortak/raporlar/src/index.js'
import { girdiIcerigi, zipOku } from '../../../ortak/raporlar/src/milestone/zip.js'
import { projeGorevleri, VARSAYILAN_MILESTONE_TANIMI, VARSAYILAN_SABLON_V1, type ProjeGorevi } from '../../../ortak/veri/src/index.js'

const SABLON = readFileSync(fileURLToPath(new URL('../../../ortak/raporlar/sablon/MILESTONE.xlsx', import.meta.url)))
const SAYFA_YOLU = 'xl/worksheets/sheet1.xml'
const parcalar = (dosya: Buffer) => new Map(zipOku(dosya).girdiler.map((g) => [g.ad, girdiIcerigi(g)]))
const metin = (dosya: Buffer, ad: string) => parcalar(dosya).get(ad)!.toString('utf8')

const gorevler = (degisen: Record<number, Partial<ProjeGorevi>>) => {
  const v = projeGorevleri(VARSAYILAN_SABLON_V1)
  for (const [no, d] of Object.entries(degisen)) Object.assign(v.gorevler[no]!, d)
  return v
}
const girdi = (degisen: Record<number, Partial<ProjeGorevi>> = {}, tanim = VARSAYILAN_MILESTONE_TANIMI) => ({ urunAdi: 'Uydurma Alfa 10 mg', tanim, gorevler: gorevler(degisen), bugun: '2026-12-24' })
const bitti = (t: string | null) => ({ durum: 'Tamamlandı', gerceklesen_bitis: t })
const GUN = { '2026-01-15': 46037, '2027-01-01': 46388 }

describe('F4-01 Milestone şablonu', () => {
  it('şablon boştur: formül, değer, tarih, kişi, ağ yolu, koruma parolası bilgisi ve gereksiz parça yok', () => {
    const p = parcalar(SABLON)
    expect([...p.keys()].sort()).toEqual([
      '[Content_Types].xml', '_rels/.rels', 'docProps/app.xml', 'docProps/core.xml', 'xl/_rels/workbook.xml.rels', 'xl/drawings/drawing1.xml', 'xl/sharedStrings.xml',
      'xl/styles.xml', 'xl/theme/theme1.xml', 'xl/workbook.xml', 'xl/worksheets/_rels/sheet1.xml.rels', SAYFA_YOLU
    ])
    const sayfa = metin(SABLON, SAYFA_YOLU)
    expect(sayfa).not.toMatch(/<f\b|TODAY/)
    // Değeri olan bütün hücreler metin etiketidir (ortak metin listesinden).
    for (const [, n] of sayfa.matchAll(/<c\b([^>]*[^/])>/g)) expect(n).toContain('t="s"')
    expect([...metin(SABLON, 'xl/sharedStrings.xml').matchAll(/<t>([^<]*)<\/t>/g)].map((m) => m[1]).sort()).toEqual([
      'ANALİTİK METOT GELİŞTİRME ÇALIŞMALARI', 'ANALİTİK METOT VALİDASYON ÇALIŞMALARI', 'BAKANLIK BAŞVURUSU', 'BE NUMUNESİ ÜRETİMİ VE ANALİZLERİ', 'BE/BY KLINIK ÇALIŞMA SÜRECİ',
      'CTD HAZIRLANMASI VE RUHSATA İLETİLMESİ', 'DENEME ÜRETİMLERİ VE ANALİZLERİ', 'DMF İNCELEMESİ VE ETKİN MADDE SİPARİŞİ', 'HAMMADDE ANALİZLERİ', 'KOLON-REAKTİF-STANDART-İMPÜRİTE SİPARİŞİ',
      'PATENT İNCELEMESİ / LİTERATÜR TARAMASI', 'PV ÜRETİMLERİ VE ANALİZLERİ', 'REFERANS ÜRÜN SİPARİŞİ', 'SCALE-UP ÜRETİM VE ANALİZLERİ', 'STABİLİTE TAKİBİ', 'TEST/ REFERANS ÜRÜN IN VITRO ÇALIŞMALARI',
      'Tamamlanan adım', 'Toplam adım', 'ÜRÜN ADI:', 'ÜRÜN YÖNETİMİ'
    ].sort())
    expect(metin(SABLON, 'docProps/core.xml')).not.toMatch(/<(dc|dcterms|cp):(?!coreProperties)/)
    expect(metin(SABLON, 'xl/workbook.xml')).not.toMatch(/absPath|\\\\|PM/)
    // Sayfa koruması şablondaki gibi açık ama parolasız: parola özeti ya da onunla ilgili bilgi yok (DEN-158).
    expect(/<sheetProtection[^>]*>/.exec(sayfa)![0]).toBe('<sheetProtection sheet="1" objects="1" scenarios="1"/>')
    for (const [ad, icerik] of p) {
      expect(icerik.toString('utf8'), ad).not.toMatch(/(algorithmName|hashValue|saltValue|spinCount|password|workbookProtection|fileSharing)|"[A-Za-z0-9+/]{20,}={1,2}"/i)
    }
  })

  it('yalnızca doldurulan hücreler değişir: öteki parçalar bayt bayt aynı, faz okları duruyor, formül yok', () => {
    const g = girdi({ 1: bitti('2026-01-15'), 2: { planlanan_bitis: '2027-01-01' } })
    const once = Buffer.from(SABLON)
    const rapor = milestoneRaporu(SABLON, g)
    expect(SABLON.equals(once)).toBe(true)
    const a = parcalar(SABLON), b = parcalar(rapor)
    expect([...b.keys()]).toEqual([...a.keys()])
    for (const [ad, icerik] of a) if (ad !== SAYFA_YOLU) expect(b.get(ad)!.equals(icerik), ad).toBe(true)
    for (const faz of [1, 2, 3, 4, 5]) expect(metin(rapor, 'xl/drawings/drawing1.xml')).toContain(`name="Faz ${faz}"`)
    // Sayfanın XML'inde de doldurulan hücreler çıkarılınca iki dosya aynıdır.
    const yazilan = new Set(Object.keys(milestoneRaporuHucreleri(g)))
    const gerisi = (d: Buffer) => metin(d, SAYFA_YOLU).replace(/<c r="([A-Z]+\d+)"[^>]*?(\/>|>.*?<\/c>)/g, (h, ref: string) => (yazilan.has(ref) ? `[${ref}]` : h))
    expect(gerisi(rapor)).toBe(gerisi(SABLON))
    expect(metin(rapor, SAYFA_YOLU)).not.toMatch(/<f\b/)
  })

  it('özel karakterli ürün adı dosyayı bozmaz; şablonda olmayan hücre ve sayfa hata verir', async () => {
    const kitap = new ExcelJS.Workbook()
    await kitap.xlsx.load(milestoneRaporu(SABLON, { ...girdi(), urunAdi: ' A & B <10 mg>\u0002 "Ç" ' }) as unknown as ArrayBuffer)
    expect(kitap.worksheets[0]!.getCell('C3').value).toBe('A & B <10 mg> "Ç"')
    expect(() => xlsxHucreYaz(SABLON, 'Milestone', { ZZ99: { deger: 1 } })).toThrow('ZZ99')
    expect(() => xlsxHucreYaz(SABLON, 'Yok', {})).toThrow('Yok')
  })
})

describe('F4-02 Milestone değerleri', () => {
  const h = (d: Record<number, Partial<ProjeGorevi>>, tanim = VARSAYILAN_MILESTONE_TANIMI) => milestoneRaporuHucreleri(girdi(d, tanim))
  const SIYAH = 17, KIRMIZI = 26

  it('biçim numaraları şablonda siyah ve kırmızı tarih biçimidir; ikisi yalnızca yazı renginde ayrılır', () => {
    const s = metin(SABLON, 'xl/styles.xml')
    const yazilar = [.../<fonts[^>]*>(.*?)<\/fonts>/s.exec(s)![1]!.matchAll(/<font>.*?<\/font>/gs)].map((m) => m[0])
    const bicimler = [.../<cellXfs[^>]*>(.*?)<\/cellXfs>/s.exec(s)![1]!.matchAll(/<xf [^>]*?\/>|<xf .*?<\/xf>/gs)].map((m) => m[0])
    const yazi = (i: number) => yazilar[Number(/fontId="(\d+)"/.exec(bicimler[i]!)![1])]!
    expect(yazi(SIYAH)).toContain('FF000000')
    expect(yazi(KIRMIZI)).toBe(yazi(SIYAH).replace('FF000000', 'FFFF0000'))
    const fontsuz = (i: number) => bicimler[i]!.replace(/fontId="\d+"/, '')
    expect(fontsuz(KIRMIZI)).toBe(fontsuz(SIYAH))
  })

  it('tamamlanan adım: ✔ ve gerçekleşen tarih, siyah', () => {
    const x = h({ 1: bitti('2026-01-15') })
    expect([x['C9'], x['D9']]).toEqual([{ deger: GUN['2026-01-15'], bicim: SIYAH }, { deger: '✔' }])
  })

  it('tamamlandı ama tarihi eksik: ✔ ve "Tarih yok"', () => {
    const x = h({ 1: bitti(null) })
    expect([x['C9'], x['D9']]).toEqual([{ deger: 'Tarih yok', bicim: SIYAH }, { deger: '✔' }])
  })

  it('tamamlanmadı: işaret boş, planlanan tarih kırmızı (tarihi geçmiş olsa da); plan yoksa "—"', () => {
    const x = h({ 1: { planlanan_bitis: '2027-01-01' }, 2: { planlanan_bitis: '2026-01-15' } })
    expect([x['C9'], x['D9']]).toEqual([{ deger: GUN['2027-01-01'], bicim: KIRMIZI }, undefined])
    expect([x['C10'], x['D10']]).toEqual([{ deger: GUN['2026-01-15'], bicim: KIRMIZI }, undefined])
    expect([x['C11'], x['D11']]).toEqual([{ deger: '—', bicim: SIYAH }, undefined])
  })

  it('uygulanamaz: işaret boş, "U.Y."; sayılara girmez', () => {
    const x = h({ 1: { durum: 'Uygulanamaz' }, 2: bitti('2026-01-15'), 3: bitti('2026-01-15') })
    expect([x['C9'], x['D9']]).toEqual([{ deger: 'U.Y.', bicim: SIYAH }, undefined])
    expect(x['B7']!.deger).toBe('%67  ·  2 / 3')
    expect(x['N3']!.deger).toBe('GENEL İLERLEME: %13  ·  2 / 15 adım')
    expect([x['O14']!.deger, x['O15']!.deger]).toEqual([2, 15])
  })

  it('eşleştirilmemiş: işaret boş, "—"; sayılara girer', () => {
    const tanim = structuredClone(VARSAYILAN_MILESTONE_TANIMI)
    tanim.adimlar[0]!.gorevler = []
    const x = h({ 2: bitti('2026-01-15') }, tanim)
    expect([x['C9'], x['D9']]).toEqual([{ deger: '—', bicim: SIYAH }, undefined])
    expect(x['B7']!.deger).toBe('%25  ·  1 / 4')
    expect(x['O15']!.deger).toBe(16)
  })

  it('fazın bütün adımları uygulanamazsa başlığında "U.Y."; hepsi tamamsa "✔  TAMAMLANDI"', () => {
    const x = h({ 21: { durum: 'Uygulanamaz' }, 24: { durum: 'Uygulanamaz' }, 5: bitti('2026-01-15'), 6: bitti('2026-01-15'), 7: bitti(null) })
    expect(x['R7']!.deger).toBe('U.Y.')
    expect(x['F7']!.deger).toBe('✔  TAMAMLANDI')
    const hepsi = h(Object.fromEntries(VARSAYILAN_SABLON_V1.gorevler.map((g) => [g.no, { durum: 'Uygulanamaz' }])))
    expect(hepsi['N3']!.deger).toBe('GENEL İLERLEME: U.Y.')
  })

  it('16 adımın her biri şablonda kendi adının yanına yazılır', async () => {
    const kitap = new ExcelJS.Workbook()
    await kitap.xlsx.load(SABLON as unknown as ArrayBuffer)
    const s = kitap.worksheets[0]!
    const sade = (m: string) => m.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').replace(/çalişmalari|çalişma|süreci|ve |üretimi|üretim|leri|[^a-zçğöşü]/g, '')
    for (const adim of VARSAYILAN_MILESTONE_TANIMI.adimlar) {
      const tek = structuredClone(VARSAYILAN_MILESTONE_TANIMI)
      tek.adimlar.forEach((a) => { if (a.no !== adim.no) a.gorevler = [] })
      const x = h(Object.fromEntries(adim.gorevler.map((g) => [g, bitti('2026-01-15')])), tek)
      const isaret = Object.keys(x).filter((k) => x[k]!.deger === '✔')
      expect(isaret).toHaveLength(1)
      const [, sutun, satir] = /^([A-Z])(\d+)$/.exec(isaret[0]!)!
      const ad = String(s.getCell(`${String.fromCharCode(sutun!.charCodeAt(0) - 2)}${satir}`).value)
      expect(sade(ad).slice(0, 8), `${adim.no}`).toBe(sade(adim.ad).slice(0, 8))
    }
  })

  it('raporda "PM" yazmaz; tarih gerçek tarihtir', async () => {
    const rapor = milestoneRaporu(SABLON, girdi({ 1: bitti('2026-01-15') }))
    for (const ad of [SAYFA_YOLU, 'xl/workbook.xml', 'xl/sharedStrings.xml', 'docProps/app.xml']) expect(metin(rapor, ad)).not.toMatch(/\bPM\b/)
    const kitap = new ExcelJS.Workbook()
    await kitap.xlsx.load(rapor as unknown as ArrayBuffer)
    expect(kitap.worksheets[0]!.getCell('C9').value).toEqual(new Date(Date.UTC(2026, 0, 15)))
    expect(kitap.worksheets[0]!.getCell('B3').value).toBe('ÜRÜN ADI:')
  })
})
