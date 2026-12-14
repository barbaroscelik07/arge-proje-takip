// F0-12 testinde ayrı bir işlem (process) olarak çalışır.
// Kullanım: node eszamanliIslem.cjs <faz0_test klasörü> <süre ms>
import { eszamanliYazma } from '../../src/main/eszamanliYazma'

const [klasor, sure] = process.argv.slice(2)
eszamanliYazma(klasor, Number(sure)).then((sonuc) => {
  process.stdout.write(JSON.stringify(sonuc))
})
