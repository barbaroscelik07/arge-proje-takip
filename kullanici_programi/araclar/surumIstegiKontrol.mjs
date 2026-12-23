// F0-03, F2-44: build.yml'deki sürüm akışında çalışır (main'e docs/SURUM.md değişikliği gelince). İstenen sürüm paket
// ayarlarındakiyle aynı değilse durur; "yok" ise yayımlanmaz.
import { appendFileSync, readFileSync } from 'node:fs'
import { surumIstegiKontrol } from './surumIstegi.mjs'

const paket = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
try {
  const { yayimla, surum } = surumIstegiKontrol(readFileSync(new URL('../../docs/SURUM.md', import.meta.url), 'utf8'), paket.version)
  const satirlar = `yayimla=${yayimla}\nsurum=${surum ?? ''}\n`
  console.log(satirlar)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, satirlar)
} catch (hata) {
  console.error(hata.message)
  process.exit(1)
}
