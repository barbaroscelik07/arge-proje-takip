import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, kayitYaz, semaDenetimi, semaDonustur, type Donusturucu, type Kayit } from '../../../ortak/veri/src/index'

// Uydurma şemalar: 1'de sorumlu bir metin; 2'de { ad } nesnesi; 3'te "oncelik" alanı eklenir.
const d1: Donusturucu = { kaynak: 1, donustur: (v) => ({ ...(v as object), sorumlu: { ad: (v as { sorumlu: string }).sorumlu } }) }
const d2: Donusturucu = { kaynak: 2, donustur: (v) => ({ ...(v as object), oncelik: 'Orta' }) }

describe('şema dönüşümü (F1-14; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown, sema = 1): Kayit => ({
    sema,
    bolum: 'genel',
    n,
    dayanak,
    tarih: '2026-06-15T12:00:00.000Z',
    veri,
    degisenAlanlar: []
  })
  const yaz = (n: number, dayanak: string[], veri: unknown, sema?: number): Promise<string> => kayitYaz(klasor, kayit(n, dayanak, veri, sema))
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')
  // Klasördeki her dosyanın içeriği (değişmediğini göstermek için).
  const fotograf = (): Record<string, string> => Object.fromEntries(readdirSync(klasor).map((a) => [a, readFileSync(join(klasor, a), 'utf8')]))

  async function eskiBolum(): Promise<{ r1: string; r2: string }> {
    const r1 = await yaz(1, [], { ad: 'Proje A', sorumlu: 'X' })
    const r2 = await yaz(2, [r1], { ad: 'Proje A', sorumlu: 'Y' })
    return { r1, r2 }
  }

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: uydurma eski şemalı kayıt dönüştürülmüş yeni bir kayıt olarak yazılıyor; eski dosyalar değişmiyor', async () => {
    const { r2 } = await eskiBolum()
    const once = fotograf()
    const sonuc = await semaDonustur(klasor, await oku(), [d1], { programSemasi: 2, tarih: new Date('2026-06-16T12:00:00.000Z') })
    expect(sonuc.durum).toBe('dönüştürüldü')
    if (sonuc.durum !== 'dönüştürüldü') return
    expect(sonuc.oncekiKayit).toBe(r2)
    expect(sonuc.kayit).toEqual({
      sema: 2,
      bolum: 'genel',
      n: 3,
      dayanak: [r2],
      tarih: '2026-06-16T12:00:00.000Z',
      veri: { ad: 'Proje A', sorumlu: { ad: 'Y' } },
      degisenAlanlar: ['sorumlu']
    })
    for (const [ad, icerik] of Object.entries(once)) expect(readFileSync(join(klasor, ad), 'utf8')).toBe(icerik)
    const s = await oku()
    expect(s.esas?.ad).toBe(sonuc.ad)
    expect(semaDenetimi(s, 2)).toBeNull()
    expect(semaDenetimi(s, 1)?.durum).toBe('güncelleme gerekiyor') // eski program artık yazamaz (F1-13)
  })

  it('birden çok adım sırayla uygulanır (1→2→3)', async () => {
    await eskiBolum()
    const sonuc = await semaDonustur(klasor, await oku(), [d2, d1], { programSemasi: 3 })
    expect(sonuc).toMatchObject({ durum: 'dönüştürüldü', kayit: { sema: 3, veri: { ad: 'Proje A', sorumlu: { ad: 'Y' }, oncelik: 'Orta' } } })
  })

  it('Bitti: dönüşüm hatası yaratılınca yeni kayıt yazılmıyor ve eski veri değişmiyor', async () => {
    const { r2 } = await eskiBolum()
    const once = fotograf()
    const hatali: Donusturucu = {
      kaynak: 1,
      donustur: () => {
        throw new Error('sorumlu alanı çözülemedi')
      }
    }
    expect(await semaDonustur(klasor, await oku(), [hatali], { programSemasi: 2 })).toEqual({
      durum: 'dönüşüm başarısız',
      kaynak: 1,
      hata: 'sorumlu alanı çözülemedi'
    })
    expect(fotograf()).toEqual(once)
    const s = await oku()
    expect(s.esas?.ad).toBe(r2)
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Proje A', sorumlu: 'Y' })
  })

  it('Bitti: ikinci adım başarısız olursa ilk adımın sonucu da yazılmaz', async () => {
    await eskiBolum()
    const once = fotograf()
    const hatali2: Donusturucu = {
      kaynak: 2,
      donustur: () => {
        throw new Error('2→3 hatası')
      }
    }
    expect(await semaDonustur(klasor, await oku(), [d1, hatali2], { programSemasi: 3 })).toMatchObject({ durum: 'dönüşüm başarısız', kaynak: 2 })
    expect(fotograf()).toEqual(once)
  })

  it('dönüştürücü sonuç döndürmezse ya da eski veriyi değiştirirse: yazılmaz / okunan veri etkilenmez', async () => {
    await eskiBolum()
    const once = fotograf()
    const bos: Donusturucu = { kaynak: 1, donustur: () => undefined }
    expect(await semaDonustur(klasor, await oku(), [bos], { programSemasi: 2 })).toEqual({
      durum: 'dönüşüm başarısız',
      kaynak: 1,
      hata: 'Dönüştürücü sonuç döndürmedi.'
    })
    expect(fotograf()).toEqual(once)

    const s = await oku()
    const bozan: Donusturucu = {
      kaynak: 1,
      donustur: (v) => {
        ;(v as { sorumlu: unknown }).sorumlu = 'değiştirildi'
        throw new Error('yarıda kaldı')
      }
    }
    await semaDonustur(klasor, s, [bozan], { programSemasi: 2 })
    expect(s.esas?.kayit.veri).toEqual({ ad: 'Proje A', sorumlu: 'Y' }) // kopya üzerinde çalışıldı
    expect(fotograf()).toEqual(once)
  })

  it('gereken dönüştürücü yoksa yazılmaz', async () => {
    await eskiBolum()
    const once = fotograf()
    expect(await semaDonustur(klasor, await oku(), [d1], { programSemasi: 3 })).toEqual({ durum: 'dönüştürücü yok', kaynak: 2 })
    expect(fotograf()).toEqual(once)
  })

  it('esas zaten program şemasındaysa ya da bölüm boşsa dönüşüm gerekmez', async () => {
    expect(await semaDonustur(klasor, await oku(), [d1], { programSemasi: 2 })).toEqual({ durum: 'gerek yok' })
    await eskiBolum()
    expect(await semaDonustur(klasor, await oku(), [d1])).toEqual({ durum: 'gerek yok' }) // program şeması 1
  })

  it('birleştirilmemiş dal varsa önce birleştirme gerekir; yazılmaz', async () => {
    const { r1 } = await eskiBolum()
    const b2 = await yaz(2, [r1], { ad: 'Proje A', sorumlu: 'Z' })
    const once = fotograf()
    const sonuc = await semaDonustur(klasor, await oku(), [d1], { programSemasi: 2 })
    expect(sonuc).toMatchObject({ durum: 'önce birleştirme gerekiyor' })
    expect(sonuc.durum === 'önce birleştirme gerekiyor' ? sonuc.dalUclari.length : 0).toBe(1)
    expect(fotograf()).toEqual(once)
    expect(b2).toBeTruthy()
  })

  it('bölüm programdan yeni şemalıysa güncelleme gerekiyor; yazılmaz', async () => {
    const { r2 } = await eskiBolum()
    await yaz(3, [r2], { ad: 'Proje A' }, 3)
    const once = fotograf()
    expect(await semaDonustur(klasor, await oku(), [d1], { programSemasi: 2 })).toMatchObject({ durum: 'güncelleme gerekiyor', bolumSemasi: 3 })
    expect(fotograf()).toEqual(once)
  })
})
