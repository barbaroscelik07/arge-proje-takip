import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  BAKIM_BOLUMU,
  bolumuOku,
  cakismalariBul,
  guncelOzetiOku,
  kayitYaz,
  klasorYapisiniKur,
  milestoneHesabi,
  milestoneTanimiKur,
  milestoneTanimiOku,
  milestoneTanimKaydiniOku,
  MILESTONE_BOLUMU,
  ozetiGuncelle,
  OzetKuyrugu,
  projeOzetiUreticisi,
  VARSAYILAN_MILESTONE_TANIMI,
  VERI_SEMA_SURUMU,
  type GuncelOzetOkumaSonucu,
  type MilestoneTanimi,
  type OzetAyarlari,
  type OzetKaydiVerisi,
  type ProjeGorevleriVerisi,
  type ProjeOzeti
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-16f: Özetin Milestone tanımına dayanması. Yol haritasındaki kural tablosunun her satırı ayrı test edilir.

describe('özetin Milestone tanımı (F2-16f)', () => {
  let tmp: string
  let kok: string
  let ozetler: string
  let klasor: string
  let sistem: string
  let gorevSon: string
  let gorevN = 1
  let r1: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ozet-ms-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    sistem = join(kok, 'sistem')
    ozetler = join(kok, 'ozetler')
    r1 = ((await milestoneTanimiKur(kok)) as { ad: string }).ad
    const p = await projeOlustur(kok)
    klasor = p.klasor
    gorevSon = p.kayitlar.gorevler
    gorevN = 1
    await gorevBitir(1, 2, 11) // Milestone 1 ve 2; görev 11 varsayılan tanımda bağlı değil
    await oku()
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  const gorevler = async (): Promise<ProjeGorevleriVerisi> => (await bolumuOku(klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi
  async function gorevBitir(...nolar: number[]): Promise<void> {
    const v = structuredClone(await gorevler())
    for (const no of nolar) v.gorevler[String(no)].durum = 'Tamamlandı'
    gorevSon = await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'gorevler', n: ++gorevN, dayanak: [gorevSon], tarih: '2026-12-23T09:00:00.000Z', veri: v, degisenAlanlar: [] })
  }
  // Yönetici bağlantıları değiştirir: adım → görevler
  const tanim = (baglar: Record<number, number[]>): MilestoneTanimi => ({ ...VARSAYILAN_MILESTONE_TANIMI, adimlar: VARSAYILAN_MILESTONE_TANIMI.adimlar.map((a) => ({ ...a, gorevler: baglar[a.no] ?? a.gorevler })) })
  const tanimYaz = (n: number, dayanak: string[], veri: unknown): Promise<string> =>
    kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum: MILESTONE_BOLUMU, n, dayanak, tarih: '2026-12-23T10:00:00.000Z', veri, degisenAlanlar: [] })
  // Programın yaptığı gibi: tanım okunur, özetin güncelliği denetlenir.
  const oku = async (ayar: OzetAyarlari = {}): Promise<GuncelOzetOkumaSonucu> => guncelOzetiOku(ozetler, klasor, 'P-0001', projeOzetiUreticisi(await milestoneTanimKaydiniOku(kok)), { bakimKoku: kok, ...ayar })
  const pm = (o: { ozet: unknown }): ProjeOzeti['pm_ilerlemesi'] => (o.ozet as ProjeOzeti).pm_ilerlemesi
  // Proje kartının hesabı
  const kartHesabi = async (): Promise<ProjeOzeti['pm_ilerlemesi']> => {
    const h = milestoneHesabi((await milestoneTanimiOku(kok))!, await gorevler(), '2026-12-23')
    return { tamamlanan: h.tamamlanan, uygulanabilir: h.uygulanabilir, yuzde: h.yuzde }
  }
  const kayit = async (): Promise<OzetKaydiVerisi> => (await bolumuOku(ozetler, 'P-0001')).esas!.kayit.veri as OzetKaydiVerisi
  const ozetSayisi = (): number => readdirSync(ozetler).length

  it('Kural 1 · Bitti: tanım değişti (proje değişmedi) → özet yeni tanıma göre yeniden üretiliyor; PM yüzdesi proje kartının hesabıyla aynı; özet tanım kaydının adını taşıyor', async () => {
    expect((await kayit()).milestone).toBe(r1)
    expect(pm(await oku())).toEqual({ tamamlanan: 2, uygulanabilir: 16, yuzde: 13 })
    const r2 = await tanimYaz(2, [r1], tanim({ 5: [11], 6: [11, 1] })) // 5. ve 6. adım bitmiş görevlere bağlandı
    const o = await oku()
    expect(o).toMatchObject({ yenidenUretildi: true, guncel: true })
    expect(pm(o)).toEqual({ tamamlanan: 4, uygulanabilir: 16, yuzde: 25 })
    expect(pm(o)).toEqual(await kartHesabi())
    expect(await kayit()).toMatchObject({ milestone: r2 })
  })

  it('Tanım eski haline döndürüldü (yeni kayıtla): özet yeniden üretiliyor, yüzde eski değerine dönüyor', async () => {
    const r2 = await tanimYaz(2, [r1], tanim({ 5: [11] }))
    expect(pm(await oku())!.tamamlanan).toBe(3)
    const r3 = await tanimYaz(3, [r2], VARSAYILAN_MILESTONE_TANIMI)
    const o = await oku()
    expect([pm(o)!.tamamlanan, o.milestone, o.guncel]).toEqual([2, r3, true])
  })

  it('Kural 2 ve 3 · Bitti: tanım okunamazken üretilen özet PM boş ve "güncel değil" işaretli; işaretliyken yeniden yazılmıyor; tanım okunabilince düzeliyor ve işaret kalkıyor', async () => {
    for (const boz of ['bölüm yok', 'içerik bozuk', 'tanım biçiminde değil'] as const) {
      const saklanan = join(tmp, r1)
      renameSync(join(sistem, r1), saklanan)
      let yedek: string | undefined
      if (boz === 'içerik bozuk') writeFileSync(join(sistem, r1), '{')
      if (boz === 'tanım biçiminde değil') yedek = await tanimYaz(1, [], { adimlar: 'x' })
      await gorevBitir(3) // proje değişti: özet yeniden üretilmeli
      const o = await oku()
      expect(o).toMatchObject({ yenidenUretildi: true, guncel: false, guncelDegil: true, milestone: null })
      expect(pm(o)).toBeNull()
      expect(await kayit()).toMatchObject({ milestone: null, guncelDegil: true })
      // Hâlâ okunamıyor: ağa gereksiz kayıt yazılmıyor, işaret duruyor
      const once = ozetSayisi()
      expect(await oku()).toMatchObject({ yenidenUretildi: false, guncel: false, guncelDegil: true })
      expect(ozetSayisi()).toBe(once)
      // Yeniden okunabiliyor
      if (boz === 'içerik bozuk') rmSync(join(sistem, r1))
      if (yedek !== undefined) rmSync(join(sistem, yedek))
      renameSync(saklanan, join(sistem, r1))
      const d = await oku()
      expect(d).toMatchObject({ yenidenUretildi: true, guncel: true, milestone: r1 })
      expect(d.guncelDegil).toBeUndefined()
      expect(pm(d)).toEqual(await kartHesabi())
      expect(await kayit()).not.toHaveProperty('guncelDegil')
    }
  })

  it('Tanım okunamazken kaynakları güncel olan özet bozulmuyor: yeniden yazılmıyor, "güncel değil" dönüyor', async () => {
    renameSync(join(sistem, r1), join(tmp, r1))
    const once = ozetSayisi()
    const o = await oku()
    expect(o).toMatchObject({ yenidenUretildi: false, guncel: false, milestone: r1 })
    expect(pm(o)).toEqual({ tamamlanan: 2, uygulanabilir: 16, yuzde: 13 })
    expect(ozetSayisi()).toBe(once)
  })

  it('Kural 4: tanım değişmedi → özet yeniden üretilmiyor, ağa kayıt yazılmıyor', async () => {
    const once = readdirSync(ozetler)
    for (let i = 0; i < 3; i++) expect(await oku()).toMatchObject({ yenidenUretildi: false, guncel: true })
    expect(readdirSync(ozetler)).toEqual(once)
  })

  it('Kural 5: bakım açıkken tanım değişti → ağa yazılmıyor, "güncel değil"; bakım bitince yenileniyor', async () => {
    const bakim = (n: number, dayanak: string[], acik: boolean) => kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: '2026-12-23T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] })
    const b = await bakim(1, [], true)
    await tanimYaz(2, [r1], tanim({ 5: [11] }))
    const once = readdirSync(ozetler)
    expect(await oku()).toMatchObject({ yenidenUretildi: false, guncel: false, guncelleme: { durum: 'bakım modu' } })
    expect(readdirSync(ozetler)).toEqual(once)
    await bakim(2, [b], false)
    const o = await oku()
    expect(o).toMatchObject({ yenidenUretildi: true, guncel: true })
    expect(pm(o)).toEqual(await kartHesabi())
  })

  it('(6) Yeni tanım dosyasını geç gören bilgisayar, yeni tanımla üretilmiş özeti eskisine çevirmiyor', async () => {
    const r2 = await tanimYaz(2, [r1], tanim({ 5: [11] }))
    await oku()
    renameSync(join(sistem, r2), join(tmp, r2)) // bu bilgisayar r2'yi henüz görmüyor
    const once = readdirSync(ozetler)
    const o = await oku()
    expect(o).toMatchObject({ yenidenUretildi: false, guncel: true, milestone: r2 })
    expect(pm(o)!.tamamlanan).toBe(3)
    expect(readdirSync(ozetler)).toEqual(once)
  })

  it('(6) İki bilgisayar özeti aynı anda yeniden üretiyor: sonraki okumada soru sorulmadan tek ve güncel özet', async () => {
    await tanimYaz(2, [r1], tanim({ 5: [11] }))
    await Promise.all([oku({ kuyruk: new OzetKuyrugu() }), oku({ kuyruk: new OzetKuyrugu() })])
    const o = await oku()
    expect(o).toMatchObject({ guncel: true, cakismaVar: false })
    expect(pm(o)).toEqual(await kartHesabi())
    expect(cakismalariBul(await bolumuOku(ozetler, 'P-0001')).dalUclari).toEqual([])
  })

  it('Tanım adı taşımayan önceki sürüm özeti (şema 2) okununca yeniden üretiliyor', async () => {
    const t = (await milestoneTanimKaydiniOku(kok))!
    const eski = projeOzetiUreticisi(t)
    delete (eski as { milestone?: unknown }).milestone
    await gorevBitir(3)
    rmSync(ozetler, { recursive: true })
    mkdirSync(ozetler)
    await ozetiGuncelle(ozetler, klasor, 'P-0001', eski, { programSemasi: 2 })
    expect(await kayit()).not.toHaveProperty('milestone')
    expect(await oku()).toMatchObject({ yenidenUretildi: true, guncel: true, milestone: r1 })
  })
})
