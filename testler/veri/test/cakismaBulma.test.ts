import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, kayitYaz, VERI_SEMA_SURUMU, type Kayit } from '../../../ortak/veri/src/index'

const kayit = (n: number, dayanak: string[], veri: unknown = { n }): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n,
  dayanak,
  tarih: '2026-12-15T10:00:00.000Z',
  veri,
  degisenAlanlar: []
})

describe('çakışma bulma (F1-06; yerel geçici klasör)', () => {
  let klasor: string
  // n'li kaydı verilen dayanakla yazar (ek verilirse o ekle).
  const yaz = (n: number, dayanak: string[], ek?: string): Promise<string> =>
    kayitYaz(klasor, kayit(n, dayanak), ek === undefined ? {} : { ekUret: () => ek })
  // r1–r<son> zinciri; adları döndürür.
  async function zincir(son: number): Promise<string[]> {
    const adlar: string[] = []
    for (let n = 1; n <= son; n++) adlar.push(await yaz(n, n === 1 ? [] : [adlar[n - 2]]))
    return adlar
  }
  const bul = async (): Promise<ReturnType<typeof cakismalariBul>> => cakismalariBul(await bolumuOku(klasor, 'genel'))

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('tek zincirde çakışma yok', async () => {
    const adlar = await zincir(5)
    const c = await bul()
    expect(c.cakisanlar).toEqual([])
    expect(c.bagli).toEqual([...adlar].reverse())
    expect(c.kopukDayanaklar).toEqual([])
  })

  it('Bitti 1: aynı n\'li iki dosya — esas olmayanı çakışmadır', async () => {
    const [, r2] = await zincir(2)
    const a3 = await yaz(3, [r2], '11111111')
    const b3 = await yaz(3, [r2], 'eeeeeeee')
    const c = await bul()
    expect(c.bagli[0]).toBe(a3) // esas: ada göre ilk
    expect(c.cakisanlar).toEqual([b3])
    expect(c.dalUclari).toEqual([b3])
  })

  it('Bitti 2: A r6 ve r7\'yi yazarken B\'nin görmeden yazdığı r6 çakışmadır (en yüksek n A\'nın r7\'si olsa da)', async () => {
    const adlar = await zincir(5)
    const r5 = adlar[4]
    const a6 = await yaz(6, [r5], 'aaaaaaaa')
    const a7 = await yaz(7, [a6])
    const b6 = await yaz(6, [r5], 'bbbbbbbb') // B, A'nın r6'sını görmeden r5'in üzerine yazdı
    const c = await bul()
    expect(c.bagli.slice(0, 3)).toEqual([a7, a6, r5])
    expect(c.cakisanlar).toEqual([b6])
    expect(c.dalUclari).toEqual([b6])
  })

  it('Bitti 3: daha düşük n\'li birleştirilmemiş bir dal çakışmadır (dalın bütün kayıtları)', async () => {
    const adlar = await zincir(8)
    const b4 = await yaz(4, [adlar[2]], '44444444') // r3'ün üzerine açılmış dal
    const b5 = await yaz(5, [b4], '55555555')
    const c = await bul()
    expect(c.bagli[0]).toBe(adlar[7]) // esas r8
    expect(c.cakisanlar).toEqual([b5, b4])
    expect(c.dalUclari).toEqual([b5])
  })

  it('birleştirme kaydı iki dalı bağlar: birleştirilmiş dal artık çakışma değildir', async () => {
    const adlar = await zincir(5)
    const a6 = await yaz(6, [adlar[4]])
    const b6 = await yaz(6, [adlar[4]])
    const birlesik = await yaz(7, [a6, b6])
    const c = await bul()
    expect(c.bagli[0]).toBe(birlesik)
    expect(c.cakisanlar).toEqual([])
  })

  it('birleştirmeden sonra açılan yeni dal yine çakışmadır', async () => {
    const adlar = await zincir(3)
    const a4 = await yaz(4, [adlar[2]])
    const b4 = await yaz(4, [adlar[2]])
    const m5 = await yaz(5, [a4, b4])
    const a6 = await yaz(6, [m5], '66666666')
    const b6 = await yaz(6, [m5], 'ffffffff')
    const a7 = await yaz(7, [a6])
    const c = await bul()
    expect(c.bagli.slice(0, 3)).toEqual([a7, a6, m5])
    expect(c.cakisanlar).toEqual([b6])
  })

  it('bozuk dosya kayıt sayılmaz, çakışma da sayılmaz', async () => {
    const adlar = await zincir(4)
    writeFileSync(join(klasor, 'genel_r3_cccccccc.dat'), '{"sema":1,"bolum":"gen') // yarım
    const c = await bul()
    expect(c.cakisanlar).toEqual([])
    expect(c.bagli).toEqual([...adlar].reverse())
  })

  it('en eski kayıt silinmişse (temizlik) zincir kopuğu bildirilir; çakışma yok', async () => {
    const adlar = await zincir(5)
    rmSync(join(klasor, adlar[0]))
    const c = await bul()
    expect(c.cakisanlar).toEqual([])
    expect(c.kopukDayanaklar).toEqual([adlar[0]])
  })

  it('zincirin ortasında görünmeyen kayıt varsa kopuk bildirilir; altında kalan kayıtlar bağlı sayılamaz, çakışmadır', async () => {
    const adlar = await zincir(5)
    rmSync(join(klasor, adlar[2])) // r3 görünmüyor
    const c = await bul()
    expect(c.kopukDayanaklar).toEqual([adlar[2]])
    expect(c.bagli).toEqual([adlar[4], adlar[3]])
    expect(c.cakisanlar).toEqual([adlar[1], adlar[0]])
  })

  it('boş bölümde çakışma yok', async () => {
    expect(await bul()).toEqual({ bagli: [], cakisanlar: [], dalUclari: [], kopukDayanaklar: [], yedekler: [] })
  })
})
