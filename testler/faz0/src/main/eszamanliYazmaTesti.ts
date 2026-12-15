import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { ESZAMANLI_ARTIS_SAYISI, ESZAMANLI_YAZMA_TEST_ADI, eszamanliYazma } from './eszamanliYazma'

// F0-12, F0-44: Eşzamanlı yazma sonucunu sonuç listesindeki biçime çevirir. Ayrıntılı satır F0-45'te gelir.
// Geçti: hata yok, çakışma yok ve bu çalıştırmanın bütün artışları yapıldı.
export async function eszamanliYazmaTesti(testKlasoru: string | null, artisSayisi: number = ESZAMANLI_ARTIS_SAYISI): Promise<TestSonucu> {
  if (testKlasoru === null) {
    return { ad: ESZAMANLI_YAZMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  const baslangic = performance.now()
  const s = await eszamanliYazma(testKlasoru, artisSayisi)
  let bilgi = `bu bilgisayar: ${s.artis}/${artisSayisi} artış, dosyadaki kayıt: ${s.toplam}`
  if (s.catisma > 0) bilgi += `, çakışma: ${s.catisma}`
  const sonuc: TestSonucu = {
    ad: ESZAMANLI_YAZMA_TEST_ADI,
    gecti: s.hata === undefined && s.catisma === 0 && s.artis === artisSayisi,
    sureMs: performance.now() - baslangic,
    bilgi
  }
  if (s.hata !== undefined) sonuc.hata = s.hata
  return sonuc
}
