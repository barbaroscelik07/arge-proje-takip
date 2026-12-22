import type { ProgramDurumu } from '../../kopru'
import type { ProjeSatiri } from './projelerListesi'

// F2-24, F2-26: Kenar menünün altındaki kayıt satırı (BT-030). Ağa yazılamayıp bekleyen kaydı olan projeler ürün
// adıyla yazılır; program kapanırken "Kaydediliyor…" gösterilir (MIM-53). Yazılacak bir şey yoksa undefined.
export const KAYDEDILMEYI_BEKLIYOR = 'Kaydedilmeyi bekliyor'
export const KAYDEDILIYOR = 'Kaydediliyor…'

export function kayitDurumuMetni(durum: Pick<ProgramDurumu, 'bekleyenProjeler' | 'kaydediliyor'> | null, satirlar: readonly Pick<ProjeSatiri, 'kimlik' | 'ad'>[]): string | undefined {
  if (durum?.kaydediliyor) return KAYDEDILIYOR
  if (!durum || durum.bekleyenProjeler.length === 0) return undefined
  return `${KAYDEDILMEYI_BEKLIYOR} · ${durum.bekleyenProjeler.map((k) => satirlar.find((s) => s.kimlik === k)?.ad ?? k).join(', ')}`
}
