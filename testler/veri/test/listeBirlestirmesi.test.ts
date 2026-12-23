import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  adaylarlaBirlestir,
  bilgiBolumleriniOku,
  bolumuOku,
  cakismalariBul,
  etkinMaddeEkle,
  gecmisGirisleriUret,
  kayitYaz,
  klasorYapisiniKur,
  lotSatiriEkle,
  menseiEkle,
  otomatikBirlestir,
  secimleBirlestir,
  SIRA_SORUSU,
  siraListeleriniDuzelt,
  tedarikOku,
  tedarikSatiriEkle,
  ucYonluBirlestir,
  VERI_SEMA_SURUMU,
  type EklemeZamani,
  type ProjeGorevleriVerisi
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-16a: Liste birleştirmesi (TASARIM.md "Kayıt kuralları" 6; BT-025). Altı durumun her biri ayrı senaryoyla.

type Tablo = { satirSirasi: string[]; satirlar: Record<string, { x: number }> }
const tablo = (sira: string[], icerik: Record<string, number> = {}): Tablo => ({
  satirSirasi: sira,
  satirlar: Object.fromEntries(sira.map((k) => [k, { x: icerik[k] ?? k.charCodeAt(0) }]))
})
const TEMEL = tablo(['a', 'b', 'c'])

// (6) Hiçbir satır kaybolmaz: listedeki ve nesnedeki satırlar aynıdır ve beklenen satırların hepsi vardır.
function kayipYok(t: unknown, beklenen: string[]): void {
  const v = t as Tablo
  expect([...v.satirSirasi].sort()).toEqual(Object.keys(v.satirlar).sort())
  expect([...v.satirSirasi].sort()).toEqual([...beklenen].sort())
}

describe('liste birleştirmesi: altı durum (F2-16a; dosya işlemi yok)', () => {
  it('(1) İki tarafın eklemeleri kendiliğinden birleşir, eklendikleri yerde kalır; aynı yere eklenenler ekleme zamanına göre', () => {
    const esas = { satirSirasi: ['a', 'e1', 'b', 'c', 'e2'], satirlar: { ...TEMEL.satirlar, e1: { x: 10 }, e2: { x: 11 } } }
    const dal = { satirSirasi: ['d0', 'a', 'd1', 'b', 'c'], satirlar: { ...TEMEL.satirlar, d0: { x: 20 }, d1: { x: 21 } } }
    // Zaman bilinmezse aynı yere eklenenlerde esas önce
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect((s.birlesik as Tablo).satirSirasi).toEqual(['d0', 'a', 'e1', 'd1', 'b', 'c', 'e2'])
    kayipYok(s.birlesik, ['a', 'b', 'c', 'e1', 'e2', 'd0', 'd1'])
    // Dalın eklemesi daha önceyse "a"nın arkasında önce o gelir
    const zaman: EklemeZamani = (taraf, _l, _n, k) => ({ e1: '2026-12-22T10:05:00Z', d1: '2026-12-22T10:01:00Z' })[k] ?? (taraf === 'esas' ? '2026-12-22T10:00:00Z' : '2026-12-22T10:00:00Z')
    expect((adaylarlaBirlestir([TEMEL], esas, dal, zaman).birlesik as Tablo).satirSirasi).toEqual(['d0', 'a', 'd1', 'e1', 'b', 'c', 'e2'])
  })

  it('(1) Bir tarafın art arda eklediği satırlar kendi sırasıyla kalır; satır çoğaltma (kopyası hemen altına) da eklemedir', () => {
    const esas = { satirSirasi: ['a', 'e1', 'e2', 'e3', 'b', 'c'], satirlar: { ...TEMEL.satirlar, e1: { x: 1 }, e2: { x: 2 }, e3: { x: 3 } } }
    const dal = { satirSirasi: ['a', 'b', 'b2', 'c'], satirlar: { ...TEMEL.satirlar, b2: { ...TEMEL.satirlar.b } } } // b çoğaltıldı
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect((s.birlesik as Tablo).satirSirasi).toEqual(['a', 'e1', 'e2', 'e3', 'b', 'b2', 'c'])
    expect((s.birlesik as Tablo).satirlar.b2).toEqual(TEMEL.satirlar.b)
  })

  it('(2) Bir taraf taşıdı, diğeri ekledi ya da içeriği değiştirdi: birleşir, soru yok', () => {
    const esas = tablo(['c', 'a', 'b']) // c başa taşındı
    const dal = { satirSirasi: ['a', 'b', 'd1', 'c'], satirlar: { ...TEMEL.satirlar, a: { x: 99 }, d1: { x: 5 } } } // a değişti, b'nin arkasına d1
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect((s.birlesik as Tablo).satirSirasi).toEqual(['c', 'a', 'b', 'd1'])
    expect((s.birlesik as Tablo).satirlar.a).toEqual({ x: 99 })
    kayipYok(s.birlesik, ['a', 'b', 'c', 'd1'])
    // Taraflar ters olunca da aynı
    const t = ucYonluBirlestir(TEMEL, dal, esas)
    expect(t.cakismalar).toEqual([])
    expect((t.birlesik as Tablo).satirSirasi).toEqual(['c', 'a', 'b', 'd1'])
  })

  it('(3) Bir taraf sildi, diğeri yalnızca taşıdı: silme geçerli, soru yok', () => {
    const esas = tablo(['a', 'c']) // b silindi
    const dal = tablo(['b', 'a', 'c']) // b başa taşındı, içeriği aynı
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect(s.birlesik).toEqual(tablo(['a', 'c']))
    expect(ucYonluBirlestir(TEMEL, dal, esas)).toEqual({ birlesik: tablo(['a', 'c']), cakismalar: [] })
  })

  it('(4) Bir taraf sildi, diğeri içeriği değiştirdi: "soru gerekiyor" (satırın kendisi için)', () => {
    const esas = tablo(['a', 'c'])
    const dal = { ...TEMEL, satirlar: { ...TEMEL.satirlar, b: { x: 7 } } }
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([{ alan: 'satirlar.b', yol: ['satirlar', 'b'], ortakDeger: TEMEL.satirlar.b, esasDeger: undefined, dalDeger: { x: 7 } }])
    // Seçime kadar satır listede, ortak dayanaktaki yerinde duruyor (F2-16e) (kaybolmuyor)
    expect((s.birlesik as Tablo).satirSirasi).toEqual(['a', 'b', 'c'])
  })

  it('(5) Aynı satırlar iki farklı sıraya dizildi: "Satır sırası iki yerde değiştirildi"; iki sıra eklemeleriyle birlikte döner', () => {
    const esas = { satirSirasi: ['c', 'a', 'e1', 'b'], satirlar: { ...TEMEL.satirlar, e1: { x: 1 } } }
    const dal = { satirSirasi: ['b', 'c', 'a', 'd1'], satirlar: { ...TEMEL.satirlar, d1: { x: 2 } } }
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([
      { alan: 'satirSirasi', yol: ['satirSirasi'], ortakDeger: ['a', 'b', 'c'], esasDeger: ['c', 'a', 'e1', 'd1', 'b'], dalDeger: ['b', 'c', 'a', 'e1', 'd1'], tur: 'sira', soru: SIRA_SORUSU }
    ])
    expect(SIRA_SORUSU).toBe('Satır sırası iki yerde değiştirildi')
    kayipYok(s.birlesik, ['a', 'b', 'c', 'e1', 'd1']) // iki eklenen satır da birleşik veride
  })

  it('(6) Hiçbir durumda satır kaybolmuyor: liste ile nesne seçimden sonra eşitleniyor', () => {
    // Bozuk liste (olmayan, tekrarlanan ve eksik kimlik) düzeltilince kayıtların hepsi listede
    expect(siraListeleriniDuzelt({ t: { satirSirasi: ['b', 'yok', 'b'], satirlar: { a: 1, b: 2 } }, bolumSirasi: ['x', 'x'] })).toEqual({ t: { satirSirasi: ['b', 'a'], satirlar: { a: 1, b: 2 } }, bolumSirasi: ['x'] })
    // İki taraf da farklı satırları silip ekledi, biri de sıraladı
    const esas = { satirSirasi: ['c', 'e1', 'a'], satirlar: { a: TEMEL.satirlar.a, c: TEMEL.satirlar.c, e1: { x: 1 } } } // b silindi, c başa
    const dal = { satirSirasi: ['a', 'b', 'd1'], satirlar: { a: TEMEL.satirlar.a, b: TEMEL.satirlar.b, d1: { x: 2 } } } // c silindi
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect((s.birlesik as Tablo).satirSirasi).toEqual(['e1', 'a', 'd1'])
    kayipYok(s.birlesik, ['a', 'e1', 'd1'])
  })

  it('Liste nesnesi olmayan veriye eklenirken (yeni projede {}) iki tarafın satırları da birleşiyor', () => {
    const s = ucYonluBirlestir({}, tablo(['e1']), tablo(['d1']))
    expect(s.cakismalar).toEqual([])
    kayipYok(s.birlesik, ['e1', 'd1'])
  })

  it('Ortak değeri bilinmeyen sıra listesi (F1-09a): iki liste farklıysa soru; seçimden sonra satırlar kaybolmuyor', () => {
    const s = adaylarlaBirlestir([], tablo(['a', 'e1']), tablo(['a', 'd1']))
    expect(s.cakismalar).toEqual([{ alan: 'satirSirasi', yol: ['satirSirasi'], ortakDeger: undefined, esasDeger: ['a', 'e1'], dalDeger: ['a', 'd1'], ortakBilinmiyor: true, tur: 'sira', soru: SIRA_SORUSU }])
    expect(Object.keys((s.birlesik as Tablo).satirlar).sort()).toEqual(['a', 'd1', 'e1'])
    expect((siraListeleriniDuzelt(s.birlesik) as Tablo).satirSirasi).toEqual(['a', 'e1', 'd1'])
  })
})

describe('liste birleştirmesi: kapsam (F2-16a)', () => {
  it('Bilgiler: bölüm sırası (genel dosyası), alan listesi, tablo sütunları ve satırları', () => {
    const temel = {
      bolumSirasi: ['genel', 'patent'],
      bilgiBolumleri: { genel: { ad: 'G', sablondan: true, alanSirasi: ['a'], alanlar: { a: { ad: 'A', deger: null } }, tabloSirasi: ['t'], tablolar: { t: { ad: 'T', sutunSirasi: ['s1'], sutunlar: { s1: { ad: 'S1' } }, ...tablo([]) } } } }
    }
    const esas = structuredClone(temel) as typeof temel & Record<string, unknown>
    esas.bolumSirasi = ['genel', 'yeni1', 'patent'] // yeni bölüm (kendi dosyasında) ve yeni alan
    Object.assign(esas.bilgiBolumleri.genel.alanlar, { e: { ad: 'E', deger: null } })
    esas.bilgiBolumleri.genel.alanSirasi.push('e')
    const dal = structuredClone(temel) as typeof temel
    dal.bolumSirasi = ['genel', 'patent', 'yeni2']
    Object.assign(dal.bilgiBolumleri.genel.alanlar, { d: { ad: 'D', deger: null } })
    dal.bilgiBolumleri.genel.alanSirasi.push('d')
    Object.assign(dal.bilgiBolumleri.genel.tablolar.t.sutunlar, { s2: { ad: 'S2' } })
    dal.bilgiBolumleri.genel.tablolar.t.sutunSirasi.push('s2')
    Object.assign(dal.bilgiBolumleri.genel.tablolar.t.satirlar, { r: { x: 1 } })
    dal.bilgiBolumleri.genel.tablolar.t.satirSirasi.push('r')
    const s = ucYonluBirlestir(temel, esas, dal)
    expect(s.cakismalar).toEqual([])
    const b = s.birlesik as typeof temel
    expect(b.bolumSirasi).toEqual(['genel', 'yeni1', 'patent', 'yeni2'])
    expect(b.bilgiBolumleri.genel.alanSirasi).toEqual(['a', 'e', 'd'])
    expect(b.bilgiBolumleri.genel.tablolar.t.sutunSirasi).toEqual(['s1', 's2'])
    expect(b.bilgiBolumleri.genel.tablolar.t.satirSirasi).toEqual(['r'])
    // Okuma bölümleri genel dosyasındaki listeye göre sıralıyor
    const okunan = bilgiBolumleriniOku({ genel: { bolumSirasi: ['b2', 'b1'], bilgiBolumleri: { b1: { ad: 'B1' } } }, patent: { bilgiBolumleri: { b2: { ad: 'B2' }, b3: { ad: 'B3' } } } })
    expect(okunan.map((x) => [x.kimlik, x.sira])).toEqual([['b2', 1], ['b1', 2], ['b3', 3]])
  })

  it('Etkin Madde lotları ve Tedarik satırları: iki tarafın eklediği satırlar birleşiyor', () => {
    const em = etkinMaddeEkle({})
    const m = menseiEkle(em.veri, em.kimlik, { uretici: 'A' })
    const esasEM = lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { lot: 'L1' })
    const dalEM = lotSatiriEkle(m.veri, em.kimlik, m.kimlik, { lot: 'L2' })
    const se = ucYonluBirlestir(m.veri, esasEM.veri, dalEM.veri)
    expect(se.cakismalar).toEqual([])
    const mensei = (se.birlesik as typeof m.veri).etkinMaddeler[em.kimlik].menseiler[m.kimlik]
    expect(mensei.satirSirasi.map((k) => mensei.satirlar[k].lot)).toEqual(['L1', 'L2'])

    const t0 = tedarikSatiriEkle({}, { kategori: 'kolon', malzeme: 'C18' })
    const te = tedarikSatiriEkle(t0.veri, { kategori: 'reaktif', malzeme: 'Asetonitril' })
    const td = tedarikSatiriEkle(t0.veri, { kategori: 'impurite', malzeme: 'İmpürite A' })
    const st = ucYonluBirlestir(t0.veri, te.veri, td.veri)
    expect(st.cakismalar).toEqual([])
    expect(tedarikOku(st.birlesik).satirlar.map((s) => s.malzeme)).toEqual(['C18', 'Asetonitril', 'İmpürite A'])
  })

  it('Görevler: iki tarafın eklediği görevler ve bir taraftaki taşıma birleşiyor', () => {
    const temel: ProjeGorevleriVerisi = {
      sablonSurumu: 1,
      grupSirasi: ['1'],
      gruplar: { '1': { no: 1, ad: 'G1' } },
      gorevSirasi: ['1', '2', '3'],
      gorevler: { '1': { no: 1, ad: 'A', grup: 1 }, '2': { no: 2, ad: 'B', grup: 1 }, '3': { no: 3, ad: 'C', grup: 1 } }
    }
    const esas = structuredClone(temel)
    esas.gorevSirasi = ['3', '1', '2', 'x1'] // 3 başa taşındı, x1 eklendi
    esas.gorevler.x1 = { no: 33, ad: 'Esasın görevi', grup: 1 }
    const dal = structuredClone(temel)
    dal.gorevSirasi = ['1', 'y1', '2', '3']
    dal.gorevler.y1 = { no: 33, ad: 'Dalın görevi', grup: 1 }
    dal.gorevler['2'].ad = 'B (değişti)'
    const s = ucYonluBirlestir(temel, esas, dal)
    expect(s.cakismalar).toEqual([])
    const b = s.birlesik as ProjeGorevleriVerisi
    expect(b.gorevSirasi).toEqual(['3', '1', 'y1', '2', 'x1'])
    expect(b.gorevler['2'].ad).toBe('B (değişti)')
  })
})

describe('liste birleştirmesi: kayıtlarla (F2-16a; yerel geçici klasör)', () => {
  let tmp: string
  let kok: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-liste-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  const kayit = (bolum: string, n: number, dayanak: string[], tarih: string, veri: unknown) => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih, veri, degisenAlanlar: [] })
  type PatentVerisi = { bilgiBolumleri: { patent: { tablolar: { patentler: { satirSirasi: string[]; satirlar: Record<string, Record<string, unknown>> } } } } }
  const satirEkle = (veri: unknown, kimlik: string, patentNo: string): PatentVerisi => {
    const v = structuredClone(veri) as PatentVerisi
    const t = v.bilgiBolumleri.patent.tablolar.patentler
    t.satirlar[kimlik] = { patent_turu: 'Ürün', patent_no: patentNo, talep_tarihi: null, cevaplanma_tarihi: null, inceleme_durumu: null }
    t.satirSirasi.push(kimlik)
    return v
  }

  it('Bitti (DEN-93): iki kişi patent tablosuna aynı anda birer satır ekliyor; soru sorulmadan birleşiyor, ekleme zamanına göre sıralanıyor', async () => {
    const p = await projeOlustur(kok)
    const ilk = (await bolumuOku(p.klasor, 'patent')).esas!.kayit.veri
    const a = await kayitYaz(p.klasor, kayit('patent', 2, [p.kayitlar.patent], '2026-12-22T10:05:00.000Z', satirEkle(ilk, 'aaaa0001', 'TR 2019/01')))
    const b = await kayitYaz(p.klasor, kayit('patent', 2, [p.kayitlar.patent], '2026-12-22T10:01:00.000Z', satirEkle(ilk, 'bbbb0002', 'EP 3 456 789'))) // daha önce eklendi
    let s = await bolumuOku(p.klasor, 'patent')
    const c = cakismalariBul(s)
    expect(c.dalUclari).toHaveLength(1)
    const sonuc = await otomatikBirlestir(p.klasor, s, c.bagli[0], c.dalUclari[0])
    expect(sonuc.durum).toBe('birleştirildi')
    s = await bolumuOku(p.klasor, 'patent')
    expect(cakismalariBul(s).cakisanlar).toEqual([])
    const t = (s.esas!.kayit.veri as PatentVerisi).bilgiBolumleri.patent.tablolar.patentler
    expect(t.satirSirasi).toEqual(['bbbb0002', 'aaaa0001']) // önce eklenen önce
    expect(t.satirSirasi.map((k) => t.satirlar[k].patent_no)).toEqual(['EP 3 456 789', 'TR 2019/01'])
    expect([a, b]).toContain(c.bagli[0])
  })

  it('(3) Silme geçerli olunca silinen satır geçmişte duruyor', async () => {
    const klasor = join(tmp, 'bolum')
    mkdirSync(klasor)
    const r1 = await kayitYaz(klasor, kayit('tablo', 1, [], '2026-12-22T09:00:00.000Z', TEMEL))
    const a2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:10:00.000Z', tablo(['a', 'c']))) // b silindi
    const b2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:11:00.000Z', tablo(['b', 'a', 'c']))) // b yalnızca taşındı
    const s = await bolumuOku(klasor, 'tablo')
    const sonuc = await otomatikBirlestir(klasor, s, b2, a2) // esas: taşıyan taraf
    expect(sonuc.durum).toBe('birleştirildi')
    if (sonuc.durum !== 'birleştirildi') return
    expect(sonuc.kayit.veri).toEqual(tablo(['a', 'c']))
    expect(sonuc.kayit.degisenAlanlar).toContain('satirlar.b')
    const girisler = gecmisGirisleriUret(sonuc.ad, sonuc.kayit, s.kayitlar.get(b2)!.kayit.veri)
    expect(girisler.find((g) => g.alan === 'satirlar.b')).toEqual(expect.objectContaining({ onceki: TEMEL.satirlar.b }))
    expect(girisler.find((g) => g.alan === 'satirlar.b')).not.toHaveProperty('yeni')
  })

  it('(4) seçimle: silme ile değişiklikte satır tutulursa ortak dayanaktaki önceki komşusunun altında (F2-16e), silme seçilirse listeden çıkıyor', async () => {
    const klasor = join(tmp, 'bolum')
    mkdirSync(klasor)
    const r1 = await kayitYaz(klasor, kayit('tablo', 1, [], '2026-12-22T09:00:00.000Z', TEMEL))
    const a2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:10:00.000Z', tablo(['c', 'a']))) // b silindi, c başa
    const b2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:11:00.000Z', { satirSirasi: ['a', 'b', 'c'], satirlar: { ...TEMEL.satirlar, b: { x: 7 } } })) // b değişti
    const s = await bolumuOku(klasor, 'tablo')
    const ilk = await otomatikBirlestir(klasor, s, a2, b2)
    expect(ilk).toMatchObject({ durum: 'soru gerekiyor', cakismalar: [{ alan: 'satirlar.b', esasDeger: undefined, dalDeger: { x: 7 } }] })
    const tut = await secimleBirlestir(klasor, s, a2, b2, { 'satirlar.b': 'dal' })
    expect(tut).toMatchObject({ durum: 'birleştirildi', kayit: { veri: { satirSirasi: ['c', 'a', 'b'], satirlar: { b: { x: 7 } } } } })
    const sil = await secimleBirlestir(klasor, s, a2, b2, { 'satirlar.b': 'esas' })
    expect(sil).toMatchObject({ durum: 'birleştirildi', kayit: { veri: tablo(['c', 'a']) } })
  })

  it('(5) seçimle: iki sıradan biri seçiliyor; iki tarafın eklediği satırlar seçilen sırada da duruyor', async () => {
    const klasor = join(tmp, 'bolum')
    mkdirSync(klasor)
    const r1 = await kayitYaz(klasor, kayit('tablo', 1, [], '2026-12-22T09:00:00.000Z', TEMEL))
    const a2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:10:00.000Z', { satirSirasi: ['c', 'a', 'b', 'e1'], satirlar: { ...TEMEL.satirlar, e1: { x: 1 } } }))
    const b2 = await kayitYaz(klasor, kayit('tablo', 2, [r1], '2026-12-22T09:11:00.000Z', tablo(['b', 'c', 'a'])))
    const s = await bolumuOku(klasor, 'tablo')
    const ilk = await otomatikBirlestir(klasor, s, a2, b2)
    expect(ilk).toEqual({ durum: 'soru gerekiyor', cakismalar: [{ alan: 'satirSirasi', yol: ['satirSirasi'], ortakDeger: ['a', 'b', 'c'], esasDeger: ['c', 'a', 'b', 'e1'], dalDeger: ['b', 'e1', 'c', 'a'], tur: 'sira', soru: SIRA_SORUSU }] })
    const dal = await secimleBirlestir(klasor, s, a2, b2, { satirSirasi: 'dal' })
    expect(dal).toMatchObject({ durum: 'birleştirildi', kayit: { veri: { satirSirasi: ['b', 'e1', 'c', 'a'] } } })
    if (dal.durum === 'birleştirildi') kayipYok(dal.kayit.veri, ['a', 'b', 'c', 'e1'])
  })
})
