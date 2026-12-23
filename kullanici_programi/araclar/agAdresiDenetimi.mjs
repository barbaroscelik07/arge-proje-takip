// F2-44: Kullanım: node araclar/agAdresiDenetimi.mjs <app.asar>. Adres bulunursa durur; bulunan adres yazdırılmaz.
import { readFileSync } from 'node:fs'
import { agAdresleri } from './agAdresi.mjs'

const sayi = agAdresleri(readFileSync(process.argv[2], 'utf8')).length
if (sayi > 0) {
  console.error(`Derlenen programda ${sayi} yerde ağ adresi var; ağ yolu sürüme konmaz (BT-021).`)
  process.exit(1)
}
console.log('Derlenen programda ağ adresi yok.')
