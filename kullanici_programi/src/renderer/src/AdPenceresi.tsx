import { useId, useState } from 'react'
import { GIRIS_STILI, GirisHatasi, OnayPenceresi, RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'

// F2-35: Yalnızca ad soran pencere (TASARIM.md "Proje kartında ekleme, silme ve menüler"): bölüm, alan, etkin madde,
// kategori, referans ürün.
export const ETIKET_STILI = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil } as const
// Çok alanlı pencerelerin kutusu: dosya alanıyla aynı görünüş (A4 "Doküman ekle").
export const PENCERE_KUTUSU = { ...GIRIS_STILI, height: 40, padding: '0 12px', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, outline: undefined } as const

interface AdPenceresiOzellikleri {
  baslik: string
  etiket: string
  onayAdi: string
  ilk?: string
  kapali: boolean
  kullanilan?: readonly string[] // bu adlardan biri yeniden verilemez
  kullanilanYazisi?: string // o durumda görünen uyarı
  onOnay: (ad: string) => void
  onVazgec: () => void
}

const adAnahtari = (ad: string): string => ad.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')

export function AdPenceresi({ baslik, etiket, onayAdi, ilk = '', kapali, kullanilan = [], kullanilanYazisi = 'Bu ad zaten var.', onOnay, onVazgec }: AdPenceresiOzellikleri) {
  const [ad, setAd] = useState(ilk)
  const kimlik = useId()
  const kullanildi = kullanilan.some((k) => adAnahtari(k) === adAnahtari(ad))
  return (
    <OnayPenceresi baslik={baslik} onayAdi={onayAdi} onayKapali={kapali || ad.trim() === '' || kullanildi} onOnay={() => onOnay(ad.trim())} onVazgec={onVazgec}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label htmlFor={kimlik} style={ETIKET_STILI}>
          {etiket}
        </label>
        <input id={kimlik} data-odaklan type="text" aria-required aria-invalid={kullanildi} value={ad} onChange={(e) => setAd(e.target.value)} style={GIRIS_STILI} />
        <GirisHatasi metin={kullanildi ? kullanilanYazisi : null} />
      </div>
    </OnayPenceresi>
  )
}
