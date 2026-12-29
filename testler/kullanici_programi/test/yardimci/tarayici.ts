import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium, type Browser } from 'playwright-core'

// F4-42: jsdom yerleşim ve kaydırma hesaplamaz; bunlara bağlı davranış gerçek bir Chromium'da denenir. Tarayıcı indirilmez:
// Windows'ta hazır gelen Edge, ajan ortamında kurulu Chromium kullanılır; ikisi de yoksa bu testler atlanır (Actions'ta atlanmaz).
const kurulu = [process.env.ARGE_TARAYICI, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome'].find((y) => y !== undefined && existsSync(y))
export const tarayiciVar = process.platform === 'win32' || process.env.CI !== undefined || kurulu !== undefined
export const tarayiciAc = (): Promise<Browser> => chromium.launch(kurulu === undefined ? { channel: 'msedge' } : { executablePath: kurulu })

const yol = (y: string): string => fileURLToPath(new URL(y, import.meta.url))

// Programın ekranını (Uygulama) tek betiğe derler. kopru: window.arge'yi kuran kod.
export async function ekraniDerle(kopru: string): Promise<string> {
  const sonuc = await build({
    stdin: {
      contents: `${kopru}\nimport { createRoot } from 'react-dom/client'\nimport { Uygulama } from './Uygulama'\ncreateRoot(document.getElementById('root')).render(<Uygulama />)`,
      resolveDir: yol('../../../../kullanici_programi/src/renderer/src'),
      loader: 'tsx'
    },
    // React'in tek kopyası yüklenir (vitest.config.ts'teki "dedupe" gibi)
    alias: { '@arge/arayuz': yol('../../../../ortak/arayuz/src/index.ts'), react: yol('../../node_modules/react'), 'react-dom': yol('../../node_modules/react-dom') },
    bundle: true,
    write: false,
    jsx: 'automatic',
    outdir: 'bellekte',
    loader: { '.woff2': 'empty', '.svg': 'dataurl', '.png': 'dataurl' },
    define: { 'import.meta.url': '"http://localhost/"' }
  })
  return sonuc.outputFiles.find((d) => d.path.endsWith('.js'))!.text
}
