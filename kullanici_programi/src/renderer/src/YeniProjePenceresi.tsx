import { useId, useRef, useState } from 'react'
import { GIRIS_STILI, OnayPenceresi, RENKLER, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'

// F2-28: Yeni proje penceresi (BT-030): yalnızca ürün adı. Proje oluşturulamazsa pencere uyarıyla açık kalır, yazılan
// ad kaybolmaz.
export const YENI_PROJE_UYARILARI = {
  okunamadı: 'Ortak klasördeki bazı bilgiler okunamadığı için proje numarası verilemedi. Proje oluşturulmadı.',
  'bakım modu': 'Bakım yapılıyor. Proje oluşturulmadı.',
  hata: 'Proje oluşturma tamamlanamadı. Ağ bağlantısını denetleyip yeniden deneyin.'
} as const

export function YeniProjePenceresi({ duzenlemeAcik, onOlustu, onVazgec }: { duzenlemeAcik: boolean; onOlustu: (kimlik: string) => void; onVazgec: () => void }) {
  const [ad, setAd] = useState('')
  const [uyari, setUyari] = useState<string | null>(null)
  const [suruyor, setSuruyor] = useState(false)
  const basladi = useRef(false) // art arda iki tıklama iki proje oluşturmasın
  const girisKimligi = useId()

  const olustur = async (): Promise<void> => {
    if (basladi.current) return
    basladi.current = true
    setSuruyor(true)
    setUyari(null)
    try {
      const s = await window.arge.yeniProje(ad.trim())
      if (s.durum === 'oluşturuldu') return onOlustu(s.kimlik)
      setUyari(s.durum === 'okunamadı' || s.durum === 'bakım modu' ? YENI_PROJE_UYARILARI[s.durum] : YENI_PROJE_UYARILARI.hata)
    } catch {
      setUyari(YENI_PROJE_UYARILARI.hata)
    }
    basladi.current = false
    setSuruyor(false)
  }

  return (
    <OnayPenceresi baslik="Yeni proje" onayAdi="Oluştur" onayKapali={ad.trim() === '' || suruyor || !duzenlemeAcik} onOnay={() => void olustur()} onVazgec={() => suruyor || onVazgec()}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label htmlFor={girisKimligi} style={{ fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>
            Ürün adı
          </label>
          <input id={girisKimligi} data-odaklan type="text" aria-required value={ad} onChange={(e) => setAd(e.target.value)} style={GIRIS_STILI} />
        </div>
        {uyari !== null && <UyariSeridi tur="uyari">{uyari}</UyariSeridi>}
      </div>
    </OnayPenceresi>
  )
}
