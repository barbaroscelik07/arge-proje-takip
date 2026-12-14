import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ozetOkuma } from '../src/main/ozetOkuma'
import { ozetUretimi } from '../src/main/ozetUretimi'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'

describe('100 özet okuma süresi (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('100 ozet.json okunur; süre ölçülür ve listede ms olarak görünür', async () => {
    await ozetUretimi(testKlasoru)
    const sonuc = await ozetOkuma(testKlasoru)
    expect(sonuc).toMatchObject({ ad: '100 özet okuma', gecti: true })
    expect(sonuc.hata).toBeUndefined()
    expect(sonuc.sureMs).toBeGreaterThan(0)
    const satir = sonucMetni([sonuc])
    expect(satir).toMatch(/^100 özet okuma \| Geçti \| (\d+) ms \| 100 ozet\.json okundu, toplam \1 ms$/)
  })

  it('özetler üretilmemişse kalır ve hata metnini verir', async () => {
    const sonuc = await ozetOkuma(testKlasoru)
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })

  it('özet sayısı 100 değilse kalır', async () => {
    await ozetUretimi(testKlasoru, 99)
    const sonuc = await ozetOkuma(testKlasoru)
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBe('100 özet bekleniyordu, 99 özet okundu.')
  })

  it('bozuk ozet.json varsa kalır', async () => {
    await ozetUretimi(testKlasoru)
    writeFileSync(join(testKlasoru, 'projeler', 'P-0050', 'ozet.json'), '{yarım')
    const sonuc = await ozetOkuma(testKlasoru)
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
  })
})
