import { ArtiIkonu } from './ikonlar'
import { IKON_DUGMESI, IslemMenusu, type EklemeIslemi, type Islem } from './IslemMenusu'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface BolumBasligiOzellikleri {
  ad: string
  // Başlığın kimliği; bölüm kartı aria-labelledby ile, bölüm listesi kaydırma için kullanır.
  kimlik?: string
  // "+" düğmesinin eklediği şey: alanlı bölümde alan, tablolu bölümde satır.
  eklenen?: 'alan' | 'satır'
  // Verilmezse düğmesi görünmez (ör. bakım modunda ikisi de verilmez).
  onEkle?: () => void
  // Verilirse "+" doğrudan eklemez, "Alan ekle" ve "Tablo ekle" menüsünü açar (F3-25); onEkle'nin yerine geçer.
  onEkleSec?: (ne: EklemeIslemi) => void
  onIslem?: (islem: Islem) => void
  kapaliIslemler?: readonly Islem[]
}

const EKLEME_ISLEMLERI: readonly EklemeIslemi[] = ['alanEkle', 'tabloEkle']

// Bilgiler sekmesindeki bölüm kartının başlığı (A4).
export function BolumBasligi({ ad, kimlik, eklenen = 'alan', onEkle, onEkleSec, onIslem, kapaliIslemler }: BolumBasligiOzellikleri) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '16px 20px', borderBottom: `1px solid ${RENKLER.satirCizgisi}` }}>
      <h2
        id={kimlik}
        style={{ flex: 1, margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.lacivert }}
      >
        {ad}
      </h2>
      {onEkleSec && <IslemMenusu acikVurgusu ad={`${ad}: ekle`} ikon={<ArtiIkonu />} islemler={EKLEME_ISLEMLERI} onSec={onEkleSec} />}
      {onEkle && !onEkleSec && (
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
