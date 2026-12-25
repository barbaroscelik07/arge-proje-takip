import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

// F2-34a: Dakikalar süren kapanış taramaları. "npm test" bunları çalıştırmaz; "npm run test:agir" yalnızca bunları
// çalıştırır (vitest.agir.config.ts). PR'da ajan kendi ortamında, Windows'ta sürüm akışı derlemeden önce
// çalıştırır (.github/workflows/build.yml).
export const AGIR_TESTLER = ['test/kapanisTaramasi.test.ts', 'test/yazmaYollari.test.ts', 'test/kapanisYavasAg.test.ts']

// ortak/arayuz/ altında node_modules yoktur; React'i bu klasör sağlar. "dedupe", bileşenlerin React'i bu klasörden
// almasını sağlar (React'in iki kopyası yüklenmez; F2-01 devir notu). Programın kaynağı (kullanici_programi/src)
// ortak paketleri bu klasörden bulur; CI'da kullanici_programi/node_modules yoktur.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@arge/arayuz': fileURLToPath(new URL('../../ortak/arayuz/src/index.ts', import.meta.url)),
      '@arge/veri': fileURLToPath(new URL('../../ortak/veri/src/index.ts', import.meta.url)),
      '@arge/raporlar': fileURLToPath(new URL('../../ortak/raporlar/src/index.ts', import.meta.url)),
      exceljs: fileURLToPath(new URL('./node_modules/exceljs', import.meta.url)),
      // F2-21: Programın kaynağı da electron'u bu klasörden alır (testte vi.mock ile taklit edilen modül aynı olsun)
      electron: fileURLToPath(new URL('./node_modules/electron/index.js', import.meta.url))
    }
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.{ts,tsx}'],
    exclude: [...configDefaults.exclude, ...AGIR_TESTLER]
  }
})
