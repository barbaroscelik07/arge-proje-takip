import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// "saniye": son yenilemenin üzerinden geçen süre. Bağlantıyı ve süreyi program izler.
export type AgDurumuBilgisi = { bagli: true; saniye: number } | { bagli: false }

export function agDurumuMetni(durum: AgDurumuBilgisi): string {
  return durum.bagli ? `Ağ klasörü bağlı · ${Math.max(0, Math.round(durum.saniye))} sn önce yenilendi` : 'Ağ klasörüne ulaşılamıyor'
}

// Kenar menünün altındaki ağ durumu satırı (A4).
// Bağlantı yokken nokta içi boş, yazı beyaz ve yarı kalındır: iki hal yalnızca renkle ayrılmaz.
export function AgDurumu({ durum }: { durum: AgDurumuBilgisi }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontSize: YAZI_BOYUTU.kucuk,
        color: durum.bagli ? RENKLER.menuIkincil : RENKLER.beyaz,
        fontWeight: durum.bagli ? YAZI_KALINLIGI.normal : YAZI_KALINLIGI.yariKalin
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          flexShrink: 0,
          boxSizing: 'border-box',
          borderRadius: 4,
          ...(durum.bagli ? { background: RENKLER.bagliNokta } : { border: `2px solid ${RENKLER.beyaz}` })
        }}
      />
      {agDurumuMetni(durum)}
    </div>
  )
}
