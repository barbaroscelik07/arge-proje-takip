import { randomBytes } from 'node:crypto'
import { readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-09: Ad değiştirme testi. Önce geçici dosyaya yazılır, sonra asıl adına çevrilir;
// ardından eski dosyanın üstüne yazma da denenir (yeni geçici dosya asıl dosyanın üstüne çevrilir).
export const AD_DEGISTIRME_TEST_ADI = 'Ad değiştirme'

async function geciciUzerindenYaz(klasor: string, asilDosya: string, kimlik: string, sira: number, icerik: string): Promise<void> {
  const gecici = join(klasor, `ad_degistirme_${kimlik}.tmp${sira}`)
  await writeFile(gecici, icerik, 'utf8')
  await rename(gecici, asilDosya)
}

export async function adDegistirmeTesti(testKlasoru: string): Promise<TestSonucu> {
  const kimlik = randomBytes(6).toString('hex')
  const asilDosya = join(testKlasoru, `ad_degistirme_${kimlik}.json`)
  const ilkIcerik = JSON.stringify({ revizyon: 1, kimlik }) + '\n'
  const yeniIcerik = JSON.stringify({ revizyon: 2, kimlik, not: 'üstüne yazıldı' }) + '\n'
  const baslangic = performance.now()
  let hata: string | undefined

  try {
    // 1) Geçici dosyaya yaz, asıl adına çevir (asıl dosya henüz yok).
    await geciciUzerindenYaz(testKlasoru, asilDosya, kimlik, 1, ilkIcerik)
    if ((await readFile(asilDosya, 'utf8')) !== ilkIcerik) {
      hata = 'Ad değiştirmeden sonra asıl dosyanın içeriği yanlış.'
    } else {
      // 2) Eski dosyanın üstüne yazma: yeni geçici dosya var olan asıl dosyanın üstüne çevrilir.
      await geciciUzerindenYaz(testKlasoru, asilDosya, kimlik, 2, yeniIcerik)
      if ((await readFile(asilDosya, 'utf8')) !== yeniIcerik) {
        hata = 'Üstüne yazmadan sonra asıl dosyanın içeriği yanlış.'
      } else {
        const kalanGeciciler = (await readdir(testKlasoru)).filter((ad) => ad.startsWith(`ad_degistirme_${kimlik}.tmp`))
        if (kalanGeciciler.length > 0) hata = `Geçici dosya kaldı: ${kalanGeciciler.join(', ')}`
      }
    }
  } catch (e) {
    hata = e instanceof Error ? e.message : String(e)
  } finally {
    // Bu testin bıraktığı bütün dosyalar silinir.
    try {
      const kalanlar = (await readdir(testKlasoru)).filter((ad) => ad.startsWith(`ad_degistirme_${kimlik}`))
      for (const ad of kalanlar) await unlink(join(testKlasoru, ad))
    } catch (e) {
      // Klasör okunamıyorsa (örneğin hiç yoksa) asıl hata zaten yazılmıştır.
      if (hata === undefined) hata = `Dosyalar silinemedi: ${e instanceof Error ? e.message : String(e)}`
    }
  }

  const sonuc: TestSonucu = { ad: AD_DEGISTIRME_TEST_ADI, gecti: hata === undefined, sureMs: performance.now() - baslangic }
  if (hata !== undefined) sonuc.hata = hata
  return sonuc
}
