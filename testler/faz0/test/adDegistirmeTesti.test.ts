import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { adDegistirmeTesti } from '../src/main/adDegistirmeTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

describe('ad değiştirme testi (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('geçici dosyayı asıl adına çevirir, eski dosyanın üstüne yazar; test geçer ve dosya kalmaz', async () => {
    const sonuc = await adDegistirmeTesti(testKlasoru)
    expect(sonuc).toMatchObject({ ad: 'Ad değiştirme', gecti: true })
    expect(sonuc.hata).toBeUndefined()
    expect(sonuc.sureMs).toBeGreaterThanOrEqual(0)
    expect(readdirSync(testKlasoru)).toEqual([])
  })

  it('başka bir dosyaya dokunmaz', async () => {
    const { writeFileSync, readFileSync } = await import('node:fs')
    writeFileSync(join(testKlasoru, 'baska.json'), 'x')
    const sonuc = await adDegistirmeTesti(testKlasoru)
    expect(sonuc.gecti).toBe(true)
    expect(readdirSync(testKlasoru)).toEqual(['baska.json'])
    expect(readFileSync(join(testKlasoru, 'baska.json'), 'utf8')).toBe('x')
  })

  it('klasöre yazılamazsa kalır ve hata metnini verir', async () => {
    const sonuc = await adDegistirmeTesti(join(testKlasoru, 'olmayan_klasor'))
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })
})
