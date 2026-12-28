import { useEffect, useState } from 'react'
import type { ProgramDurumu } from '../../kopru'

// F3-43: Açık pencere varken ekran salt okunur olduysa pencerede yazan neden (TASARIM.md "Ekran salt okunur olurken yarım kalan
// yazı" 3). Pencere kapanmaz; kaydetme düğmesi, neden kalkınca yeniden açılır.
export const COPTE = 'Şu an kaydedilemez: proje çöp kutusuna taşındı.'
export const AKTARILIYOR = "Şu an kaydedilemez: projeye Excel'den aktarılıyor."
const YAZILAMIYOR = 'Şu an kaydedilemez: ortak klasöre yazılamıyor.'

// Bütün ekranların nedeni; uyariKurallari.ts → duzenlemeAcik ile aynı haller.
export function programNedeni(d: ProgramDurumu | null): string | null {
  if (d?.bakim === 'açık') return 'Şu an kaydedilemez: bakım yapılıyor.'
  if (d?.kaydediliyor) return 'Kaydedilemez: program kapanıyor.'
  return d?.kimlikYok ? YAZILAMIYOR : null
}

// Program başka bir ortak klasöre geçtiyse ekran baştan yüklenir; açık pencere varsa kapanması beklenir. O sırada ekranın istekleri
// yanıtlanmaz, bu yüzden her şey salt okunurdur. Dönen: neden; geçilmediyse null.
export function useKlasorDegisimi(): string | null {
  const [yazilamiyor, setYazilamiyor] = useState<boolean | null>(null)
  useEffect(() => window.arge.klasorDegisti?.(setYazilamiyor), [])
  useEffect(() => {
    if (yazilamiyor === null) return
    const bak = (): boolean => {
      if (document.querySelector('dialog') !== null) return false
      window.arge.yenidenYukle()
      return true
    }
    if (bak()) return
    const gozcu = new MutationObserver(() => void (bak() && gozcu.disconnect()))
    gozcu.observe(document.body, { childList: true, subtree: true })
    return () => gozcu.disconnect()
  }, [yazilamiyor])
  if (yazilamiyor === null) return null
  return yazilamiyor ? YAZILAMIYOR : 'Kaydedilemez: program başka bir ortak klasöre geçti. Yazdıklarınızı kopyalayabilirsiniz; pencere kapanınca yeni klasör açılır.'
}
