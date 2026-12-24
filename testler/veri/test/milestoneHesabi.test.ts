import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  klasorYapisiniKur,
  milestoneHesabi,
  milestoneTanimiKur,
  milestoneTanimKaydiniOku,
  projeIlerlemesi,
  VARSAYILAN_MILESTONE_TANIMI,
  type MilestoneTanimi,
  type ProjeGorevi,
  type ProjeGorevleriVerisi
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-19: Milestone hesabı.
const BUGUN = '2026-12-22'

describe('Milestone hesabı (F2-19)', () => {
  let tmp: string
  let kok: string
  let yeni: ProjeGorevleriVerisi
  let tanim: MilestoneTanimi

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-milestone-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    await milestoneTanimiKur(kok)
    tanim = (await milestoneTanimKaydiniOku(kok))!.tanim // bağlantılar sistem\ altındaki tanımdan
    const p = await projeOlustur(kok)
    yeni = (await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  // Görev no → değerler.
  function gorevlerle(degerler: Record<number, Partial<ProjeGorevi>>): ProjeGorevleriVerisi {
    const v = structuredClone(yeni)
    for (const g of Object.values(v.gorevler)) Object.assign(g, degerler[g.no] ?? {})
    return v
  }
  const adim = (h: ReturnType<typeof milestoneHesabi>, no: number) => h.adimlar.find((a) => a.no === no)!

  it('Bitti: Milestone 9 (görev 8, 9): ikisi tamamlanınca ✔ ve en geç gerçekleşen bitiş; biri sürerken planlanan bitiş gecikmeli', () => {
    const t8 = { durum: 'Tamamlandı', planlanan_baslangic: '2026-01-26', sure: 10, gerceklesen_baslangic: '2026-01-28', gerceklesen_bitis: '2026-02-09' }
    const h = milestoneHesabi(tanim, gorevlerle({ 8: t8, 9: { durum: 'Tamamlandı', gerceklesen_bitis: '2026-03-01' } }), BUGUN)
    expect(adim(h, 9)).toEqual({ no: 9, ad: 'Scale-up üretimi ve analizleri', faz: 3, gorevler: [8, 9], durum: 'Tamamlandı', tamamlanmaTarihi: '2026-03-01', planlananBitis: '2026-02-04', gecikmeli: false })
    const s = milestoneHesabi(tanim, gorevlerle({ 8: t8, 9: { durum: 'Devam ediyor', oncul: '8', sure: 30 } }), BUGUN) // 9: 05.02 – 06.03
    expect(adim(s, 9)).toMatchObject({ durum: 'Devam ediyor', tamamlanmaTarihi: null, planlananBitis: '2026-03-06', gecikmeli: true })
    expect(adim(milestoneHesabi(tanim, gorevlerle({ 8: t8, 9: { durum: 'Devam ediyor', oncul: '8', sure: 30 } }), '2026-03-06'), 9).gecikmeli).toBe(false) // bugün = planlanan bitiş
    expect(adim(milestoneHesabi(tanim, yeni, BUGUN), 9)).toMatchObject({ durum: 'Başlamadı', planlananBitis: null, gecikmeli: false })
  })

  it('Bitti: Milestone 11 (görev 16, 20): biri tamamlanmamışsa adım tamamlanmıyor; ikisi tamamlanınca ✔', () => {
    const h = milestoneHesabi(tanim, gorevlerle({ 16: { durum: 'Tamamlandı', gerceklesen_bitis: '2026-04-01' }, 20: { planlanan_baslangic: '2026-09-01', sure: 30 } }), BUGUN)
    expect(adim(h, 11)).toMatchObject({ durum: 'Devam ediyor', planlananBitis: '2026-09-30', gecikmeli: true })
    const t = milestoneHesabi(tanim, gorevlerle({ 16: { durum: 'Tamamlandı', gerceklesen_bitis: '2026-04-01' }, 20: { durum: 'Tamamlandı', gerceklesen_bitis: '2026-10-15' } }), BUGUN)
    expect(adim(t, 11)).toMatchObject({ durum: 'Tamamlandı', tamamlanmaTarihi: '2026-10-15', gecikmeli: false })
  })

  it('Bitti: Milestone 14 (15 uygulanamaz, 17): uygulanamaz görev adımı engellemiyor; ikisi de uygulanamazsa U.Y.', () => {
    const h = milestoneHesabi(tanim, gorevlerle({ 15: { durum: 'Uygulanamaz' }, 17: { durum: 'Tamamlandı', gerceklesen_bitis: '2027-01-20' } }), BUGUN)
    expect(adim(h, 14)).toMatchObject({ durum: 'Tamamlandı', tamamlanmaTarihi: '2027-01-20' })
    const d = milestoneHesabi(tanim, gorevlerle({ 15: { durum: 'Uygulanamaz' }, 17: { durum: 'Devam ediyor', planlanan_bitis: '2027-01-01' } }), BUGUN)
    expect(adim(d, 14)).toMatchObject({ durum: 'Devam ediyor', planlananBitis: '2027-01-01', gecikmeli: false })
    const u = milestoneHesabi(tanim, gorevlerle({ 15: { durum: 'Uygulanamaz' }, 17: { durum: 'Uygulanamaz' } }), BUGUN)
    expect(adim(u, 14)).toMatchObject({ durum: 'Uygulanamaz', planlananBitis: null, gecikmeli: false })
    expect(u.uygulanabilir).toBe(15) // U.Y. adım paydadan çıktı
  })

  it('Bitti (F2-17a): "Beklemede" görev, gerçekleşen başlangıcı doluysa adımı Devam ediyor, boşsa Başlamadı yapıyor; genel ilerlemede tamamlanmamış uygulanabilir görev', () => {
    const beklemede = (g: Partial<ProjeGorevi>) => gorevlerle({ 15: { durum: 'Uygulanamaz' }, 17: { durum: 'Beklemede', ...g } })
    expect(adim(milestoneHesabi(tanim, beklemede({ gerceklesen_baslangic: '2026-10-15' }), BUGUN), 14).durum).toBe('Devam ediyor')
    for (const g of [{}, { gerceklesen_baslangic: null }]) expect(adim(milestoneHesabi(tanim, beklemede(g), BUGUN), 14).durum).toBe('Başlamadı')
    // Bağlı görevlerden biri bittiyse bekleyen görev adımı geri götürmez.
    expect(adim(milestoneHesabi(tanim, gorevlerle({ 8: { durum: 'Tamamlandı' }, 9: { durum: 'Beklemede' } }), BUGUN), 9).durum).toBe('Devam ediyor')
    expect(projeIlerlemesi(beklemede({}))).toMatchObject({ tamamlanan: 0, uygulanabilir: 31, uygulanamaz: 1 })
  })

  it('Bitti: PM yüzdesi ve sıradaki adım (A4 örneği: 13 / 16, %81; sıradaki CTD, gecikmeli)', () => {
    const degerler: Record<number, Partial<ProjeGorevi>> = {}
    for (const g of Object.values(yeni.gorevler)) degerler[g.no] = { durum: 'Tamamlandı', gerceklesen_bitis: '2026-09-05' }
    degerler[15] = { durum: 'Uygulanamaz' }
    degerler[17] = { durum: 'Devam ediyor', planlanan_bitis: '2027-01-01' }
    degerler[21] = { durum: 'Başlamadı', planlanan_bitis: '2026-12-14' }
    degerler[24] = { durum: 'Başlamadı', planlanan_bitis: '2027-02-01' }
    const h = milestoneHesabi(tanim, gorevlerle(degerler), BUGUN)
    expect([h.tamamlanan, h.uygulanabilir, h.yuzde]).toEqual([13, 16, 81])
    expect(h.siradakiAdim).toEqual({ no: 15, ad: 'CTD hazırlanması ve ruhsata iletilmesi', planlananBitis: '2026-12-14' })
    expect(adim(h, 15).gecikmeli).toBe(true)
    // Hepsi tamamlanınca sıradaki adım yok; %100
    const bitti = milestoneHesabi(tanim, gorevlerle({ ...degerler, 17: { durum: 'Tamamlandı' }, 21: { durum: 'Tamamlandı' }, 24: { durum: 'Tamamlandı' } }), BUGUN)
    expect([bitti.yuzde, bitti.siradakiAdim]).toEqual([100, null])
  })

  it('Eşleştirilmemiş adım (bağlantısı kaldırılmış) uygulanabilir sayılıyor, tamamlanmıyor; bütün adımlar U.Y. ise PM "—"', () => {
    const t = structuredClone(VARSAYILAN_MILESTONE_TANIMI)
    t.adimlar[0].gorevler = []
    const h = milestoneHesabi(t, yeni, BUGUN)
    expect(h.adimlar[0]).toMatchObject({ no: 1, durum: 'Eşleştirilmemiş', gecikmeli: false })
    expect([h.tamamlanan, h.uygulanabilir, h.yuzde]).toEqual([0, 16, 0])
    const hepsiUY: Record<number, Partial<ProjeGorevi>> = Object.fromEntries(Object.values(yeni.gorevler).map((g) => [g.no, { durum: 'Uygulanamaz' }]))
    const u = milestoneHesabi(tanim, gorevlerle(hepsiUY), BUGUN)
    expect([u.uygulanabilir, u.oran, u.yuzde, u.siradakiAdim]).toEqual([0, null, null, null])
  })
})
