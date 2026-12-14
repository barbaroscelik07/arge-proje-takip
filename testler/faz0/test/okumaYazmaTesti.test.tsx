import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { okumaYazmaTesti } from '../src/main/okumaYazmaTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { TestEkrani } from '../src/renderer/src/Uygulama'

describe('okuma/yazma testi (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('yazar, geri okur, karşılaştırır ve siler; test geçer', async () => {
    const sonuc = await okumaYazmaTesti(testKlasoru)
    expect(sonuc).toMatchObject({ ad: 'Okuma/yazma', gecti: true })
    expect(sonuc.hata).toBeUndefined()
    expect(sonuc.sureMs).toBeGreaterThanOrEqual(0)
    expect(readdirSync(testKlasoru)).toEqual([])
  })

  it('klasöre yazılamazsa kalır ve hata metnini verir', async () => {
    const sonuc = await okumaYazmaTesti(join(testKlasoru, 'olmayan_klasor'))
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })

  it('sonuç, test ekranındaki listede görünür', async () => {
    const sonuc = await okumaYazmaTesti(testKlasoru)
    const html = renderToStaticMarkup(<TestEkrani testKlasoru={testKlasoru} sonuclar={[sonuc]} />)
    const kutu = html.match(/<textarea id="faz0-sonuc-listesi"[^>]*>([\s\S]*?)<\/textarea>/)
    expect(kutu![1]).toMatch(/^Okuma\/yazma \| Geçti \| \d+ ms$/)
  })
})
