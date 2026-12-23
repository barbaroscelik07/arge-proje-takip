import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  adaylarlaBirlestir,
  aciklamaGecmisiBirlestir,
  bolumuOku,
  cakismalariBul,
  durumAciklamasiniDegistir,
  durumAciklamasiOku,
  farkliAlanlar,
  gecmisGirisleriUret,
  kayitYaz,
  klasorYapisiniKur,
  otomatikBirlestir,
  secimleBirlestir,
  ucYonluBirlestir,
  ustuneBirlestir,
  VARSAYILAN_BILGI_BOLUMLERI,
  VERI_SEMA_SURUMU,
  yeniProjeBilgiVerileri,
  type DurumKutusu
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-16c: Durum açıklaması kutusunun metni ve son güncelleme tarihi birleştirmede tek değerdir. Yol haritasındaki kural
// tablosunun her satırı ayrı test edilir; her senaryo iki tarafın yeri değiştirilerek de denenir.

const ALAN = 'bilgiBolumleri.durum.alanlar.formulasyon_aciklamasi.deger'
const gun = (g: number): string => `2026-12-${String(g).padStart(2, '0')}T09:00:00.000Z`
const yaz = (veri: unknown, metin: string, g: number, kutu: DurumKutusu = 'formulasyon'): Record<string, unknown> => durumAciklamasiniDegistir(veri, kutu, metin, new Date(gun(g)))
const h = (metin: string, g: number) => ({ metin, tarih: gun(g) })
const TEMEL = yaz(yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI).genel, 'İlk', 1)

describe('açıklama kutusunun birleştirilmesi (F2-16c; dosya işlemi yok)', () => {
  it('Kural 1: kutuyu yalnızca bir taraf değiştirdi → metni ve tarihi birlikte alınıyor, soru yok', () => {
    const degisen = yaz(TEMEL, 'Yeni', 5)
    const oteki = structuredClone(TEMEL) as { bilgiBolumleri: { genel: { alanlar: { doz: { deger: unknown } } } } }
    oteki.bilgiBolumleri.genel.alanlar.doz.deger = '5 mg'
    for (const [e, d] of [[degisen, oteki], [oteki, degisen]]) {
      const s = ucYonluBirlestir(TEMEL, e, d)
      expect(s.cakismalar).toEqual([])
      expect(durumAciklamasiOku(s.birlesik, 'formulasyon')).toEqual({ guncel: h('Yeni', 5), gecmis: [h('İlk', 1)] })
      expect((s.birlesik as typeof oteki).bilgiBolumleri.genel.alanlar.doz.deger).toBe('5 mg')
    }
  })

  it('Kural 2 · Bitti: iki taraf farklı metin yazdı → tek soru; iki değer de metni ve kendi tarihiyle', () => {
    const s = ucYonluBirlestir(TEMEL, yaz(TEMEL, 'A yazdı', 5), yaz(TEMEL, 'B yazdı', 6))
    expect(s.cakismalar).toEqual([{ alan: ALAN, yol: ALAN.split('.'), ortakDeger: h('İlk', 1), esasDeger: h('A yazdı', 5), dalDeger: h('B yazdı', 6) }])
  })

  it('Kural 2: daha önce boş kutuya iki taraf farklı metin yazdı; ortak dayanak bilinmiyor → yine tek soru', () => {
    const bos = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI).genel
    for (const ortaklar of [[bos], []]) {
      const s = adaylarlaBirlestir(ortaklar, yaz(bos, 'A', 5), yaz(bos, 'B', 6))
      expect(s.cakismalar.map((c) => [c.alan, c.esasDeger, c.dalDeger])).toEqual([[ALAN, h('A', 5), h('B', 6)]])
    }
  })

  it('Kural 3: iki taraf aynı metni yazdı, yalnızca tarih farklı → soru yok, yeni olan tarih; geçmişte kayıt tekrarlanmıyor', () => {
    const a = yaz(TEMEL, 'Aynı', 5)
    const b = yaz(TEMEL, 'Aynı', 6)
    for (const [e, d] of [[a, b], [b, a]]) {
      const s = ucYonluBirlestir(TEMEL, e, d)
      expect(s.cakismalar).toEqual([])
      expect(durumAciklamasiOku(s.birlesik, 'formulasyon')).toEqual({ guncel: h('Aynı', 6), gecmis: [h('İlk', 1)] })
    }
  })

  it('Kural 4: bir taraf Formülasyon\'u, öteki Analitik\'i değiştirdi → ikisi de alınıyor, soru yok', () => {
    const a = yaz(TEMEL, 'Formülasyon yeni', 5)
    const b = yaz(TEMEL, 'Analitik yeni', 6, 'analitik')
    for (const [e, d] of [[a, b], [b, a]]) {
      const s = ucYonluBirlestir(TEMEL, e, d)
      expect(s.cakismalar).toEqual([])
      expect(durumAciklamasiOku(s.birlesik, 'formulasyon')).toEqual({ guncel: h('Formülasyon yeni', 5), gecmis: [h('İlk', 1)] })
      expect(durumAciklamasiOku(s.birlesik, 'analitik')).toEqual({ guncel: h('Analitik yeni', 6), gecmis: [] })
    }
  })

  it('Metni değiştirip eski metne dönen taraf ile farklı metin yazan taraf: sessizce ezilmiyor, soru dönüyor', () => {
    const a = yaz(yaz(TEMEL, 'Ara', 3), 'İlk', 4)
    expect(ucYonluBirlestir(TEMEL, a, yaz(TEMEL, 'B', 5)).cakismalar.map((c) => c.alan)).toEqual([ALAN])
  })

  it('Aynı kullanıcının eski ekrandan yaptığı değişiklik (ustuneBirlestir): son metin kalıyor, aradaki metin kutunun geçmişinde', () => {
    const v = ustuneBirlestir(TEMEL, yaz(TEMEL, 'Birinci', 5), yaz(TEMEL, 'İkinci', 6))
    expect(durumAciklamasiOku(v, 'formulasyon')).toEqual({ guncel: h('İkinci', 6), gecmis: [h('İlk', 1), h('Birinci', 5)] })
  })

  it('Önceki açıklamalar listesi sıradan bağımsız: aynı kayıt bir kez, eskiden yeniye; güncel açıklama listede yok', () => {
    const [x, y] = [[h('b', 2), h('a', 1)], [h('a', 1), h('a', 3), h('c', 2)]]
    const beklenen = [h('a', 1), h('b', 2), h('c', 2)]
    expect(aciklamaGecmisiBirlestir([x, y], h('a', 3))).toEqual(beklenen)
    expect(aciklamaGecmisiBirlestir([y, x], h('a', 3))).toEqual(beklenen)
  })

  it('Değişen alanlar listesinde (geçmişte) kutunun açıklaması tek alandır', () => {
    expect(farkliAlanlar(TEMEL, yaz(TEMEL, 'Yeni', 5))).toEqual([ALAN, ALAN.replace(/deger$/, 'gecmis')])
  })
})

describe('açıklama kutusunun birleştirilmesi: kayıtlarla (F2-16c; yerel geçici klasör)', () => {
  let tmp: string
  let kok: string
  let klasor: string
  let r2: string
  const kayit = (n: number, dayanak: string[], g: number, veri: unknown) => ({ sema: VERI_SEMA_SURUMU, bolum: 'genel', n, dayanak, tarih: gun(g), veri, degisenAlanlar: [] })

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-aciklama-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    const p = await projeOlustur(kok)
    klasor = p.klasor
    r2 = await kayitYaz(klasor, kayit(2, [p.kayitlar.genel], 1, TEMEL))
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Kural 2 ve 5 · Bitti: hangi taraf seçilirse o metin kendi tarihiyle; seçilmeyen metin ve iki tarafın bütün eski halleri kutunun geçmişinde birer kez; değişiklik geçmişinde de duruyor', async () => {
    const vA = yaz(yaz(TEMEL, 'A ara', 3), 'A son', 5)
    const vB = yaz(yaz(TEMEL, 'B ara', 4), 'B son', 6)
    const a = await kayitYaz(klasor, kayit(3, [r2], 5, vA))
    const b = await kayitYaz(klasor, kayit(3, [r2], 6, vB))
    const s = await bolumuOku(klasor, 'genel')
    expect(await otomatikBirlestir(klasor, s, a, b)).toMatchObject({ durum: 'soru gerekiyor', cakismalar: [{ alan: ALAN }] })
    for (const [secim, secilen, oteki] of [['esas', h('A son', 5), h('B son', 6)], ['dal', h('B son', 6), h('A son', 5)]] as const) {
      const r = await secimleBirlestir(klasor, s, a, b, { [ALAN]: secim })
      if (r.durum !== 'birleştirildi') throw new Error(r.durum)
      expect(durumAciklamasiOku(r.kayit.veri, 'formulasyon')).toEqual({ guncel: secilen, gecmis: [h('İlk', 1), h('A ara', 3), h('B ara', 4), oteki] })
      const g = gecmisGirisleriUret(r.ad, r.kayit, vA, r.secilmeyenler)
      expect(g.filter((x) => x.secilmeyen)).toEqual([expect.objectContaining({ alan: ALAN, onceki: h('İlk', 1), yeni: oteki })])
      rmSync(join(klasor, r.ad))
    }
  })

  it('Kural 5: birleşen bölüm üçüncü bir dalla yeniden birleşince hiçbir açıklama kaybolmuyor ve tekrarlanmıyor', async () => {
    const a = await kayitYaz(klasor, kayit(3, [r2], 5, yaz(TEMEL, 'A', 5)))
    const b = await kayitYaz(klasor, kayit(3, [r2], 6, yaz(TEMEL, 'B', 6)))
    const c = await kayitYaz(klasor, kayit(3, [r2], 7, yaz(TEMEL, 'C', 7)))
    const r = await secimleBirlestir(klasor, await bolumuOku(klasor, 'genel'), a, b, { [ALAN]: 'dal' })
    if (r.durum !== 'birleştirildi') throw new Error(r.durum)
    const r5 = await secimleBirlestir(klasor, await bolumuOku(klasor, 'genel'), r.ad, c, { [ALAN]: 'esas' })
    if (r5.durum !== 'birleştirildi') throw new Error(r5.durum)
    expect(durumAciklamasiOku(r5.kayit.veri, 'formulasyon')).toEqual({ guncel: h('B', 6), gecmis: [h('İlk', 1), h('A', 5), h('C', 7)] })
    expect(cakismalariBul(await bolumuOku(klasor, 'genel')).dalUclari).toEqual([])
  })
})
