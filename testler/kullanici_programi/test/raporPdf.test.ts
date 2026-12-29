import { execFile } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { durumRaporu, type DurumRaporuCiktisi } from '@arge/raporlar'
import { VARSAYILAN_MILESTONE_TANIMI } from '@arge/veri'
import { durumKaynaklari, RAPOR_KAYNAKLARI } from '../../../kullanici_programi/src/main/raporKaynaklari'
import { uydurProje } from '../../raporlar/test/yardimci/uydurProje'

// F4-13: Durum Raporu gerçek Electron'la basılır (programın kendi pdfYap işlevi). Sayfa bölünmesi Chrome'da değil yalnızca Electron'da
// bozulabiliyordu; bu yüzden sayfa sayısına burada bakılır. Electron kurulu değilse atlanır (Actions'ta atlanmaz). Veriler uydurmadır.
const electronKlasoru = resolve('node_modules/electron')
const kurulu = existsSync(join(electronKlasoru, 'path.txt'))
const kok = resolve('../..')

describe.skipIf(!kurulu && process.env.CI === undefined)("Durum Raporu'nun PDF'i (F4-13)", { timeout: 120_000 }, () => {
  let tmp: string
  beforeAll(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-pdf-test-'))
    await build({
      stdin: {
        contents: `import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { pdfYap } from './raporPdf'
void app.whenReady().then(async () => {
  for (const ad of process.argv.at(-1).split(',')) writeFileSync(ad + '.pdf', await pdfYap(JSON.parse(readFileSync(ad + '.json', 'utf8'))))
  app.exit(0)
}).catch((e) => { console.error(e); app.exit(1) })
app.on('window-all-closed', () => undefined)`,
        resolveDir: resolve('../../kullanici_programi/src/main'),
        loader: 'ts'
      },
      bundle: true,
      platform: 'node',
      external: ['electron'],
      outfile: join(tmp, 'main.js')
    })
    writeFileSync(join(tmp, 'package.json'), JSON.stringify({ name: 'pdf', main: 'main.js' }))
  })
  afterAll(() => rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }))

  it('Bitti: PDF oluşuyor, sayfa sayısı doğru, yazı tipi gömülü', async () => {
    const kaynaklar = await durumKaynaklari(async (ad) => readFileSync(join(kok, RAPOR_KAYNAKLARI[ad], ad)))
    const rapor = (sayi: number, icerik: 'ozet-ve-projeler' | 'yalnizca-ozet'): DurumRaporuCiktisi =>
      durumRaporu({ projeler: Array.from({ length: sayi }, (_, i) => uydurProje({ ad: `Uydurma ${i + 1}`, durum: 'Devam ediyor', oncelik: 3 })), tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: new Date(2026, 11, 29, 10), kapsam: 'butun', icerik }, kaynaklar)
    const raporlar = { tek: rapor(1, 'ozet-ve-projeler'), on: rapor(10, 'ozet-ve-projeler'), ozet: rapor(45, 'yalnizca-ozet'), hepsi: rapor(45, 'ozet-ve-projeler') }
    for (const [ad, r] of Object.entries(raporlar)) writeFileSync(join(tmp, `${ad}.json`), JSON.stringify(r))
    const electron = createRequire(join(kok, 'testler/kullanici_programi/package.json'))('electron') as string
    const arg = [tmp, '--no-sandbox', Object.keys(raporlar).map((ad) => join(tmp, ad)).join(',')]
    const { ELECTRON_RUN_AS_NODE: _, ...env } = process.env
    if (process.platform === 'linux' && env.DISPLAY === undefined) await promisify(execFile)('xvfb-run', ['-a', electron, ...arg], { env })
    else await promisify(execFile)(electron, arg, { env })
    const pdf = (ad: string): string => readFileSync(join(tmp, `${ad}.pdf`), 'latin1')
    const sayfa = (ad: string): number => [...pdf(ad).matchAll(/\/Type\s*\/Page\b/g)].length
    expect(pdf('tek').startsWith('%PDF-')).toBe(true)
    expect([sayfa('tek'), sayfa('on'), sayfa('ozet'), sayfa('hepsi')]).toEqual([1, 11, 3, 48]) // 45 projenin genel özeti 3 sayfadır
    expect(pdf('tek')).toMatch(/\/BaseFont\s*\/[A-Z]{6}\+IBMPlexSans/)
    expect(pdf('tek')).toMatch(/\/FontFile\d?\b/)
  })
})
