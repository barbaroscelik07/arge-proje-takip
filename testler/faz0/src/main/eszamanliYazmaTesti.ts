import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { ESZAMANLI_ARTIS_SAYISI, ESZAMANLI_YAZMA_TEST_ADI, eszamanliYazma, type EszamanliYazmaSonucu } from './eszamanliYazma'

// F0-12, F0-44, F0-45: Eşzamanlı yazma sonuç satırı. Bu bilgisayar için: başarılı artış, kilit bekleme sayısı,
// süre aşımıyla düşürülen kilit sayısı, hata sayısı, kilidin tutulduğu süre (ortalama ve en uzun), kullanılan
// kilit süre aşımı; son revizyona göre bu çalıştırmanın kaybolan ve çift yazılan kayıtları ve dosyadaki toplam kayıt.
// Geçti: bütün artışlar yapıldı, kayıp ve çift kayıt yok, çakışma yok, test durmadı. Yeniden denenip
// aşılan hatalar sayılır ve yazılır ama tek başına testi kaldırmaz.
export function eszamanliSonucSatiri(s: EszamanliYazmaSonucu, sureMs: number): TestSonucu {
  const ms = (n: number): string => `${Math.round(n)} ms`
  const sayi = (n: number | undefined): string => (n === undefined ? 'okunamadı' : String(n))
  const parcalar = [
    `artış ${s.artis}/${s.hedefArtis}`,
    `kilit bekleme ${s.kilitBekleme}`,
    `düşürülen kilit ${s.dusurulenKilit}`,
    `hata ${s.hataSayisi}`,
    `kilit tutma ort. ${ms(s.kilitTutmaOrtalamaMs)}, en uzun ${ms(s.kilitTutmaEnUzunMs)}`,
    `kilit süre aşımı ${ms(s.kilitSureAsimiMs)}`,
    `kayıp ${sayi(s.kayip)}`,
    `çift ${sayi(s.cift)}`,
    `dosyadaki kayıt ${sayi(s.toplam)}`
  ]
  if (s.catisma > 0) parcalar.push(`çakışma ${s.catisma}`)
  if (s.ilkHata !== undefined) parcalar.push(`ilk hata: ${s.ilkHata}`)
  const sonuc: TestSonucu = {
    ad: ESZAMANLI_YAZMA_TEST_ADI,
    gecti: s.hata === undefined && s.artis === s.hedefArtis && s.kayip === 0 && s.cift === 0 && s.catisma === 0,
    sureMs,
    bilgi: parcalar.join(', ')
  }
  if (s.hata !== undefined) sonuc.hata = s.hata
  return sonuc
}

export async function eszamanliYazmaTesti(testKlasoru: string | null, artisSayisi: number = ESZAMANLI_ARTIS_SAYISI): Promise<TestSonucu> {
  if (testKlasoru === null) {
    return { ad: ESZAMANLI_YAZMA_TEST_ADI, gecti: false, sureMs: 0, hata: 'Önce ağ klasörü seçilmeli.' }
  }
  const baslangic = performance.now()
  const s = await eszamanliYazma(testKlasoru, artisSayisi)
  return eszamanliSonucSatiri(s, performance.now() - baslangic)
}
