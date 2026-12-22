import { useMemo, useState } from 'react'
import { AramaKutusu, DurumOzeti, DurumOzetKarti, UstAlan, type TabloSirasi } from '@arge/arayuz'
import { ProjelerTablosu } from './ProjelerTablosu'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama yalnızca tabloyu süzer.
export function ProjelerEkrani({ satirlar }: { satirlar: readonly ProjeSatiri[] }) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const gorunen = useMemo(() => sirala(ara(satirlar, aranan), siralama), [satirlar, aranan, siralama])

  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu">
        <AramaKutusu metin={aranan} onDegis={setAranan} ipucu="Proje, etkin madde veya sorumlu ara" />
      </UstAlan>
      <DurumOzeti>
        {durumKartlari(satirlar).map((k) => (
          <DurumOzetKarti key={k.ad} {...k} />
        ))}
      </DurumOzeti>
      <ProjelerTablosu satirlar={gorunen} siralama={siralama} onSirala={setSiralama} secili={secili} onSec={setSecili} />
    </>
  )
}
