import { existsSync } from 'node:fs'
import { chromium, type Browser } from 'playwright-core'

// jsdom yerleşim ve kaydırma hesaplamaz; bunları ölçen testler gerçek bir Chromium açar. Tarayıcı indirilmez: Windows'ta
// hazır gelen Edge, ajan ortamında kurulu Chromium kullanılır.
const YERELDEKILER = [process.env.ARGE_TARAYICI, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome']
const yereldeki = YERELDEKILER.find((y): y is string => y !== undefined && existsSync(y))

// Tarayıcısı olmayan ajan ortamında bu testler atlanır; GitHub Actions'ta atlanmaz.
export const tarayiciVar = process.platform === 'win32' || process.env.CI !== undefined || yereldeki !== undefined

export async function tarayiciAc(): Promise<Browser> {
  const t = performance.now()
  const b = await ac()
  const acildi = performance.now()
  if (process.env.OLCUM_ISIT) {
    const s = await b.newPage()
    await s.setContent('<p>x</p>')
    await s.evaluate(() => document.fonts.ready)
    await s.close()
  }
  process.stdout.write(`OLCUM ac ${Math.round(acildi - t)} isit ${Math.round(performance.now() - acildi)}\n`)
  return b
}
function ac(): Promise<Browser> {
  return chromium.launch(yereldeki === undefined ? { channel: 'msedge' } : { executablePath: yereldeki })
}
