import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { KapaliNedeni, ProgramCercevesi } from '@arge/arayuz'
import type { OzetSatiri, ProgramDurumu } from '../../kopru'
import { AktarimEkrani } from './AktarimEkrani'
import { AyrilanKayitlar } from './AyrilanKayitlar'
import { programNedeni, useKlasorDegisimi } from './kapaliNedeni'
import { KapanisSorusu } from './KapanisSorusu'
import { KisiselAyarlar } from './KisiselAyarlar'
import { KlasorSorusuPenceresi } from './KlasorSorusu'
import { Menu, type Ekran } from './Menu'
import { ProjeKarti } from './ProjeKarti'
import { ProjelerEkrani } from './ProjelerEkrani'
import { projeSatiri } from './projelerListesi'
import { RaporlarEkrani } from './RaporlarEkrani'
import { duzenlenenSatir } from './ProjelerTablosu'
import { Uyarilar } from './Uyarilar'
import { duzenlemeAcik, listeBilinmiyor, uyarilar } from './uyariKurallari'
import { useCopKutusu } from './useCopKutusu'
import { useRaporlar } from './useRaporlar'
import { useTabloSatirlari } from './useTabloSatirlari'
import { useYaziIstegi, YarimYaziSeritleri, yaziyiAl } from './yarimYazi'

// F2-26: Programın çerçevesi: solda kenar menü (logo, imza, kayıt ve ağ durumu), sağda uyarılar ve Projeler ekranı.
// F2-33: Açılan projenin kartı Projeler ekranının yerinde görünür; ekran arkada gizli kalır, geri dönünce arama, filtre,
// seçim ve kaydırma yeri korunur.
// F3-19: "Excel'den aktar" ekranı da öyledir. Cevaplar verilmişse ekrandan çıkarken sorulur (AktarimEkrani). F3-21: Aktarım
// başka ekrana geçilince de sürer.
// F3-18: Excel'den aktarımı yazılan projenin kartı o sırada salt okunurdur; bitince kart yeniden okunur.
// F4-11: Menüden başka bir ekrana geçilince açık kart ve "Excel'den aktar" ekranı kapanır; Projeler ekranı arkada durur.
// Program durumu (F2-23) ve özetler (F2-22) ana süreçten gelir; değişince yenilenir.
export function Uygulama() {
  const [durum, setDurum] = useState<ProgramDurumu | null>(null)
  const [ozetler, setOzetler] = useState<OzetSatiri[]>([])
  const liste = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const oku = (): void => void window.arge.programDurumu().then(setDurum)
    oku()
    return window.arge.durumDegisti(oku)
  }, [])
  useEffect(() => {
    let son = 0 // art arda okumalarda geç gelen eski yanıt kullanılmaz (F2-61)
    const oku = (): void => {
      const bu = ++son
      void window.arge.ozetler().then((o) => {
        const goster = (): false | void => bu === son && setOzetler(o)
        // F3-42: Düzenlenen hücrenin projesi çöpe taşındıysa satır kalkmadan önce yazı alınır.
        const acik = duzenlenenSatir()
        if (acik === null || o.some((s) => s.kimlik === acik.kimlik && projeSatiri(s).copte === null)) return goster()
        return yaziyiAl(liste.current).then(goster)
      })
    }
    oku()
    return window.arge.ozetlerDegisti(oku)
  }, [])
  const { satirlar, yaz, gecmis } = useTabloSatirlari(ozetler, durum)
  const klasorDegisti = useKlasorDegisimi() // F3-43
  const duzenleme = duzenlemeAcik(durum) && klasorDegisti === null
  const cop = useCopKutusu(satirlar, duzenleme, gecmis) // F3-24
  const [acikProje, setAcikProje] = useState<string | null>(null)
  const kapanisSorusu = useYaziIstegi(acikProje) // F3-42, F3-51
  const listeninYeri = useRef(0)
  const kartAc = (kimlik: string): void => {
    listeninYeri.current = document.documentElement.scrollTop
    setAcikProje(kimlik)
  }
  const kartKapat = (): void => setAcikProje(null)
  const [aktarimAcik, setAktarimAcik] = useState(false)
  const aktarimdanCik = useRef<(sonra: () => void) => void>(() => undefined)
  const [ekran, setEkran] = useState<Ekran>('projeler')
  const raporlar = useRaporlar(satirlar, listeBilinmiyor(durum)) // F4-11
  const aktarimiAc = (): void => {
    listeninYeri.current = document.documentElement.scrollTop
    setAktarimAcik(true)
  }
  const ekranaGec = (yeni: Ekran): void => {
    const gec = (): void => {
      if (listeGorunur) listeninYeri.current = document.documentElement.scrollTop
      kartKapat()
      setEkran(yeni)
    }
    if (aktarimAcik) aktarimdanCik.current(gec)
    else gec()
  }
  const listeGorunur = ekran === 'projeler' && acikProje === null && !aktarimAcik
  useLayoutEffect(() => {
    document.documentElement.scrollTop = listeGorunur ? listeninYeri.current : 0
  }, [listeGorunur])
  const yazilan = (acikProje !== null && durum?.yazilanSayisi?.[acikProje]) || 0
  const surum = `${durum?.sonYenileme}|${yazilan}` // ağ yenilenince ve açık projenin kaydı yazılınca (F3-54) kart yeniden okunur
  const acikSatir = satirlar.find((s) => s.kimlik === acikProje)
  const aktariliyor = acikProje !== null && durum?.aktarilanProjeler?.includes(acikProje) === true

  return (
    <KapaliNedeni.Provider value={klasorDegisti ?? programNedeni(durum)}>
      <ProgramCercevesi menu={<Menu durum={durum} satirlar={satirlar} ekran={ekran} onSec={ekranaGec} />}>
        {raporlar.sonuc}
        <Uyarilar liste={durum === null ? [] : uyarilar(durum)} />
        <AyrilanKayitlar sayi={durum?.ayrilanSayisi ?? 0} />
        <YarimYaziSeritleri />
        <div ref={liste} style={{ display: listeGorunur ? 'contents' : 'none' }}>
          <ProjelerEkrani satirlar={satirlar} duzenlemeAcik={duzenleme} yaz={yaz} gecmis={gecmis} onKartAc={kartAc} onAktar={aktarimiAc} cop={cop} gorunur={listeGorunur} baglanti={durum?.baglanti ?? null} listeBilinmiyor={listeBilinmiyor(durum)} raporlar={raporlar} />
        </div>
        {ekran === 'raporlar' && <RaporlarEkrani raporlar={raporlar} />}
        {ekran === 'ayarlar' && <KisiselAyarlar degistirilemez={durum === null || durum.kaydediliyor || durum.aktarim?.suruyor === true || raporlar.hazirlaniyor} yedekYeriSecilebilir={duzenleme && durum?.baglanti === 'hazır'} yedekSurumu={durum?.yedekSurumu} />}
        {acikProje !== null && (
          <ProjeKarti
            key={acikProje}
            kimlik={acikProje}
            ad={acikSatir?.ad ?? acikProje}
            yazilan={yazilan}
            surum={`${surum}${aktariliyor ? ' aktarılıyor' : ''}${acikSatir?.copte ?? ''}`} // çöp kutusu bilgisi değişince de yeniden okunur
            duzenlemeAcik={duzenleme}
            aktariliyor={aktariliyor}
            onProjeler={kartKapat}
            raporlar={raporlar}
            satirCopte={acikSatir?.copte}
            onCopeTasi={() => cop.tasi([acikProje], () => void yaziyiAl(document).then(kartKapat))}
            onGeriYukle={() => cop.geriYukle([acikProje])}
          />
        )}
        {aktarimAcik && (
          <AktarimEkrani
            duzenlemeAcik={duzenleme}
            cikis={aktarimdanCik}
            onKapat={() => setAktarimAcik(false)}
            aktarim={durum?.aktarim ?? null}
            onProjeAc={(kimlik) => {
              setAktarimAcik(false)
              setAcikProje(kimlik)
            }}
          />
        )}
        {cop.pencere}
        {raporlar.pencere}
        <KapanisSorusu durum={durum} />
        <KlasorSorusuPenceresi />
        {kapanisSorusu}
      </ProgramCercevesi>
    </KapaliNedeni.Provider>
  )
}
