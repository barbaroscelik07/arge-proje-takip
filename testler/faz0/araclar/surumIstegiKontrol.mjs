// F0-03: build.yml içinden çalışır. Kullanım: node araclar/surumIstegiKontrol.mjs <olay>
// PR'da derleme yapılır, yayımlanmaz. main'e push'ta docs/SURUM.md okunur ve kontrol edilir.
import { appendFileSync, readFileSync } from 'node:fs'
import { surumIstegiKontrol } from './surumIstegi.mjs'

const olay = process.argv[2]
const paket = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

let devam = true
let yayimla = false
let surum = ''

if (olay === 'push') {
  try {
    const md = readFileSync(new URL('../../../docs/SURUM.md', import.meta.url), 'utf8')
    const sonuc = surumIstegiKontrol(md, paket.version)
    yayimla = sonuc.yayimla
    devam = sonuc.yayimla
    surum = sonuc.surum ?? ''
  } catch (hata) {
    console.error(hata.message)
    process.exit(1)
  }
}

const satirlar = [`devam=${devam}`, `yayimla=${yayimla}`, `surum=${surum}`, `paket=${paket.version}`]
console.log(satirlar.join('\n'))
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, satirlar.join('\n') + '\n')
}
