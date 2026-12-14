import { randomBytes } from 'node:crypto'
import { readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
import { KILIT_SURE_ASIMI_MS, kilitAl, kilitBirak } from './kilit'

// F0-11: Kilit süre aşımı testi. Süre aşımından daha eski tarihli (takılı kalmış) bir kilit dosyası
// yazılır; kilit süre aşımıyla düşürülüp alınabilmelidir.
export const KILIT_SURE_ASIMI_TEST_ADI = 'Kilit süre aşımı'

export async function kilitSureAsimiTesti(testKlasoru: string): Promise<TestSonucu> {
  const kimlik = randomBytes(6).toString('hex')
  const kilitYolu = join(testKlasoru, `kilit_sure_${kimlik}.lock`)
  const eskiZaman = new Date(Date.now() - KILIT_SURE_ASIMI_MS - 60_000).toISOString()
  const baslangic = performance.now()
  let hata: string | undefined

  try {
    await writeFile(kilitYolu, JSON.stringify({ alinma: eskiZaman, belirtec: 'takili' }) + '\n', 'utf8')
    const kilit = await kilitAl(kilitYolu)
    if (kilit === null) {
      hata = 'Süresi geçmiş kilit düşürülüp alınamadı.'
    } else {
      await kilitBirak(kilit)
    }
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  } finally {
    // Kilit dosyası ve kenara taşınan dosyalar silinir.
    try {
      for (const ad of (await readdir(testKlasoru)).filter((a) => a.startsWith(`kilit_sure_${kimlik}`))) {
        await rm(join(testKlasoru, ad), { force: true })
      }
    } catch {
      // Klasör okunamıyorsa asıl hata zaten yazılmıştır.
    }
  }

  const sonuc: TestSonucu = { ad: KILIT_SURE_ASIMI_TEST_ADI, gecti: hata === undefined, sureMs: performance.now() - baslangic }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
