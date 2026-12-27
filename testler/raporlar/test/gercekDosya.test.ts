import type ExcelJS from 'exceljs'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { aktarimProjesiKur, bosAktarimProjesi, dozVeForm, gelisOku, kopyalariBirlestir, lotlariBirlestir, okuDurum, okuTimeline, onizlemeHazirla, psdHedefi, sktOku, sktOnerisi, tarihOku, xlsxOku, type AktarimLot, type AktarimMenseiKarti, type AktarimProjesi } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'
import { durumYaz, geciciKlasor, timelineYaz } from './yardimci/uydur.js'

// F3-34 – F3-39a: Gerçek dosyalarla denemede (F3-32) görülen düzenler. Dosyalar uydurmadır; yalnızca düzen aynıdır.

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

  it('virgüllü tarih ve biçimsiz gün sayısı okunur; okunamayan değer kaybolmaz', async () => {
    const p = await dosyadan(({ urun }) => {
      urun.getCell('D25').value = '26,06,2026'
      Object.assign(urun.getCell('D26'), { value: 46083, numFmt: 'General' })
      urun.getCell('D35').value = 'yolda'
    })
    expect(p.menseiKartlari.slice(0, 2).map((k) => k.gelisTarihi)).toEqual(['2026-06-26', '2026-03-02'])
    expect(p.referansUrunler[0]!.gelisTarihi).toBeNull()
    expect(p.referansUrunler[0]!.aciklama).toMatch(/yolda$/) // BT-070: geliş hücresindeki yazı siparişin açıklamasındadır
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
    expect(await dene('CEP-01', 'CEP 2024-2 Rev 1')).toEqual({ dmf: null, cep: [true, 'CEP 2024-2 Rev 1'], not: ['DMF · Üretici A · Versiyon No = CEP-01'] })
    expect(await dene('CEP-01', 'CEP YOK')).toEqual({ dmf: null, cep: [true, 'CEP-01'], not: ['DMF · Üretici A · Durum / Açıklama = CEP YOK'] })
    expect(await dene('DMF-1', 'CEP YOK, sorulacak')).toEqual({ dmf: [true, 'DMF-1'], cep: [false, null], not: ['DMF · Üretici A · Durum / Açıklama = CEP YOK, sorulacak'] })
    // "CEP YOK"un yanındaki yazı ve çelişen hücre Versiyon No'da da kaybolmaz.
    expect(await dene('CEP YOK, mart ayında gelecek', null)).toEqual({ dmf: null, cep: [false, null], not: ['DMF · Üretici A · Versiyon No = CEP YOK, mart ayında gelecek'] })
    for (const a of ['CEP VAR', 'CEPLİ']) expect(await dene('CEP YOK', a)).toEqual({ dmf: null, cep: [false, null], not: [`DMF · Üretici A · Durum / Açıklama = ${a}`] })
    expect(await dene('CEP YOK', 'CEP 2024-3')).toEqual({ dmf: null, cep: [true, 'CEP 2024-3'], not: ['DMF · Üretici A · Versiyon No = CEP YOK'] })
    expect(await dene('CEP YOK, sorulacak', 'CEP YOK, bekleniyor')).toEqual({ dmf: null, cep: [false, null], not: ['DMF · Üretici A · Versiyon No = CEP YOK, sorulacak', 'DMF · Üretici A · Durum / Açıklama = CEP YOK, bekleniyor'] })
    expect(await dene('CEP YOK', 'CEPSİZ')).toEqual({ dmf: null, cep: [false, null], not: [] })
    expect(await dene('CEPLİ', 'CEP 2024-4')).toEqual({ dmf: null, cep: [true, 'CEP 2024-4'], not: [] })
  })
})

// İkinci malzeme listesinin altına satır ekler: A ad, B miktar, C sipariş, D geliş, E açıklama …
const listeyeEkle = (urun: ExcelJS.Worksheet, satirlar: Array<Array<string | Date | null>>) => {
  const ilk = urun.rowCount + 1
  satirlar.forEach((s, i) => s.forEach((v, c) => { if (v !== null) urun.getCell(ilk + i, c + 1).value = v }))
}

describe('F3-36 genel notlar, ara başlıklar ve lot satırları', () => {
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

const lot = (x: Partial<AktarimLot>): AktarimLot => ({ uretici: null, lot: null, miktar: null, gelisTarihi: null, skt: null, d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null, ...x })
const kart = (uretici: string, x: Partial<AktarimMenseiKarti> = {}): AktarimMenseiKarti => ({ uretici, dmf: null, cep: null, gelisTarihi: null, ...x, lotlar: (x.lotlar ?? []).map((l) => ({ ...l, uretici })) })
const projeKur = (...menseiKartlari: AktarimMenseiKarti[]): AktarimProjesi => ({ ...bosAktarimProjesi('dosya'), menseiKartlari })
const belge = (belgeNo: string) => ({ var: true, belgeNo })

describe('F3-37 aynı üretici mi', () => {
  const ciftSorulari = (p: AktarimProjesi, mevcut: AktarimProjesi | null = null) => onizlemeHazirla(p, {}, mevcut).sorular.filter((s) => s.kod.startsWith('ayni-uretici')).map((s) => s.onerilen)

  it('ad tam sözcük olarak geçiyorsa "Evet"; yalnızca lot no aynıysa "Hayır" önerilir; ilgisiz çiftte soru yok', () => {
    expect(ciftSorulari(projeKur(kart('ÖRNEK LAB'), kart('Örnek Lab. Pvt. Ltd.')))).toEqual(['evet'])
    expect(ciftSorulari(projeKur(kart('Kimya Örnek'), kart('Örnek')))).toEqual(['evet'])
    for (const [a, b] of [['Örnek', 'Örnekler Kimya'], ['Örnek Kimya', 'Örnek İlaç'], ['Örnek İlaç', 'Örnek Büyük İlaç']]) expect(ciftSorulari(projeKur(kart(a!), kart(b!))), `${a} / ${b}`).toEqual([])
    expect(ciftSorulari(projeKur(kart('A Kimya', { lotlar: [lot({ lot: 'L-1' })] }), kart('B Kimya', { lotlar: [lot({ lot: 'l-1' })] })))).toEqual(['hayir'])
    expect(ciftSorulari(projeKur(kart('Üretici belirtilmemiş'), kart('Üretici')))).toEqual([])
    // Çift başına bir soru
    expect(ciftSorulari(projeKur(kart('Örnek'), kart('Örnek Lab'), kart('Örnek Lab Ltd')))).toEqual(['evet', 'evet', 'evet'])
  })

  const cift = () => projeKur(
    kart('Örnek Lab', { dmf: belge('DMF-1'), gelisTarihi: '2026-06-01', lotlar: [lot({ lot: 'L1', miktar: { deger: 75, birim: 'g' } })] }), kart('Başka'),
    kart('ÖRNEK LAB LTD', { cep: belge('CEP-1'), gelisTarihi: '2026-07-01', lotlar: [lot({ lot: 'L1', skt: '2029-01', miktar: { deger: 80, birim: 'g' } }), lot({ lot: 'L2' })] })
  )

  it('"Evet": tek kart, uzun ad, aynı lot tek satır, lot kaybolmaz; farklı bilgi sorulur ve seçilmeyen nota gider', () => {
    const o = onizlemeHazirla(cift())
    expect(o.proje.menseiKartlari.map((k) => [k.uretici, k.dmf?.belgeNo, k.cep?.belgeNo, k.gelisTarihi, k.lotlar.map((l) => [l.uretici, l.lot, l.skt, l.miktar?.deger])])).toEqual([
      ['ÖRNEK LAB LTD', 'DMF-1', 'CEP-1', '2026-06-01', [['ÖRNEK LAB LTD', 'L1', '2029-01', 75], ['ÖRNEK LAB LTD', 'L2', null, undefined]]], ['Başka', undefined, undefined, null, []]
    ])
    expect(o.sorular.map((s) => [s.baslik, s.secenekler.map((x) => x.ad)])).toEqual([
      ['Aynı üretici mi? · “Örnek Lab” ve “ÖRNEK LAB LTD”', ['Evet', 'Hayır']], ['DMF / CEP · ÖRNEK LAB LTD · Geliş tarihi', ['01.06.2026', '01.07.2026']], ['Etkin madde · ÖRNEK LAB LTD · Lot L1 · Miktar', ['75 g', '80 g']]
    ])
    expect(notlar(o.proje)).toEqual(['DMF / CEP · ÖRNEK LAB LTD · Geliş tarihi = 01.07.2026', 'Etkin madde · ÖRNEK LAB LTD · Lot L1 · Miktar = 80 g'])
    const s = onizlemeHazirla(cift(), Object.fromEntries(o.sorular.slice(1).map((x) => [x.kod, { secenek: x.secenekler[1]!.kimlik }]))).proje.menseiKartlari[0]!
    expect([s.gelisTarihi, s.lotlar[0]!.miktar?.deger]).toEqual(['2026-07-01', 80])
  })

  it('"Hayır": iki kart olduğu gibi kalır, fark sorusu çıkmaz; girdi değişmez', () => {
    const p = cift()
    const o = onizlemeHazirla(p, { [onizlemeHazirla(p).sorular[0]!.kod]: { secenek: 'hayir' } })
    expect([o.proje.menseiKartlari, o.sorular.length, o.proje.notlar]).toEqual([cift().menseiKartlari, 1, []])
    expect(p).toEqual(cift())
  })

  it('üç yazılış tek kartta toplanır; üçünde de olan lot tek satırdır, bir alan için tek soru çıkar', () => {
    const p = projeKur(...['Örnek', 'Örnek Lab', 'Örnek Lab Ltd'].map((u, i) => kart(u, { lotlar: [lot({ lot: 'L', d50: i + 1 })] })))
    const o = onizlemeHazirla(p)
    expect(o.proje.menseiKartlari.map((k) => [k.uretici, k.lotlar.map((l) => l.d50)])).toEqual([['Örnek Lab Ltd', [1]]])
    expect(o.sorular.slice(3).map((s) => s.secenekler.map((x) => x.ad))).toEqual([['1', '2', '3']])
  })

  it('aynı dosya yeniden eklenince ilk aktarımın cevabı önerilir; kart ve lot sayısı artmaz', () => {
    const lotluCift = () => projeKur(kart('A Kimya', { lotlar: [lot({ lot: 'L-1' })] }), kart('B Kimya Sanayi', { lotlar: [lot({ lot: 'L-1', skt: '2029-01' })] }))
    for (const p of [cift(), lotluCift()]) {
      const kod = onizlemeHazirla(p).sorular[0]!.kod
      for (const secenek of ['evet', 'hayir']) {
        const programdaki = { ...onizlemeHazirla(p, { [kod]: { secenek } }).proje, notlar: [] }
        const o = onizlemeHazirla(p, {}, programdaki)
        expect(o.sorular[0]!.cevap.secenek).toBe(secenek)
        expect(o.proje.menseiKartlari).toEqual(programdaki.menseiKartlari)
      }
    }
  })
})

describe('F3-37 SKT yerine geliş tarihi yazılmış lot', () => {
  it('durum dosyasındaki SKT, Timeline\'daki geliş ayıyla aynıysa Timeline\'daki SKT önerilir; soru yine çıkar', () => {
    const [durumLotu, timelineLotu] = [lot({ skt: '2026-07' }), lot({ skt: '2029-05', gelisTarihi: '2026-07-23' })]
    expect([sktOnerisi(durumLotu, timelineLotu), sktOnerisi(lot({ skt: '2026-08' }), timelineLotu)]).toEqual(['2029-05', '2026-08'])
  })

  it('dosyalardan: önerilen seçenek ilk sırada ve modele yazılı', async () => {
    const k = await geciciKlasor()
    try {
      const [t, d] = [join(k.yol, 't.xlsx'), join(k.yol, 'd.xlsx')]
      await timelineYaz(t)
      await durumYaz(d)
      const kur = (gelis: Date | null) => async () => {
        await timelineYaz(t, { duzenle: (w) => { const u = w.getWorksheet('Ürün Bilgisi')!; u.eachRow((s) => { if (s.getCell(6).value === 'LOT-UYDURMA-1') { s.getCell(4).value = gelis; u.getCell('D38').value = 'Geliş Tarihi' } }) } })
        const p = aktarimProjesiKur({ ad: 'X', timeline: okuTimeline(await xlsxOku(t)), durum: okuDurum(await xlsxOku(d))[0]!, sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] } })
        return { soru: p.sorular.find((s) => s.kod.startsWith('lot-farki:skt'))!, skt: p.menseiKartlari.flatMap((x) => x.lotlar).find((l) => l.lot === 'LOT-UYDURMA-1')!.skt }
      }
      const once = await kur(null)()
      expect(once.soru.onerilen).toBe('durum')
      const [yil, ay] = once.skt!.split('-').map(Number)
      const sonra = await kur(new Date(Date.UTC(yil!, ay! - 1, 15)))()
      expect([sonra.soru.onerilen, sonra.soru.secenekler[0]!.kimlik, sonra.skt]).toEqual(['timeline', 'timeline', '2028-03'])
    } finally {
      await k.temizle()
    }
  })
})

describe('F3-37 elle "U.Y." yazılmış görevler', () => {
  const uygulanamaz = () => dosyadan(({ surec }) => {
    surec.getCell('G9').value = 'U.Y.'; surec.getCell('H9').value = 'u.y'
    surec.getCell('K12').value = 'UY'
    surec.getCell('L13').value = 'U.Y.'
    surec.getCell('E14').value = { formula: '1+1', result: 'U.Y.' } as ExcelJS.CellFormulaValue
  })

  it('proje başına tek soru; "Evet" önerilir ve görevler Uygulanamaz olur; formülden gelen "U.Y." sayılmaz, not yazılmaz', async () => {
    const o = onizlemeHazirla(await uygulanamaz())
    const soru = o.sorular.filter((s) => s.baslik.includes('U.Y.'))
    expect(soru.map((s) => [s.baslik, s.aciklama, s.cevap.secenek])).toEqual([
      ['3 görevde U.Y. yazıyor. Uygulanamaz olarak aktarılsın mı?', 'Görev 5 · Hammadde analizleri, Görev 8 · Scale-up üretimi, Görev 9 · Scale-up üretimi analizleri', 'evet']
    ])
    expect(o.proje.gorevler.filter((g) => g.durum === 'Uygulanamaz').map((g) => g.no)).toEqual([5, 8, 9])
    expect(notlar(o.proje).join('\n')).not.toMatch(/u\.?y\b/i)
    expect(o.sorular.map((s) => s.kod)).not.toContain('gorev-yuzde:8')
  })

  it('"Hayır"da görev yüzde ve tarihe göre aktarılır; "U.Y." yoksa soru çıkmaz', async () => {
    const o = onizlemeHazirla(await uygulanamaz(), { 'gorev-uygulanamaz': { secenek: 'hayir' } })
    expect([5, 8, 9].map((no) => o.proje.gorevler.find((g) => g.no === no)!.durum)).toEqual(['Devam ediyor', 'Başlamadı', 'Başlamadı'])
    expect((await dosyadan(() => {})).sorular.map((s) => s.kod)).not.toContain('gorev-uygulanamaz')
  })

  it('girilmiş tarihler silinmez: %100 ve bitişi dolu görev iki yanıtta da bitişini korur', async () => {
    const p = await dosyadan(({ surec }) => {
      surec.getCell('E9').value = 'U.Y.'; surec.getCell('G9').value = new Date(Date.UTC(2026, 1, 2)); surec.getCell('H9').value = new Date(Date.UTC(2026, 2, 5)); surec.getCell('K9').value = 1
    })
    const gorev = (secenek?: string) => {
      const o = onizlemeHazirla(p, secenek ? { 'gorev-uygulanamaz': { secenek } } : {})
      const g = o.proje.gorevler.find((x) => x.no === 5)!
      return [g.durum, g.gerceklesenBaslangic, g.gerceklesenBitis]
    }
    expect(gorev()).toEqual(['Uygulanamaz', '2026-02-02', '2026-03-05'])
    expect(gorev('evet')).toEqual(['Uygulanamaz', '2026-02-02', '2026-03-05'])
    expect(gorev('hayir')).toEqual(['Tamamlandı', '2026-02-02', '2026-03-05'])
  })

  it('programda bitişi girilmiş görev dosyada "U.Y." ise bitişi kalır', async () => {
    const mevcut = structuredClone(onizlemeHazirla(await dosyadan(() => {})).proje)
    mevcut.gorevler.forEach((g, i) => Object.assign(g, { kimlik: `g${i}` }))
    Object.assign(mevcut.gorevler.find((g) => g.no === 8)!, { durum: 'Tamamlandı', gerceklesenBitis: '2026-03-05' })
    const p = await uygulanamaz()
    const kod = onizlemeHazirla(p, {}, mevcut).sorular.find((s) => s.baslik.includes('Scale-up üretimi · Durum'))!
    const secenek = kod.secenekler.find((x) => x.ad.includes('Uygulanamaz'))!.kimlik
    const g = onizlemeHazirla(p, { [kod.kod]: { secenek } }, mevcut).proje.gorevler.find((x) => x.no === 8)!
    expect([g.durum, g.gerceklesenBitis]).toEqual(['Uygulanamaz', '2026-03-05'])
  })
})

describe('F3-39 "-", "U.Y." ve şablon yazısı bilgi değildir', () => {
  it('alana, siparişe, soruya ve nota yazılmaz', async () => {
    const temiz = await dosyadan(() => {})
    const p = await dosyadan(({ urun, surec }) => {
      listeyeEkle(urun, [['U.Y.', 'U.Y.', 'U.Y.', 'U.Y.'], ['-', '-', '-', '-'], ['Uydurma kolon', 'u.y', '-', '05.03.2026', 'U.Y.']])
      urun.eachRow((s) => { if (['Proje Kodu', 'Proje Başlangıç Tarihi'].includes(String(s.getCell(1).value))) s.getCell(2).value = s.getCell(1).value === 'Proje Kodu' ? 'U.Y.' : '-' })
      surec.getCell('E2').value = '-'; surec.getCell('C5').value = '-'; surec.getCell('K6').value = '-'; surec.getCell('J6').value = '-'
    })
    expect([p.genel.projeKodu, p.genel.baslangicTarihi, p.genel.hedefBitisTarihi, p.gorevler[0]!.sorumlular]).toEqual([null, null, null, []])
    const yeni = p.siparisler.filter((s) => !temiz.siparisler.some((t) => t.ad === s.ad))
    expect(yeni.map((s) => [s.ad, s.miktar, s.siparisTarihi, s.gelisTarihi, s.aciklama])).toEqual([['Uydurma kolon', null, null, '2026-03-05', null]])
    expect(p.notlar.filter((n) => /(^|: )(-|u\.?y\.?)$/i.test(n.metin))).toEqual([])
    expect(p.sorular.map((s) => s.kod)).toEqual(temiz.sorular.map((s) => s.kod))
  })

  it('29 ve 30 numaralı görevlerdeki şablon yazısı açıklama olmaz; yanına yazılan bilgi kalır', async () => {
    const p = await dosyadan(({ surec }) => {
      surec.getCell('M33').value = 'Önerilen ek adım - isteğe bağlı, silebilirsiniz'; surec.getCell('M34').value = 'Önerilen ek adım - isteğe bağlı'
      surec.getCell('M32').value = 'Önerilen ek adım - isteğe bağlı; uydurma bilgi'
    })
    expect([28, 29, 30].map((no) => p.gorevler.find((g) => g.no === no)!.aciklama)).toEqual(['Önerilen ek adım - isteğe bağlı; uydurma bilgi', null, null])
    expect(notlar(p).join('\n')).not.toContain('Önerilen ek adım')
  })
})

describe('F3-39a geliş tarihi hücresindeki yazılar ve parantezli ara başlık', () => {
  it('gelisOku: "+" ve "GELDİ" gelmiştir; tarihin yanındaki yazı ayrılır; başka yazı yorumlanmaz', () => {
    for (const [v, tarih, geldi, yazi] of [
      ['+', null, true, null], ['GELDİ', null, true, null], [' Geldi ', null, true, null], ['05.03.2026', '2026-03-05', true, null],
      ['05.03.2026 (11 - 12)', '2026-03-05', true, '(11 - 12)'], ['05.03.2026 (kutu 1) (kutu 2)', '2026-03-05', true, '(kutu 1) (kutu 2)'], ["'05.03.2026", '2026-03-05', true, null], ['(05.03.2026)', '2026-03-05', true, null],
      ['Geldi, eksik', null, false, 'Geldi, eksik'], ['mart ayında', null, false, 'mart ayında'], ['05.03.2026 depoda', null, false, '05.03.2026 depoda'], ['20.01.2027 bekleniyor', null, false, '20.01.2027 bekleniyor'], ['05.03.2026 iptal', null, false, '05.03.2026 iptal'],
      ['05.03.2026 (1) iptal', null, false, '05.03.2026 (1) iptal'], [0, null, false, null], ['0', null, false, null], ['31.02.2026 (1)', null, false, '31.02.2026 (1)'], ['05.03.2026 / 07.03.2026', null, false, '05.03.2026 / 07.03.2026']
    ] as const) expect(gelisOku(v), String(v)).toEqual({ tarih, geldi, yazi })
    for (const v of [null, '-', 'U.Y.', '']) expect(gelisOku(v)).toBeNull()
  })

  it('siparişin durumu ve açıklaması; hücre nota gitmez', async () => {
    const p = await dosyadan(({ urun }) => listeyeEkle(urun, [
      ['Numune'], ['Uydurma 1', null, '01.02.2026', '+'], ['Uydurma 2', null, null, 'GELDİ', 'Kendi açıklaması'], ['Uydurma 3', null, '01.02.2026', '05.03.2026 (12)', 'Kendi açıklaması'],
      ['Uydurma 4', null, '01.02.2026', 'mart ayında'], ['Uydurma 5', null, null, '05.03.2026 iptal'], ['Uydurma 7', null, '01.12.2026', '20.01.2027 bekleniyor'], ['Miktar Tayini (ÜRETİCİ X)'], ['Uydurma 6', null, '01.02.2026']
    ]))
    expect(p.siparisler.filter((s) => s.ad.startsWith('Uydurma ') && /\d$/.test(s.ad)).map((s) => [s.ad, s.gelisTarihi, s.durum, s.aciklama])).toEqual([
      ['Uydurma 1', null, 'Temin edildi', 'Numune'], ['Uydurma 2', null, 'Temin edildi', 'Kendi açıklaması · Numune'], ['Uydurma 3', '2026-03-05', 'Temin edildi', 'Kendi açıklaması · (12) · Numune'],
      ['Uydurma 4', null, 'Sipariş edildi', 'mart ayında · Numune'], ['Uydurma 5', null, null, '05.03.2026 iptal · Numune'], ['Uydurma 7', null, 'Sipariş edildi', '20.01.2027 bekleniyor · Numune'], ['Uydurma 6', null, 'Sipariş edildi', 'Miktar Tayini (ÜRETİCİ X)']
    ])
    expect(p.siparisler.some((s) => s.ad.startsWith('Miktar Tayini'))).toBe(false)
    expect(notlar(p).filter((n) => /Uydurma \d/.test(n))).toEqual([])
    expect(JSON.stringify(p)).not.toContain('gelisYazisi')
  })

  it('referans ürünün geliş hücresi de aynı okunur', async () => {
    const urunler = async (v: string) => (await dosyadan(({ urun }) => urun.eachRow((s, r) => {
      if (s.getCell(1).value === 'Referans Ürün Adı') s.eachCell((h, c) => { if (h.value === 'Geliş Tarihi') urun.getCell(r + 1, c).value = v })
    }))).referansUrunler[0]!
    const arti = await urunler('+'), yazili = await urunler('05.03.2026 (12)')
    expect([arti.gelisTarihi, arti.durum]).toEqual([null, 'Temin edildi'])
    expect([yazili.gelisTarihi, yazili.durum]).toEqual(['2026-03-05', 'Temin edildi'])
    expect(yazili.aciklama).toMatch(/\(12\)$/)
  })

  it('var olan projeye eklemede gelmemiş görünen siparişin durumu yenilenir; elle seçilmiş durum sorulur, programdaki kalır', async () => {
    const satir = (siparis: string | null, gelis: string | null) => dosyadan(({ urun }) => listeyeEkle(urun, [['Uydurma 1', null, siparis, gelis]]))
    const dene = async (siparis: string | null, durum?: string, secenek = 'program') => {
      const [once, sonra] = [await satir(siparis, null), await satir(siparis, '+')]
      const mevcut = structuredClone(onizlemeHazirla(once).proje)
      for (const l of [mevcut.siparisler, mevcut.referansUrunler, mevcut.gorevler, mevcut.menseiKartlari]) l.forEach((x, i) => Object.assign(x, { kimlik: `k${i}` }))
      const s = mevcut.siparisler.find((x) => x.ad === 'Uydurma 1')!
      if (durum) s.durum = durum as never
      const soru = onizlemeHazirla(sonra, {}, mevcut).sorular.filter((x) => x.baslik === 'Tedarik · Uydurma 1 · Durum')
      const o = onizlemeHazirla(sonra, Object.fromEntries(soru.map((x) => [x.kod, { secenek }])), mevcut)
      const yeni = o.proje.siparisler.filter((x) => x.ad === 'Uydurma 1')
      return [yeni.map((x) => [x.gelisTarihi, x.durum]), soru.map((x) => x.onerilen)]
    }
    // Tarihlerden gelen durum sorusuz yenilenir.
    for (const [siparis, durum] of [['01.02.2026', undefined], [null, undefined], [null, 'Sipariş edilecek']] as const) expect(await dene(siparis, durum)).toEqual([[[null, 'Temin edildi']], []])
    // Sipariş tarihi olmadan "Sipariş edildi" ancak elle seçilebilir.
    for (const [siparis, durum] of [[null, 'Sipariş edildi'], ['01.02.2026', 'İptal edildi']] as const) {
      expect(await dene(siparis, durum)).toEqual([[[null, durum]], ['program']])
      expect(await dene(siparis, durum, 'dosya')).toEqual([[[null, 'Temin edildi']], ['program']])
    }
  })
})
