import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { surumJsonYaz } from '../araclar/surumJson.mjs'
import { surumKarsilastir, surumKontrolu } from '../src/main/surumKontrolu'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import paket from '../package.json'

describe('sürüm kontrolü (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  let surumKlasoru: string

  // Ağdaki surum\ klasörüne, F0-03'teki derleme aracının yazdığı biçimde surum.json konur.
  const agaSurumKoy = (surum: string): void => {
    surumJsonYaz(surumKlasoru, { version: surum })
  }

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    surumKlasoru = join(testKlasoru, 'surum')
    mkdirSync(surumKlasoru)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('eski: ağdaki sürüm çalışan sürümden eski', async () => {
    agaSurumKoy('0.0.0')
    const sonuc = await surumKontrolu(testKlasoru, '0.0.1')
    expect(sonuc).toMatchObject({ ad: 'Sürüm kontrolü', gecti: true, bilgi: 'çalışan: 0.0.1, ağdaki: 0.0.0, ağdaki sürüm eski' })
  })

  it('aynı: ağdaki sürüm çalışan sürümle aynı', async () => {
    agaSurumKoy(paket.version)
    const sonuc = await surumKontrolu(testKlasoru, paket.version)
    expect(sonuc).toMatchObject({ gecti: true, bilgi: `çalışan: ${paket.version}, ağdaki: ${paket.version}, sürüm aynı` })
    expect(sonucMetni([sonuc])).toMatch(/^Sürüm kontrolü \| Geçti \| \d+ ms \| çalışan: .*, sürüm aynı$/)
  })

  it('yeni: ağdaki sürüm çalışan sürümden yeni', async () => {
    agaSurumKoy('0.0.2')
    const sonuc = await surumKontrolu(testKlasoru, '0.0.1')
    expect(sonuc).toMatchObject({ gecti: true, bilgi: 'çalışan: 0.0.1, ağdaki: 0.0.2, yeni sürüm var' })
  })

  it('sürüm parçaları sayı olarak karşılaştırılır', () => {
    expect(surumKarsilastir('0.10.0', '0.9.9')).toBe('yeni')
    expect(surumKarsilastir('1.0.0', '0.99.99')).toBe('yeni')
    expect(surumKarsilastir('0.2.10', '0.2.9')).toBe('yeni')
    expect(surumKarsilastir('0.2.9', '0.2.10')).toBe('eski')
    expect(surumKarsilastir('2.3.4', '2.3.4')).toBe('aynı')
  })

  it('ağda sürüm yoksa kalır ve "ağda sürüm yok" yazar', async () => {
    rmSync(surumKlasoru, { recursive: true })
    expect(await surumKontrolu(testKlasoru, '0.0.1')).toMatchObject({
      gecti: false,
      bilgi: 'ağda sürüm yok',
      hata: 'faz0_test\\surum\\surum.json bulunamadı.'
    })
  })

  it('sürüm biçimi tanınmazsa kalır', async () => {
    writeFileSync(join(surumKlasoru, 'surum.json'), JSON.stringify({ surum: 'v1' }))
    expect(await surumKontrolu(testKlasoru, '0.0.1')).toMatchObject({ gecti: false, bilgi: 'okunamadı', hata: 'Sürüm biçimi tanınmadı: "v1"' })
  })
})
