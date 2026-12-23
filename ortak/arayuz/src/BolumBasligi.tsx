import { ArtiIkonu } from './ikonlar'
import { IKON_DUGMESI, IslemMenusu, type Islem } from './IslemMenusu'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface BolumBasligiOzellikleri {
  ad: string
  // Başlığın kimliği; bölüm kartı aria-labelledby ile, bölüm listesi kaydırma için kullanır.
  kimlik?: string
  // "+" düğmesinin eklediği şey: alanlı bölümde alan, tablolu bölümde satır.
  eklenen: 'alan' | 'satır'
  // Verilmezse düğmesi görünmez (ör. bakım modunda ikisi de verilmez).
  onEkle?: () => void
  onIslem?: (islem: Islem) => void
  kapaliIslemler?: readonly Islem[]
}

// Bilgiler sekmesindeki bölüm kartının başlığı (A4).
export function BolumBasligi({ ad, kimlik, eklenen, onEkle, onIslem, kapaliIslemler }: BolumBasligiOzellikleri) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 20px', borderBottom: `1px solid ${RENKLER.satirCizgisi}` }}>
      <h2
        id={kimlik}
        style={{ flex: 1, margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.lacivert }}
      >
        {ad}
      </h2>
      {onEkle && (
        <button
          type="button"
          aria-label={`${ad}: ${eklenen} ekle`}
          title={eklenen === 'alan' ? 'Alan ekle' : 'Satır ekle'}
          onClick={onEkle}
          style={IKON_DUGMESI}
        >
          <ArtiIkonu />
        </button>
      )}
      {onIslem && <IslemMenusu ad={`${ad}: bölüm işlemleri`} onSec={onIslem} kapali={kapaliIslemler} />}
    </div>
  )
}
