import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { projeOlustur } from './yardimci/proje'
import {
  bolumuOku,
  cakismalariBul,
  klasorYapisiniKur,
  kayitYaz,
  ozetiGuncelle,
  ozetiOku,
  ozetleriOku,
  OzetKuyrugu,
  OZET_SEMA_SURUMU,
  VERI_SEMA_SURUMU,
  type Kayit,
  type OzetUretici
} from '../../../ortak/veri/src/index'

// Testteki özet: genel bölümündeki ad ve okunan bölüm sayısı (gerçek özet alanları tasarımda henüz yazılı değil).
const uretici: OzetUretici = (p) => ({ ad: (p.bolumler.get('genel')?.esas?.kayit.veri as { ad?: string } | undefined)?.ad ?? null, bolumSayisi: p.bolumler.size })

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown, sema = VERI_SEMA_SURUMU): Kayit => ({
  sema,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: []
})

describe('proje özetleri (F1-19; yerel geçici klasör)', () => {
  let kok: string
  let ozetler: string
  let projeKlasoru: string
  let genelR1: string

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-ozet-'))
    await klasorYapisiniKur(kok)
    ozetler = join(kok, 'ozetler')
    const p = await projeOlustur(kok, { veriler: { genel: { ad: 'Ürün X' } } })
    projeKlasoru = p.klasor
    genelR1 = p.kayitlar.genel
  })

  afterEach(() => {
    rmSync(kok, { recursive: true, force: true })
  })

  const ozetDosyalari = (): string[] => readdirSync(ozetler).filter((a) => a.startsWith('P-0001_'))

  it('Bitti: özet yazılıp okunuyor; güncelse yeniden yazılmıyor', async () => {
    const s = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(s).toMatchObject({ durum: 'yazıldı', ozet: { ad: 'Ürün X', bolumSayisi: 10 } })
    expect(ozetDosyalari().length).toBe(1)
    expect(await ozetiOku(ozetler, 'P-0001')).toEqual({ kimlik: 'P-0001', ozet: { ad: 'Ürün X', bolumSayisi: 10 }, kaynaklar: s.durum === 'yazıldı' ? s.kaynaklar : null, cakismaVar: false, bozukDosyaVar: false })
    expect(s.durum === 'yazıldı' && Object.keys(s.kaynaklar).length).toBe(10) // F1-19a: on bölümün esas kaydı
    expect(await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)).toMatchObject({ durum: 'aynı', ozet: { ad: 'Ürün X', bolumSayisi: 10 } })
    expect(ozetDosyalari().length).toBe(1)
  })

  it('Proje verisi değişince yeni özet kaydı, öncekine dayanarak yazılıyor', async () => {
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    const r1 = ozetDosyalari()[0]
    await kayitYaz(projeKlasoru, kayit('genel', 2, [genelR1], { ad: 'Ürün Y' }))
    const s = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(s.durum).toBe('yazıldı')
    const b = await bolumuOku(ozetler, 'P-0001')
    expect(b.esas?.kayit.n).toBe(2)
    expect(b.esas?.kayit.dayanak).toEqual([r1])
    expect(b.esas?.kayit.degisenAlanlar).toEqual(['kaynaklar.genel', 'ozet.ad'])
    expect((await ozetiOku(ozetler, 'P-0001')).ozet).toEqual({ ad: 'Ürün Y', bolumSayisi: 10 })
  })

  it('Bitti: iki yazarın özet kaydı çakışınca proje verisinden yeniden üretilmiş tek bir güncel özet kalıyor', async () => {
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    const r1 = ozetDosyalari()[0]
    // Proje verisi değişti; iki yazar aynı anda r1'e dayanan birer özet yazdı (biri eski veriden, biri başka bir değerle)
    await kayitYaz(projeKlasoru, kayit('genel', 2, [genelR1], { ad: 'Ürün Y' }))
    const a = await kayitYaz(ozetler, kayit('P-0001', 2, [r1], { ad: 'Ürün X', bolumSayisi: 10 }))
    const b = await kayitYaz(ozetler, kayit('P-0001', 2, [r1], { ad: 'Elle yazılmış', bolumSayisi: 0 }))
    expect((await ozetiOku(ozetler, 'P-0001')).cakismaVar).toBe(true)

    const s = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(s).toMatchObject({ durum: 'yazıldı', ozet: { ad: 'Ürün Y', bolumSayisi: 10 } })
    if (s.durum !== 'yazıldı') throw new Error('beklenmedik')
    expect(s.yazilanlar.length).toBe(1)

    const bolum = await bolumuOku(ozetler, 'P-0001')
    const c = cakismalariBul(bolum)
    expect(c.dalUclari).toEqual([])
    expect(c.cakisanlar).toEqual([])
    expect(bolum.esas?.ad).toBe(s.yazilanlar[0])
    expect([...bolum.esas!.kayit.dayanak].sort()).toEqual([a, b].sort())
    expect((bolum.esas?.kayit.veri as { ozet: unknown }).ozet).toEqual({ ad: 'Ürün Y', bolumSayisi: 10 }) // iki yazarın değeri değil, proje verisi
    expect(await ozetiOku(ozetler, 'P-0001')).toMatchObject({ ozet: { ad: 'Ürün Y', bolumSayisi: 10 }, cakismaVar: false })
  })

  it('Üç dal ucu: her uç için bir kayıt zincirleniyor, sonunda tek güncel özet kalıyor', async () => {
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    const r1 = ozetDosyalari()[0]
    for (const ad of ['A', 'B', 'C']) await kayitYaz(ozetler, kayit('P-0001', 2, [r1], { ad }))
    const s = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    if (s.durum !== 'yazıldı') throw new Error('beklenmedik')
    expect(s.yazilanlar.length).toBe(2)
    const bolum = await bolumuOku(ozetler, 'P-0001')
    expect(cakismalariBul(bolum).dalUclari).toEqual([])
    expect(bolum.esas?.ad).toBe(s.yazilanlar[1])
    expect((bolum.esas?.kayit.veri as { ozet: unknown }).ozet).toEqual({ ad: 'Ürün X', bolumSayisi: 10 })
  })

  it('İki yazar aynı anda özet güncelleyince oluşan çakışmayı sonraki çağrı tek özete indiriyor', async () => {
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    await kayitYaz(projeKlasoru, kayit('genel', 2, [genelR1], { ad: 'Ürün Z' }))
    // F1-19a: iki ayrı program (ayrı kuyruk); aynı programda bu iki çağrı sırayla çalışırdı
    await Promise.all([ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: new OzetKuyrugu() }), ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici, { kuyruk: new OzetKuyrugu() })])
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    const bolum = await bolumuOku(ozetler, 'P-0001')
    expect(cakismalariBul(bolum).dalUclari).toEqual([])
    expect(await ozetiOku(ozetler, 'P-0001')).toMatchObject({ ozet: { ad: 'Ürün Z', bolumSayisi: 10 }, cakismaVar: false })
  })

  it('Bütün özetler okunuyor; P-<no> olmayan bölümler ve bozuk özet ötekileri engellemiyor', async () => {
    const p2 = await projeOlustur(kok, { veriler: { genel: { ad: 'Ürün 2' } } })
    await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    await ozetiGuncelle(ozetler, p2.klasor, 'P-0002', uretici)
    await kayitYaz(ozetler, kayit('baska', 1, [], {}))
    writeFileSync(join(ozetler, 'P-0002_r9_deadbeef.dat'), '{bozuk')
    const { ozetler: liste, okunamayanlar } = await ozetleriOku(ozetler)
    expect(okunamayanlar).toEqual([])
    expect(liste.map((o) => o.kimlik)).toEqual(['P-0001', 'P-0002'])
    expect(liste[0]).toMatchObject({ ozet: { ad: 'Ürün X' }, bozukDosyaVar: false })
    expect(liste[1]).toMatchObject({ ozet: { ad: 'Ürün 2' }, bozukDosyaVar: true, cakismaVar: false })
  })

  it('Özet yoksa okuma boş dönüyor; proje okunamazsa ve özet bölümü yeni şemalıysa hiçbir şey yazılmıyor', async () => {
    expect(await ozetiOku(ozetler, 'P-0001')).toEqual({ kimlik: 'P-0001', ozet: null, kaynaklar: null, cakismaVar: false, bozukDosyaVar: false })
    const yok = await ozetiGuncelle(ozetler, join(kok, 'projeler', 'P-0009'), 'P-0009', uretici)
    expect(yok).toMatchObject({ durum: 'proje okunamadı', hata: expect.stringMatching(/ENOENT/) })
    await kayitYaz(ozetler, kayit('P-0001', 1, [], { ad: 'gelecek' }, OZET_SEMA_SURUMU + 1))
    const g = await ozetiGuncelle(ozetler, projeKlasoru, 'P-0001', uretici)
    expect(g.durum).toBe('güncelleme gerekiyor')
    expect(ozetDosyalari().length).toBe(1)
  })
})
