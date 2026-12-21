import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface OncelikIsaretiOzellikleri {
  oncelik: number | string
  // Proje kartının üst bölümündeki "Öncelik 1" yazımı; verilmezse tablodaki gibi yalnızca değer görünür.
  uzun?: boolean
  // İptal edilmiş proje satırındaki soluk görünüş.
  soluk?: boolean
}

// Öncelik işareti her öncelikte aynı renktedir (A4): kırmızı kullanılmaz, sarı "Beklemede" etiketinin yanında durabilir (G2).
export function OncelikIsareti({ oncelik, uzun = false, soluk = false }: OncelikIsaretiOzellikleri) {
  const ad = `Öncelik ${oncelik}`
  return (
    <span
      title={uzun ? undefined : ad}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        ...(uzun ? { padding: '3px 9px' } : { minWidth: 28, height: 24 }),
        border: `1.5px solid ${soluk ? RENKLER.soluk : RENKLER.grafit}`,
        borderRadius: 6,
        color: soluk ? RENKLER.yaziIkincil : RENKLER.grafit,
        fontSize: YAZI_BOYUTU.kucuk,
        fontWeight: YAZI_KALINLIGI.kalin,
        whiteSpace: 'nowrap'
      }}
    >
      {uzun ? ad : oncelik}
    </span>
  )
}
