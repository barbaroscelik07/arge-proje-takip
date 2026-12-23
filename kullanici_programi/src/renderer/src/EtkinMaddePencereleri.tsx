import { useId, useState } from 'react'
import { GIRIS_STILI, OnayPenceresi, RENKLER, YAZI_BOYUTU } from '@arge/arayuz'
import type { KartGorunumu, UreticiSecimi } from '../../kopru'
import { ETIKET_STILI } from './AdPenceresi'
import { adliSecenekler } from './siparisSutunlari'

// F2-37: Etkin Madde sekmesinin pencereleri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 10; "Bilgiler
// tabloları, Etkin Madde ve Tedarik ayrıntıları" 6).
type Ureticiler = KartGorunumu['etkinMadde']['ureticiler']
const SUTUN = { display: 'flex', flexDirection: 'column', gap: 4 } as const

// Üretici, DMF / CEP tablosundaki bir üreticiyle aynı yazılırsa ya da listeden seçilirse bağ kurulur.
export function MenseiEklePenceresi({ ureticiler, kapali, onOnay, onVazgec }: { ureticiler: Ureticiler; kapali: boolean; onOnay: (uretici: UreticiSecimi, ulke: string | null) => void; onVazgec: () => void }) {
  const [uretici, setUretici] = useState('')
  const [ulke, setUlke] = useState('')
  const kimlik = useId()
  const secenekler = adliSecenekler(ureticiler.map((u) => ({ ...u, ek: u.belgeNo })))
  const ad = uretici.trim()
  const satir = secenekler.get(ad)
  return (
    <OnayPenceresi baslik="Menşei ekle" onayAdi="Ekle" onayKapali={kapali || ad === ''} onOnay={() => onOnay(satir === undefined ? { ad } : { satir }, ulke.trim() || null)} onVazgec={onVazgec}>
      <div style={{ ...SUTUN, gap: 12 }}>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-uretici`} style={ETIKET_STILI}>
            Üretici
          </label>
          <input id={`${kimlik}-uretici`} list={`${kimlik}-liste`} data-odaklan type="text" aria-required value={uretici} onChange={(e) => setUretici(e.target.value)} style={GIRIS_STILI} />
          <datalist id={`${kimlik}-liste`}>
            {[...secenekler.keys()].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{satir === undefined ? 'DMF / CEP tablosundan seçilirse kart o üreticiye bağlanır.' : 'DMF / CEP tablosundaki üreticiye bağlanacak.'}</span>
        </div>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-ulke`} style={ETIKET_STILI}>
            Ülke
          </label>
          <input id={`${kimlik}-ulke`} type="text" value={ulke} onChange={(e) => setUlke(e.target.value)} style={GIRIS_STILI} />
        </div>
      </div>
    </OnayPenceresi>
  )
}

export function BagPenceresi({ ureticiler, secili, kapali, onOnay, onVazgec }: { ureticiler: Ureticiler; secili: string | null; kapali: boolean; onOnay: (satir: string | null) => void; onVazgec: () => void }) {
  const [secim, setSecim] = useState(secili)
  const kimlik = useId()
  const secenekler = [...ureticiler.map((u) => ({ satir: u.kimlik as string | null, ad: u.ad, belgeNo: u.belgeNo })), { satir: null, ad: 'Bağ yok', belgeNo: null }]
  const bos = ureticiler.length === 0
  return (
    <OnayPenceresi baslik="DMF / CEP bağı" onayAdi="Kaydet" onayKapali={kapali || bos || secim === secili} onOnay={() => onOnay(secim)} onVazgec={onVazgec}>
      {bos ? (
        'Önce Bilgiler › DMF / CEP tablosuna üretici ekleyin.'
      ) : (
        <div role="radiogroup" aria-label="Üretici" style={{ ...SUTUN, gap: 2, maxHeight: 320, overflowY: 'auto' }}>
          {secenekler.map((s) => (
            <label key={s.satir ?? ''} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 8, background: secim === s.satir ? RENKLER.vurguZemini : 'transparent', cursor: 'pointer' }}>
              <input type="radio" name={kimlik} data-odaklan={secim === s.satir || undefined} checked={secim === s.satir} onChange={() => setSecim(s.satir)} style={{ accentColor: RENKLER.grafit }} />
              <span style={{ flex: 1 }}>{s.ad}</span>
              {s.belgeNo !== null && <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{s.belgeNo}</span>}
            </label>
          ))}
        </div>
      )}
    </OnayPenceresi>
  )
}
