import type ExcelJS from 'exceljs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { aktarimProjesiKur, dozVeForm, kopyalariBirlestir, lotlariBirlestir, okuDurum, okuTimeline, onizlemeHazirla, psdHedefi, sktOku, tarihOku, xlsxOku, type AktarimLot, type AktarimProjesi } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { durumYaz, geciciKlasor, timelineYaz } from './yardimci/uydur.js'

// F3-34 – F3-37: Gerçek dosyalarla denemede (F3-32) görülen düzenler. Dosyalar uydurmadır; yalnızca düzen aynıdır.

// Timeline yazılırken urun ve surec, durum dosyası yazılırken durum verilir.
type Duzenle = (s: { urun: ExcelJS.Worksheet; surec: ExcelJS.Worksheet; durum: ExcelJS.Worksheet }) => void

async function dosyadan(duzenle: Duzenle, durumVar = false): Promise<AktarimProjesi> {
  const k = await geciciKlasor()
  try {
    const t = join(k.yol, 't.xlsx'), d = join(k.yol, 'd.xlsx')
    await timelineYaz(t, { duzenle: (w) => duzenle({ urun: w.getWorksheet('Ürün Bilgisi')!, surec: w.getWorksheet('Süreç Takibi')!, durum: undefined as never }) })
    await durumYaz(d, { duzenle: (w) => { if (durumVar) duzenle({ urun: undefined as never, surec: undefined as never, durum: w.worksheets[0]! }) } })
    return aktarimProjesiKur({ ad: 'Uydurma Alfa', timeline: okuTimeline(await xlsxOku(t)), durum: durumVar ? okuDurum(await xlsxOku(d))[0]! : null, sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] } })
  } finally {
    await k.temizle()
  }
}
const notlar = (p: AktarimProjesi) => p.notlar.map((n) => `${n.baslik} = ${n.metin}`)

describe('F3-34 tarihler', () => {
  const tarihFormulu = (h: ExcelJS.Cell, result: string | number | Date) => { h.value = { formula: '1+1', result } as ExcelJS.CellFormulaValue; h.numFmt = 'dd.mm.yyyy' }

  it('formülün yazı sonucu: tarihse okunur, değilse ("U.Y.") boş sayılır; hiçbir yerde geçersiz tarih yok', async () => {
    const p = await dosyadan(({ surec }) => {
      tarihFormulu(surec.getCell('E2'), 'U.Y.')
      for (let r = 5; r <= 34; r++) for (const s of ['D', 'F']) tarihFormulu(surec.getCell(`${s}${r}`), 'U.Y.')
      tarihFormulu(surec.getCell('G7'), '06.01.2026')
      tarihFormulu(surec.getCell('H7'), '07,02,2026')
      surec.getCell('K7').value = 1
      surec.getCell('E8').value = { formula: '1+1', result: 'U.Y.' }
    })
    expect(JSON.stringify(p)).not.toContain('NaN')
    expect(p.genel.hedefBitisTarihi).toBeNull()
    expect(p.gorevler.every((g) => g.planlananBaslangic === null && g.planlananBitis === null)).toBe(true)
    expect(p.gorevler[2]).toMatchObject({ gerceklesenBaslangic: '2026-01-06', gerceklesenBitis: '2026-02-07', durum: 'Tamamlandı' })
    expect(notlar(p).join('\n')).not.toMatch(/U\.Y|Planlanan/)
  })

  it('2000\'den önceki tarih boş sayılır: başlangıç tarihi boş dosyanın 1900\'lü tarihleri yazılmaz', async () => {
    const p = await dosyadan(({ surec }) => {
      tarihFormulu(surec.getCell('E2'), new Date(Date.UTC(1903, 1, 1)))
      for (let r = 5; r <= 34; r++) for (const s of ['D', 'F']) tarihFormulu(surec.getCell(`${s}${r}`), new Date(Date.UTC(1901 + (r % 3), 6, 9)))
    })
    expect(p.genel.hedefBitisTarihi).toBeNull()
    expect(p.gorevler.every((g) => g.planlananBaslangic === null && g.planlananBitis === null)).toBe(true)
    expect(notlar(p).join('\n')).not.toMatch(/190\d/)
  })

  it('virgüllü tarih ve biçimsiz gün sayısı okunur; okunamayan değer nota gider', async () => {
    const p = await dosyadan(({ urun }) => {
      urun.getCell('D25').value = '26,06,2026'
      Object.assign(urun.getCell('D26'), { value: 46083, numFmt: 'General' })
      urun.getCell('D35').value = 'yolda'
    })
    expect(p.menseiKartlari.slice(0, 2).map((k) => k.gelisTarihi)).toEqual(['2026-06-26', '2026-03-02'])
    expect(p.referansUrunler[0]!.gelisTarihi).toBeNull()
    expect(notlar(p)).toContain('REFERANS ÜRÜN BİLGİLERİ · Geliş Tarihi = Referans Ürün A: yolda')
  })

  it('tek hücre: ayraçlar, sınırlar ve olmayan tarih', () => {
    expect(['1.2.2026', '01/02/2026', '01-02-2026', '01,02,2026'].map(tarihOku)).toEqual(Array(4).fill('2026-02-01'))
    expect([36_526, 36_525, 46_083.75, 73_051, 5].map(tarihOku)).toEqual(['2000-01-01', null, '2026-03-02', null, null])
    expect(['31,02,2026', '12.05.1998', 'Mart 2026'].map(tarihOku)).toEqual([null, null, null])
    expect([new Date(1999, 11, 31), new Date(2000, 0, 1), new Date(NaN)].map(tarihOku)).toEqual([null, '2000-01-01', null])
    expect(['03,2028', '01,03,2028'].map(sktOku)).toEqual(['2028-03', '2028-03'])
  })
})

describe('F3-35 PSD hedefi, doz / form, DMF ve CEP', () => {
  it('PSD hedefi: metnin tamamı ayrışmıyorsa hiçbir değer yazılmaz', () => {
    const oku = (m: string) => { const p = psdHedefi(m); return p && [p.d10, p.d50, p.d90] }
    expect(oku('D10 ≤ 5 µm, D50: 20 µm, D90 < 60 µm')).toEqual(['≤ 5', '20', '< 60'])
    expect(oku('D90: 60 mikron')).toEqual([null, null, '60'])
    expect(oku('5 / 20 / 60 µm')).toEqual(['5', '20', '60'])
    for (const m of [
      'D90 10-60 µm', '20 < D90 < 40 µm', 'Üretici A D90: 5, Üretici B D90: 17,4', 'D90: 5 / D90: 17', '5 D10, 20 D50', 'D90 seçici değil (kaynak s.6, s24-25)', 'D50 en çok 30', '20 / 60', 'D10 D50 D90', 'bakılacak'
    ]) expect(oku(m), m).toBeNull()
  })

  it('ayrışmayan PSD metni yalnızca nota gider, ayrışan nota yazılmaz', async () => {
    const psdHucresi = (metin: string) => dosyadan(({ durum }) => {
      durum?.eachRow((s) => s.eachCell((h) => { if (h.value === 'PSD Hedefi') durum.getCell(Number(h.row), Number(h.col) + 2).value = metin }))
    }, true)
    const a = await psdHucresi('Bir kaynakta D90 10-60 µm (sayfa 25)')
    expect(a.etkinMadde.hedefPsd).toBeNull()
    expect(notlar(a)).toContain('PSD Hedefi = Bir kaynakta D90 10-60 µm (sayfa 25)')
    const b = await psdHucresi('D90 < 60 µm')
    expect(b.etkinMadde.hedefPsd).toEqual({ d10: null, d50: null, d90: '< 60' })
    expect(notlar(b).join('\n')).not.toContain('PSD Hedefi')
  })

  it('doz ve form: birimden sonraki "/" ayraçsa form ayrılır; "mg/ml" birim kalır', () => {
    for (const [m, doz, form] of [
      ['180 mg/FİLM TABLET', '180 mg', 'FİLM TABLET'], ['10 mg / tablet', '10 mg', 'tablet'], ['10MG/Kapsül', '10MG', 'Kapsül'], ['0,5 mg/ml çözelti', '0,5 mg/ml', 'çözelti'],
      ['100 mcg/doz inhalasyon tozu', '100 mcg/doz', 'inhalasyon tozu'], ['10 mg/5 ml şurup', '10 mg/5 ml', 'şurup'], ['5 mg/10 mg film tablet', '5 mg/10 mg', 'film tablet']
    ]) expect(dozVeForm(m!), m).toEqual({ doz, form })
  })

  it('DMF ve CEP: "-" bilgi değil; "CEP YOK" ve "CEPSİZ" yok; "CEPLİ" var; Versiyon No\'daki CEP numarası CEP\'tir', async () => {
    const dene = async (versiyon: string, aciklama: string | null) => {
      const p = await dosyadan(({ urun }) => { urun.getCell('C25').value = versiyon; urun.getCell('E25').value = aciklama })
      const { dmf, cep } = p.menseiKartlari[0]!
      return { dmf: dmf && [dmf.var, dmf.belgeNo], cep: cep && [cep.var, cep.belgeNo], not: notlar(p).filter((n) => /Üretici A · (Versiyon|Durum)/.test(n)) }
    }
    expect(await dene('-', 'CEP YOK')).toEqual({ dmf: null, cep: [false, null], not: [] })
    expect(await dene('U.Y', 'CEPSİZ')).toEqual({ dmf: [false, null], cep: [false, null], not: [] })
    expect(await dene('DMF-1', 'CEPLİ')).toEqual({ dmf: [true, 'DMF-1'], cep: [true, null], not: [] })
    expect(await dene('CEP 2024-1', null)).toEqual({ dmf: null, cep: [true, 'CEP 2024-1'], not: [] })
    expect(await dene('CEP-01', 'CEPLİ')).toEqual({ dmf: null, cep: [true, 'CEP-01'], not: [] })
    expect(await dene('CEP-01', 'CEP 2024-2 Rev 1')).toEqual({ dmf: null, cep: [true, 'CEP-01'], not: ['DMF · Üretici A · Durum / Açıklama = CEP 2024-2 Rev 1'] })
    expect(await dene('CEP-01', 'CEP YOK')).toEqual({ dmf: null, cep: [true, 'CEP-01'], not: ['DMF · Üretici A · Durum / Açıklama = CEP YOK'] })
    expect(await dene('DMF-1', 'CEP YOK, sorulacak')).toEqual({ dmf: [true, 'DMF-1'], cep: [false, null], not: ['DMF · Üretici A · Durum / Açıklama = CEP YOK, sorulacak'] })
  })
})

describe('F3-36 genel notlar, ara başlıklar ve lot satırları', () => {
  // İkinci malzeme listesinin altına satır ekler: A ad, B miktar, C sipariş, D geliş, E açıklama …
  const listeyeEkle = (urun: ExcelJS.Worksheet, satirlar: Array<Array<string | Date | null>>) => {
    const ilk = urun.rowCount + 1
    satirlar.forEach((s, i) => s.forEach((v, c) => { if (v !== null) urun.getCell(ilk + i, c + 1).value = v }))
  }

  it('"GENEL NOTLAR / AÇIKLAMALAR" ve altındaki satırlar nota gider, sipariş olmaz', async () => {
    const once = (await dosyadan(() => {})).siparisler
    const p = await dosyadan(({ urun }) => listeyeEkle(urun, [['GENEL NOTLAR / AÇIKLAMALAR'], ['Uydurma genel not.'], ['BÜYÜK HARFLİ UYDURMA NOT'], ['Son not', null, null, null, 'yanındaki']]))
    expect(p.siparisler).toEqual(once)
    expect(notlar(p).filter((n) => n.startsWith('GENEL NOTLAR'))).toEqual([
      'GENEL NOTLAR / AÇIKLAMALAR = Uydurma genel not.', 'GENEL NOTLAR / AÇIKLAMALAR = BÜYÜK HARFLİ UYDURMA NOT', 'GENEL NOTLAR / AÇIKLAMALAR · Son not = yanındaki'
    ])
    // Altı boş başlık not üretmez.
    const bos = await dosyadan(({ urun }) => listeyeEkle(urun, [['GENEL NOTLAR / AÇIKLAMALAR']]))
    expect(notlar(bos).join('\n')).not.toContain('GENEL NOTLAR')
  })

  it('ara başlık sipariş olmaz, bir sonraki başlığa kadar açıklamaya eklenir; miktarı ya da tarihi olan satır sipariştir', async () => {
    const p = await dosyadan(({ urun }) => listeyeEkle(urun, [
      ['İLGİLİ BİLEŞİKLER '], ['Uydurma madde 1', '5 mg'], ['Uydurma madde 2', null, null, null, 'Kendi açıklaması'],
      ['Yardımcı Madde ve Dİğer Formülasyon Siparişleri'], ['Uydurma madde 3'],
      ['Tanıma', '2 adet'], ['Bilinmeyen başlık'], ['Miktar Tayini']
    ]))
    expect(p.siparisler.slice(4).map((s) => [s.ad, s.aciklama])).toEqual([
      ['Uydurma madde 1', 'İLGİLİ BİLEŞİKLER'], ['Uydurma madde 2', 'Kendi açıklaması · İLGİLİ BİLEŞİKLER'], ['Uydurma madde 3', 'Yardımcı Madde ve Dİğer Formülasyon Siparişleri'],
      ['Tanıma', 'Yardımcı Madde ve Dİğer Formülasyon Siparişleri'], ['Bilinmeyen başlık', 'Yardımcı Madde ve Dİğer Formülasyon Siparişleri']
    ])
    expect(JSON.stringify(p)).not.toContain('araBaslik')
  })

  it('iki listede farklı başlık altındaki aynı malzeme soru üretmez; açıklama sorusunda seçilen değerde de başlık kalır', () => {
    const kalem = (araBaslik: string, aciklama: string | null) => ({ kategori: null, ad: 'X', miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama, araBaslik })
    const ayni = kopyalariBirlestir([[kalem('Numune', null)], [kalem('Tanıma', null)]])
    expect([ayni.sorular, ayni.siparisler[0]!.aciklama]).toEqual([[], 'Numune · Tanıma'])
    const farkli = kopyalariBirlestir([[kalem('Numune', 'bir')], [kalem('Numune', 'iki')]])
    expect(farkli.siparisler[0]!.aciklama).toBe('bir · Numune')
    expect(farkli.sorular[0]!.secenekler.map((s) => [s.ad, s.degisiklikler![0]!.deger])).toEqual([['bir', 'bir · Numune'], ['iki', 'iki · Numune']])
  })

  it('Batch / SKT satırındaki miktar ve geliş tarihi lota yazılır, nota gitmez', async () => {
    const p = await dosyadan(({ urun }) => listeyeEkle(urun, [['Üretici F', '75g', '-', '01.07.2026', 'Batch:', 'LOT-F', 'SKT.:', '05.2029'], ['Üretici G', '3', null, null, 'Batch:', 'LOT-G', 'SKT.:']]))
    const lot = (u: string) => p.menseiKartlari.find((k) => k.uretici === u)!.lotlar[0]
    expect(lot('Üretici F')).toMatchObject({ lot: 'LOT-F', miktar: { deger: 75, birim: 'g' }, gelisTarihi: '2026-07-01', skt: '2029-05' })
    expect(lot('Üretici G')).toMatchObject({ lot: 'LOT-G', miktar: { deger: 3, birim: null }, gelisTarihi: null })
    expect(p.uyarilar.map((u) => u.metin)).toContain('LOT-G: miktarda birim yazmıyor.')
    expect(notlar(p).join('\n')).not.toMatch(/75g|01\.07\.2026/)
  })

  it('iki dosyada aynı miktarın farklı yazılışı ("75g", "75 GR") soru olmaz', () => {
    const lot = (deger: number, birim: string | null): AktarimLot => ({ uretici: 'U', lot: 'L', miktar: { deger, birim }, gelisTarihi: null, skt: null, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null })
    const farklar = (a: AktarimLot, b: AktarimLot) => { let n = 0; lotlariBirlestir([a], [b], () => n++); return n }
    expect([farklar(lot(75, 'GR'), lot(75, 'g')), farklar(lot(75, 'gram'), lot(75, 'g')), farklar(lot(75, 'g'), lot(75, 'kg')), farklar(lot(75, 'g'), lot(80, 'g'))]).toEqual([0, 0, 1, 1])
  })
})
