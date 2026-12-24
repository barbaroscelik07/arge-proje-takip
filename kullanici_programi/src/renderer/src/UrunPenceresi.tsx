import { useId, useState } from 'react'
import { OnayPenceresi, RENKLER, YAZI_BOYUTU } from '@arge/arayuz'
import type { KartGorunumu, KartIslemi } from '../../kopru'
import { ETIKET_STILI, PENCERE_KUTUSU } from './AdPenceresi'

// F2-65: Referans ürünün bilgileri (TASARIM.md "Başka sekmede girilen bilgiler" 3): yeni ürün ya da bağlı ürünün düzenlenmesi.
// Düzenlemede yalnızca değiştirilenler kaydedilir.
type Urun = KartGorunumu['tedarik']['urunler'][number]
export type UrunBilgisi = Extract<KartIslemi, { tur: 'referansUrunDuzenle' }>['degisen']
const ALANLAR = [
  ['ad', 'Ürün adı'],
  ['doz_form', 'Doz / form'],
  ['aciklama', 'Açıklama']
] as const

// urun verilmezse yeni üründür.
export function UrunPenceresi({ urun, kapali, onOnay, onVazgec }: { urun?: Urun; kapali: boolean; onOnay: (degisen: UrunBilgisi) => void; onVazgec: () => void }) {
  const [ilk] = useState({ ad: urun?.ad ?? '', doz_form: urun?.doz_form ?? '', aciklama: urun?.aciklama ?? '' })
  const [b, setB] = useState(ilk)
  const kimlik = useId()
  const degisen: UrunBilgisi = Object.fromEntries(ALANLAR.filter(([k]) => b[k].trim() !== ilk[k]).map(([k]) => [k, b[k].trim() || null]))
  return (
    <OnayPenceresi
      baslik={urun === undefined ? 'Yeni referans ürün' : 'Referans ürün'}
      onayAdi={urun === undefined ? 'Ekle' : 'Kaydet'}
      onayKapali={kapali || b.ad.trim() === '' || Object.keys(degisen).length === 0}
      onOnay={() => onOnay(degisen)}
      onVazgec={onVazgec}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {ALANLAR.map(([k, ad], i) => (
          <div key={k} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label htmlFor={`${kimlik}-${k}`} style={ETIKET_STILI}>
              {ad}
            </label>
            <input id={`${kimlik}-${k}`} data-odaklan={i === 0 || undefined} aria-required={i === 0 || undefined} type="text" value={b[k]} onChange={(e) => setB({ ...b, [k]: e.target.value })} style={PENCERE_KUTUSU} />
          </div>
        ))}
        {urun !== undefined && urun.bagli > 1 && <span style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{`Bu bilgi ${urun.bagli} siparişte ortaktır.`}</span>}
      </div>
    </OnayPenceresi>
  )
}
