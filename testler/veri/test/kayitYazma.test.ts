import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { kayitAdiCoz, kayitIceriginiCoz, kayitYaz, VERI_SEMA_SURUMU, type Kayit } from '../../../ortak/veri/src/index'

const kayit = (n: number, veri: unknown = { ad: 'Örnek' }): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n,
  dayanak: n === 1 ? [] : [`genel_r${n - 1}_00000000.dat`],
  tarih: '2026-12-15T09:00:00.000Z',
  veri,
  degisenAlanlar: ['ad']
})

// Sırayla verilen ekleri döndüren üretici (çakışmayı bilerek oluşturmak için).
const sirali = (...ekler: string[]): (() => string) => {
  let i = 0
  return () => ekler[i++ % ekler.length]
}

describe('kayıt yazma (F1-04; yerel geçici klasör)', () => {
  let klasor: string
  // Klasördeki her dosyanın içeriği ve değişme zamanı; testin sonunda karşılaştırılır.
  let onceki: Map<string, { icerik: Buffer; mtimeMs: number }>
  const fotograf = (): Map<string, { icerik: Buffer; mtimeMs: number }> =>
    new Map(
      readdirSync(klasor, { withFileTypes: true })
        .filter((g) => g.isFile())
        .map((g) => [g.name, { icerik: readFileSync(join(klasor, g.name)), mtimeMs: statSync(join(klasor, g.name)).mtimeMs }])
    )
  const varOlanlarDegismedi = (): void => {
    const simdi = fotograf()
    for (const [ad, eski] of onceki) {
      expect(simdi.get(ad), ad).toEqual(eski)
    }
  }

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('kayıt yeni adla yazılır; ad biçime uyar, içerik geri çözülür', async () => {
    const ad = await kayitYaz(klasor, kayit(1))
    expect(kayitAdiCoz(ad)).toMatchObject({ bolum: 'genel', n: 1 })
    expect(readdirSync(klasor)).toEqual([ad])
    expect(kayitIceriginiCoz(ad, readFileSync(join(klasor, ad), 'utf8'))).toEqual(kayit(1))
  })

  it('Bitti: aynı adda dosya varsa üzerine yazılmaz, yeni bir rastgele ek seçilir', async () => {
    writeFileSync(join(klasor, 'genel_r2_aaaaaaaa.dat'), 'başkasının kaydı')
    onceki = fotograf()
    const ad = await kayitYaz(klasor, kayit(2), { ekUret: sirali('aaaaaaaa', 'bbbbbbbb') })
    expect(ad).toBe('genel_r2_bbbbbbbb.dat')
    varOlanlarDegismedi()
    expect(readdirSync(klasor).sort()).toEqual(['genel_r2_aaaaaaaa.dat', 'genel_r2_bbbbbbbb.dat'])
  })

  it('Bitti: birkaç ad üst üste doluysa boş ad bulunana kadar denenir; dolu dosyalar değişmez', async () => {
    for (const ek of ['11111111', '22222222', '33333333']) writeFileSync(join(klasor, `genel_r5_${ek}.dat`), `eski ${ek}`)
    onceki = fotograf()
    const ad = await kayitYaz(klasor, kayit(5), { ekUret: sirali('11111111', '22222222', '33333333', '44444444') })
    expect(ad).toBe('genel_r5_44444444.dat')
    varOlanlarDegismedi()
  })

  it('Bitti: bütün denemelerde ad doluysa hata verir; hiçbir dosya değişmez ve yeni dosya yazılmaz', async () => {
    writeFileSync(join(klasor, 'genel_r3_cccccccc.dat'), 'dolu')
    onceki = fotograf()
    await expect(kayitYaz(klasor, kayit(3), { ekUret: () => 'cccccccc' })).rejects.toThrow(
      'Kayıt yazılamadı: 10 denemede de aynı adda dosya vardı (genel, r3).'
    )
    varOlanlarDegismedi()
    expect(readdirSync(klasor)).toEqual(['genel_r3_cccccccc.dat'])
  })

  it('Bitti: aynı adda bir klasör varsa da ona dokunulmaz, yeni ek seçilir', async () => {
    mkdirSync(join(klasor, 'genel_r4_dddddddd.dat'))
    writeFileSync(join(klasor, 'genel_r4_dddddddd.dat', 'icindeki.txt'), 'x')
    const ad = await kayitYaz(klasor, kayit(4), { ekUret: sirali('dddddddd', 'eeeeeeee') })
    expect(ad).toBe('genel_r4_eeeeeeee.dat')
    expect(readFileSync(join(klasor, 'genel_r4_dddddddd.dat', 'icindeki.txt'), 'utf8')).toBe('x')
  })

  it('Bitti: aynı anda iki yazar aynı n ile ve aynı ekle başlasa da iki ayrı dosya olur; biri diğerini ezmez', async () => {
    const a = kayit(6, { yazan: 'A' })
    const b = kayit(6, { yazan: 'B' })
    const [adA, adB] = await Promise.all([
      kayitYaz(klasor, a, { ekUret: sirali('ffffffff', '0000000a') }),
      kayitYaz(klasor, b, { ekUret: sirali('ffffffff', '0000000b') })
    ])
    expect(adA).not.toBe(adB)
    expect(readdirSync(klasor).sort()).toEqual([adA, adB].sort())
    expect(kayitIceriginiCoz(adA, readFileSync(join(klasor, adA), 'utf8'))?.veri).toEqual({ yazan: 'A' })
    expect(kayitIceriginiCoz(adB, readFileSync(join(klasor, adB), 'utf8'))?.veri).toEqual({ yazan: 'B' })
  })

  it('Bitti: art arda 50 kayıt yazılırken önceki dosyaların hiçbiri değişmez', async () => {
    let oncekiler = fotograf()
    for (let n = 1; n <= 50; n++) {
      onceki = oncekiler
      await kayitYaz(klasor, kayit(n, { sira: n }))
      varOlanlarDegismedi()
      oncekiler = fotograf()
    }
    expect(readdirSync(klasor)).toHaveLength(50)
  })

  it('kayıt biçimi geçersizse hiçbir şey yazılmaz', async () => {
    await expect(kayitYaz(klasor, { ...kayit(2), dayanak: [] })).rejects.toThrow('Kayıt biçimi geçersiz')
    expect(readdirSync(klasor)).toEqual([])
  })

  it('klasör yoksa (EEXIST dışındaki hata) hata olduğu gibi verilir', async () => {
    await expect(kayitYaz(join(klasor, 'yok'), kayit(1))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(readdirSync(klasor)).toEqual([])
  })
})
