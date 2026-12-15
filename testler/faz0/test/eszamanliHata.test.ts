import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import type * as FsVaadi from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F0-45: Ağ klasöründeki hatalar Linux'ta oluşturulamadığı için yazma ve silme işlevleri sahtelenir;
// gerçek işlev çalışır, istenen dosyada EIO hatası eklenir.
const fsGercek = await vi.importActual<typeof FsVaadi>('node:fs/promises')
vi.mock('node:fs/promises', async (orijinal) => {
  const gercek = await orijinal<typeof FsVaadi>()
  return { ...gercek, writeFile: vi.fn(gercek.writeFile), unlink: vi.fn(gercek.unlink) }
})
const fs = await import('node:fs/promises')
const { eszamanliYazma } = await import('../src/main/eszamanliYazma')
const { eszamanliSonucSatiri } = await import('../src/main/eszamanliYazmaTesti')
const { testKlasorunuHazirla } = await import('../src/main/testKlasoru')

const eio = (islem: string): NodeJS.ErrnoException => Object.assign(new Error(`EIO: i/o error, ${islem}`), { code: 'EIO' })

describe('eşzamanlı yazma · hatalar (F0-45)', () => {
  let secilen: string
  let testKlasoru: string

  beforeEach(async () => {
    vi.mocked(fs.writeFile).mockImplementation(fsGercek.writeFile)
    vi.mocked(fs.unlink).mockImplementation(fsGercek.unlink)
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('yazma hata verir ama dosya yazılmış olursa: hata sayılır, artış yeniden denenir, çift kayıt sayılır', async () => {
    let kez = 0
    vi.mocked(fs.writeFile).mockImplementation(async (yol, veri, ayar) => {
      await fsGercek.writeFile(yol, veri, ayar)
      if (String(yol).endsWith('sayac_r2.dat') && kez++ === 0) throw eio('write')
    })
    const s = await eszamanliYazma(testKlasoru, 3, 'aaaaaaaaaaaa')
    expect(s).toMatchObject({ artis: 3, hataSayisi: 1, ilkHata: 'EIO: i/o error, write', kayip: 0, cift: 1, toplam: 4 })
    expect(s.hata).toBeUndefined()
    const klasor = join(testKlasoru, 'eszamanli_dat')
    expect(readdirSync(klasor)).toEqual(['sayac_r4.dat'])
    const sira = (JSON.parse(readFileSync(join(klasor, 'sayac_r4.dat'), 'utf8')) as { kayitlar: { sira: number }[] }).kayitlar.map((k) => k.sira)
    expect(sira).toEqual([1, 2, 2, 3])
    expect(eszamanliSonucSatiri(s, 10).gecti).toBe(false)
  })

  it('yazma hata verir ve dosya yazılmamışsa: hata sayılır, artış yeniden denenir, kayıp ve çift yok', async () => {
    let kez = 0
    vi.mocked(fs.writeFile).mockImplementation(async (yol, veri, ayar) => {
      if (String(yol).endsWith('sayac_r2.dat') && kez++ === 0) throw eio('write')
      await fsGercek.writeFile(yol, veri, ayar)
    })
    const s = await eszamanliYazma(testKlasoru, 3, 'bbbbbbbbbbbb')
    expect(s).toMatchObject({ artis: 3, hataSayisi: 1, kayip: 0, cift: 0, toplam: 3 })
    const satir = eszamanliSonucSatiri(s, 10)
    expect(satir.gecti).toBe(true) // aşılan hata sayılır, tek başına testi kaldırmaz
    expect(satir.bilgi).toMatch(/hata 1, .*ilk hata: EIO: i\/o error, write$/)
  })

  it('eski revizyon silinemezse hata sayılır; sonraki artışta silinir', async () => {
    let kez = 0
    vi.mocked(fs.unlink).mockImplementation(async (yol) => {
      if (String(yol).endsWith('sayac_r1.dat') && kez++ === 0) throw eio('unlink')
      await fsGercek.unlink(yol)
    })
    const s = await eszamanliYazma(testKlasoru, 3, 'cccccccccccc')
    expect(s).toMatchObject({ artis: 3, hataSayisi: 1, kayip: 0, cift: 0, toplam: 3 })
    expect(readdirSync(join(testKlasoru, 'eszamanli_dat'))).toEqual(['sayac_r3.dat'])
  })

  it('her yazma hata verirse 10 hatada test durur; kilit bırakılmıştır', async () => {
    vi.mocked(fs.writeFile).mockImplementation(async (yol, veri, ayar) => {
      if (String(yol).includes('sayac_r')) throw eio('write')
      await fsGercek.writeFile(yol, veri, ayar)
    })
    const s = await eszamanliYazma(testKlasoru, 3, 'dddddddddddd')
    expect(s).toMatchObject({ artis: 0, hataSayisi: 10, hata: '10 hata oldu; test durdu.' })
    expect(s.kayip).toBeUndefined()
    expect(readdirSync(join(testKlasoru, 'eszamanli_dat'))).toEqual([])
    const satir = eszamanliSonucSatiri(s, 10)
    expect(satir).toMatchObject({ gecti: false, hata: '10 hata oldu; test durdu.' })
    expect(satir.bilgi).toContain('kayıp okunamadı, çift okunamadı')
  })
})
