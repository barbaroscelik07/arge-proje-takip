import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projeOlustur } from './yardimci/proje'

// F1-19 (1. ret, DEN-67): Bir yazarın okumaları arasına başka bir yazarın işi sokulur. projeyiOku, özet işlevinin
// kullandığı modülde sarılır: araya girecek iş (varsa) proje okunmadan önce ya da okunduktan sonra çalışır.
const araya = vi.hoisted(() => ({ once: null as null | (() => Promise<void>), sonra: null as null | (() => Promise<void>) }))
vi.mock('../../../ortak/veri/src/projeOkuma', async (gercek) => {
  const m = await gercek<typeof import('../../../ortak/veri/src/projeOkuma')>()
  return {
    ...m,
    projeyiOku: async (klasor: string, kimlik: string) => {
      const once = araya.once
      araya.once = null
      if (once) await once()
      const sonuc = await m.projeyiOku(klasor, kimlik)
      const sonra = araya.sonra
      araya.sonra = null
      if (sonra) await sonra()
      return sonuc
    }
  }
})

const v = await import('../../../ortak/veri/src/index')
const { cakismalariBul, bolumuOku, klasorYapisiniKur, kayitYaz, ozetiGuncelle, ozetiOku, OzetKuyrugu, VERI_SEMA_SURUMU } = v

const uretici: import('../../../ortak/veri/src/index').OzetUretici = (p) => ({
  ad: (p.bolumler.get('genel')?.esas?.kayit.veri as { ad?: string } | undefined)?.ad ?? null
})

describe('proje özeti: okuma sırası (F1-19, 1. ret)', () => {
  let kok: string
  let ozetler: string
  let projeKlasoru: string
  let genelR1: string

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-ozet-sira-'))
    await klasorYapisiniKur(kok)
    ozetler = join(kok, 'ozetler')
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'X' } } })
    projeKlasoru = p.klasor
    genelR1 = p.kayitlar.genel
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici) // özet r1: X
  })

  afterEach(() => {
    araya.once = null
    araya.sonra = null
    rmSync(kok, { recursive: true, force: true })
  })

  // Başka yazar: projeyi YENI yapar ve kendi özetini yazar (o da kendi okumasıyla).
  const baskaYazar = async (): Promise<void> => {
    await kayitYaz(projeKlasoru, { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: 2, dayanak: [genelR1], tarih: '2026-12-21T09:00:00.000Z', veri: { ad: 'YENI' }, degisenAlanlar: ['ad'] })
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: new OzetKuyrugu() }) // başka program: ayrı kuyruk (F1-19a)
  }

  it('Başka yazar, ilk yazarın özet ve proje okumaları arasında projeyi değiştirip özeti yazıyor', async () => {
    araya.once = baskaYazar // ilk yazarın özet okumasından sonra, proje okumasından önce
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    const ara = await ozetiOku(ozetler, 'P-0001')
    // İlk yazar da güncel projeyi okudu; ya güncel özet tek başına kaldı ya da çakışma görünüyor
    if (ara.cakismaVar) {
      await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    } else {
      expect(ara.ozet).toEqual({ ad: 'YENI' })
    }
    const son = await ozetiOku(ozetler, 'P-0001')
    expect(son).toMatchObject({ ozet: { ad: 'YENI' }, cakismaVar: false })
    expect(cakismalariBul(await bolumuOku(ozetler, 'P-0001')).dalUclari).toEqual([])
  })

  it('Denetimdeki sıra: ilk yazar eski projeyi okuduktan sonra başka yazar projeyi değiştirip özeti yazıyor; ilk yazarın esası zaten eski veriyle aynı olduğundan yazmıyor, güncel özet kalıyor', async () => {
    araya.sonra = baskaYazar // ilk yazar eski proje verisini (X) okuduktan sonra, yazmadan önce
    const ilk = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(ilk).toMatchObject({ durum: 'aynı', ozet: { ad: 'X' } }) // ilk okumasındaki esas zaten X: yazmıyor
    // Bu durumda ilk yazar hiçbir şey yazmadı; başka yazarın güncel özeti kalıyor
    expect(await ozetiOku(ozetler, 'P-0001')).toMatchObject({ ozet: { ad: 'YENI' }, cakismaVar: false })
  })

  it('Denetimdeki sıra, ilk yazarın eski bir özet yazması gerektiğinde: eski özet yeni özetin devamı sayılmıyor, çakışma görünüyor', async () => {
    // İlk yazarın proje okumasında X görünür ama özet r1 başka bir şey olsun diye özet önce "eski" yapılıyor
    const r1 = (await bolumuOku(ozetler, 'P-0001')).esas!.ad
    await kayitYaz(ozetler, { sema: VERI_SEMA_SURUMU, bolum: 'P-0001', n: 2, dayanak: [r1], tarih: '2026-12-21T09:00:00.000Z', veri: { ad: 'ESKI' }, degisenAlanlar: ['ad'] })
    araya.sonra = baskaYazar // ilk yazar X'i okudu; başka yazar projeyi YENI yapıp özeti yazıyor
    const ilk = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(ilk).toMatchObject({ durum: 'yazıldı', ozet: { ad: 'X' } }) // eski veriden üretilmiş özet
    const ara = await ozetiOku(ozetler, 'P-0001')
    expect(ara.cakismaVar).toBe(true) // eski özet, yeni özetin devamı olarak yazılmadı
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(await ozetiOku(ozetler, 'P-0001')).toMatchObject({ ozet: { ad: 'YENI' }, cakismaVar: false })
    expect(cakismalariBul(await bolumuOku(ozetler, 'P-0001')).dalUclari).toEqual([])
  })
})
