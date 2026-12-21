import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-18a: Numara hesaplandıktan sonra aynı numaralı klasör oluşmuş olabilir (başka bir yazar, ya da numarası
// kaynaklarda görünmeyen bir klasör). Bunu taklit etmek için numara işlevinin İLK çağrısı, var olan bir klasörün
// numarasını döndürecek biçimde sarılır; sonraki çağrılar gerçek işleve gider.
const sahte = vi.hoisted(() => ({ ilkNo: null as number | null }))
vi.mock('../../../ortak/veri/src/projeNumarasi', async (gercek) => {
  const m = await gercek<typeof import('../../../ortak/veri/src/projeNumarasi')>()
  return {
    ...m,
    siradakiProjeNumarasi: async (kok: string) => {
      const no = sahte.ilkNo
      sahte.ilkNo = null
      if (no !== null) return { durum: 'bulundu' as const, no, enBuyukler: { projeler: 0, cop_kutusu: 0, ozetler: 0, son_proje_no: 0 } }
      return m.siradakiProjeNumarasi(kok)
    }
  }
})

const { klasorYapisiniKur, yeniProjeOlustur } = await import('../../../ortak/veri/src/index')

describe('proje numarası kuralı: var olan klasör (F1-18a)', () => {
  let kok: string

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-numara-var-'))
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    sahte.ilkNo = null
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: aynı numaralı klasör önceden varsa o klasöre hiçbir şey yazılmıyor; bir sonraki numara alınıyor', async () => {
    const var1 = join(kok, 'projeler', 'P-0002')
    mkdirSync(var1)
    writeFileSync(join(var1, 'not.txt'), 'dokunma')
    const mtime = statSync(var1).mtimeMs
    sahte.ilkNo = 2
    const s = await yeniProjeOlustur(kok)
    expect(s).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0003' })
    expect(readdirSync(var1)).toEqual(['not.txt'])
    expect(readFileSync(join(var1, 'not.txt'), 'utf8')).toBe('dokunma')
    expect(statSync(var1).mtimeMs).toBe(mtime)
    expect(readdirSync(join(kok, 'projeler')).sort()).toEqual(['P-0002', 'P-0003'])
  })

  it('Var olan klasör boş olsa da kullanılmıyor', async () => {
    mkdirSync(join(kok, 'projeler', 'P-0001'))
    sahte.ilkNo = 1
    const s = await yeniProjeOlustur(kok)
    expect(s).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0002' })
    expect(readdirSync(join(kok, 'projeler', 'P-0001'))).toEqual([])
  })
})
