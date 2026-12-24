// F4-08, F4-09 testleri: raporu gerçek bir Chromium'a bastırır (Electron'un printToPDF'i de aynı işlevi kullanır) ve PDF'i
// sayfa sayfa okur. Tarayıcı bilgisayarda kurulu olmalıdır (GitHub'ın Windows makinesinde Chrome ve Edge vardır); yolu
// TARAYICI ortam değişkeniyle verilebilir.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { DurumRaporuCiktisi } from '../../../../ortak/raporlar/src/index.js'

const YOLLAR = [
  process.env['TARAYICI'],
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
]

export interface PdfYazisi { metin: string; x: number; y: number; boyut: number; yaziTipi: string } // y: sayfanın altından, pt
export interface PdfSayfasi { yazilar: PdfYazisi[]; metin: string }

export async function pdfYap(rapor: DurumRaporuCiktisi): Promise<{ pdf: Buffer; tasan: string[] }> {
  const yol = YOLLAR.find((y) => y !== undefined && existsSync(y))
  if (!yol) throw new Error('Chrome ya da Edge bulunamadı; TARAYICI ortam değişkeniyle yolunu verin.')
  const klasor = await mkdtemp(join(tmpdir(), 'arge-pdf-'))
  const surec = spawn(yol, ['--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${join(klasor, 'profil')}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  try {
    const html = join(klasor, 'rapor.html')
    await writeFile(html, rapor.html)
    const adres = await new Promise<string>((coz, hata) => {
      let cikti = ''
      surec.stderr.on('data', (d: Buffer) => {
        cikti += d.toString()
        const m = /DevTools listening on (ws:\/\/\S+)/.exec(cikti)
        if (m) coz(m[1]!)
      })
      surec.on('error', hata)
      surec.on('exit', () => hata(new Error(`Tarayıcı açılamadı: ${cikti.slice(-500)}`)))
    })
    const soket = new WebSocket(adres)
    await new Promise((coz, hata) => { soket.addEventListener('open', coz); soket.addEventListener('error', hata) })
    let no = 0
    const komut = <T>(method: string, params: object = {}, sessionId?: string) =>
      new Promise<T>((coz, hata) => {
        const id = ++no
        const dinle = (e: MessageEvent) => {
          const m = JSON.parse(String(e.data)) as { id?: number; result: T; error?: { message: string } }
          if (m.id !== id) return
          soket.removeEventListener('message', dinle)
          if (m.error) hata(new Error(m.error.message))
          else coz(m.result)
        }
        soket.addEventListener('message', dinle)
        soket.send(JSON.stringify({ id, method, params, sessionId }))
      })
    const { targetId } = await komut<{ targetId: string }>('Target.createTarget', { url: 'about:blank' })
    const { sessionId } = await komut<{ sessionId: string }>('Target.attachToTarget', { targetId, flatten: true })
    // Önce dinlenir, sonra açılır; yoksa yavaş makinede rapor yerine boş sayfa basılabilir.
    await komut('Page.enable', {}, sessionId)
    const yuklendi = new Promise<void>((coz) => {
      soket.addEventListener('message', (e: MessageEvent) => {
        if ((JSON.parse(String(e.data)) as { method?: string }).method === 'Page.loadEventFired') coz()
      })
    })
    await komut('Page.navigate', { url: pathToFileURL(html).href }, sessionId)
    await yuklendi
    // Belge ve gömülü yazı tipleri hazır olunca; proje sayfasında kesilen (taşan) içerik var mı?
    const { result } = await komut<{ result: { value: string[] } }>('Runtime.evaluate', {
      awaitPromise: true, returnByValue: true,
      expression: `(async()=>{await document.fonts.ready;
        return [...document.querySelectorAll('.proje')].filter(s=>s.querySelector('.ic').getBoundingClientRect().bottom>s.getBoundingClientRect().bottom+0.5).map(s=>s.querySelector('h1').textContent)})()`
    }, sessionId)
    const { data } = await komut<{ data: string }>('Page.printToPDF', { ...rapor.yazdirma }, sessionId)
    await komut('Browser.close').catch(() => undefined)
    soket.close()
    return { pdf: Buffer.from(data, 'base64'), tasan: result.value }
  } finally {
    if (surec.exitCode === null) {
      const bitti = new Promise((coz) => surec.once('exit', coz))
      surec.kill()
      await bitti
    }
    await rm(klasor, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

export async function pdfOku(pdf: Buffer): Promise<PdfSayfasi[]> {
  const belge = await getDocument({ data: new Uint8Array(pdf), verbosity: 0 }).promise
  const sayfalar: PdfSayfasi[] = []
  for (let i = 1; i <= belge.numPages; i++) {
    const { items, styles } = await (await belge.getPage(i)).getTextContent()
    const yazilar = items.flatMap((x) => ('str' in x && x.str.trim() !== '' ? [{ metin: x.str, x: x.transform[4] as number, y: x.transform[5] as number, boyut: x.height, yaziTipi: styles[x.fontName]?.fontFamily ?? '' }] : []))
    sayfalar.push({ yazilar, metin: items.map((x) => ('str' in x ? x.str + (x.hasEOL ? ' ' : '') : '')).join('').replace(/\s+/g, ' ') })
  }
  await belge.destroy()
  return sayfalar
}
