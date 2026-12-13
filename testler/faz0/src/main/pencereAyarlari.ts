import type { BrowserWindowConstructorOptions } from 'electron'

// Pencere ayarları. Yazım denetimi pencerede de kapalı; oturum düzeyindeki kapatma
// yazimDenetimi.ts dosyasında (F0-01, F3 bulgusu).
export function pencereAyarlari(preloadYolu: string): BrowserWindowConstructorOptions {
  return {
    width: 900,
    height: 600,
    title: 'ARGE Faz 0 Test',
    webPreferences: {
      preload: preloadYolu,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  }
}
