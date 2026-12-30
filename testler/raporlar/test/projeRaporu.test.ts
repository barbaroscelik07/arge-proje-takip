import ExcelJS from 'exceljs'
import { beforeAll, describe, it, expect } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_MILESTONE_TANIMI, type ProjeGorevi } from '../../../ortak/veri/src/index.js'
import { dosyadaki, Hesap } from './yardimci/hesapla.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { uydurProje, type UydurProje } from './yardimci/uydurProje.js'

const SIMDI = new Date(2026, 11, 24, 15, 5)
async function rapor(p: UydurProje, degistir: (v: Record<string, any>) => void = () => {}): Promise<ExcelJS.Workbook> {
  const veriler = uydurProje(p)
  degistir(veriler)
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: SIMDI, kimlik: KIMLIKLER }, KAYNAKLAR)).buffer as ArrayBuffer)
  return kitap
}

const dolgu = (h: ExcelJS.Cell): string | undefined => (h.fill as ExcelJS.FillPattern | undefined)?.fgColor?.argb?.slice(2)
const gun = (iso: string) => new Date(`${iso}T00:00:00Z`)
const g = (durum: string, pb: string | null, sure: number | null, gb: string | null = null, ge: string | null = null): Partial<ProjeGorevi> => ({ durum, sorumlu: 'Ayşe Örnek', planlanan_baslangic: pb, sure, gerceklesen_baslangic: gb, gerceklesen_bitis: ge })
describe('F4-03 ortak görünüm', () => {
  let kitap: ExcelJS.Workbook
  beforeAll(async () => { kitap = await rapor({ ad: 'Uydurma Alfa', gorevler: { 1: g('Başlamadı', '2026-12-01', 60) } }) })

  it('bant: grafit zemin, logo, proje adı, sayfa adı, rapor tarihi ve camgöbeği çizgi', () => {
    for (const ws of kitap.worksheets.filter((w) => w.state === 'visible')) {
      expect(ws.getImages()).toHaveLength(1)
      const bant: unknown[] = []
      for (let c = 1; c <= ws.columnCount; c++) {
        if (ws.getColumn(c).hidden) continue
        expect([dolgu(ws.getCell(1, c)), dolgu(ws.getCell(2, c)), dolgu(ws.getCell(3, c))]).toEqual(['1F2933', '1F2933', '22B8CF'])
        for (const r of [1, 2]) if (ws.getCell(r, c).master === ws.getCell(r, c) && ws.getCell(r, c).value !== null) bant.push(ws.getCell(r, c).value instanceof Date ? ws.getCell(r, c).value : dosyadaki(ws.getCell(r, c)))
      }
      expect(bant).toEqual(expect.arrayContaining(['Uydurma Alfa', `Proje Raporu · ${ws.name}`, 'Rapor tarihi', new Date(Date.UTC(2026, 11, 24, 15, 5))]))
    }
  })

  it('sayfa ayarları: yatay A4, bir sayfa genişliği, kılavuz çizgisi yok, başlık dondurulmuş ve yinelenir, "Sayfa 1 / 3"', () => {
    expect(kitap.worksheets.map((w) => w.name)).toEqual(['Proje Kartı', 'Görevler', 'Tedarik', 'Hesap', 'Program'])
    for (const [ws, baslik] of [[kitap.getWorksheet('Görevler')!, '6:7'], [kitap.getWorksheet('Tedarik')!, '5:5']] as const) {
      expect(ws.pageSetup).toMatchObject({ paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, printTitlesRow: baslik })
      expect(ws.views[0]).toMatchObject({ state: 'frozen', ySplit: Number(baslik.split(':')[1]), showGridLines: false })
      expect(ws.headerFooter.oddFooter).toBe('&R&"Arial,Regular"&8Sayfa &P / &N')
    }
  })

  it('renkler ve yazı tipi: tablo başlığı #334155, etiket #E8F6F9, çizgi #D3DBE5, Arial 10', () => {
    const ws = kitap.getWorksheet('Görevler')!
    expect([dolgu(ws.getCell('A6')), ws.getCell('A6').font.color?.argb, dolgu(ws.getCell('A8'))]).toEqual(['334155', 'FFFFFFFF', 'E8F6F9'])
    expect(ws.getCell('B9').font).toMatchObject({ name: 'Arial', size: 10 })
    expect(ws.getCell('B9').border.top).toMatchObject({ style: 'thin', color: { argb: 'FFD3DBE5' } })
    expect(dolgu(kitap.getWorksheet('Tedarik')!.getCell('A5'))).toBe('334155')
  })

  it('"PM" yazmaz', () => {
    for (const ws of kitap.worksheets) ws.eachRow((r) => r.eachCell((h) => { if (h.value !== null) expect(String(dosyadaki(h))).not.toMatch(/\bPM\b/) }))
  })
})

describe('F4-06 tedarik sayfası', () => {
  const p: UydurProje = {
    etkin: { ad: 'Uydurma etken', durum: 'Temin edildi', tahmini_gelis: '2026-06-20' },
    tedarik: [{ malzeme: 'Kolon K', durum: 'Sipariş edilecek' }, { malzeme: 'Reaktif R', durum: 'Sipariş edildi', kategori: 'reaktif', tahmini_gelis: '2027-01-10' }, { malzeme: 'Standart S', durum: 'Temin edildi', kategori: 'referans_standart' }, { malzeme: 'Vazgeçilen', durum: 'İptal' }]
  }
  const lot = (v: Record<string, any>) => Object.assign(v['etkin_madde'].etkinMaddeler.e.menseiler.m.satirlar.l, { miktar: { siparis: { sayi: 5, birim: 'kg' }, gelen: { sayi: 4.5, birim: 'kg' } }, siparis_tarihi: '2026-06-02', gelis_tarihi: '2026-06-26', lot: 'L001', skt: '2029-06' })

  it('iki kaynaktan gelen siparişler tek tabloda; sayılar doğru', async () => {
    const ws = (await rapor(p, lot)).getWorksheet('Tedarik')!
    expect(ws.getCell('A4').text).toBe('5 kayıt · 2 temin edildi · 2 bekliyor')
    const satir = (r: number) => Array.from({ length: 11 }, (_, i) => { const h = ws.getCell(r, i + 1); return h.value instanceof Date || h.value === null ? h.value : dosyadaki(h) })
    expect(satir(5)).toEqual(['Kategori', 'Malzeme / madde', 'Sipariş miktarı', 'Gelen miktar', 'Sipariş tarihi', 'Tahmini geliş', 'Geliş tarihi', 'Lot', 'SKT', 'Durum', 'Açıklama'])
    expect(satir(6)).toEqual(['Etkin madde', 'Uydurma etken', 5, 4.5, gun('2026-06-02'), gun('2026-06-20'), gun('2026-06-26'), 'L001', gun('2029-06-01'), 'Temin edildi', 'Üretici A'])
    expect([ws.getCell('C6').numFmt, ws.getCell('I6').numFmt]).toEqual(['General" kg"', 'mm.yyyy'])
    expect(satir(7)).toEqual(['Kolon', 'Kolon K', null, null, null, null, null, null, null, 'Sipariş edilecek', null])
    expect([8, 9, 10].map((r) => ws.getCell(r, 2).value)).toEqual(['Reaktif R', 'Standart S', 'Vazgeçilen'])
    expect(ws.getCell('B11').value).toBeNull()
  })

  it('F4-37: Excel tablosu: süzgeç açık, kimlik sütunu tablonun içinde; sipariş yoksa tek boş satır', async () => {
    const tablo = async (x: UydurProje) => {
      const ws = (await rapor(x)).getWorksheet('Tedarik')!
      const t = (ws.getTables() as unknown as Array<{ table: { name: string; tableRef: string; autoFilterRef: string; columns: Array<{ name: string }>; totalsRow: boolean } }>).map((y) => y.table)
      return { ws, t }
    }
    const { t } = await tablo(p)
    expect(t).toHaveLength(1)
    expect(t[0]).toMatchObject({ name: 'Siparisler', tableRef: 'A5:L10', autoFilterRef: 'A5:L10' })
    expect(t[0]!.columns.map((c) => c.name)).toEqual(['Kategori', 'Malzeme / madde', 'Sipariş miktarı', 'Gelen miktar', 'Sipariş tarihi', 'Tahmini geliş', 'Geliş tarihi', 'Lot', 'SKT', 'Durum', 'Açıklama', 'baslik:tedarik'])
    const bos = await tablo({})
    expect([dosyadaki(bos.ws.getCell('A4')), bos.t[0]!.tableRef, bos.ws.getCell('A6').value, bos.ws.getCell('L6').value]).toEqual(['0 kayıt · 0 temin edildi · 0 bekliyor', 'A5:L6', null, null])
  })

  it('F4-35, F4-37: sayılar formül; tablonun altına yazılan sipariş sayılır; bekleyen kuralı programdaki', async () => {
    const kitap = await rapor(p, lot)
    const h = new Hesap(kitap)
    const sayilar = () => h.deger('Tedarik', 'A4')
    expect(sayilar()).toBe('5 kayıt · 2 temin edildi · 2 bekliyor')
    h.yaz('Tedarik', 'B11', 'Yeni malzeme')
    expect(sayilar()).toBe('6 kayıt · 2 temin edildi · 2 bekliyor') // durumu boş: beklemez
    h.yaz('Tedarik', 'J11', 'Tedarikçide stok yok')
    expect(sayilar()).toBe('6 kayıt · 2 temin edildi · 3 bekliyor')
    h.yaz('Tedarik', 'G11', new Date(Date.UTC(2026, 11, 20)))
    expect(sayilar()).toBe('6 kayıt · 2 temin edildi · 2 bekliyor') // malzemesi gelmiş
    h.yaz('Tedarik', 'J11', 'Temin edildi')
    h.yaz('Tedarik', 'J7', 'İptal')
    expect(sayilar()).toBe('6 kayıt · 3 temin edildi · 1 bekliyor')
  })

  it('F4-50: Durum ve Kategori listeden seçilir, liste dışı yazıda Excel uyarır; tarihlerde denetim; eklenecek satırlarda da', async () => {
    const liste = [{ malzeme: 'Kolon K', durum: 'temin edildi ' }, { malzeme: 'Şişe', durum: 'Gümrükte, bekliyor' }, { malzeme: 'Kapak', durum: 'Gümrükte, bekliyor' }]
    const kitap = await rapor({ ...p, tedarik: liste }, (v) => Object.assign(v['tedarik'], { kategoriSirasi: ['k1', 'k2'], kategoriler: { k1: { ad: 'Ambalaj, birincil' }, k2: { ad: 'kolon' } } }))
    const ws = kitap.getWorksheet('Tedarik')!
    const secenekler = (formul: string) => {
      const m = /^Hesap!\$([A-Z])\$(\d+):\$\1\$(\d+)$/.exec(formul)!
      return Array.from({ length: Number(m[3]) - Number(m[2]) + 1 }, (_, i) => kitap.getWorksheet('Hesap')!.getCell(`${m[1]}${Number(m[2]) + i}`).value)
    }
    for (const r of [6, 9, 10, 200]) {
      const [kategori, durum] = [ws.getCell(r, 1).dataValidation, ws.getCell(r, 10).dataValidation]
      expect(kategori).toMatchObject({ type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning', error: 'Bu kategori listede yok, yeni kategori olarak yazılır.' })
      expect(secenekler(kategori.formulae[0] as string)).toEqual(['Yardımcı madde', 'Referans ürün', 'Referans standart', 'Kolon', 'Reaktif', 'İmpürite', 'Diğer', 'Ambalaj, birincil', 'Etkin madde'])
      expect(durum).toMatchObject({ type: 'list', allowBlank: true, showErrorMessage: true, errorStyle: 'warning', error: 'Bu durum listede yok, sipariş bekleyen sayılır. Malzeme geldiyse "Temin edildi" seçin.' })
      expect(secenekler(durum.formulae[0] as string)).toEqual(['Sipariş edilecek', 'Sipariş edildi', 'Temin edildi', 'İptal', 'Gümrükte, bekliyor'])
      for (const c of [5, 6, 7, 9]) expect(ws.getCell(r, c).dataValidation).toMatchObject({ type: 'date', showErrorMessage: true })
    }
    for (const s of kitap.worksheets) for (const d of Object.values((s as unknown as { dataValidations: { model: Record<string, ExcelJS.DataValidation> } }).dataValidations.model)) expect(d.showInputMessage ?? false).toBe(false) // ipucu kutusu yok
    expect(ws.getCell('E4').value).toBe('Durum ve Kategori listeden seçilir: hücreye tıklayın, sağındaki oka basın.')
    expect(kitap.getWorksheet('Hesap')!.state).toBe('hidden')
  })

  it('F4-50: sayılarda büyük / küçük harf ve boşluk fark etmez; liste dışı durum bekleyen sayılır', async () => {
    const h = new Hesap(await rapor(p, lot))
    for (const [durum, sonuc] of [['temin edildi', '3 temin edildi · 1'], [' TEMİN  EDİLDİ ', '3 temin edildi · 1'], ['temın edıldı', '3 temin edildi · 1'], ['iptal', '2 temin edildi · 1'], ['IPTAL ', '2 temin edildi · 1'], ['tamamlandı', '2 temin edildi · 2'], ['  ', '2 temin edildi · 1']] as const) {
      h.yaz('Tedarik', 'J7', durum)
      expect([durum, h.deger('Tedarik', 'A4')]).toEqual([durum, `5 kayıt · ${sonuc} bekliyor`])
    }
    const yazili = await rapor({ tedarik: [{ malzeme: 'A', durum: 'temin edildi ' }, { malzeme: 'B', durum: 'tamamlandı' }] })
    expect([dosyadaki(yazili.getWorksheet('Tedarik')!.getCell('A4')), new Hesap(yazili).deger('Tedarik', 'A4')]).toEqual(Array(2).fill('2 kayıt · 1 temin edildi · 1 bekliyor'))
  })

  it('F4-49: tarih başlıkları süzme düğmesiyle birlikte tek satıra sığar; sayfanın genişliği değişmez', async () => {
    const ws = (await rapor(p)).getWorksheet('Tedarik')!
    const px = Array.from({ length: 11 }, (_, i) => Math.round(ws.getColumn(i + 1).width! * 7))
    // Arial 10 kalın yazının genişliği (px) + girinti ve kenar 14 + düğme 19
    for (const [c, yaziGenisligi] of [[5, 81], [6, 85], [7, 69]] as const) expect([c, px[c - 1]! >= yaziGenisligi + 33]).toEqual([c, true])
    // İki sözcüğü tek satıra sığmayan sütunlar: ikinci satır düğmeye değmez.
    for (const [c, hepsi, ikinci] of [[3, 92, 45], [4, 81, 42]] as const) expect([c, px[c - 1]! < hepsi + 9, px[c - 1]! >= ikinci + 33]).toEqual([c, true, true])
    expect(ws.getRow(5).height).toBe(32)
    expect(px.reduce((a, b) => a + b)).toBe(1338)
  })

  it('uzun metin sığacağı satır yüksekliğini alır; Excel sınırını aşan metin kısaltılır', async () => {
    const ws = (await rapor({ tedarik: [{ malzeme: 'Kısa', durum: 'İptal' }, { malzeme: 'Uzun uydurma malzeme adı '.repeat(8), durum: 'İptal' }, { malzeme: 'a '.repeat(20_000), durum: 'İptal' }] })).getWorksheet('Tedarik')!
    expect(ws.getRow(6).height).toBe(18)
    expect(ws.getRow(7).height).toBeGreaterThan(80)
    expect(String(ws.getCell('B8').value)).toHaveLength(32_767)
  })
})
