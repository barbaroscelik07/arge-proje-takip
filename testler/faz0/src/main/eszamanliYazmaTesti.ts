import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { ESZAMANLI_YAZMA_SURESI_MS, ESZAMANLI_YAZMA_TEST_ADI, eszamanliYazma } from './eszamanliYazma'

// F0-12: Eşzamanlı yazma sonucunu sonuç listesindeki biçime çevirir.
// Geçti: hata yok, çakışma yok ve en az bir artış yapıldı.
export async function eszamanliYazmaTesti(testKlasoru: string | null, sureMs: number = ESZAMANLI_YAZMA_SURESI_MS): Promise<TestSonucu> {
  if (testKlasoru === null) {
    return { ad: ESZAMANLI_YAZMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  const baslangic = performance.now()
  const s = await eszamanliYazma(testKlasoru, sureMs)
  let bilgi = `bu bilgisayar: ${s.artis} artış, dosyadaki toplam: ${s.toplam}`
  if (s.catisma > 0) bilgi += `, çakışma: ${s.catisma}`
  const sonuc: TestSonucu = {
    ad: ESZAMANLI_YAZMA_TEST_ADI,
    gecti: s.hata === undefined && s.catisma === 0 && s.artis > 0,
    sureMs: performance.now() - baslangic,
    bilgi
  }
  if (s.hata !== undefined) sonuc.hata = s.hata
  else if (s.artis === 0) sonuc.hata = 'Süre içinde hiç artış yapılamadı.'
  return sonuc
}
