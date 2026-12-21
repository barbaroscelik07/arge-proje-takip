import type { BrowserWindowConstructorOptions } from 'electron'
import { PENCERE_BASLIGI } from '../kopru'

// F2-02: Ana pencerenin ayarları. Arayüz Node.js'e erişemez (contextIsolation, sandbox); yazım denetimi kapalı
// (sözlük internetten indirilmesin; Faz 0, F0-01 bulgusu).
export function pencereAyarlari(preloadYolu: string): BrowserWindowConstructorOptions {
  return {
    width: 1280,
    height: 800,
    title: PENCERE_BASLIGI,
    show: false,
    webPreferences: {
      preload: preloadYolu,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  }
}
