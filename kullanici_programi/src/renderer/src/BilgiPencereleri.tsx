import { useId, useState } from 'react'
import { GIRIS_STILI, OnayPenceresi, RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { BilgiIslemi, KartBolumu } from '../../kopru'

// F2-35: Bilgiler sekmesinin pencereleri: ad sorma ve silme onayı (TASARIM.md "Proje kartında ekleme, silme ve menüler").
export type AcikPencere = { tur: 'bolumEkle' } | { tur: 'bolumAdi' | 'bolumSil'; bolum: string }

export const ETIKET_STILI = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil } as const

interface AdPenceresiOzellikleri {
  baslik: string
  etiket: string
  onayAdi: string
  ilk?: string
  kapali: boolean
  onOnay: (ad: string) => void
  onVazgec: () => void
}

function AdPenceresi({ baslik, etiket, onayAdi, ilk = '', kapali, onOnay, onVazgec }: AdPenceresiOzellikleri) {
  const [ad, setAd] = useState(ilk)
  const kimlik = useId()
  return (
    <OnayPenceresi baslik={baslik} onayAdi={onayAdi} onayKapali={kapali || ad.trim() === ''} onOnay={() => onOnay(ad.trim())} onVazgec={onVazgec}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <label htmlFor={kimlik} style={ETIKET_STILI}>
          {etiket}
        </label>
        <input id={kimlik} data-odaklan type="text" aria-required value={ad} onChange={(e) => setAd(e.target.value)} style={GIRIS_STILI} />
      </div>
    </OnayPenceresi>
  )
}

// Silme onayının yazısı; sayılar veri katmanından gelir.
export function silmeMetni(doluAlan: number, doluSatir: number): string {
  const sayilar = [doluAlan > 0 && `${doluAlan} dolu alan`, doluSatir > 0 && `${doluSatir} dolu satır`].filter((m) => m !== false)
  return sayilar.length === 0 ? 'İçinde girilmiş bilgi yok.' : `${sayilar.join(' ve ')} silinecek. Silinen bilgi geçmişte durur.`
}

export interface BilgiPencereleriOzellikleri {
  pencere: AcikPencere
  bolumler: readonly KartBolumu[]
  kapali: boolean // pencere açıkken bakım başladıysa onay düğmesi kapanır
  onYap: (islem: BilgiIslemi) => Promise<void>
  onKapat: () => void
}

export function BilgiPencereleri({ pencere: p, bolumler, kapali, onYap, onKapat }: BilgiPencereleriOzellikleri) {
  const yap = (islem: BilgiIslemi): void => {
    onKapat()
    void onYap(islem)
  }
  if (p.tur === 'bolumEkle') {
    return <AdPenceresi baslik="Bölüm ekle" etiket="Bölüm adı" onayAdi="Ekle" kapali={kapali} onOnay={(ad) => yap({ tur: 'bolumEkle', ad })} onVazgec={onKapat} />
  }
  const b = bolumler.find((x) => x.kimlik === p.bolum)
  if (b === undefined) return null // pencere açıkken başka bilgisayarda silindi
  if (p.tur === 'bolumAdi') {
    return <AdPenceresi baslik="Bölümü yeniden adlandır" etiket="Bölüm adı" onayAdi="Kaydet" ilk={b.ad} kapali={kapali} onOnay={(ad) => yap({ tur: 'bolumAdi', bolum: b.kimlik, ad })} onVazgec={onKapat} />
  }
  return (
    <OnayPenceresi baslik={`"${b.ad}" bölümü silinsin mi?`} onayAdi="Sil" onayKapali={kapali} onOnay={() => yap({ tur: 'bolumSil', bolum: b.kimlik })} onVazgec={onKapat}>
      {silmeMetni(b.doluAlan, b.doluSatir)}
    </OnayPenceresi>
  )
}
