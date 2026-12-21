import { RENKLER, YAZI_KALINLIGI } from './tema'

const IMZA_BASI = 'Design by '
const IMZA_ADI = 'Barbaros ÇELİK'
export const IMZA_METNI = `${IMZA_BASI}${IMZA_ADI}`

// İmza yazısı (G4): tek satırda kalır; içinde bulunduğu alan büyük harfe çevirse bile çevrilmez.
// "vurgulu": koyu zeminde A4 görünümü (ad camgöbeği ve yarı kalın); yazı aynıdır.
export function Imza({ vurgulu = false }: { vurgulu?: boolean }) {
  if (!vurgulu) return <span style={{ whiteSpace: 'nowrap', textTransform: 'none' }}>{IMZA_METNI}</span>
  return (
    <span style={{ whiteSpace: 'nowrap', textTransform: 'none', color: RENKLER.menuIkincil }}>
      {IMZA_BASI}
      <span style={{ fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.camgobegi }}>{IMZA_ADI}</span>
    </span>
  )
}
