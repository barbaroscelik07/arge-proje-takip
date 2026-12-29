import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { AramaKutusu, ArtiIkonu, BosHal, Dugme, DurumOzeti, DurumOzetKarti, RaporAlMenusu, UstAlan, type TabloSirasi } from '@arge/arayuz'
import type { FiltreSecenekleri, HucreSonucu, ProgramDurumu } from '../../kopru'
import { FiltreSatiri } from './FiltreSatiri'
import { BOS_FILTRE, BOS_SECENEKLER, filtrele, filtreMenuleri, secimVar, turListesi } from './projeFiltresi'
import type { GeriAlinabilir } from './geriAlma'
import type { CopKutusu } from './useCopKutusu'
import type { Raporlar } from './useRaporlar'
import { duzenlenenSatir, ProjelerTablosu, useDuzenlenenSatir } from './ProjelerTablosu'
import { hucreDegisikligi, sutunAdlari, type ProjeDegisikligi } from './tabloAlanlari'
import type { YapistirmaPlani } from './tabloPanosu'
import { TopluDegistirme, useFareBekle, useTabloYerinde } from './TopluDegistirme'
import { useProjeFiltresi } from './useProjeFiltresi'
import { useTabloIslemleri } from './useTabloIslemleri'
import { useSaltOkunurGecisi } from './yarimYazi'
import { YeniProjePenceresi } from './YeniProjePenceresi'
import { ara, durumKartlari, sirala, type ProjeSatiri } from './projelerListesi'

// F2-26: Projeler ekranı (A4; BT-030). Kartlar bütün projeleri sayar; arama ve filtre (F4-26) yalnızca tabloyu süzer.
// F4-27: Tıklanan projenin özeti satırının hemen altında açılır; açık olduğunu ortak tablo tutar (karttan dönünce de açıktır).
// F2-28: Yeni proje oluşunca tabloda seçilir ve özeti açılır; arama ve filtre onu gizlemesin diye temizlenir. Bakımda ve
// kapanışta (duzenlemeAcik false) yeni proje açılamaz.
// F2-29: Tabloda düzenlenen hücre otomatik kaydedilir. Alanı bu arada başkası değiştirdiyse çakışma penceresi açılır;
// yazılamayan değer tablonun üstünde listelenir. F2-30: Birden çok hücre kopyalanıp yapıştırılabilir (tabloPanosu.ts).
// F2-31: En az iki proje seçilince durum ve öncelik toplu değiştirilebilir. F2-32: Ctrl+Z kendi son
// işlemini geri alır.
// F3-24, F4-26: Çöp kutusundaki projeler listede, kartlarda ve filtre seçeneklerinde yer almaz; "Çöp kutusu" düğmesi yalnızca
// onları, salt okunur gösterir (en son taşınan üstte). Arama ve filtre orada da çalışır.
export interface ProjelerEkraniOzellikleri {
  satirlar: readonly ProjeSatiri[] // çöp kutusundakiler dahil
  duzenlemeAcik: boolean
  yaz: (d: ProjeDegisikligi) => Promise<HucreSonucu>
  gecmis: MutableRefObject<GeriAlinabilir[]>
  onKartAc: (kimlik: string) => void // F2-33
  onAktar: () => void // F3-19: "Excel'den aktar" ekranını açar
  listeBilinmiyor: boolean // F3-45
  baglanti: ProgramDurumu['baglanti'] | null // F2-53; null: ortak klasör henüz bilinmiyor (yolu soruluyor olabilir)
  cop: CopKutusu
  raporlar: Raporlar // F4-11: seçim satırında ve satırın "⋯" menüsünde "Rapor al"
  gorunur: boolean // F2-33: proje kartı açıkken ekran gizlidir; arama, filtre ve seçim korunur
}

const COP_SIRASI: TabloSirasi = { sutun: 'copte', yon: 'azalan' }

export function ProjelerEkrani({ satirlar: tumu, cop, duzenlemeAcik, yaz, gecmis, onKartAc, onAktar, gorunur, baglanti, listeBilinmiyor, raporlar }: ProjelerEkraniOzellikleri) {
  const [aranan, setAranan] = useState('')
  const [siralama, setSiralama] = useState<TabloSirasi | null>(null)
  const [secili, setSecili] = useState<string[]>([])
  const [filtre, setFiltre] = useProjeFiltresi()
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>(BOS_SECENEKLER)
  const [yeniProjeAcik, setYeniProjeAcik] = useState(false)
  const [copAcik, setCopAcik] = useState(false)
  const [yeniProje, setYeniProje] = useState<string>()
  const satirlar = useMemo(() => tumu.filter((s) => s.copte === null), [tumu])
  const listedekiler = useMemo(() => (copAcik ? tumu.filter((s) => s.copte !== null) : satirlar), [tumu, satirlar, copAcik])
  const etkinSiralama = siralama ?? (copAcik ? COP_SIRASI : null)
  const bulunan = useMemo(() => ara(listedekiler, aranan), [listedekiler, aranan])
  const duzenlenen = useDuzenlenenSatir()?.kimlik // başkasının değişikliğiyle filtreden çıksa da yazılırken listeden kalkmaz
  const gorunen = useMemo(() => {
    const uyan = new Set(filtrele(bulunan, filtre))
    return sirala(listedekiler.filter((s) => uyan.has(s) || s.kimlik === duzenlenen), etkinSiralama)
  }, [listedekiler, bulunan, filtre, duzenlenen, etkinSiralama])
  const menuler = useMemo(() => filtreMenuleri(listedekiler, bulunan, filtre, secenekler), [listedekiler, bulunan, filtre, secenekler])
  const turler = useMemo(() => turListesi(satirlar, secenekler), [satirlar, secenekler])
  const secilenler = gorunen.filter((s) => secili.includes(s.kimlik)) // arama ve filtrenin gizlediği proje toplu değiştirilmez
  const topluAcik = useFareBekle(duzenlemeAcik && secilenler.length > 0)
  const alanlarla = useFareBekle(duzenlemeAcik && !copAcik && secilenler.length > 1) // satırın yüksekliği de fareyi bekler
  const bilinmiyor = listeBilinmiyor && tumu.length === 0 // F3-45
  const secimSatiri = useRef<HTMLDivElement>(null)
  useTabloYerinde(secimSatiri, gorunur)
  const copuAc = (acik: boolean): void => {
    setCopAcik(acik)
    setSiralama(null)
    setSecili([])
  }

  // Seçenekler ekran açılınca ve karttan ya da aktarımdan dönülünce alınır.
  useEffect(() => {
    if (gorunur) void window.arge.filtreSecenekleri().then(setSecenekler)
  }, [gorunur])

  // F2-53: Ortak klasör sorulurken Yeni Proje'ye basıldıysa pencere, klasör seçilince kendiliğinden açılır; seçilmediyse açılmaz.
  useEffect(() => {
    if (baglanti !== null && baglanti !== 'hazır' && baglanti !== 'ulaşılamıyor') setYeniProjeAcik(false)
  }, [baglanti])

  const { baslat, uyarilar, pencereler } = useTabloIslemleri(tumu, duzenlemeAcik && gorunur, yaz, gecmis, cop.geriAl)

  const tablo = useRef<HTMLDivElement>(null)
  const tabloAcik = useSaltOkunurGecisi(duzenlemeAcik, tablo) // F3-42
  const hucreDuzenlendi: NonNullable<Parameters<typeof ProjelerTablosu>[0]['onDuzenle']> = (kimlik, alan, deger) => {
    // F3-50: Değer, kutu açılırken görülene göre verilir; bu arada başkasının yazdığı ezilmez.
    const acik = duzenlenenSatir()
    const s = acik?.kimlik === kimlik ? acik : satirlar.find((x) => x.kimlik === kimlik)
    const h = s === undefined ? null : hucreDegisikligi(s, alan, deger)
    if (h !== null) baslat({ degisiklikler: [{ kimlik, hucreler: [h] }] })
  }

  const yapistirildi = ({ degisiklikler, yazilmayan }: YapistirmaPlani): void =>
    baslat({ degisiklikler, yazilmayan, onay: { baslik: 'Yapıştırılan değerler yazılsın mı?', metin: `${degisiklikler.length} projede değişecek sütunlar: ${sutunAdlari(degisiklikler)}.` } })

  const olusturuldu = (kimlik: string): void => {
    setYeniProjeAcik(false)
    setAranan('')
    setFiltre(BOS_FILTRE)
    copuAc(false)
    setSecili([kimlik])
    setYeniProje(kimlik)
  }

  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu">
        <AramaKutusu metin={aranan} onDegis={setAranan} ipucu="Proje, etkin madde veya sorumlu ara" />
        <Dugme buyuk kapali={!duzenlemeAcik} onTikla={onAktar}>
          Excel'den aktar
        </Dugme>
        <Dugme tur="ana" buyuk ikon={<ArtiIkonu />} kapali={!duzenlemeAcik} onTikla={() => setYeniProjeAcik(true)}>
          Yeni Proje
        </Dugme>
      </UstAlan>
      {!bilinmiyor && (
        <DurumOzeti>
          {durumKartlari(satirlar).map((k) => (
            <DurumOzetKarti key={k.ad} {...k} />
          ))}
        </DurumOzeti>
      )}
      {uyarilar}
      {cop.seritler}
      {topluAcik && duzenlemeAcik && secilenler.length > 0 && (
        <div ref={secimSatiri}>
          <TopluDegistirme
            secilen={secilenler}
            onIslem={baslat}
            alanlarla={alanlarla && !copAcik}
            menu={copAcik ? undefined : <RaporAlMenusu onRapor={(rapor) => raporlar.al(rapor, secilenler.map((s) => s.kimlik))} hazirlaniyor={raporlar.hazirlaniyor} />}
            eylem={copAcik ? { ad: 'Geri yükle', onSec: () => cop.geriYukle(secilenler.map((s) => s.kimlik)) } : { ad: 'Çöp kutusuna taşı', onSec: () => cop.tasi(secilenler.map((s) => s.kimlik)) }}
          />
        </div>
      )}
      <FiltreSatiri filtre={filtre} menuler={menuler} onDegis={setFiltre} sayi={bilinmiyor ? null : gorunen.length} copAcik={copAcik} copSayisi={tumu.length - satirlar.length} onCop={copuAc} />
      {copAcik && listedekiler.length === 0 ? (
        <BosHal baslik="Çöp kutusunda proje yok." />
      ) : listedekiler.length > 0 && gorunen.length === 0 && secimVar(filtre) ? (
        <BosHal baslik="Bu seçime uyan proje yok.">
          <Dugme onTikla={() => setFiltre(BOS_FILTRE)}>Temizle</Dugme>
        </BosHal>
      ) : (
        <div ref={tablo} style={{ display: 'contents' }}>
          <ProjelerTablosu
            key={String(copAcik)}
            satirlar={gorunen}
            siralama={etkinSiralama}
            onSirala={setSiralama}
            secili={secili}
            onSec={setSecili}
            turler={turler}
            secenekler={secenekler}
            onDuzenle={tabloAcik && !copAcik ? hucreDuzenlendi : undefined}
            onYapistir={duzenlemeAcik && !copAcik ? yapistirildi : undefined}
            copte={copAcik}
            onKartAc={onKartAc}
            ozetSurumu={tumu}
            acilacakOzet={yeniProje}
            onOzetAcildi={() => setYeniProje(undefined)}
            satirMenusu={
              copAcik
                ? duzenlemeAcik
                  ? { islemler: ['geriYukle'], onSec: (kimlik) => cop.geriYukle([kimlik]) }
                  : undefined
                : {
                    islemler: ['raporAl', ...(duzenlemeAcik ? ['copeTasi' as const] : [])],
                    onSec: (kimlik) => cop.tasi([kimlik]),
                    onRapor: (kimlik, rapor) => raporlar.al(rapor, [kimlik]),
                    kapali: () => (raporlar.hazirlaniyor ? ['raporAl'] : [])
                  }
            }
          />
        </div>
      )}
      {gorunur && pencereler}
      {yeniProjeAcik && baglanti !== null && <YeniProjePenceresi duzenlemeAcik={duzenlemeAcik} onOlustu={olusturuldu} onVazgec={() => setYeniProjeAcik(false)} />}
    </>
  )
}
