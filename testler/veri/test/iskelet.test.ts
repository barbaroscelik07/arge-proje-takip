import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { VERI_UZANTISI } from '../../../ortak/veri/src/index'

const VERI_KAYNAGI = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ortak', 'veri', 'src')

// Klasördeki .ts dosyaları (alt klasörler dahil).
function kaynakDosyalari(klasor: string): string[] {
  return readdirSync(klasor, { withFileTypes: true }).flatMap((g) =>
    g.isDirectory() ? kaynakDosyalari(join(klasor, g.name)) : g.name.endsWith('.ts') ? [join(klasor, g.name)] : []
  )
}

describe('veri katmanı iskeleti (F1-01)', () => {
  it('veri dosyalarının uzantısı .dat (D1)', () => {
    expect(VERI_UZANTISI).toBe('.dat')
  })

  it('veri katmanı Electron\'a bağlı değildir: kaynakta electron içe aktarılmaz', () => {
    const dosyalar = kaynakDosyalari(VERI_KAYNAGI)
    expect(dosyalar.length).toBeGreaterThan(0)
    for (const dosya of dosyalar) {
      expect(readFileSync(dosya, 'utf8'), dosya).not.toMatch(/from\s+['"]electron['"]|require\(\s*['"]electron['"]\s*\)/)
    }
  })
})
