import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { kilitAl, kilitBirak } from '../src/main/kilit'
import { kilitTesti } from '../src/main/kilitTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

describe('kilit (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  let kilitYolu: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    kilitYolu = join(testKlasoru, 'bolum.lock')
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('1) kilit alınır ve kilit dosyası oluşur', async () => {
    const kilit = await kilitAl(kilitYolu)
    expect(kilit).not.toBeNull()
    expect(existsSync(kilitYolu)).toBe(true)
  })

  it('2) kilit alınmışken ikinci alma denemesi reddedilir', async () => {
    const ilk = await kilitAl(kilitYolu)
    expect(ilk).not.toBeNull()
    expect(await kilitAl(kilitYolu)).toBeNull()
  })

  it('3) bırakılınca kilit dosyası silinir ve yeniden alınabilir', async () => {
    const ilk = await kilitAl(kilitYolu)
    await kilitBirak(ilk!)
    expect(existsSync(kilitYolu)).toBe(false)
    const yeniden = await kilitAl(kilitYolu)
    expect(yeniden).not.toBeNull()
    expect(yeniden!.belirtec).not.toBe(ilk!.belirtec)
  })

  it('başkasının kilidi bırakılmaz', async () => {
    const ilk = await kilitAl(kilitYolu)
    await expect(kilitBirak({ yol: kilitYolu, belirtec: 'baskasi' })).rejects.toThrow('ait değil')
    expect(existsSync(kilitYolu)).toBe(true)
    await kilitBirak(ilk!)
  })

  it('programdaki kilit testi üç durumu da yapar, geçer ve dosya bırakmaz', async () => {
    const sonuc = await kilitTesti(testKlasoru)
    expect(sonuc).toMatchObject({ ad: 'Kilit', gecti: true })
    expect(sonuc.hata).toBeUndefined()
    expect(readdirSync(testKlasoru)).toEqual([])
  })

  it('klasöre yazılamazsa kilit testi kalır ve hata metnini verir', async () => {
    const sonuc = await kilitTesti(join(testKlasoru, 'olmayan_klasor'))
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })
})
