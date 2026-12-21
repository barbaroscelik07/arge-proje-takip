import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const KAYNAK = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'ortak', 'arayuz', 'src')

describe('Logo (F2-06)', () => {
  it('kaynakta verilen logo dosyası paketin içinde var (G5)', () => {
    const adres = readFileSync(join(KAYNAK, 'Logo.tsx'), 'utf8').match(/new URL\('([^']+)', import\.meta\.url\)/)?.[1]
    expect(adres).toBe('../logo/arge_logo.svg')
    expect(existsSync(join(KAYNAK, adres!))).toBe(true)
  })
})
