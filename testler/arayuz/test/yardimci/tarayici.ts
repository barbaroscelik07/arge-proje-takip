import { existsSync } from 'node:fs'
import { chromium, type Browser } from 'playwright-core'
import { vi } from 'vitest'

// jsdom yerleşim ve kaydırma hesaplamaz; bunları ölçen testler gerçek bir Chromium açar. Tarayıcı indirilmez: Windows'ta
// hazır gelen Edge, ajan ortamında kurulu Chromium kullanılır.
//
// GitHub her çalışmada yeni bir Windows makinesi verir; o makinede Edge'in ilk sayfası ve ilk yazısı 4-5 saniye sürebiliyor
// (sonrakiler 0,3 saniye; F4-47). Bu dosyayı kullanan testlerin süresi bu yüzden 5 değil 30 saniyedir.
vi.setConfig({ testTimeout: 30_000 })

const YERELDEKILER = [process.env.ARGE_TARAYICI, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome']
const yereldeki = YERELDEKILER.find((y): y is string => y !== undefined && existsSync(y))

// Tarayıcısı olmayan ajan ortamında bu testler atlanır; GitHub Actions'ta atlanmaz.
export const tarayiciVar = process.platform === 'win32' || process.env.CI !== undefined || yereldeki !== undefined

export function tarayiciAc(): Promise<Browser> {
  return chromium.launch(yereldeki === undefined ? { channel: 'msedge' } : { executablePath: yereldeki })
}
