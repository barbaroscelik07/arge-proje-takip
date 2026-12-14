import { mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KILIT_SURE_ASIMI_MS, kilitAl, kilitBirak } from '../src/main/kilit'
import { kilitSureAsimiTesti } from '../src/main/kilitSureAsimiTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

const eskiTarih = (): string => new Date(Date.now() - KILIT_SURE_ASIMI_MS - 60_000).toISOString()

describe('kilit süre aşımı (yerel klasörle)', () => {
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

  it('eski tarihli kilit dosyası süre aşımıyla alınabiliyor', async () => {
    writeFileSync(kilitYolu, JSON.stringify({ alinma: eskiTarih(), belirtec: 'takili' }))
    const kilit = await kilitAl(kilitYolu)
    expect(kilit).not.toBeNull()
    expect(JSON.parse(readFileSync(kilitYolu, 'utf8')).belirtec).toBe(kilit!.belirtec)
    await kilitBirak(kilit!)
    expect(readdirSync(testKlasoru)).toEqual([])
  })

  it('süresi geçmemiş kilit düşmez; ikinci deneme reddedilir', async () => {
    writeFileSync(kilitYolu, JSON.stringify({ alinma: new Date().toISOString(), belirtec: 'yeni' }))
    expect(await kilitAl(kilitYolu)).toBeNull()
    expect(JSON.parse(readFileSync(kilitYolu, 'utf8')).belirtec).toBe('yeni')
  })

  it('içeriği bozuk kilitte dosya zamanına bakılır; eskiyse alınabiliyor', async () => {
    writeFileSync(kilitYolu, '{yarım')
    const eski = (Date.now() - KILIT_SURE_ASIMI_MS - 60_000) / 1000
    utimesSync(kilitYolu, eski, eski)
    expect(await kilitAl(kilitYolu)).not.toBeNull()
  })

  it('içeriği bozuk ama yeni kilit düşmez', async () => {
    writeFileSync(kilitYolu, '{yarım')
    expect(await kilitAl(kilitYolu)).toBeNull()
  })

  it('programdaki süre aşımı testi geçer ve dosya bırakmaz', async () => {
    const sonuc = await kilitSureAsimiTesti(testKlasoru)
    expect(sonuc).toMatchObject({ ad: 'Kilit süre aşımı', gecti: true })
    expect(sonuc.hata).toBeUndefined()
    expect(readdirSync(testKlasoru)).toEqual([])
  })

  it('klasöre yazılamazsa süre aşımı testi kalır ve hata metnini verir', async () => {
    const sonuc = await kilitSureAsimiTesti(join(testKlasoru, 'olmayan_klasor'))
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })
})
