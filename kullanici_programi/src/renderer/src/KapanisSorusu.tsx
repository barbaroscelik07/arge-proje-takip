import { OnayPenceresi } from '@arge/arayuz'
import type { ProgramDurumu } from '../../kopru'

// F3-21: Excel'den aktarım sürerken program kapatılmak istenince (TASARIM.md "Excel'den aktarma ekranları" 8). Hangi ekran
// açık olursa olsun görünür.
export function KapanisSorusu({ durum }: { durum: ProgramDurumu | null }) {
  if (durum?.kapanisSoruluyor !== true) return null
  const kalan = durum.aktarim?.satirlar.filter((s) => s.durum === 'bekliyor').length ?? 0
  const yanitla = (kapat: boolean) => (): void => void window.arge.kapanisYanitla(kapat)
  return (
    <OnayPenceresi baslik="Aktarım sürüyor. Program kapatılsın mı?" onayAdi="Kapat" onOnay={yanitla(true)} onVazgec={yanitla(false)}>
      Yazılmakta olan proje tamamlanır{kalan > 0 && `, kalan ${kalan} proje aktarılmaz`}.
    </OnayPenceresi>
  )
}
