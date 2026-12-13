import { describe, expect, it, vi } from 'vitest'
import { pencereAyarlari } from '../src/main/pencereAyarlari'
import { yazimDenetiminiKapat } from '../src/main/yazimDenetimi'

describe('yazım denetimi kapalı (sözlük indirme bağlantısı olmasın)', () => {
  it('pencerede kapalı', () => {
    expect(pencereAyarlari('preload.js').webPreferences?.spellcheck).toBe(false)
  })

  it('oturumda dil listesi boşaltılır ve denetim kapatılır', () => {
    const oturum = { setSpellCheckerLanguages: vi.fn(), setSpellCheckerEnabled: vi.fn() }
    yazimDenetiminiKapat(oturum)
    expect(oturum.setSpellCheckerLanguages).toHaveBeenCalledWith([])
    expect(oturum.setSpellCheckerEnabled).toHaveBeenCalledWith(false)
  })
})
