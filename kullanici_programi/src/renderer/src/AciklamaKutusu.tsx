import { useState, type ReactNode } from 'react'
import { IslemMenusu, RENKLER, UzunMetinGirisi, YAZI_BOYUTU, YAZI_KALINLIGI, zamanYaz, type Islem } from '@arge/arayuz'
import { metin } from './projelerListesi'

// F2-36: Proje Durumu ve Açıklamalar bölümündeki kutu (A4; BT-020): güncel açıklama, son güncelleme tarihi ve "Önceki
// açıklamalar" (basınca altta salt okunur açılır, yeniden basınca kapanır). Açıklama değişince önceki hali, veri
// katmanında kutunun geçmişine eklenir.
interface Aciklama {
  metin: string
  tarih: string
}
const aciklama = (v: unknown): Aciklama | null => (typeof v === 'object' && v !== null && 'tarih' in v ? { metin: metin((v as Partial<Aciklama>).metin), tarih: String(v.tarih) } : null)
const gun = (tarih: string): string => zamanYaz(tarih).split(' ')[0]
const YAZI = { margin: 0, fontSize: YAZI_BOYUTU.govde, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', textAlign: 'left' } as const
const KUCUK = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const

export interface AciklamaKutusuOzellikleri {
  ad: string
  deger: unknown
  gecmis: unknown // eskiden yeniye
  onDegis?: (metin: string) => void // verilmezse salt okunurdur
  onIslem?: (islem: Islem) => void
  kapaliIslemler?: readonly Islem[]
  tutamac?: ReactNode // F2-41b: ortak Alan bileşenindeki gibi yalnızca fare kutunun üstündeyken görünür
}

export function AciklamaKutusu({ ad, deger, gecmis, onDegis, onIslem, kapaliIslemler, tutamac }: AciklamaKutusuOzellikleri) {
  const [duzenleniyor, setDuzenleniyor] = useState(false)
  const [gecmisAcik, setGecmisAcik] = useState(false)
  const [fareUstunde, setFareUstunde] = useState(false)
  const guncel = aciklama(deger)
  const onceki = (Array.isArray(gecmis) ? gecmis.map(aciklama).filter((a) => a !== null) : []).reverse()
  const yazi = guncel?.metin ?? ''
  const stil = { ...YAZI, color: yazi === '' ? RENKLER.yaziIkincil : RENKLER.lacivert }
  return (
    <section aria-label={ad} onMouseEnter={() => setFareUstunde(true)} onMouseLeave={() => setFareUstunde(false)} style={{ position: 'relative', border: `1px solid ${RENKLER.cizgi}`, borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
      {tutamac && <span style={{ position: 'absolute', left: -2, top: 12, opacity: fareUstunde ? 1 : 0 }}>{tutamac}</span>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <h3 style={{ flex: 1, margin: 0, fontSize: 14.5, fontWeight: YAZI_KALINLIGI.yariKalin }}>{ad}</h3>
        {onceki.length > 0 && (
          <button
            type="button"
            aria-expanded={gecmisAcik}
            onClick={() => setGecmisAcik(!gecmisAcik)}
            style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.etiket, color: RENKLER.baglanti, cursor: 'pointer' }}
          >
            Önceki açıklamalar ({onceki.length})
          </button>
        )}
        {onIslem && <IslemMenusu kucuk ad={`${ad}: alan işlemleri`} onSec={onIslem} kapali={kapaliIslemler} />}
      </div>
      {duzenleniyor && onDegis ? (
        <UzunMetinGirisi
          ad={ad}
          deger={yazi}
          onVazgec={() => setDuzenleniyor(false)}
          onBitir={(m) => {
            setDuzenleniyor(false)
            onDegis(m)
          }}
        />
      ) : onDegis ? (
        <button
          type="button"
          aria-label={`${ad}: ${yazi || '—'}`}
          title="Düzenlemek için tıklayın"
          onClick={() => setDuzenleniyor(true)}
          style={{ ...stil, padding: 0, border: 'none', background: 'transparent', fontFamily: 'inherit', cursor: 'text' }}
        >
          {yazi || '—'}
        </button>
      ) : (
        <p style={stil}>{yazi || '—'}</p>
      )}
      {guncel !== null && <span style={KUCUK}>Son güncelleme {gun(guncel.tarih)}</span>}
      {gecmisAcik && (
        <ul aria-label={`${ad}: önceki açıklamalar`} style={{ margin: 0, padding: '10px 0 0', listStyle: 'none', borderTop: `1px solid ${RENKLER.satirCizgisi}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {onceki.map((a, i) => (
            <li key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={KUCUK}>{gun(a.tarih)}</span>
              <span style={{ ...YAZI, fontSize: YAZI_BOYUTU.tablo }}>{a.metin || '—'}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
