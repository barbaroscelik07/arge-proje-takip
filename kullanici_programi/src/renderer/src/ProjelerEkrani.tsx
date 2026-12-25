import { useEffect, useMemo, useState, type MutableRefObject } from 'react'
import { AramaKutusu, ArtiIkonu, Dugme, DurumOzeti, DurumOzetKarti, FiltreDugmesi, UstAlan, type TabloSirasi } from '@arge/arayuz'
import type { FiltreSecenekleri, HucreSonucu, ProgramDurumu } from '../../kopru'
import { FiltreSatiri } from './FiltreSatiri'
import { BOS_FILTRE, BOS_SECENEKLER, filtrele, filtreListeleri } from './projeFiltresi'
import type { GeriAlinabilir } from './geriAlma'
import { ProjelerTablosu } from './ProjelerTablosu'
import { ProjeOzetPaneli } from './ProjeOzetPaneli'
import { hucreDegisikligi, sutunAdlari, type ProjeDegisikligi } from './tabloAlanlari'
import type { YapistirmaPlani } from './tabloPanosu'
import { TopluDegistirme, useFareBekle } from './TopluDegistirme'
import { useTabloIslemleri } from './useTabloIslemleri'
import { YeniProjePenceresi } from './YeniProjePenceresi'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama ve filtre (F2-27) yalnızca tabloyu süzer.
// F2-27: Tek proje seçiliyken özeti tablonun altında açılır.
// F2-28: Yeni proje oluşunca tabloda seçilir ve özeti açılır; arama ve filtre onu gizlemesin diye temizlenir. Bakımda ve
// kapanışta (duzenlemeAcik false) yeni proje açılamaz.
// F2-29: Tabloda düzenlenen hücre otomatik kaydedilir. Alanı bu arada başkası değiştirdiyse çakışma penceresi açılır;
// yazılamayan değer tablonun üstünde listelenir. F2-30: Birden çok hücre kopyalanıp yapıştırılabilir (tabloPanosu.ts).
// F2-31: En az iki proje seçilince durum ve öncelik toplu değiştirilebilir. F2-32: Ctrl+Z kendi son
// işlemini geri alır.
export interface ProjelerEkraniOzellikleri {
  satirlar: readonly ProjeSatiri[]
  duzenlemeAcik: boolean
  yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>
  gecmis: MutableRefObject<GeriAlinabilir[]>
  onKartAc: (kimlik: string) => void // F2-33
  onAktar: () => void // F3-19: "Excel'den aktar" ekranını açar
  baglanti: ProgramDurumu['baglanti'] | null // F2-53; null: ortak klasör henüz bilinmiyor (yolu soruluyor olabilir)
  gorunur: boolean // F2-33: proje kartı açıkken ekran gizlidir; arama, filtre ve seçim korunur
}

export function ProjelerEkrani({ satirlar, duzenlemeAcik, yaz, gecmis, onKartAc, onAktar, gorunur, baglanti }: ProjelerEkraniOzellikleri) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [filtreAcik, setFiltreAcik] = useState(false)
  const [filtre, setFiltre] = useState(BOS_FILTRE)
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>(BOS_SECENEKLER)
  const [yeniProjeAcik, setYeniProjeAcik] = useState(false)
  const gorunen = useMemo(() => sirala(filtrele(ara(satirlar, aranan), filtre), siralama), [satirlar, aranan, filtre, siralama])
  const secilen = secili.length === 1 ? gorunen.find((s) => s.kimlik === secili[0]) : undefined
  const secilenler = gorunen.filter((s) => secili.includes(s.kimlik)) // arama ve filtrenin gizlediği proje toplu değiştirilmez
  const topluAcik = useFareBekle(duzenlemeAcik && secilenler.length > 1)

  // Seçenekler ekran açılınca ve filtre satırı açıldıkça alınır (kişi listesi Kontrol Paneli'nden değişebilir).
  useEffect(() => {
    void window.arge.filtreSecenekleri().then(setSecenekler)
  }, [filtreAcik])

  // F2-53: Ortak klasör sorulurken Yeni Proje'ye basıldıysa pencere, klasör seçilince kendiliğinden açılır; seçilmediyse açılmaz.
  useEffect(() => {
    if (baglanti !== null && baglanti !== 'hazır' && baglanti !== 'ulaşılamıyor') setYeniProjeAcik(false)
  }, [baglanti])

  const { baslat, uyarilar, pencereler } = useTabloIslemleri(satirlar, duzenlemeAcik && gorunur, yaz, gecmis)

  const hucreDuzenlendi: NonNullable<Parameters<typeof ProjelerTablosu>[0]['onDuzenle']> = (kimlik, alan, deger) => {
    const s = satirlar.find((x) => x.kimlik === kimlik)
    const h = s === undefined ? null : hucreDegisikligi(s, alan, deger)
    if (h !== null) baslat({ degisiklikler: [{ kimlik, hucreler: [h] }] })
  }

  const yapistirildi = ({ degisiklikler, yazilmayan }: YapistirmaPlani): void =>
    baslat({ degisiklikler, yazilmayan, onay: { baslik: 'Yapıştırılan değerler yazılsın mı?', metin: `${degisiklikler.length} projede değişecek sütunlar: ${sutunAdlari(degisiklikler)}.` } })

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
        <Dugme buyuk kapali={!duzenlemeAcik} onTikla={onAktar}>
          Excel'den aktar
        </Dugme>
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
      {uyarilar}
      {topluAcik && duzenlemeAcik && secilenler.length > 0 && <TopluDegistirme secilen={secilenler} onIslem={baslat} />}
      <ProjelerTablosu satirlar={gorunen} siralama={siralama} onSirala={setSiralama} secili={secili} onSec={setSecili} secenekler={secenekler} onDuzenle={duzenlemeAcik ? hucreDuzenlendi : undefined} onYapistir={duzenlemeAcik ? yapistirildi : undefined} />
      {secilen && <ProjeOzetPaneli satir={secilen} surum={satirlar} onAc={() => onKartAc(secilen.kimlik)} />}
      {gorunur && pencereler}
      {yeniProjeAcik && baglanti !== null && <YeniProjePenceresi duzenlemeAcik={duzenlemeAcik} onOlustu={olusturuldu} onVazgec={() => setYeniProjeAcik(false)} />}
    </>
  )
}
