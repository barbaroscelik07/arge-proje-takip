import type { AktarimCevabi, AktarimOnizlemeProjesi } from '../../kopru'

export interface AktarimOnizlemesiOzellikleri {
  projeler: readonly AktarimOnizlemeProjesi[]
  secili: string
  onSec: (kimlik: string) => void
  onCevap: (satir: string, c: AktarimCevabi) => Promise<void>
  duzenlemeAcik: boolean
  onGeri: () => void
  onAktar?: (satirlar: string[]) => void
}

// F3-20'de doldurulur.
export function AktarimOnizlemesi(_o: AktarimOnizlemesiOzellikleri) {
  return null
}
