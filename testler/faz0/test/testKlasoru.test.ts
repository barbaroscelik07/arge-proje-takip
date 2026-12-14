import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TEST_KLASORU_ADI, testKlasorunuHazirla } from '../src/main/testKlasoru'

describe('faz0_test klasörü (yerel klasörle)', () => {
  let secilen: string

  beforeEach(() => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('seçilen klasörde faz0_test alt klasörünü açar', async () => {
    const yol = await testKlasorunuHazirla(secilen)
    expect(yol).toBe(join(secilen, TEST_KLASORU_ADI))
    expect(statSync(yol).isDirectory()).toBe(true)
  })

  it('alt klasör zaten varsa hata vermez', async () => {
    await testKlasorunuHazirla(secilen)
    await expect(testKlasorunuHazirla(secilen)).resolves.toBe(join(secilen, TEST_KLASORU_ADI))
  })

  it('seçilen yol klasör değilse hata verir', async () => {
    const dosya = join(secilen, 'dosya.txt')
    writeFileSync(dosya, 'x')
    await expect(testKlasorunuHazirla(dosya)).rejects.toThrow('klasör değil')
  })

  it('seçilen yol yoksa hata verir', async () => {
    await expect(testKlasorunuHazirla(join(secilen, 'yok'))).rejects.toThrow()
  })
})
