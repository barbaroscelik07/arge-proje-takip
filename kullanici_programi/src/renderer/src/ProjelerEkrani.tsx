import { useEffect, useMemo, useState } from 'react'
import { AramaKutusu, DurumOzeti, DurumOzetKarti, FiltreDugmesi, UstAlan, type TabloSirasi } from '@arge/arayuz'
import type { FiltreSecenekleri } from '../../kopru'
import { FiltreSatiri } from './FiltreSatiri'
import { BOS_FILTRE, filtrele, filtreListeleri } from './projeFiltresi'
import { ProjelerTablosu } from './ProjelerTablosu'
import { ProjeOzetPaneli } from './ProjeOzetPaneli'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama ve filtre (F2-27) yalnızca tabloyu süzer.
// F2-27: Tek proje seçiliyken özeti tablonun altında açılır.
export function ProjelerEkrani({ satirlar }: { satirlar: readonly ProjeSatiri[] }) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [filtreAcik, setFiltreAcik] = useState(false)
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>({ turler: [], kisiler: [] })
  const gorunen = useMemo(() => sirala(filtrele(ara(satirlar, aranan), filtre), siralama), [satirlar, aranan, filtre, siralama])
  const secilen = secili.length === 1 ? gorunen.find((s) => s.kimlik === secili[0]) : undefined

  // Seçenekler satır açıldıkça alınır (kişi listesi Kontrol Paneli'nden değişebilir).
  useEffect(() => {
    if (filtreAcik) void window.arge.filtreSecenekleri().then(setSecenekler)
  }, [filtreAcik])

  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu">
        <AramaKutusu metin={aranan} onDegis={setAranan} ipucu="Proje, etkin madde veya sorumlu ara" />
        <FiltreDugmesi acik={filtreAcik} onTikla={() => setFiltreAcik(!filtreAcik)} />
      </UstAlan>
      {filtreAcik && <FiltreSatiri filtre={filtre} secenekler={filtreListeleri(satirlar, secenekler)} onDegis={setFiltre} onTemizle={() => setFiltre(BOS_FILTRE)} />}
      <DurumOzeti>
        {durumKartlari(satirlar).map((k) => (
          <DurumOzetKarti key={k.ad} {...k} />
        ))}
      </DurumOzeti>
      <ProjelerTablosu satirlar={gorunen} siralama={siralama} onSirala={setSiralama} secili={secili} onSec={setSecili} />
      {secilen && <ProjeOzetPaneli satir={secilen} surum={satirlar} />}
    </>
  )
}
