import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import * as arayuz from '../../../ortak/arayuz'

const ARAYUZ_KAYNAGI = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ortak', 'arayuz', 'src')

// Klasördeki .ts ve .tsx dosyaları (alt klasörler dahil).
function kaynakDosyalari(klasor: string): string[] {
  return readdirSync(klasor, { withFileTypes: true }).flatMap((g) =>
    g.isDirectory() ? kaynakDosyalari(join(klasor, g.name)) : /\.tsx?$/.test(g.name) ? [join(klasor, g.name)] : []
  )
}

describe('arayüz paketi iskeleti (F2-01)', () => {
  it('paket, package.json üzerinden bileşenlerini dışa aktarır', () => {
    expect(arayuz.Imza).toBeTypeOf('function')
  })

  it('Electron\'a ve Node.js\'e bağlı değildir: arayüz tarafında çalışır (G10)', () => {
    const dosyalar = kaynakDosyalari(ARAYUZ_KAYNAGI)
    expect(dosyalar.length).toBeGreaterThan(0)
    for (const dosya of dosyalar) {
      expect(readFileSync(dosya, 'utf8'), dosya).not.toMatch(/['"](electron|node:[^'"]+)['"]/)
    }
  })
})
