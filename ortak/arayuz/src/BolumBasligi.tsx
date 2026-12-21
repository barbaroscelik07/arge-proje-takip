import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { useAcilirYer } from './acilirYer'
import { ACILIR_STILI, SECENEK_STILI } from './girisler'
import { ArtiIkonu, UcNoktaIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export type Islem = 'yenidenAdlandir' | 'yukariTasi' | 'asagiTasi' | 'sil'

const ISLEMLER: readonly { islem: Islem; ad: string }[] = [
  { islem: 'yenidenAdlandir', ad: 'Yeniden adlandır' },
  { islem: 'yukariTasi', ad: 'Yukarı taşı' },
  { islem: 'asagiTasi', ad: 'Aşağı taşı' },
  { islem: 'sil', ad: 'Sil' }
]

const IKON_DUGMESI: CSSProperties = {
  width: 36,
  height: 36,
  padding: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: RENKLER.beyaz,
  border: `1px solid ${RENKLER.dugmeCizgisi}`,
  borderRadius: 9,
  color: RENKLER.lacivert,
  cursor: 'pointer'
}

export interface IslemMenusuOzellikleri {
  // Ekran okuyucunun okuyacağı ad, ör. "Genel Proje Bilgileri: bölüm işlemleri".
  ad: string
  // Seçim yalnızca bildirilir. "sil" de silmez: program önce OnayPenceresi ile sorar.
  onSec: (islem: Islem) => void
  // O an yapılamayan işlemler, ör. ilk bölümde "yukariTasi". Menüde soluk görünür ve seçilemez.
  kapali?: readonly Islem[]
}

// "⋯" menüsü (BT-024). Bölüm başlığında, alanda ve tablo satırında kullanılabilir. Klavye: Enter, Boşluk ya da aşağı ok
// açar; oklar, Home ve End gezer; Esc kapatıp düğmeye döner.
export function IslemMenusu({ ad, onSec, kapali = [] }: IslemMenusuOzellikleri) {
  const [sira, setSira] = useState<number | null>(null) // üzerinde durulan seçenek; null: menü kapalı
  const kap = useRef<HTMLDivElement>(null)
  const dugme = useRef<HTMLButtonElement>(null)
  const acik = sira !== null
  const yer = useAcilirYer(dugme, acik, true)

  useLayoutEffect(() => {
    if (sira !== null) kap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]')[sira]?.focus()
  }, [sira])

  const kapat = () => {
    setSira(null)
    dugme.current?.focus()
  }
  const tus = (o: KeyboardEvent) => {
    if (o.key === 'Tab' || (o.key === 'Escape' && !acik)) return
    o.stopPropagation() // menü bir tablo hücresindeyse tuşlar tabloda gezinmesin
    const son = ISLEMLER.length - 1
    const yeni =
      o.key === 'ArrowDown' ? (sira === null || sira === son ? 0 : sira + 1)
      : o.key === 'ArrowUp' ? (sira === null || sira === 0 ? son : sira - 1)
      : acik && o.key === 'Home' ? 0
      : acik && o.key === 'End' ? son
      : null
    if (yeni !== null) {
      o.preventDefault()
      setSira(yeni)
    } else if (o.key === 'Escape') {
      o.preventDefault()
      kapat()
    }
  }

  return (
    <div
      ref={kap}
      onKeyDown={tus}
      onMouseDown={(o) => o.stopPropagation()}
      onBlur={(o) => {
        // Dışarı tıklamak ya da Tab ile çıkmak kapatır.
        if (acik && !o.currentTarget.contains(o.relatedTarget)) setSira(null)
      }}
      style={{ display: 'inline-flex' }}
    >
      <button
        ref={dugme}
        type="button"
        aria-label={ad}
        aria-haspopup="menu"
        aria-expanded={acik}
        onClick={() => (acik ? kapat() : setSira(0))}
        style={IKON_DUGMESI}
      >
        <UcNoktaIkonu />
      </button>
      {acik && (
        <div role="menu" aria-label={ad} style={{ ...ACILIR_STILI, minWidth: 170, ...yer }}>
          {ISLEMLER.map(({ islem, ad: islemAdi }, i) => {
            const kapaliMi = kapali.includes(islem)
            return (
              <button
                key={islem}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={kapaliMi}
                onMouseEnter={() => setSira(i)}
                onClick={() => {
                  if (kapaliMi) return
                  kapat()
                  onSec(islem)
                }}
                style={{
                  ...SECENEK_STILI,
                  display: 'block',
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontFamily: 'inherit',
                  textAlign: 'left',
                  background: i === sira ? RENKLER.vurguZemini : 'transparent',
                  color: kapaliMi ? RENKLER.soluk : RENKLER.lacivert,
                  cursor: kapaliMi ? 'default' : 'pointer'
                }}
              >
                {islemAdi}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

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
