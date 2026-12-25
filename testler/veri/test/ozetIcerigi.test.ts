import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  etkinMaddeEkle,
  guncelOzetiOku,
  kayitYaz,
  klasorYapisiniKur,
  milestoneHesabi,
  milestoneTanimiKur,
  milestoneTanimKaydiniOku,
  OZET_SEMA_SURUMU,
  ozetiGuncelle,
  projeIlerlemesi,
  projeOzetiUreticisi,
  VERI_SEMA_SURUMU,
  type BilgiDosyasiVerisi,
  type MilestoneTanimKaydi,
  type ProjeGorevleriVerisi,
  type ProjeOzeti
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-20: Özetin içeriği ve özetin şema kuralı.
describe('özetin içeriği (F2-20)', () => {
  let tmp: string
  let kok: string
  let ozetler: string
  let klasor: string
  let tanim: MilestoneTanimKaydi
  let genel: BilgiDosyasiVerisi
  let gorevler: ProjeGorevleriVerisi

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ozet-icerik-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    await milestoneTanimiKur(kok)
    tanim = (await milestoneTanimKaydiniOku(kok))!
    ozetler = join(kok, 'ozetler')
    const p = await projeOlustur(kok)
    klasor = p.klasor
    // Proje verisi: Bilgiler alanları ve görev durumları
    genel = structuredClone((await bolumuOku(klasor, 'genel')).esas!.kayit.veri) as BilgiDosyasiVerisi
    const g = genel.bilgiBolumleri.genel.alanlar
    g.urun_adi.deger = 'Rupatadin 10 mg Tablet'
    g.farmasotik_form.deger = 'Film tablet'
    g.durum.deger = 'Devam ediyor'
    g.oncelik.deger = 'Öncelik 1'
    g.proje_turu.deger = 'Jenerik'
    g.hedef_bitis_tarihi.deger = '2027-03-15'
    genel.bilgiBolumleri.sorumlular.alanlar.formulasyon_sorumlusu.deger = 'Şahin Çınarlı'
    genel.bilgiBolumleri.sorumlular.alanlar.analitik_sorumlusu.deger = 'İnci Örnek'
    genel.bilgiBolumleri.sorumlular.alanlar.analist.deger = 'Örnek Analist'
    // İkinci etkin maddenin adı yazılmamış
    const maddeler = etkinMaddeEkle(etkinMaddeEkle(etkinMaddeEkle(null, { api_adi: 'Rupatadin fumarat' }).veri, {}).veri, { api_adi: 'Montelukast sodyum' }).veri
    await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'etkin_madde', n: 2, dayanak: [p.kayitlar.etkin_madde], tarih: '2026-12-22T09:00:00.000Z', veri: maddeler, degisenAlanlar: [] })
    await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: 2, dayanak: [p.kayitlar.genel], tarih: '2026-12-22T09:00:00.000Z', veri: genel, degisenAlanlar: [] })
    gorevler = structuredClone((await bolumuOku(klasor, 'gorevler')).esas!.kayit.veri) as ProjeGorevleriVerisi
    for (const t of Object.values(gorevler.gorevler)) {
      if ([1, 2, 3, 4, 5, 6, 7, 12].includes(t.no)) t.durum = 'Tamamlandı'
      if ([18, 19].includes(t.no)) t.durum = 'Uygulanamaz'
    }
    await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'gorevler', n: 2, dayanak: [p.kayitlar.gorevler], tarih: '2026-12-22T09:00:00.000Z', veri: gorevler, degisenAlanlar: [] })
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  const ozetDosyalari = (): string[] => readdirSync(ozetler).filter((a) => a.startsWith('P-0001_'))

  it('Bitti: özet alanları proje verisiyle aynı; ilerlemeler F2-18 ve F2-19 işlevleriyle', async () => {
    const s = await ozetiGuncelle(ozetler, klasor, 'P-0001', projeOzetiUreticisi(tanim))
    expect(s.durum).toBe('yazıldı')
    const ozet = (s as { ozet: ProjeOzeti }).ozet
    const i = projeIlerlemesi(gorevler)
    const pm = milestoneHesabi(tanim.tanim, gorevler, '2026-12-22')
    expect(ozet).toEqual({
      urun_adi: 'Rupatadin 10 mg Tablet',
      farmasotik_form: 'Film tablet',
      etkin_maddeler: ['Rupatadin fumarat', 'Montelukast sodyum'],
      durum: 'Devam ediyor',
      oncelik: 'Öncelik 1',
      proje_turu: 'Jenerik',
      genel_ilerleme: { tamamlanan: i.tamamlanan, uygulanabilir: i.uygulanabilir, yuzde: i.yuzde },
      pm_ilerlemesi: { tamamlanan: pm.tamamlanan, uygulanabilir: pm.uygulanabilir, yuzde: pm.yuzde },
      formulasyon_sorumlusu: 'Şahin Çınarlı',
      analitik_sorumlusu: 'İnci Örnek',
      analist: 'Örnek Analist',
      hedef_bitis_tarihi: '2027-03-15',
      copte: null
    })
    expect(ozet.genel_ilerleme).toEqual({ tamamlanan: 8, uygulanabilir: 30, yuzde: 27 })
    expect(ozet.pm_ilerlemesi).toEqual({ tamamlanan: 7, uygulanabilir: 16, yuzde: 44 })
    // Milestone tanımı okunamadıysa PM ilerlemesi yok ("—")
    const t = await ozetiGuncelle(ozetler, klasor, 'P-0001', projeOzetiUreticisi(null))
    expect((t as { ozet: ProjeOzeti }).ozet.pm_ilerlemesi).toBeNull()
  })

  it('Yeni projede (değerler boş) özet alanları boş; genel ilerleme 0 / 32', async () => {
    const p = await projeOlustur(kok)
    const s = await ozetiGuncelle(ozetler, p.klasor, p.kimlik, projeOzetiUreticisi(tanim))
    expect((s as { ozet: ProjeOzeti }).ozet).toEqual({
      urun_adi: null,
      farmasotik_form: null,
      etkin_maddeler: [],
      durum: null,
      oncelik: null,
      proje_turu: null,
      genel_ilerleme: { tamamlanan: 0, uygulanabilir: 32, yuzde: 0 },
      pm_ilerlemesi: { tamamlanan: 0, uygulanabilir: 16, yuzde: 0 },
      formulasyon_sorumlusu: null,
      analitik_sorumlusu: null,
      analist: null,
      hedef_bitis_tarihi: null,
      copte: null
    })
  })

  it('Bitti: eski şemayla üretilmiş özet (kaynakları güncel olsa da) yeniden üretiliyor ve yeni şemayı taşıyor', async () => {
    const uretici = projeOzetiUreticisi(tanim)
    await ozetiGuncelle(ozetler, klasor, 'P-0001', uretici) // şema OZET_SEMA_SURUMU
    expect(ozetDosyalari()).toHaveLength(1)
    // Aynı şemalı program: güncel, yeniden yazılmıyor
    expect(await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici)).toMatchObject({ yenidenUretildi: false, guncel: true })
    // Daha yeni şemalı program: eski özet yeniden üretiliyor
    const yeni = OZET_SEMA_SURUMU + 1
    const g = await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici, { programSemasi: yeni })
    expect(g).toMatchObject({ yenidenUretildi: true, guncel: true })
    const s = await bolumuOku(ozetler, 'P-0001')
    expect(s.esas!.kayit.sema).toBe(yeni)
    expect(ozetDosyalari()).toHaveLength(2)
    // Artık güncel: aynı programda yeniden yazılmıyor
    expect(await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici, { programSemasi: yeni })).toMatchObject({ yenidenUretildi: false, guncel: true })
  })

  it('Bitti (F2-20a): önceki sürümün özeti (şema 1, yeni alanlar yok) okununca yeniden üretiliyor; proje kayıtlarının şeması değişmiyor', async () => {
    const uretici = projeOzetiUreticisi(tanim)
    const eskiUretici: typeof uretici = (proje) => {
      const { etkin_maddeler: _e, proje_turu: _t, analist: _a, ...eski } = uretici(proje) as ProjeOzeti
      return eski
    }
    await ozetiGuncelle(ozetler, klasor, 'P-0001', eskiUretici, { programSemasi: 1 })
    expect((await bolumuOku(ozetler, 'P-0001')).esas!.kayit.sema).toBe(1)
    const projeDosyalari = readdirSync(klasor).sort()
    const g = await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici)
    expect(g).toMatchObject({ yenidenUretildi: true, guncel: true, ozet: { etkin_maddeler: ['Rupatadin fumarat', 'Montelukast sodyum'], proje_turu: 'Jenerik', analist: 'Örnek Analist' } })
    expect((await bolumuOku(ozetler, 'P-0001')).esas!.kayit.sema).toBe(OZET_SEMA_SURUMU)
    expect(await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici)).toMatchObject({ yenidenUretildi: false, guncel: true })
    expect(readdirSync(klasor).sort()).toEqual(projeDosyalari)
    expect(VERI_SEMA_SURUMU).toBe(1)
  })

  it('Bitti: daha yeni şemayla üretilmiş özete dokunulmuyor (kaynakları güncel değilse de yeniden yazılmıyor)', async () => {
    const uretici = projeOzetiUreticisi(tanim)
    const yeni = OZET_SEMA_SURUMU + 1
    await ozetiGuncelle(ozetler, klasor, 'P-0001', uretici, { programSemasi: yeni }) // yeni programın özeti
    const once = ozetDosyalari()
    // Eski program: kaynaklar güncel → olduğu gibi okunuyor, yazılmıyor
    expect(await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici)).toMatchObject({ yenidenUretildi: false, guncel: true })
    // Proje değişti, kaynaklar güncel değil: eski program yine yazmıyor, "güncel değil" dönüyor
    const son = (await bolumuOku(klasor, 'genel')).esas!.ad
    await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: 3, dayanak: [son], tarih: '2026-12-22T10:00:00.000Z', veri: { ...genel }, degisenAlanlar: [] })
    const g = await guncelOzetiOku(ozetler, klasor, 'P-0001', uretici)
    expect(g).toMatchObject({ yenidenUretildi: false, guncel: false, guncelleme: { durum: 'güncelleme gerekiyor' } })
    expect(ozetDosyalari()).toEqual(once)
  })
})
