import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { surumJsonYaz } from '../araclar/surumJson.mjs'
import paket from '../package.json'

describe('surum.json', () => {
  it('derlenen klasöre paket ayarlarındaki sürümü yazar', () => {
    const klasor = mkdtempSync(join(tmpdir(), 'faz0-surum-'))
    try {
      surumJsonYaz(klasor, paket)
      const icerik = JSON.parse(readFileSync(join(klasor, 'surum.json'), 'utf8'))
      expect(icerik).toEqual({ surum: paket.version })
    } finally {
      rmSync(klasor, { recursive: true, force: true })
    }
  })
})
