import { RENKLER, YAZI_BOYUTU } from './tema'

// Kenar menüde ağ durumunun üstündeki kayıt satırı (F2-11g), ağ durumu satırıyla aynı biçimde. Yazıyı program verir.
// Sığmayan yazı "…" ile kısalır, tamamı ipucunda görünür. İçi boş nokta: iş henüz bitmedi.
export function KayitDurumu({ metin }: { metin: string }) {
  return (
    <div
      role="status"
      title={metin}
      style={{
        // Uzun yazı menüyü genişletmesin: satır kendi genişliğini istemez, menününkini kullanır.
        width: 0,
        minWidth: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        fontSize: YAZI_BOYUTU.kucuk,
        color: RENKLER.menuIkincil
      }}
    >
      <span
        style={{ width: 8, height: 8, flexShrink: 0, boxSizing: 'border-box', borderRadius: 4, border: `2px solid ${RENKLER.menuIkincil}` }}
      />
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{metin}</span>
    </div>
  )
}
