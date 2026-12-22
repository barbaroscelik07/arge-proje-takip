import { useEffect, useMemo, useState } from 'react'
import { AramaKutusu, ArtiIkonu, Dugme, DurumOzeti, DurumOzetKarti, FiltreDugmesi, UstAlan, type TabloSirasi } from '@arge/arayuz'
import type { FiltreSecenekleri } from '../../kopru'
import { FiltreSatiri } from './FiltreSatiri'
import { BOS_FILTRE, filtrele, filtreListeleri } from './projeFiltresi'
import { ProjelerTablosu } from './ProjelerTablosu'
import { ProjeOzetPaneli } from './ProjeOzetPaneli'
import { YeniProjePenceresi } from './YeniProjePenceresi'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama ve filtre (F2-27) yalnızca tabloyu süzer.
// F2-27: Tek proje seçiliyken özeti tablonun altında açılır.
// F2-28: Yeni proje oluşunca tabloda seçilir ve özeti açılır; arama ve filtre onu gizlemesin diye temizlenir. Bakımda ve
// kapanışta (duzenlemeAcik false) yeni proje açılamaz.
export function ProjelerEkrani({ satirlar, duzenlemeAcik }: { satirlar: readonly ProjeSatiri[]; duzenlemeAcik: boolean }) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [filtreAcik, setFiltreAcik] = useState(false)
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>({ turler: [], kisiler: [] })
  const [yeniProjeAcik, setYeniProjeAcik] = useState(false)
  const gorunen = useMemo(() => sirala(filtrele(ara(satirlar, aranan), filtre), siralama), [satirlar, aranan, filtre, siralama])
  const secilen = secili.length === 1 ? gorunen.find((s) => s.kimlik === secili[0]) : undefined

  // Seçenekler satır açıldıkça alınır (kişi listesi Kontrol Paneli'nden değişebilir).
  useEffect(() => {
    if (filtreAcik) void window.arge.filtreSecenekleri().then(setSecenekler)
  }, [filtreAcik])

  const olusturuldu = (kimlik: string): void => {
    setYeniProjeAcik(false)
    setAranan('')
    setFiltre(BOS_FILTRE)
    setSecili([kimlik])
  }

  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu">
        <AramaKutusu metin={aranan} onDegis={setAranan} ipucu="Proje, etkin madde veya sorumlu ara" />
        <FiltreDugmesi acik={filtreAcik} onTikla={() => setFiltreAcik(!filtreAcik)} />
        <Dugme tur="ana" buyuk ikon={<ArtiIkonu />} kapali={!duzenlemeAcik} onTikla={() => setYeniProjeAcik(true)}>
          Yeni Proje
        </Dugme>
      </UstAlan>
      {filtreAcik && <FiltreSatiri filtre={filtre} secenekler={filtreListeleri(satirlar, secenekler)} onDegis={setFiltre} onTemizle={() => setFiltre(BOS_FILTRE)} />}
      <DurumOzeti>
        {durumKartlari(satirlar).map((k) => (
          <DurumOzetKarti key={k.ad} {...k} />
        ))}
      </DurumOzeti>
      <ProjelerTablosu satirlar={gorunen} siralama={siralama} onSirala={setSiralama} secili={secili} onSec={setSecili} />
      {secilen && <ProjeOzetPaneli satir={secilen} surum={satirlar} />}
      {yeniProjeAcik && <YeniProjePenceresi duzenlemeAcik={duzenlemeAcik} onOlustu={olusturuldu} onVazgec={() => setYeniProjeAcik(false)} />}
    </>
  )
}
