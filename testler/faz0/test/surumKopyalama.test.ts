import { createHash, randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { klasorlerAyni, yeniSurumuKopyala } from '../src/main/surumKopyalama'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'

// Klasördeki dosyaların göreli yolu ve içerik özeti (testin kendi karşılaştırması).
function icerikListesi(kok: string, klasor: string = kok): string[] {
  return readdirSync(klasor, { withFileTypes: true })
    .flatMap((g) =>
      g.isDirectory()
        ? icerikListesi(kok, join(klasor, g.name))
        : [`${relative(kok, join(klasor, g.name))}:${createHash('sha256').update(readFileSync(join(klasor, g.name))).digest('hex')}`]
    )
    .sort()
}

describe('yeni sürüm kopyalama (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  let kaynak: string
  let kurulumKoku: string

  // Ağdaki surum\ klasörüne açılmış sahte bir sürüm: surum.json, exe yerine rastgele baytlar, alt klasör.
  const agaSurumKoy = (surum: string): void => {
    mkdirSync(join(kaynak, 'resources'), { recursive: true })
    writeFileSync(join(kaynak, 'surum.json'), JSON.stringify({ surum }, null, 2) + '\n')
    writeFileSync(join(kaynak, 'ARGE Faz 0 Test.exe'), randomBytes(256 * 1024))
    writeFileSync(join(kaynak, 'resources', 'app.asar'), randomBytes(64 * 1024))
  }

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    kaynak = join(testKlasoru, 'surum')
    kurulumKoku = join(mkdtempSync(join(tmpdir(), 'faz0-kurulum-')), 'ARGE_Takip')
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
    rmSync(join(kurulumKoku, '..'), { recursive: true, force: true })
  })

  it('yeni sürüm varsa v<sürüm> klasörüne kopyalanır; kopya kaynakla aynı dosyaları içerir', async () => {
    agaSurumKoy('0.0.2')
    const sonuc = await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    expect(sonuc).toMatchObject({ ad: 'Yeni sürüm kopyalama', gecti: true, bilgi: 'v0.0.2: 3 dosya kopyalandı, kaynakla aynı' })

    const hedef = join(kurulumKoku, 'v0.0.2')
    expect(icerikListesi(hedef)).toEqual(icerikListesi(kaynak))
    expect(readdirSync(kurulumKoku)).toEqual(['v0.0.2']) // geçici klasör kalmadı
  })

  it('sürüm klasörü zaten varsa yeniden kopyalanmaz; aynı olduğu doğrulanır', async () => {
    agaSurumKoy('0.0.2')
    await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    const sonuc = await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    expect(sonuc).toMatchObject({ gecti: true, bilgi: 'v0.0.2: zaten vardı, kaynakla aynı' })
  })

  it('var olan sürüm klasörü kaynaktan farklıysa kalır', async () => {
    agaSurumKoy('0.0.2')
    await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    writeFileSync(join(kurulumKoku, 'v0.0.2', 'resources', 'app.asar'), 'bozuk')
    const sonuc = await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    expect(sonuc).toMatchObject({ gecti: false, bilgi: 'v0.0.2 klasörü kaynakla aynı değil' })
    expect(sonuc.hata).toContain('app.asar')
  })

  it('yeni sürüm yoksa (aynı ya da eski) kopyalanmaz', async () => {
    agaSurumKoy('0.0.1')
    expect(await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)).toMatchObject({
      gecti: true,
      bilgi: 'yeni sürüm yok (çalışan: 0.0.1, ağdaki: 0.0.1); kopyalanmadı'
    })
    expect(existsSync(kurulumKoku)).toBe(false)
  })

  it('ağda sürüm yoksa kalır', async () => {
    expect(await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)).toMatchObject({ gecti: false, bilgi: 'ağda sürüm yok' })
  })

  it('klasör karşılaştırması eksik, fazla ve farklı dosyayı bulur', async () => {
    agaSurumKoy('0.0.2')
    const kopya = join(kurulumKoku, 'kopya')
    await yeniSurumuKopyala(testKlasoru, '0.0.1', kurulumKoku)
    const { cpSync } = await import('node:fs')
    cpSync(join(kurulumKoku, 'v0.0.2'), kopya, { recursive: true })
    expect(await klasorlerAyni(kaynak, kopya)).toMatchObject({ ayni: true, dosyaSayisi: 3 })
    writeFileSync(join(kopya, 'fazla.txt'), 'x')
    expect((await klasorlerAyni(kaynak, kopya)).fark).toBe('Kopyada fazla dosya: fazla.txt')
    rmSync(join(kopya, 'fazla.txt'))
    rmSync(join(kopya, 'surum.json'))
    expect((await klasorlerAyni(kaynak, kopya)).fark).toBe('Kopyada eksik dosya: surum.json')
  })
})
