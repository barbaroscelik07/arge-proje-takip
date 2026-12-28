import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const KOK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const oku = (...yol: string[]) => readFileSync(join(KOK, ...yol))

describe('Program simgesi (F4-24)', () => {
  it('.ico 16–256 boyutlarının hepsini taşıyor', () => {
    const d = oku('ortak', 'arayuz', 'logo', 'arge_simge.ico')
    // ICO başlığı: 0, tür 1, resim sayısı; ardından her resim için 16 baytlık satır (256 yerine 0 yazılır).
    expect([d.readUInt16LE(0), d.readUInt16LE(2)]).toEqual([0, 1])
    const boylar = Array.from({ length: d.readUInt16LE(4) }, (_, i) => [d[6 + 16 * i] || 256, d[7 + 16 * i] || 256])
    expect(boylar).toEqual([16, 20, 24, 32, 40, 48, 64, 128, 256].map((b) => [b, b]))
  })

  it('dosyalar onaylı çizimin aynısı', () => {
    for (const ad of ['arge_simge.ico', 'arge_simge.svg', 'arge_simge_kucuk.svg', 'arge_simge_256.png']) {
      const metin = ad.endsWith('.svg') // Windows'ta satır sonları değişebilir
      const [a, b] = [oku('ortak', 'arayuz', 'logo', ad), oku('docs', 'tasarim', 'simge', ad)]
      expect(metin ? a.toString().replaceAll('\r\n', '\n') === b.toString().replaceAll('\r\n', '\n') : a.equals(b), ad).toBe(true)
    }
  })
})
