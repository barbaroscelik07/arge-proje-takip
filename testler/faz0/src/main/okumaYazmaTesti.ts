import { randomBytes } from 'node:crypto'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-08: Okuma/yazma testi. faz0_test klasörüne dosya yazılır, geri okunur,
// içerik karşılaştırılır ve dosya silinir.
export const OKUMA_YAZMA_TEST_ADI = 'Okuma/yazma'

export async function okumaYazmaTesti(testKlasoru: string): Promise<TestSonucu> {
  const kimlik = randomBytes(6).toString('hex')
  const dosya = join(testKlasoru, `okuma_yazma_${kimlik}.txt`)
  const icerik = `ARGE Faz 0 okuma/yazma testi · ğüşiöçĞÜŞİÖÇ · ${kimlik}\n`
  const baslangic = performance.now()
  let yazildi = false
  let hata: string | undefined

  try {
    await writeFile(dosya, icerik, 'utf8')
    yazildi = true
    const okunan = await readFile(dosya, 'utf8')
    if (okunan !== icerik) {
      hata = 'Geri okunan içerik yazılan içerikle aynı değil.'
    }
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  } finally {
    if (yazildi) {
      try {
        await unlink(dosya)
      } catch (e) {
        const silmeHatasi = `Dosya silinemedi: ${e instanceof Error ? e.message : String(e)}`
        hata = hata ? `${hata} / ${silmeHatasi}` : silmeHatasi
      }
    }
  }

  const sonuc: TestSonucu = { ad: OKUMA_YAZMA_TEST_ADI, gecti: hata === undefined, sureMs: performance.now() - baslangic }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
