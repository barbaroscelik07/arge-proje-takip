import { useEffect, useState } from 'react'
import { Dugme, RENKLER, UstAlan, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI, YedekBolumu } from '@arge/arayuz'
import type { YedekBilgisi, YedekYeriSonucu } from '../../kopru'
import { BAGLANTI_UYARILARI } from './BaglantiUyarisi'

// F4-40: Kişisel Ayarlar ekranı. "Ortak klasör" bölümü (TASARIM.md "Ortak klasörün hatırlanması ve seçimin
// denetlenmesi" 6). Klasör penceresi, denetim ve onay ana süreçten yürür (main/klasorDegistirme.ts); ortak klasöre ulaşılamazken de
// çalışır. degistirilemez: program kapanıyor ya da yarıda kalmaması gereken bir iş (Excel'den aktarım, rapor) sürüyor.
// F5-37: "Yedek" bölümü (TASARIM.md "İkinci yedek yeri" 8, 11). yedekYeriSecilebilir: program salt okunur değil ve ortak klasöre
// ulaşılıyor. yedekSurumu değişince bilgi yeniden okunur. Bilgi bilinmiyorken bölüm görünmez: "Seçilmedi" yazıp yanıltmaz.
export function KisiselAyarlar({ degistirilemez, yedekYeriSecilebilir, yedekSurumu }: { degistirilemez: boolean; yedekYeriSecilebilir: boolean; yedekSurumu?: number }) {
  const [yol, setYol] = useState<string | null>(null)
  const [yazilamadi, setYazilamadi] = useState(false)
  useEffect(() => void window.arge.ortakKlasor().then(setYol), [])
  const [yedek, setYedek] = useState<YedekBilgisi | null>(null)
  const [deneniyor, setDeneniyor] = useState(false)
  const [secim, setSecim] = useState<YedekYeriSonucu | null>(null)
  useEffect(() => {
    let gecerli = true
    void window.arge.yedekBilgisi().then((b) => gecerli && b !== null && setYedek(b))
    return () => void (gecerli = false)
  }, [yedekSurumu, yedekYeriSecilebilir])
  const yerSec = async (): Promise<void> => {
    setSecim(null)
    setDeneniyor(true)
    setSecim(await window.arge.yedekYeriSec())
    setDeneniyor(false)
  }
  const degistir = async (): Promise<void> => {
    setYazilamadi(false)
    setYazilamadi((await window.arge.klasorDegistir()) === 'yazılamadı')
  }
  return (
    <>
      <UstAlan baslik="Kişisel Ayarlar" />
      {yazilamadi && <UyariSeridi tur="uyari">{BAGLANTI_UYARILARI['ayar yazılamadı']}</UyariSeridi>}
      {secim === 'kaydedilemedi' && <UyariSeridi tur="uyari">{BAGLANTI_UYARILARI['ulaşılamıyor']}</UyariSeridi>}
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
      {yedek !== null && (
        <YedekBolumu
          yer={yedek.yer}
          deneniyor={deneniyor}
          neden={secim === 'yazilamiyor' || secim === 'ortakKlasor' || secim === 'kendiDiski' ? secim : null}
          sonGunluk={yedek.sonGunluk}
          sonDokuman={yedek.sonDokuman}
          alinamayanlar={yedek.alinamayanlar}
          onSec={yedekYeriSecilebilir ? () => void yerSec() : undefined}
        />
      )}
    </>
  )
}
