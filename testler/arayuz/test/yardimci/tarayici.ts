import { existsSync } from 'node:fs'
import { chromium, type Browser } from 'playwright-core'

// jsdom yerleşim ve kaydırma hesaplamaz; bunları ölçen testler gerçek bir Chromium açar. Tarayıcı indirilmez: Windows'ta
// hazır gelen Edge, ajan ortamında kurulu Chromium kullanılır.
const YERELDEKILER = [process.env.ARGE_TARAYICI, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome']
const yereldeki = YERELDEKILER.find((y): y is string => y !== undefined && existsSync(y))

// Tarayıcısı olmayan ajan ortamında bu testler atlanır; GitHub Actions'ta atlanmaz.
export const tarayiciVar = process.platform === 'win32' || process.env.CI !== undefined || yereldeki !== undefined

export function tarayiciAc(): Promise<Browser> {
  return chromium.launch(yereldeki === undefined ? { channel: 'msedge' } : { executablePath: yereldeki })
}
