import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { eszamanliYazma, type EszamanliYazmaSonucu, type Sayac } from '../src/main/eszamanliYazma'
import { eszamanliYazmaTesti } from '../src/main/eszamanliYazmaTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import { TestEkrani } from '../src/renderer/src/Uygulama'

const calistir = promisify(execFile)

describe('eşzamanlı yazma (yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  const sayacOku = (): Sayac => JSON.parse(readFileSync(join(testKlasoru, 'eszamanli', 'sayac.json'), 'utf8'))

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('tek işlem: sayaç kilit ve revizyonla artar; toplam artışa eşit', async () => {
    const s = await eszamanliYazma(testKlasoru, 500)
    expect(s.hata).toBeUndefined()
    expect(s.catisma).toBe(0)
    expect(s.artis).toBeGreaterThan(0)
    expect(s.toplam).toBe(s.artis)
    expect(sayacOku()).toEqual({ revizyon: s.artis, toplam: s.artis })
  })

  it('iki ayrı işlem aynı anda çalışınca toplam, iki işlemin artışlarının toplamına eşit', async () => {
    // Yardımcı betik tek bir dosyada paketlenir ve iki ayrı Node.js işlemi olarak başlatılır.
    const betik = join(secilen, 'eszamanliIslem.cjs')
    await build({
      entryPoints: [join(__dirname, 'yardimci', 'eszamanliIslem.ts')],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile: betik,
      logLevel: 'silent'
    })
    const islem = async (): Promise<EszamanliYazmaSonucu> =>
      JSON.parse((await calistir(process.execPath, [betik, testKlasoru, '3000'])).stdout) as EszamanliYazmaSonucu
    const [a, b] = await Promise.all([islem(), islem()])

    expect(a.hata).toBeUndefined()
    expect(b.hata).toBeUndefined()
    expect(a.catisma + b.catisma).toBe(0)
    expect(a.artis).toBeGreaterThan(0)
    expect(b.artis).toBeGreaterThan(0)
    const sayac = sayacOku()
    expect(sayac.toplam).toBe(a.artis + b.artis)
    expect(sayac.revizyon).toBe(a.artis + b.artis)
  }, 30_000)

  it('sonuç listede bu bilgisayarın artışı ve dosyadaki toplamla görünür', async () => {
    const sonuc = await eszamanliYazmaTesti(testKlasoru, 300)
    expect(sonuc.gecti).toBe(true)
    expect(sonucMetni([sonuc])).toMatch(/^Eşzamanlı yazma \| Geçti \| \d+ ms \| bu bilgisayar: (\d+) artış, dosyadaki toplam: \1$/)
  })

  it('klasör seçilmeden test kalır', async () => {
    const sonuc = await eszamanliYazmaTesti(null)
    expect(sonuc).toMatchObject({ gecti: false, hata: 'Önce ağ klasörü seçilmeli.' })
  })

  it('test ekranında "Eşzamanlı yazma" düğmesi var; çalışırken kapalı', () => {
    const kapali = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} eszamanliCalisiyor={true} />)
    expect(kapali).toMatch(/<button[^>]*id="faz0-eszamanli-yazma"[^>]*disabled=""[^>]*>Eşzamanlı yazma<\/button>/)
    const acik = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} eszamanliCalisiyor={false} />)
    expect(acik).toMatch(/<button[^>]*id="faz0-eszamanli-yazma"[^>]*>Eşzamanlı yazma<\/button>/)
    expect(acik).not.toContain('disabled')
  })
})
