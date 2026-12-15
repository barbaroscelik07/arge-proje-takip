import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  adaylarlaBirlestir,
  bolumuOku,
  cakismalariBul,
  kayitMetni,
  kayitYaz,
  ortakDayanak,
  otomatikBirlestir,
  secimleBirlestir,
  VERI_SEMA_SURUMU,
  type Kayit
} from '../../../ortak/veri/src/index'

describe('ortak değeri bilinmeyen alanlar (F1-09a; dosya işlemi yok)', () => {
  it('ortak dayanak yoksa: iki taraf aynıysa o, yalnızca bir tarafta varsa o alınır; farklıysa soru', () => {
    const s = adaylarlaBirlestir([], { ad: 'P', a: 1, ic: { x: 1, y: 2 } }, { ad: 'P', b: 2, ic: { x: 1, z: 3 } })
    expect(s).toEqual({ birlesik: { ad: 'P', a: 1, b: 2, ic: { x: 1, y: 2, z: 3 } }, cakismalar: [] })
    const f = adaylarlaBirlestir([], { durum: 'A' }, { durum: 'B' })
    expect(f.cakismalar).toEqual([{ alan: 'durum', yol: ['durum'], ortakDeger: undefined, esasDeger: 'A', dalDeger: 'B', ortakBilinmiyor: true }])
  })

  it('bilinen bedel: bir tarafta silinmiş alan, ortak değer bilinmiyorsa geri gelir', () => {
    expect(adaylarlaBirlestir([], { ad: 'P' }, { ad: 'P', eski: 'satır' }).birlesik).toEqual({ ad: 'P', eski: 'satır' })
  })

  it('birden fazla aday: alanda hepsi aynı değeri taşıyorsa ortak değer odur, farklıysa bilinmez', () => {
    const adaylar = [
      { f: 0, g: 'x', h: 'y1' },
      { f: 0, g: 'x', h: 'y2' }
    ]
    const s = adaylarlaBirlestir(adaylar, { f: 9, g: 'x', h: 'A' }, { f: 0, g: 'z', h: 'B' })
    expect(s.birlesik).toMatchObject({ f: 9, g: 'z' }) // f ve g'de ortak değer biliniyor: tek taraf değiştirmiş
    expect(s.cakismalar).toEqual([{ alan: 'h', yol: ['h'], ortakDeger: undefined, esasDeger: 'A', dalDeger: 'B', ortakBilinmiyor: true }])
  })
})

describe('ortak değeri bilinmeyen alanlar (F1-09a; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({
    sema: VERI_SEMA_SURUMU,
    bolum: 'genel',
    n,
    dayanak,
    tarih: '2026-12-15T13:00:00.000Z',
    veri,
    degisenAlanlar: []
  })
  const yaz = (n: number, dayanak: string[], veri: unknown): Promise<string> => kayitYaz(klasor, kayit(n, dayanak, veri))
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti 1: iki ayrı başlangıç (iki r1) soru olmadan birleşir; farklı değer verilen alan soru olur', async () => {
    const a1 = await yaz(1, [], { ad: 'Proje A', durum: 'Başlamadı' })
    const b1 = await yaz(1, [], { ad: 'Proje A', oncelik: 'Yüksek' })
    let s = await oku()
    expect(ortakDayanak(s, a1, b1).adaylar).toEqual([])
    const c = cakismalariBul(s)
    const sonuc = await otomatikBirlestir(klasor, s, c.bagli[0], c.dalUclari[0])
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { n: 2, veri: { ad: 'Proje A', durum: 'Başlamadı', oncelik: 'Yüksek' } } })
    s = await oku()
    expect(cakismalariBul(s).cakisanlar).toEqual([])

    // Aynı alan iki başlangıçta farklıysa soru çıkar.
    const k = mkdtempSync(join(tmpdir(), 'arge-veri-'))
    try {
      const x1 = await kayitYaz(k, kayit(1, [], { ad: 'Proje A' }))
      const y1 = await kayitYaz(k, kayit(1, [], { ad: 'Proje B' }))
      expect(await otomatikBirlestir(k, await bolumuOku(k, 'genel'), x1, y1)).toMatchObject({
        durum: 'soru gerekiyor',
        cakismalar: [{ alan: 'ad', esasDeger: 'Proje A', dalDeger: 'Proje B', ortakBilinmiyor: true }]
      })
    } finally {
      rmSync(k, { recursive: true, force: true })
    }
  })

  it('Bitti 2: bozuk ara kayıt yüzünden kopan zincirde dallar soru olmadan birleşir; bozuk kayda dokunulmaz', async () => {
    const r1 = await yaz(1, [], { ad: 'Proje A', durum: 'Başlamadı' })
    const r2 = await yaz(2, [r1], { ad: 'Proje A', durum: 'Başlamadı' })
    const bozukAd = 'genel_r3_bbbbbbbb.dat'
    const tam = kayitMetni(kayit(3, [r2], { ad: 'Proje A', durum: 'Başlamadı' }))
    writeFileSync(join(klasor, bozukAd), tam.slice(0, 30)) // yarım yazılmış r3
    const a4 = await yaz(4, [bozukAd], { ad: 'Proje A', durum: 'Başlamadı', x: 1 }) // A, r3'ün üzerine x ekledi
    const b4 = await yaz(4, [bozukAd], { ad: 'Proje A', durum: 'Başlamadı', y: 2 }) // B, r3'ün üzerine y ekledi

    let s = await oku()
    expect(s.bozuklar).toEqual([bozukAd])
    expect(ortakDayanak(s, a4, b4).adaylar).toEqual([])
    // Zincir kopuk: esas ile diğer bütün dal uçları sırayla birleştirilir; hiçbirinde soru çıkmaz.
    for (let tur = 0; tur < 5; tur++) {
      const c = cakismalariBul(s)
      if (c.dalUclari.length === 0) break
      const sonuc = await otomatikBirlestir(klasor, s, c.bagli[0], c.dalUclari[0])
      expect(sonuc.durum).toBe('birleştirildi')
      s = await oku()
    }
    expect(cakismalariBul(s).cakisanlar).toEqual([])
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Proje A', durum: 'Başlamadı', x: 1, y: 2 })
    expect(readFileSync(join(klasor, bozukAd), 'utf8')).toBe(tam.slice(0, 30)) // bozuk kayıt aynen duruyor
    expect(readdirSync(klasor)).toContain(bozukAd)
  })

  it('Bitti 3: A1/B1 aynı alanı a ve b yapar; A2 a\'yı, B2 b\'yi seçerek birleştirir; A2 ile B2 birleşirken soru çıkar', async () => {
    const r1 = await yaz(1, [], { f: '0', g: 'sabit' })
    const a1 = await yaz(2, [r1], { f: 'a', g: 'sabit' })
    const b1 = await yaz(2, [r1], { f: 'b', g: 'sabit' })
    let s = await oku()
    const a2 = await secimleBirlestir(klasor, s, a1, b1, { f: 'esas' }) // A: a'yı seçti
    const b2 = await secimleBirlestir(klasor, s, b1, a1, { f: 'esas' }) // B: aynı anda b'yi seçti
    if (a2.durum !== 'birleştirildi' || b2.durum !== 'birleştirildi') throw new Error('birleştirilemedi')
    expect(a2.kayit.veri).toEqual({ f: 'a', g: 'sabit' })
    expect(b2.kayit.veri).toEqual({ f: 'b', g: 'sabit' })

    s = await oku()
    const o = ortakDayanak(s, a2.ad, b2.ad)
    expect(o.ortak).toBeNull()
    expect(new Set(o.adaylar)).toEqual(new Set([a1, b1])) // iki en yakın dayanak f'de farklı: ortak değer bilinmiyor
    const sonuc = await otomatikBirlestir(klasor, s, a2.ad, b2.ad)
    expect(sonuc).toEqual({
      durum: 'soru gerekiyor',
      cakismalar: [{ alan: 'f', yol: ['f'], ortakDeger: undefined, esasDeger: 'a', dalDeger: 'b', ortakBilinmiyor: true }]
    })
  })

  it('Bitti 4: en yakın dayanakların aynı değeri taşıdığı çapraz birleştirmede soru çıkmaz', async () => {
    const r1 = await yaz(1, [], { f: '0', g: '0', h: '0' })
    const a1 = await yaz(2, [r1], { f: '0', g: 'A', h: '0' }) // A g'yi değiştirdi
    const b1 = await yaz(2, [r1], { f: '0', g: '0', h: 'B' }) // B h'yi değiştirdi
    let s = await oku()
    const a2 = await otomatikBirlestir(klasor, s, a1, b1) // A birleştirdi
    const b2 = await otomatikBirlestir(klasor, s, b1, a1) // B de aynı anda birleştirdi
    if (a2.durum !== 'birleştirildi' || b2.durum !== 'birleştirildi') throw new Error('birleştirilemedi')
    const a3 = await yaz(a2.kayit.n + 1, [a2.ad], { f: 'yeni', g: 'A', h: 'B' }) // A, kendi birleştirmesinin üzerine f'yi değiştirdi

    s = await oku()
    const o = ortakDayanak(s, a3, b2.ad)
    expect(new Set(o.adaylar)).toEqual(new Set([a1, b1])) // çapraz birleştirme: iki en yakın dayanak
    // f'de iki aday da '0' taşıyor: ortak değer '0'; yalnızca A değiştirdi. g ve h iki tarafta aynı.
    const sonuc = await otomatikBirlestir(klasor, s, a3, b2.ad)
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { veri: { f: 'yeni', g: 'A', h: 'B' }, dayanak: [a3, b2.ad] } })
    expect(cakismalariBul(await oku()).cakisanlar).toEqual([])
  })
})
