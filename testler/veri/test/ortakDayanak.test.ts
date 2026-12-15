import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, kayitYaz, ortakDayanak, VERI_SEMA_SURUMU, type Kayit } from '../../../ortak/veri/src/index'

const kayit = (n: number, dayanak: string[]): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n,
  dayanak,
  tarih: '2026-12-15T10:30:00.000Z',
  veri: { n },
  degisenAlanlar: []
})

describe('ortak dayanak (F1-07; yerel geçici klasör)', () => {
  let klasor: string
  const yaz = (n: number, dayanak: string[]): Promise<string> => kayitYaz(klasor, kayit(n, dayanak))
  async function zincir(son: number): Promise<string[]> {
    const adlar: string[] = []
    for (let n = 1; n <= son; n++) adlar.push(await yaz(n, n === 1 ? [] : [adlar[n - 2]]))
    return adlar
  }
  // Verilen kaydın üzerine n'leri ardışık bir dal yazar; dalın kayıtlarını döndürür.
  async function dal(ust: string, ustN: number, uzunluk: number): Promise<string[]> {
    const adlar: string[] = []
    for (let i = 1; i <= uzunluk; i++) adlar.push(await yaz(ustN + i, [i === 1 ? ust : adlar[i - 2]]))
    return adlar
  }
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: dallanan zincirde ortak dayanak dallanma noktasıdır (dallar farklı uzunlukta)', async () => {
    const [, , r3] = await zincir(3)
    const a = await dal(r3, 3, 4) // a4–a7
    const b = await dal(r3, 3, 2) // b4–b5
    const s = await oku()
    expect(ortakDayanak(s, a[3], b[1])).toEqual({ ortak: r3, adaylar: [r3] })
    expect(ortakDayanak(s, b[1], a[3]).ortak).toBe(r3) // sıra fark etmez
    expect(ortakDayanak(s, a[1], b[0]).ortak).toBe(r3)
  })

  it('Bitti: çakışma bulmanın verdiği esas ve dal ucu için ortak dayanak bulunur', async () => {
    const adlar = await zincir(5)
    const a6 = await yaz(6, [adlar[4]])
    const a7 = await yaz(7, [a6])
    const b6 = await yaz(6, [adlar[4]])
    const s = await oku()
    const c = cakismalariBul(s)
    expect(c.bagli[0]).toBe(a7)
    expect(c.dalUclari).toEqual([b6])
    expect(ortakDayanak(s, c.bagli[0], c.dalUclari[0]).ortak).toBe(adlar[4])
  })

  it('Bitti: birleştirme kaydından sonraki dallanmada ortak dayanak birleştirme kaydıdır', async () => {
    const [, , r3] = await zincir(3)
    const a4 = await yaz(4, [r3])
    const b4 = await yaz(4, [r3])
    const m5 = await yaz(5, [a4, b4])
    const x = await dal(m5, 5, 1) // x6
    const y = await dal(m5, 5, 2) // y6–y7
    const s = await oku()
    expect(ortakDayanak(s, y[1], x[0])).toEqual({ ortak: m5, adaylar: [m5] })
  })

  it('Bitti: birleştirilmemiş eski dalla karşılaştırmada en yakın ortak dayanak dalın birleştirilen tarafıdır', async () => {
    const [, , r3] = await zincir(3)
    const a4 = await yaz(4, [r3])
    const b4 = await yaz(4, [r3])
    const m5 = await yaz(5, [a4, b4])
    const c5 = await yaz(5, [b4]) // b4'ün üzerine, birleştirmeyi görmeden yazılmış
    const s = await oku()
    expect(ortakDayanak(s, m5, c5).ortak).toBe(b4) // r3 değil: b4 daha yakın
  })

  it('kayıtlardan biri diğerinin atasıysa ortak dayanak o kaydın kendisidir', async () => {
    const adlar = await zincir(5)
    const s = await oku()
    expect(ortakDayanak(s, adlar[4], adlar[2]).ortak).toBe(adlar[2])
    expect(ortakDayanak(s, adlar[4], adlar[4]).ortak).toBe(adlar[4])
  })

  it('zincir kopuksa ortak dayanak yoktur (otomatik birleştirme yapılmaz)', async () => {
    const [, , r3] = await zincir(3)
    const a = await dal(r3, 3, 2)
    const b = await dal(r3, 3, 2)
    rmSync(join(klasor, r3)) // dallanma noktası görünmüyor
    const s = await oku()
    expect(ortakDayanak(s, a[1], b[1])).toEqual({ ortak: null, adaylar: [] })
  })

  it('çapraz birleştirmede iki en yakın aday varsa ortak dayanak belirsizdir; adaylar bildirilir', async () => {
    const [, , r3] = await zincir(3)
    const a4 = await yaz(4, [r3])
    const b4 = await yaz(4, [r3])
    const m5a = await yaz(5, [a4, b4])
    const m5b = await yaz(5, [b4, a4])
    const x6 = await yaz(6, [m5a])
    const y6 = await yaz(6, [m5b])
    const s = await oku()
    const sonuc = ortakDayanak(s, x6, y6)
    expect(sonuc.ortak).toBeNull()
    expect(new Set(sonuc.adaylar)).toEqual(new Set([a4, b4]))
  })

  it('bölümde olmayan kayıt verilirse hata verir', async () => {
    const adlar = await zincir(2)
    const s = await oku()
    expect(() => ortakDayanak(s, adlar[1], 'genel_r9_00000000.dat')).toThrow('Kayıt bölümde yok: genel_r9_00000000.dat')
  })
})
