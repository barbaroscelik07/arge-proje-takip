import { useEffect, useState } from 'react'
import { Dugme, RENKLER, UstAlan, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import { BAGLANTI_UYARILARI } from './BaglantiUyarisi'

// F4-40: Kişisel Ayarlar ekranı; şimdilik yalnızca "Ortak klasör" bölümü (TASARIM.md "Ortak klasörün hatırlanması ve seçimin
// denetlenmesi" 6). Klasör penceresi, denetim ve onay ana süreçten yürür (main/klasorDegistirme.ts); ortak klasöre ulaşılamazken de
// çalışır. degistirilemez: program kapanıyor ya da yarıda kalmaması gereken bir iş (Excel'den aktarım, rapor) sürüyor.
export function KisiselAyarlar({ degistirilemez }: { degistirilemez: boolean }) {
  const [yol, setYol] = useState<string | null>(null)
  const [yazilamadi, setYazilamadi] = useState(false)
  useEffect(() => void window.arge.ortakKlasor().then(setYol), [])
  const degistir = async (): Promise<void> => {
    setYazilamadi(false)
    setYazilamadi((await window.arge.klasorDegistir()) === 'yazılamadı')
  }
  return (
    <>
      <UstAlan baslik="Kişisel Ayarlar" />
      {yazilamadi && <UyariSeridi tur="uyari">{BAGLANTI_UYARILARI['ayar yazılamadı']}</UyariSeridi>}
      <section
        aria-label="Ortak klasör"
        style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, background: RENKLER.beyaz, color: RENKLER.lacivert, fontSize: YAZI_BOYUTU.tablo }}
      >
        <h2 style={{ margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>Ortak klasör</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
          <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{yol ?? '—'}</span>
          <Dugme kapali={degistirilemez} onTikla={() => void degistir()}>
            Değiştir
          </Dugme>
        </div>
        <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>Yalnızca bu bilgisayar için geçerlidir.</span>
      </section>
    </>
  )
}
