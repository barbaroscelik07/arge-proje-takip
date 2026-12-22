import { useEffect, useMemo, useState } from 'react'
import { ProgramCercevesi } from '@arge/arayuz'
import type { OzetSatiri, ProgramDurumu } from '../../kopru'
import { Menu } from './Menu'
import { ProjelerEkrani } from './ProjelerEkrani'
import { projeSatiri } from './projelerListesi'
import { Uyarilar } from './Uyarilar'
import { duzenlemeAcik, uyarilar } from './uyariKurallari'

// F2-26: Programın çerçevesi: solda kenar menü (logo, imza, kayıt ve ağ durumu), sağda uyarılar ve Projeler ekranı.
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
    const oku = (): void => void window.arge.ozetler().then(setOzetler)
    oku()
    return window.arge.ozetlerDegisti(oku)
  }, [])
  const satirlar = useMemo(() => ozetler.map(projeSatiri), [ozetler])
  return (
    <ProgramCercevesi menu={<Menu durum={durum} satirlar={satirlar} />}>
      <Uyarilar liste={durum === null ? [] : uyarilar(durum)} />
      <ProjelerEkrani satirlar={satirlar} duzenlemeAcik={duzenlemeAcik(durum)} />
    </ProgramCercevesi>
  )
}
