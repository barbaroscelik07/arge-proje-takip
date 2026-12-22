import { useEffect, useState } from 'react'
import { Imza } from '@arge/arayuz'
import type { ProgramDurumu } from '../../kopru'
import { KayitDurumu } from './KayitDurumu'
import { Uyarilar } from './Uyarilar'
import { uyarilar } from './uyariKurallari'

// F2-02: Boş program penceresi. Ekranlar sonraki adımlarda eklenir; imza alanının yeri ve görünüşü F2-06'da.
// F2-04: Ağ klasörüne ulaşılamıyorsa uyarı gösterilir. F2-23: bütün uyarılar program durumundan; durum değişince yenilenir. F2-24: "Kaydedilmeyi bekliyor".
export function Uygulama() {
  const [durum, setDurum] = useState<ProgramDurumu | null>(null)
  useEffect(() => {
    const oku = (): void => void window.arge.programDurumu().then(setDurum)
    oku()
    return window.arge.durumDegisti(oku)
  }, [])
  return (
    <main>
      <Uyarilar liste={durum === null ? [] : uyarilar(durum)} />
      <KayitDurumu bekleyenProjeler={durum?.bekleyenProjeler ?? []} kaydediliyor={durum?.kaydediliyor === true} />
      <Imza />
    </main>
  )
}
