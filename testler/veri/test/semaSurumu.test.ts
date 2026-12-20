import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumSemasi,
  bolumuOku,
  cakismalariBul,
  eskiKayitlariTemizle,
  gecmiseYaz,
  gecmisiOku,
  kayitYaz,
  otomatikBirlestir,
  secimleBirlestir,
  semaDenetimi,
  VERI_SEMA_SURUMU,
  type GecmisGirisi,
  type Kayit
} from '../../../ortak/veri/src/index'

const YENI_SEMA = VERI_SEMA_SURUMU + 1 // daha yeni bir programın yazdığı şema

describe('şema sürümü (F1-13; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown, sema = VERI_SEMA_SURUMU, bolum = 'genel'): Kayit => ({
    sema,
    bolum,
    n,
    dayanak,
    tarih: '2026-06-15T12:00:00.000Z',
    veri,
    degisenAlanlar: []
  })
  const yaz = (n: number, dayanak: string[], veri: unknown, sema?: number, bolum?: string): Promise<string> =>
    kayitYaz(klasor, kayit(n, dayanak, veri, sema, bolum))
  const oku = (bolum = 'genel'): ReturnType<typeof bolumuOku> => bolumuOku(klasor, bolum)

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('bölümün şeması geçerli kayıtlardaki en yüksek şema sürümüdür; programla aynı ya da eskiyse yazılabilir', async () => {
    const r1 = await yaz(1, [], { a: 1 })
    let s = await oku()
    expect(bolumSemasi(s)).toBe(VERI_SEMA_SURUMU)
    expect(semaDenetimi(s)).toBeNull()
    await yaz(2, [r1], { a: 2 }, YENI_SEMA)
    s = await oku()
    expect(bolumSemasi(s)).toBe(YENI_SEMA)
    expect(semaDenetimi(s)).toEqual({ durum: 'güncelleme gerekiyor', bolum: 'genel', bolumSemasi: YENI_SEMA, programSemasi: VERI_SEMA_SURUMU })
    expect(semaDenetimi(s, YENI_SEMA)).toBeNull() // yeni program yazabilir
    expect(bolumSemasi(await oku('bos'))).toBe(0)
  })

  it('Bitti: yeni şemalı bölüme yazma reddediliyor ("güncelleme gerekiyor"); hiçbir dosya yazılmıyor ya da silinmiyor', async () => {
    const r1 = await yaz(1, [], { durum: 'Başlamadı', oncelik: 'Orta' })
    const a2 = await yaz(2, [r1], { durum: 'Devam ediyor', oncelik: 'Orta' })
    const b2 = await yaz(2, [r1], { durum: 'Başlamadı', oncelik: 'Yüksek' }, YENI_SEMA) // yeni programın kaydı
    const s = await oku()
    const once = readdirSync(klasor).sort()
    const beklenen = { durum: 'güncelleme gerekiyor', bolum: 'genel', bolumSemasi: YENI_SEMA, programSemasi: VERI_SEMA_SURUMU }

    expect(await otomatikBirlestir(klasor, s, a2, b2)).toEqual(beklenen)
    expect(await secimleBirlestir(klasor, s, a2, b2, {})).toEqual(beklenen)
    expect(readdirSync(klasor).sort()).toEqual(once)

    // Temizlik de yapılmaz (14 eski kayıt olsa bile).
    let son = a2
    for (let n = 3; n <= 16; n++) son = await yaz(n, [son], { n })
    const once2 = readdirSync(klasor).sort()
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.silinenler).toEqual([])
    expect(t.atlandi).toBe(`Güncelleme gerekiyor: bölüm şeması ${YENI_SEMA}, program şeması ${VERI_SEMA_SURUMU}`)
    expect(readdirSync(klasor).sort()).toEqual(once2)
  })

  it('Bitti: yeni şemalı bölümde okuma çalışıyor (esas, kayıtlar, çakışmalar)', async () => {
    const r1 = await yaz(1, [], { a: 1 })
    const r2 = await yaz(2, [r1], { a: 2, yeniAlan: 'yeni programın alanı' }, YENI_SEMA)
    const s = await oku()
    expect(s.esas?.ad).toBe(r2)
    expect(s.esas?.kayit.veri).toEqual({ a: 2, yeniAlan: 'yeni programın alanı' })
    expect(s.esas?.kayit.sema).toBe(YENI_SEMA)
    expect(s.bozuklar).toEqual([])
    expect(cakismalariBul(s).cakisanlar).toEqual([])
  })

  it('Bitti: yeni şemalı geçmiş bölümüne yazılmıyor ve bildiriliyor; diğer yılın geçmişi yazılıyor; okuma çalışıyor', async () => {
    const g = (yil: number, k: string): GecmisGirisi => ({ kimlik: k, tarih: `${yil}-06-15T12:00:00.000Z`, bolum: 'genel', kayit: k, alan: 'a', yeni: k })
    await yaz(1, [], { girisler: [g(2026, 'yeni-programdan')] }, YENI_SEMA, 'gecmis_2026')
    const once = readdirSync(klasor).sort()
    const sonuc = await gecmiseYaz(klasor, [g(2026, 'x'), g(2027, 'y')])
    expect(sonuc.guncellemeGerekiyor).toEqual([{ durum: 'güncelleme gerekiyor', bolum: 'gecmis_2026', bolumSemasi: YENI_SEMA, programSemasi: VERI_SEMA_SURUMU }])
    expect(sonuc.yazilanlar).toHaveLength(1) // yalnızca gecmis_2027
    expect(readdirSync(klasor).filter((a) => a.startsWith('gecmis_2026_')).sort()).toEqual(once.filter((a) => a.startsWith('gecmis_2026_')))
    expect((await gecmisiOku(klasor, 2026)).map((x) => x.kimlik)).toEqual(['yeni-programdan'])
    expect((await gecmisiOku(klasor, 2027)).map((x) => x.kimlik)).toEqual(['y'])
  })

  it('kendi şemasındaki ya da daha eski şemalı bölüme yazma çalışır', async () => {
    const r1 = await yaz(1, [], { a: 0, b: 0 })
    const a2 = await yaz(2, [r1], { a: 1, b: 0 })
    const b2 = await yaz(2, [r1], { a: 0, b: 1 })
    const s = await oku()
    expect((await otomatikBirlestir(klasor, s, a2, b2)).durum).toBe('birleştirildi')
    // Daha yeni bir program (programSemasi = YENI_SEMA) eski şemalı bölüme yazabilir.
    const s2 = await oku()
    const c = cakismalariBul(s2)
    expect(c.cakisanlar).toEqual([])
    expect(semaDenetimi(s2, YENI_SEMA)).toBeNull()
  })
})
