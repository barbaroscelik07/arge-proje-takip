// F0-03: Kullanım: node araclar/surumJsonOlustur.mjs <hedef-klasör>
import { readFileSync } from 'node:fs'
import { surumJsonYaz } from './surumJson.mjs'

const hedef = process.argv[2]
if (!hedef) {
  console.error('Hedef klasör verilmedi.')
  process.exit(1)
}
const paket = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
console.log('Yazıldı:', surumJsonYaz(hedef, paket))
