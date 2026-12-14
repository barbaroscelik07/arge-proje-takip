import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { girdiIcerigi, zipOku } from '../../faz0_milestone/src/zip'
import { ciktiAdi, milestoneTesti } from '../src/main/milestoneTesti'
import { UYDURMA_CIZIM, uydurmaMilestoneXlsx } from './yardimci/uydurmaXlsx'

const parca = (xlsx: Buffer, ad: string): string => {
  const girdi = zipOku(xlsx).girdiler.find((g) => g.ad === ad)
  if (!girdi) throw new Error(`${ad} yok`)
  return girdiIcerigi(girdi).toString('utf8')
}

describe('MILESTONE testi (uydurma xlsx ile)', () => {
  let klasor: string
  let kaynak: string
  let kurulumKoku: string
  const zaman = new Date(2026, 11, 14, 13, 45, 7) // yerel saat

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'faz0-milestone-'))
    kaynak = join(klasor, 'secilen', 'MILESTONE.xlsx')
    kurulumKoku = join(klasor, 'ARGE_Takip')
    mkdirSync(join(klasor, 'secilen'))
    writeFileSync(kaynak, uydurmaMilestoneXlsx())
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('çıktı dosyasını <kurulum kökü>\\faz0_cikti\\ klasörüne üretir; seçilen dosyaya dokunmaz', async () => {
    const onceki = readFileSync(kaynak)
    const sonuc = await milestoneTesti(kaynak, kurulumKoku, zaman)
    const hedef = join(kurulumKoku, 'faz0_cikti', 'MILESTONE_faz0_20261214_134507.xlsx')
    expect(sonuc).toMatchObject({ ad: 'MILESTONE testi', gecti: true, bilgi: `çıktı: ${hedef}; seçilen dosya değişmedi` })
    expect(readdirSync(join(kurulumKoku, 'faz0_cikti'))).toEqual(['MILESTONE_faz0_20261214_134507.xlsx'])
    expect(readFileSync(kaynak).equals(onceki)).toBe(true)
    expect(readdirSync(join(klasor, 'secilen'))).toEqual(['MILESTONE.xlsx'])
  })

  it('çıktıda B3 = "ÜRÜN ADI:" ve deneme değerleri var; çizim olduğu gibi kalıyor', async () => {
    await milestoneTesti(kaynak, kurulumKoku, zaman)
    const cikti = readFileSync(join(kurulumKoku, 'faz0_cikti', 'MILESTONE_faz0_20261214_134507.xlsx'))
    const sayfa = parca(cikti, 'xl/worksheets/sheet1.xml')
    expect(sayfa).toMatch(/<c r="B3"[^>]*t="inlineStr"[^>]*><is><t[^>]*>ÜRÜN ADI:<\/t><\/is><\/c>/)
    expect(sayfa).toContain('Faz 0 deneme 1')
    expect(sayfa).toContain('Faz 0 deneme 2')
    expect(parca(cikti, 'xl/drawings/drawing1.xml')).toBe(UYDURMA_CIZIM)
  })

  it('sayfa bulunamazsa kalır ve çıktı yazmaz', async () => {
    writeFileSync(kaynak, Buffer.from('xlsx değil'))
    const sonuc = await milestoneTesti(kaynak, kurulumKoku, zaman)
    expect(sonuc).toMatchObject({ gecti: false, bilgi: 'çıktı üretilemedi' })
    expect(readdirSync(join(kurulumKoku, 'faz0_cikti'))).toEqual([])
  })

  it('çıktı adı seçilen dosyanın adından ve zamandan oluşur', () => {
    expect(ciktiAdi(join('Belgeler', 'Proje MILESTONE.xlsx'), zaman)).toBe('Proje MILESTONE_faz0_20261214_134507.xlsx')
  })
})
