// F0-12, F0-44 testinde ayrı bir işlem (process) olarak çalışır.
// Kullanım: node eszamanliIslem.cjs <faz0_test klasörü> <artış sayısı>
import { eszamanliYazma } from '../../src/main/eszamanliYazma'

const [klasor, artis] = process.argv.slice(2)
eszamanliYazma(klasor, Number(artis)).then((sonuc) => {
  process.stdout.write(JSON.stringify(sonuc))
})
