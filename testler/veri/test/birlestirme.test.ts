import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  farkliAlanlar,
  kayitYaz,
  otomatikBirlestir,
  ucYonluBirlestir,
  VERI_SEMA_SURUMU,
  type Kayit
} from '../../../ortak/veri/src/index'

const TEMEL = { ad: 'Proje A', durum: 'Başlamadı', oncelik: 'Orta', sorumlu: { ad: 'X', birim: 'Ar-Ge' }, etiketler: ['a'] }

describe('üç yönlü birleştirme (F1-08; dosya işlemi yok)', () => {
  it('iki taraf farklı alanları değiştirdiyse ikisi de alınır', () => {
    const esas = { ...TEMEL, durum: 'Devam ediyor' }
    const dal = { ...TEMEL, oncelik: 'Yüksek' }
    expect(ucYonluBirlestir(TEMEL, esas, dal)).toEqual({ birlesik: { ...TEMEL, durum: 'Devam ediyor', oncelik: 'Yüksek' }, cakismalar: [] })
  })

  it('iç içe nesnede farklı alt alanlar birleşir', () => {
    const esas = { ...TEMEL, sorumlu: { ad: 'Y', birim: 'Ar-Ge' } }
    const dal = { ...TEMEL, sorumlu: { ad: 'X', birim: 'Kalite' } }
    expect(ucYonluBirlestir(TEMEL, esas, dal).birlesik).toEqual({ ...TEMEL, sorumlu: { ad: 'Y', birim: 'Kalite' } })
  })

  it('eklenen ve silinen alanlar birleşir; iki tarafın aynı değişikliği çakışma değildir', () => {
    const { oncelik: _o, ...esas } = { ...TEMEL, durum: 'Devam ediyor', not: 'yeni' } // oncelik silindi, not eklendi
    const dal = { ...TEMEL, durum: 'Devam ediyor', bitis: '2027-01-01' }
    const s = ucYonluBirlestir(TEMEL, esas, dal)
    expect(s.cakismalar).toEqual([])
    expect(s.birlesik).toEqual({ ad: 'Proje A', durum: 'Devam ediyor', sorumlu: TEMEL.sorumlu, etiketler: ['a'], not: 'yeni', bitis: '2027-01-01' })
  })

  it('dizi (tablo) tek alan sayılır; iki taraf aynı alanı farklı değiştirdiyse çakışma bildirilir', () => {
    const s = ucYonluBirlestir(TEMEL, { ...TEMEL, etiketler: ['a', 'b'], durum: 'Bitti' }, { ...TEMEL, etiketler: ['a', 'c'] })
    expect(s.cakismalar).toEqual([{ alan: 'etiketler', yol: ['etiketler'], ortakDeger: ['a'], esasDeger: ['a', 'b'], dalDeger: ['a', 'c'] }])
  })

  it('bir taraf alanı silip diğeri değiştirdiyse çakışmadır', () => {
    const { durum: _d, ...esas } = TEMEL
    const s = ucYonluBirlestir(TEMEL, esas, { ...TEMEL, durum: 'Bitti' })
    expect(s.cakismalar).toEqual([{ alan: 'durum', yol: ['durum'], ortakDeger: 'Başlamadı', esasDeger: undefined, dalDeger: 'Bitti' }])
  })

  it('farklı alanlar listesi iç içe yolları verir', () => {
    expect(farkliAlanlar(TEMEL, { ...TEMEL, oncelik: 'Yüksek', sorumlu: { ad: 'X', birim: 'Kalite' } })).toEqual(['oncelik', 'sorumlu.birim'])
  })
})

describe('otomatik birleştirme (F1-08; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown): Kayit => ({
    sema: VERI_SEMA_SURUMU,
    bolum: 'genel',
    n,
    dayanak,
    tarih: '2026-12-15T10:40:00.000Z',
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

  it('Bitti: A\'nın ve B\'nin farklı alan değişiklikleri birleşik kayıtta birlikte var; çakışma kalmıyor', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const r2 = await yaz(2, [r1], TEMEL)
    const a3 = await yaz(3, [r2], { ...TEMEL, durum: 'Devam ediyor' }) // A
    const a4 = await yaz(4, [a3], { ...TEMEL, durum: 'Devam ediyor', sorumlu: { ad: 'Y', birim: 'Ar-Ge' } }) // A
    const b3 = await yaz(3, [r2], { ...TEMEL, oncelik: 'Yüksek', etiketler: ['a', 'acil'] }) // B, A'yı görmeden

    let s = await oku()
    let c = cakismalariBul(s)
    expect(c.bagli[0]).toBe(a4)
    expect(c.dalUclari).toEqual([b3])

    const sonuc = await otomatikBirlestir(klasor, s, a4, b3, { tarih: new Date('2026-12-15T10:45:00.000Z') })
    expect(sonuc.durum).toBe('birleştirildi')
    if (sonuc.durum !== 'birleştirildi') return
    expect(sonuc.kayit).toEqual({
      sema: VERI_SEMA_SURUMU,
      bolum: 'genel',
      n: 5,
      dayanak: [a4, b3],
      tarih: '2026-12-15T10:45:00.000Z',
      veri: { ...TEMEL, durum: 'Devam ediyor', sorumlu: { ad: 'Y', birim: 'Ar-Ge' }, oncelik: 'Yüksek', etiketler: ['a', 'acil'] },
      degisenAlanlar: ['etiketler', 'oncelik']
    })

    s = await oku()
    expect(s.esas?.ad).toBe(sonuc.ad)
    expect(s.esas?.kayit.veri).toEqual(sonuc.kayit.veri)
    c = cakismalariBul(s)
    expect(c.cakisanlar).toEqual([])
  })

  it('aynı n\'li iki kayıt (iki r3) birleşince r4 yazılır; çakışma kalmaz', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const r2 = await yaz(2, [r1], TEMEL)
    await yaz(3, [r2], { ...TEMEL, durum: 'Devam ediyor' })
    await yaz(3, [r2], { ...TEMEL, oncelik: 'Düşük' })
    let s = await oku()
    const c = cakismalariBul(s)
    const sonuc = await otomatikBirlestir(klasor, s, c.bagli[0], c.dalUclari[0])
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', kayit: { n: 4, veri: { ...TEMEL, durum: 'Devam ediyor', oncelik: 'Düşük' } } })
    s = await oku()
    expect(cakismalariBul(s).cakisanlar).toEqual([])
  })

  it('aynı alan iki tarafta farklı değiştiyse kayıt yazılmaz; "soru gerekiyor" ve alanlar döner', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const a2 = await yaz(2, [r1], { ...TEMEL, durum: 'Devam ediyor', oncelik: 'Yüksek' })
    const b2 = await yaz(2, [r1], { ...TEMEL, durum: 'Beklemede' })
    const s = await oku()
    const once = readdirSync(klasor).sort()
    expect(await otomatikBirlestir(klasor, s, a2, b2)).toEqual({
      durum: 'soru gerekiyor',
      cakismalar: [{ alan: 'durum', yol: ['durum'], ortakDeger: 'Başlamadı', esasDeger: 'Devam ediyor', dalDeger: 'Beklemede' }]
    })
    expect(readdirSync(klasor).sort()).toEqual(once)
  })

  it('ortak dayanak yoksa (zincir kopuk) iki tarafta farklı olan alanlar soru olur; ortak değer bilinmiyor diye işaretlenir (F1-09a)', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const r2 = await yaz(2, [r1], TEMEL)
    const a3 = await yaz(3, [r2], { ...TEMEL, durum: 'Devam ediyor' })
    const b3 = await yaz(3, [r2], { ...TEMEL, oncelik: 'Yüksek' })
    rmSync(join(klasor, r2))
    rmSync(join(klasor, r1))
    const s = await oku()
    const once = readdirSync(klasor).sort()
    expect(await otomatikBirlestir(klasor, s, a3, b3)).toEqual({
      durum: 'soru gerekiyor',
      cakismalar: [
        { alan: 'durum', yol: ['durum'], ortakDeger: undefined, esasDeger: 'Devam ediyor', dalDeger: 'Başlamadı', ortakBilinmiyor: true },
        { alan: 'oncelik', yol: ['oncelik'], ortakDeger: undefined, esasDeger: 'Orta', dalDeger: 'Yüksek', ortakBilinmiyor: true }
      ]
    })
    expect(readdirSync(klasor).sort()).toEqual(once)
  })

  it('birleştirme var olan hiçbir dosyayı değiştirmez; yalnızca yeni dosya ekler', async () => {
    const r1 = await yaz(1, [], TEMEL)
    const a2 = await yaz(2, [r1], { ...TEMEL, durum: 'Devam ediyor' })
    const b2 = await yaz(2, [r1], { ...TEMEL, oncelik: 'Yüksek' })
    const once = readdirSync(klasor).sort()
    const sonuc = await otomatikBirlestir(klasor, await oku(), a2, b2)
    expect(sonuc.durum).toBe('birleştirildi')
    const sonra = readdirSync(klasor).sort()
    expect(sonra.filter((a) => !once.includes(a))).toHaveLength(1)
    expect(once.every((a) => sonra.includes(a))).toBe(true)
  })
})
