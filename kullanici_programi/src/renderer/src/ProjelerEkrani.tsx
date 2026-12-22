import { useEffect, useMemo, useState } from 'react'
import { AramaKutusu, ArtiIkonu, Dugme, DurumOzeti, DurumOzetKarti, FiltreDugmesi, UstAlan, type TabloSirasi } from '@arge/arayuz'
import type { FiltreSecenekleri, HucreSonucu } from '../../kopru'
import { CakismaSorulari } from './CakismaSorulari'
import { FiltreSatiri } from './FiltreSatiri'
import { BOS_FILTRE, filtrele, filtreListeleri } from './projeFiltresi'
import { ProjelerTablosu } from './ProjelerTablosu'
import { ProjeOzetPaneli } from './ProjeOzetPaneli'
import { hucreDegisikligi, type ProjeDegisikligi } from './tabloAlanlari'
import { YazilmayanHucreler, yazilmayanlar, type YazilmayanHucre } from './YazilmayanHucreler'
import { YeniProjePenceresi } from './YeniProjePenceresi'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama ve filtre (F2-27) yalnızca tabloyu süzer.
// F2-27: Tek proje seçiliyken özeti tablonun altında açılır.
// F2-28: Yeni proje oluşunca tabloda seçilir ve özeti açılır; arama ve filtre onu gizlemesin diye temizlenir. Bakımda ve
// kapanışta (duzenlemeAcik false) yeni proje açılamaz.
// F2-29: Tabloda düzenlenen hücre otomatik kaydedilir. Alanı bu arada başkası değiştirdiyse çakışma penceresi açılır;
// yazılamayan değer tablonun üstünde listelenir.
export interface ProjelerEkraniOzellikleri {
  satirlar: readonly ProjeSatiri[]
  duzenlemeAcik: boolean
  yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>
}

export function ProjelerEkrani({ satirlar, duzenlemeAcik, yaz }: ProjelerEkraniOzellikleri) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [filtreAcik, setFiltreAcik] = useState(false)
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>({ turler: [], kisiler: [] })
  const [yazilmayan, setYazilmayan] = useState<YazilmayanHucre[]>([])
  const [cakismali, setCakismali] = useState<string[]>([]) // çakışma sorusu sorulacak projeler, sırayla
  const [yeniProjeAcik, setYeniProjeAcik] = useState(false)
  const gorunen = useMemo(() => sirala(filtrele(ara(satirlar, aranan), filtre), siralama), [satirlar, aranan, filtre, siralama])
  const secilen = secili.length === 1 ? gorunen.find((s) => s.kimlik === secili[0]) : undefined

  // Seçenekler ekran açılınca ve filtre satırı açıldıkça alınır (kişi listesi Kontrol Paneli'nden değişebilir).
  useEffect(() => {
    void window.arge.filtreSecenekleri().then(setSecenekler)
  }, [filtreAcik])

  const adi = (kimlik: string): string => satirlar.find((s) => s.kimlik === kimlik)?.ad ?? kimlik

  // Bir işlemin değişikliklerini yazar (her proje ayrı kayıt).
  const uygula = async (degisiklikler: ProjeDegisikligi[]): Promise<void> => {
    setYazilmayan([])
    const sonuclar = await Promise.all(degisiklikler.map(async (d) => ({ d, s: await yaz(d) })))
    const yazilamadi = sonuclar.flatMap(({ d, s }) => yazilmayanlar(adi(d.kimlik), d, s))
    if (yazilamadi.length > 0) setYazilmayan((y) => [...y, ...yazilamadi])
    const sorulacak = sonuclar.filter(({ s }) => s.cakisma.length > 0).map(({ d }) => d.kimlik)
    if (sorulacak.length > 0) setCakismali((c) => [...c, ...sorulacak.filter((k) => !c.includes(k))])
  }

  const hucreDuzenlendi: NonNullable<Parameters<typeof ProjelerTablosu>[0]['onDuzenle']> = (kimlik, alan, deger) => {
    const s = satirlar.find((x) => x.kimlik === kimlik)
    const h = s === undefined ? null : hucreDegisikligi(s, alan, deger)
    if (h !== null) void uygula([{ kimlik, hucreler: [h] }])
  }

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
      <YazilmayanHucreler liste={yazilmayan} onKapat={() => setYazilmayan([])} />
      <ProjelerTablosu satirlar={gorunen} siralama={siralama} onSirala={setSiralama} secili={secili} onSec={setSecili} secenekler={secenekler} onDuzenle={duzenlemeAcik ? hucreDuzenlendi : undefined} />
      {secilen && <ProjeOzetPaneli satir={secilen} surum={satirlar} />}
      {cakismali.length > 0 && <CakismaSorulari key={cakismali[0]} kimlik={cakismali[0]} projeAdi={adi(cakismali[0])} onBitti={() => setCakismali((c) => c.filter((k) => k !== cakismali[0]))} />}
      {yeniProjeAcik && <YeniProjePenceresi duzenlemeAcik={duzenlemeAcik} onOlustu={olusturuldu} onVazgec={() => setYeniProjeAcik(false)} />}
    </>
  )
}
