import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ProgramCercevesi } from '@arge/arayuz'
import type { OzetSatiri, ProgramDurumu } from '../../kopru'
import { Menu } from './Menu'
import { ProjeKarti } from './ProjeKarti'
import { ProjelerEkrani } from './ProjelerEkrani'
import { Uyarilar } from './Uyarilar'
import { duzenlemeAcik, uyarilar } from './uyariKurallari'
import { useTabloSatirlari } from './useTabloSatirlari'

// F2-26: Programın çerçevesi: solda kenar menü (logo, imza, kayıt ve ağ durumu), sağda uyarılar ve Projeler ekranı.
// F2-33: Açılan projenin kartı Projeler ekranının yerinde görünür; ekran arkada gizli kalır, geri dönünce arama, filtre,
// seçim ve kaydırma yeri korunur.
// Program durumu (F2-23) ve özetler (F2-22) ana süreçten gelir; değişince yenilenir.
export function Uygulama() {
  const [durum, setDurum] = useState<ProgramDurumu | null>(null)
  const [ozetler, setOzetler] = useState<OzetSatiri[]>([])
  useEffect(() => {
    const oku = (): void => void window.arge.programDurumu().then(setDurum)
    oku()
    return window.arge.durumDegisti(oku)
  }, [])
  useEffect(() => {
    let son = 0 // art arda okumalarda geç gelen eski yanıt kullanılmaz (F2-61)
    const oku = (): void => {
      const bu = ++son
      void window.arge.ozetler().then((o) => bu === son && setOzetler(o))
    }
    oku()
    return window.arge.ozetlerDegisti(oku)
  }, [])
  const { satirlar, yaz, gecmis } = useTabloSatirlari(ozetler, durum)
  const [acikProje, setAcikProje] = useState<string | null>(null)
  const listeninYeri = useRef(0)
  const kartAc = (kimlik: string): void => {
    listeninYeri.current = document.documentElement.scrollTop
    setAcikProje(kimlik)
  }
  const kartKapat = (): void => setAcikProje(null)
  useLayoutEffect(() => {
    document.documentElement.scrollTop = acikProje === null ? listeninYeri.current : 0
  }, [acikProje])
  const surum = durum?.sonYenileme // değişince (ağ yenilenince) açık kart yeniden okunur

  return (
    <ProgramCercevesi menu={<Menu durum={durum} satirlar={satirlar} onProjeler={kartKapat} />}>
      <Uyarilar liste={durum === null ? [] : uyarilar(durum)} />
      <div style={{ display: acikProje === null ? 'contents' : 'none' }}>
        <ProjelerEkrani satirlar={satirlar} duzenlemeAcik={duzenlemeAcik(durum)} yaz={yaz} gecmis={gecmis} onKartAc={kartAc} gorunur={acikProje === null} baglanti={durum?.baglanti ?? null} />
      </div>
      {acikProje !== null && <ProjeKarti key={acikProje} kimlik={acikProje} ad={satirlar.find((s) => s.kimlik === acikProje)?.ad ?? acikProje} surum={surum} duzenlemeAcik={duzenlemeAcik(durum)} onProjeler={kartKapat} />}
    </ProgramCercevesi>
  )
}
