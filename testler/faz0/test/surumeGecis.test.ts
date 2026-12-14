import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { yeniSurumuKopyala } from '../src/main/surumKopyalama'
import { acilistaYeniSurumeGec, enYeniSurumKlasoru, surumeGecisTesti } from '../src/main/surumeGecis'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

const EXE = 'ARGE Faz 0 Test.exe'

describe('sürüme geçiş (yerel klasörlerle)', () => {
  let secilen: string
  let testKlasoru: string
  let kurulumKoku: string

  // Kurulum kökünde v<sürüm> klasörü; exe=false ise program dosyası olmadan.
  const surumKlasoruKoy = (ad: string, exe = true): void => {
    mkdirSync(join(kurulumKoku, ad), { recursive: true })
    if (exe) writeFileSync(join(kurulumKoku, ad, EXE), 'program')
  }
  const islemler = () => ({ baslat: vi.fn(), kapat: vi.fn() })

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    kurulumKoku = join(mkdtempSync(join(tmpdir(), 'faz0-kurulum-')), 'ARGE_Takip')
  })

  afterEach(() => {
    vi.useRealTimers()
    rmSync(secilen, { recursive: true, force: true })
    rmSync(join(kurulumKoku, '..'), { recursive: true, force: true })
  })

  it('yol 1: yeni sürüm kopyalanınca program yeni sürümü başlatır ve kendisi kapanır', async () => {
    // F0-17: ağdaki yeni sürüm (0.0.2) kurulum köküne kopyalanır.
    mkdirSync(join(testKlasoru, 'surum'))
    writeFileSync(join(testKlasoru, 'surum', 'surum.json'), JSON.stringify({ surum: '0.0.2' }))
    writeFileSync(join(testKlasoru, 'surum', EXE), 'program')
    expect((await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)).gecti).toBe(true)

    vi.useFakeTimers()
    const i = islemler()
    const sonuc = await surumeGecisTesti(kurulumKoku, '0.0.1', EXE, i, 3000)
    expect(sonuc).toMatchObject({ ad: 'Sürüme geçiş', gecti: true, bilgi: 'v0.0.2 başlatılıyor; bu program 3 saniye içinde kapanacak' })
    expect(i.baslat).not.toHaveBeenCalled() // sonuç önce listede görünür
    vi.advanceTimersByTime(3000)
    expect(i.baslat).toHaveBeenCalledWith(join(kurulumKoku, 'v0.0.2', EXE), join(kurulumKoku, 'v0.0.2'))
    expect(i.kapat).toHaveBeenCalledTimes(1)
    expect(i.baslat.mock.invocationCallOrder[0]).toBeLessThan(i.kapat.mock.invocationCallOrder[0])
  })

  it('yol 2: eski sürüm sonradan açılırsa yeni sürümün klasörünü bulup onu başlatır', async () => {
    surumKlasoruKoy('v0.0.1')
    surumKlasoruKoy('v0.0.2')
    const i = islemler()
    expect(await acilistaYeniSurumeGec(kurulumKoku, '0.0.1', EXE, i)).toBe(true)
    expect(i.baslat).toHaveBeenCalledWith(join(kurulumKoku, 'v0.0.2', EXE), join(kurulumKoku, 'v0.0.2'))
    expect(i.kapat).toHaveBeenCalledTimes(1)
  })

  it('yeni sürüm açılınca kendinden yeni sürüm bulmaz; döngü olmaz', async () => {
    surumKlasoruKoy('v0.0.1')
    surumKlasoruKoy('v0.0.2')
    const i = islemler()
    expect(await acilistaYeniSurumeGec(kurulumKoku, '0.0.2', EXE, i)).toBe(false)
    expect(i.baslat).not.toHaveBeenCalled()
    expect(i.kapat).not.toHaveBeenCalled()
  })

  it('birden fazla yeni sürüm varsa en yenisi seçilir (sayı olarak)', async () => {
    surumKlasoruKoy('v0.0.2')
    surumKlasoruKoy('v0.0.10')
    surumKlasoruKoy('v0.0.9')
    expect((await enYeniSurumKlasoru(kurulumKoku, '0.0.1', EXE))?.surum).toBe('0.0.10')
  })

  it('yarım kopya, program dosyası olmayan klasör ve sürüm adı olmayan klasör atlanır', async () => {
    surumKlasoruKoy('v0.0.3.kopyalaniyor_abc123')
    surumKlasoruKoy('v0.0.4', false)
    surumKlasoruKoy('faz0_cikti')
    surumKlasoruKoy('v0.0.2')
    expect((await enYeniSurumKlasoru(kurulumKoku, '0.0.1', EXE))?.surum).toBe('0.0.2')
  })

  it('kurulum kökü yoksa ya da yeni sürüm yoksa geçilmez; test geçer', async () => {
    const i = islemler()
    expect(await acilistaYeniSurumeGec(kurulumKoku, '0.0.1', EXE, i)).toBe(false)
    expect(await surumeGecisTesti(kurulumKoku, '0.0.1', EXE, i)).toMatchObject({ gecti: true, bilgi: 'geçilecek yeni sürüm yok' })
    expect(i.baslat).not.toHaveBeenCalled()
  })
})
