import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  kayitIceriginiCoz,
  kayitYaz,
  otomatikBirlestir,
  secimleBirlestir,
  VERI_SEMA_SURUMU,
  type Kayit
} from '../../../ortak/veri/src/index'

const TEMEL = { ad: 'Proje A', durum: 'Başlamadı', oncelik: 'Orta', sorumlu: { ad: 'X', birim: 'Ar-Ge' }, lotlar: ['L1'] }

describe('aynı alan çakışması (F1-09; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({
    sema: VERI_SEMA_SURUMU,
    bolum: 'genel',
    n,
    dayanak,
    tarih: '2026-12-15T10:50:00.000Z',
    veri,
    degisenAlanlar: []
  })
  const yaz = (n: number, dayanak: string[], veri: unknown): Promise<string> => kayitYaz(klasor, kayit(n, dayanak, veri))
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')
  const dosyadakiVeri = (ad: string): unknown => kayitIceriginiCoz(ad, readFileSync(join(klasor, ad), 'utf8'))?.veri

  // r1 → r2; A r3 (durum, sorumlu.ad, lotlar, oncelik değişir); B r3 (durum, sorumlu.ad, lotlar farklı; ad değişir).
  async function senaryo(): Promise<{ a3: string; b3: string }> {
    const r1 = await yaz(1, [], TEMEL)
    const r2 = await yaz(2, [r1], TEMEL)
    const a3 = await yaz(3, [r2], { ...TEMEL, durum: 'Devam ediyor', oncelik: 'Yüksek', sorumlu: { ad: 'Y', birim: 'Ar-Ge' }, lotlar: ['L1', 'L2'] })
    const b3 = await yaz(3, [r2], { ...TEMEL, ad: 'Proje A (yeni ad)', durum: 'Beklemede', sorumlu: { ad: 'Z', birim: 'Ar-Ge' }, lotlar: ['L1', 'L3'] })
    return { a3, b3 }
  }

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: soru sonucu her çakışan alan için iki değeri (ve ortak değeri) doğru taşıyor; kayıt yazılmıyor', async () => {
    const { a3, b3 } = await senaryo()
    const once = readdirSync(klasor).sort()
    const sonuc = await otomatikBirlestir(klasor, await oku(), a3, b3)
    expect(sonuc).toEqual({
      durum: 'soru gerekiyor',
      cakismalar: [
        { alan: 'durum', yol: ['durum'], ortakDeger: 'Başlamadı', esasDeger: 'Devam ediyor', dalDeger: 'Beklemede' },
        { alan: 'sorumlu.ad', yol: ['sorumlu', 'ad'], ortakDeger: 'X', esasDeger: 'Y', dalDeger: 'Z' },
        { alan: 'lotlar', yol: ['lotlar'], ortakDeger: ['L1'], esasDeger: ['L1', 'L2'], dalDeger: ['L1', 'L3'] }
      ]
    })
    expect(readdirSync(klasor).sort()).toEqual(once)
  })

  it('Bitti: seçimden sonra birleşik kayıt yazılıyor, çakışma kalmıyor; seçilmeyen değerler geçmişte (dayanak kayıtlarında) duruyor', async () => {
    const { a3, b3 } = await senaryo()
    let s = await oku()
    const c = cakismalariBul(s)
    expect([c.bagli[0], c.dalUclari[0]].sort()).toEqual([a3, b3].sort())
    const esas = c.bagli[0]
    const dal = c.dalUclari[0]
    const esasVeri = s.kayitlar.get(esas)!.kayit.veri as typeof TEMEL
    const dalVeri = s.kayitlar.get(dal)!.kayit.veri as typeof TEMEL

    const sonuc = await secimleBirlestir(klasor, s, esas, dal, { durum: 'dal', 'sorumlu.ad': 'esas', lotlar: 'dal' })
    expect(sonuc.durum).toBe('birleştirildi')
    if (sonuc.durum !== 'birleştirildi') return
    expect(sonuc.kayit.dayanak).toEqual([esas, dal])
    expect(sonuc.kayit.n).toBe(4)
    const birlesik = sonuc.kayit.veri as typeof TEMEL
    expect(birlesik.durum).toBe(dalVeri.durum)
    expect(birlesik.sorumlu.ad).toBe(esasVeri.sorumlu.ad)
    expect(birlesik.lotlar).toEqual(dalVeri.lotlar)
    // Çakışmayan değişiklikler de birleşti (A'nın önceliği, B'nin yeni adı).
    expect(birlesik.oncelik).toBe('Yüksek')
    expect(birlesik.ad).toBe('Proje A (yeni ad)')

    s = await oku()
    expect(s.esas?.ad).toBe(sonuc.ad)
    expect(cakismalariBul(s).cakisanlar).toEqual([])

    // Seçilmeyen değerler (esasın durumu ve lotları, dalın sorumlusu) birleşik kaydın dayanak kayıtlarında duruyor.
    const [d1, d2] = s.esas!.kayit.dayanak
    expect((dosyadakiVeri(d1) as typeof TEMEL).durum).toBe(esasVeri.durum)
    expect((dosyadakiVeri(d1) as typeof TEMEL).lotlar).toEqual(esasVeri.lotlar)
    expect((dosyadakiVeri(d2) as typeof TEMEL).sorumlu.ad).toBe(dalVeri.sorumlu.ad)
  })

  it('bütün seçimler "esas" ise esasın değerleri kalır, dalın çakışmayan değişikliği yine alınır', async () => {
    const { a3, b3 } = await senaryo()
    const sonuc = await secimleBirlestir(klasor, await oku(), a3, b3, { durum: 'esas', 'sorumlu.ad': 'esas', lotlar: 'esas' })
    if (sonuc.durum !== 'birleştirildi') throw new Error(sonuc.durum)
    expect(sonuc.kayit.veri).toEqual({ ...TEMEL, ad: 'Proje A (yeni ad)', durum: 'Devam ediyor', oncelik: 'Yüksek', sorumlu: { ad: 'Y', birim: 'Ar-Ge' }, lotlar: ['L1', 'L2'] })
    expect(sonuc.kayit.degisenAlanlar).toEqual(['ad'])
  })

  it('bir tarafta silinmiş alan seçilirse alan birleşik kayıtta yoktur', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const { durum: _d, ...silinmis } = TEMEL
    const a2 = await yaz(2, [r1], silinmis)
    const b2 = await yaz(2, [r1], { ...TEMEL, durum: 'Bitti' })
    const s = await oku()
    const soru = await otomatikBirlestir(klasor, s, a2, b2)
    expect(soru).toMatchObject({ durum: 'soru gerekiyor', cakismalar: [{ alan: 'durum', esasDeger: undefined, dalDeger: 'Bitti' }] })
    const sonuc = await secimleBirlestir(klasor, s, a2, b2, { durum: 'esas' })
    if (sonuc.durum !== 'birleştirildi') throw new Error(sonuc.durum)
    expect(Object.hasOwn(sonuc.kayit.veri as object, 'durum')).toBe(false)
  })

  it('eksik, fazla ya da geçersiz seçimde hata verilir ve hiçbir şey yazılmaz', async () => {
    const { a3, b3 } = await senaryo()
    const s = await oku()
    const once = readdirSync(klasor).sort()
    await expect(secimleBirlestir(klasor, s, a3, b3, { durum: 'dal' })).rejects.toThrow('Seçim eksik: sorumlu.ad, lotlar')
    await expect(secimleBirlestir(klasor, s, a3, b3, { durum: 'dal', 'sorumlu.ad': 'dal', lotlar: 'dal', oncelik: 'dal' })).rejects.toThrow(
      'Çakışmayan alan için seçim verildi: oncelik'
    )
    await expect(
      secimleBirlestir(klasor, s, a3, b3, { durum: 'dal', 'sorumlu.ad': 'dal', lotlar: 'ikisi' as unknown as 'dal' })
    ).rejects.toThrow('Geçersiz seçim: lotlar = ikisi')
    expect(readdirSync(klasor).sort()).toEqual(once)
  })

  it('çakışma yoksa seçimle birleştirme otomatik birleştirmeyle aynı sonucu verir (boş seçim)', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const a2 = await yaz(2, [r1], { ...TEMEL, durum: 'Devam ediyor' })
    const b2 = await yaz(2, [r1], { ...TEMEL, oncelik: 'Düşük' })
    const sonuc = await secimleBirlestir(klasor, await oku(), a2, b2, {})
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { veri: { ...TEMEL, durum: 'Devam ediyor', oncelik: 'Düşük' } } })
  })

  it('ortak dayanak yoksa (zincir kopuk) seçimle birleştirme yapılır; sorulan alanlarda ortak değer bilinmiyor (F1-09a)', async () => {
    const { a3, b3 } = await senaryo()
    for (const ad of readdirSync(klasor).filter((x) => /_r[12]_/.test(x))) rmSync(join(klasor, ad))
    const s = await oku()
    const soru = await otomatikBirlestir(klasor, s, a3, b3)
    if (soru.durum !== 'soru gerekiyor') throw new Error(soru.durum)
    expect(soru.cakismalar.map((c) => c.alan)).toEqual(['ad', 'durum', 'oncelik', 'sorumlu.ad', 'lotlar'])
    expect(soru.cakismalar.every((c) => c.ortakBilinmiyor === true && c.ortakDeger === undefined)).toBe(true)
    const sonuc = await secimleBirlestir(klasor, s, a3, b3, { ad: 'dal', durum: 'esas', oncelik: 'esas', 'sorumlu.ad': 'dal', lotlar: 'esas' })
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { dayanak: [a3, b3], veri: { ad: 'Proje A (yeni ad)', durum: 'Devam ediyor', oncelik: 'Yüksek', sorumlu: { ad: 'Z' }, lotlar: ['L1', 'L2'] } } })
    expect(cakismalariBul(await oku()).cakisanlar).toEqual([])
  })
})
