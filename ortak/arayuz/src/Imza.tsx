export const IMZA_METNI = 'Design by Barbaros ÇELİK'

// İmza yazısı (G4): tek satırda kalır; içinde bulunduğu alan büyük harfe çevirse bile çevrilmez.
export function Imza() {
  return <span style={{ whiteSpace: 'nowrap', textTransform: 'none' }}>{IMZA_METNI}</span>
}
