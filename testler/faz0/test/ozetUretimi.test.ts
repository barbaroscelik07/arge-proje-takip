import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ozetUretimi, uydurmaOzet } from '../src/main/ozetUretimi'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

describe('100 özet üretimi (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string

  const ozetDosyalari = (): string[] => {
    const projeler = join(testKlasoru, 'projeler')
    return readdirSync(projeler)
      .sort()
      .filter((kod) => readdirSync(join(projeler, kod)).includes('ozet.json'))
      .map((kod) => join(projeler, kod, 'ozet.json'))
  }

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('100 proje klasörü ve 100 ozet.json oluşur', async () => {
    const sonuc = await ozetUretimi(testKlasoru)
    expect(sonuc).toMatchObject({ ad: '100 özet üretimi', gecti: true, bilgi: '100 klasör ve ozet.json yazıldı' })
    expect(sonuc.hata).toBeUndefined()

    const klasorler = readdirSync(join(testKlasoru, 'projeler')).sort()
    expect(klasorler).toHaveLength(100)
    expect(klasorler[0]).toBe('P-0001')
    expect(klasorler[99]).toBe('P-0100')

    const dosyalar = ozetDosyalari()
    expect(dosyalar).toHaveLength(100)
    expect(JSON.parse(readFileSync(dosyalar[41], 'utf8'))).toEqual(uydurmaOzet(42))
  })

  it('yeniden çalışınca dosyaların üstüne yazar; sayı 100 kalır', async () => {
    await ozetUretimi(testKlasoru)
    const sonuc = await ozetUretimi(testKlasoru)
    expect(sonuc.gecti).toBe(true)
    expect(ozetDosyalari()).toHaveLength(100)
  })

  it('uydurma özet alanları geçerli aralıkta', () => {
    for (let sira = 1; sira <= 100; sira++) {
      const ozet = uydurmaOzet(sira)
      expect(['Devam eden', 'Tamamlanan', 'Beklemede']).toContain(ozet.durum)
      expect(['Yüksek', 'Orta', 'Düşük']).toContain(ozet.oncelik)
      expect(ozet.ilerleme).toBeGreaterThanOrEqual(0)
      expect(ozet.ilerleme).toBeLessThanOrEqual(100)
      expect(ozet.pmIlerleme).toBeGreaterThanOrEqual(0)
      expect(ozet.pmIlerleme).toBeLessThanOrEqual(100)
    }
  })

  it('klasöre yazılamazsa kalır ve hata metnini verir', async () => {
    const dosya = join(testKlasoru, 'dosya')
    const { writeFileSync } = await import('node:fs')
    writeFileSync(dosya, 'x')
    const sonuc = await ozetUretimi(dosya)
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toBeTruthy()
    expect(sonuc.bilgi).toBe('0 klasör ve ozet.json yazıldı')
  })
})
