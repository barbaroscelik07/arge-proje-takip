import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { PROJE_SAYISI, PROJELER_KLASOR_ADI } from './ozetUretimi'

// F0-14: 100 özet okuma süresi. faz0_test/projeler/*/ozet.json dosyaları sırayla okunur ve
// JSON olarak çözülür; toplam süre ms olarak sonuç listesine yazılır. Genel bakış ekranının
// açılış süresi için ölçüm (TASARIM: "yüzlerce projede açılış süresi Faz 0'da ölçülecek").
export const OZET_OKUMA_TEST_ADI = '100 özet okuma'

export async function ozetOkuma(testKlasoru: string, beklenenSayi: number = PROJE_SAYISI): Promise<TestSonucu> {
  const projeler = join(testKlasoru, PROJELER_KLASOR_ADI)
  const baslangic = performance.now()
  let okunan = 0
  let hata: string | undefined

  try {
    const kodlar = (await readdir(projeler, { withFileTypes: true })).filter((g) => g.isDirectory()).map((g) => g.name)
    for (const kod of kodlar) {
      JSON.parse(await readFile(join(projeler, kod, 'ozet.json'), 'utf8'))
      okunan++
    }
    if (okunan !== beklenenSayi) hata = `${beklenenSayi} özet bekleniyordu, ${okunan} özet okundu.`
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  }

  const sureMs = performance.now() - baslangic
  const sonuc: TestSonucu = {
    ad: OZET_OKUMA_TEST_ADI,
    gecti: hata === undefined,
    sureMs,
    bilgi: `${okunan} ozet.json okundu, toplam ${Math.round(sureMs)} ms`
  }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
