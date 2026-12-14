import { randomBytes } from 'node:crypto'
import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { kilitAl, kilitBirak } from './kilit'

// F0-10: Kilit testi. Kilit alınır; ikinci alma denemesi reddedilir; bırakılınca yeniden alınabilir.
export const KILIT_TEST_ADI = 'Kilit'

export async function kilitTesti(testKlasoru: string): Promise<TestSonucu> {
  const kilitYolu = join(testKlasoru, `kilit_${randomBytes(6).toString('hex')}.lock`)
  const baslangic = performance.now()
  let hata: string | undefined

  try {
    const ilk = await kilitAl(kilitYolu)
    if (ilk === null) {
      hata = 'İlk alma denemesinde kilit alınamadı.'
    } else if ((await kilitAl(kilitYolu)) !== null) {
      hata = 'Kilit alınmışken ikinci alma denemesi reddedilmedi.'
    } else {
      await kilitBirak(ilk)
      const yeniden = await kilitAl(kilitYolu)
      if (yeniden === null) {
        hata = 'Kilit bırakıldıktan sonra yeniden alınamadı.'
      } else {
        await kilitBirak(yeniden)
      }
    }
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  } finally {
    // Test hatayla bitse de kilit dosyası bırakılmaz.
    await rm(kilitYolu, { force: true }).catch(() => undefined)
  }

  const sonuc: TestSonucu = { ad: KILIT_TEST_ADI, gecti: hata === undefined, sureMs: performance.now() - baslangic }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
