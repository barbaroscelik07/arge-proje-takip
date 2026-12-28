import { Fragment, useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react'
import { AdListesi, OnayPenceresi, UyariSeridi } from '@arge/arayuz'
import type { CopSonucu } from '../../kopru'
import type { CopIslemi, GeriAlinabilir } from './geriAlma'
import type { ProjeSatiri } from './projelerListesi'
import { SEBEPLER } from './YazilmayanHucreler'

// F3-24: Projeleri çöp kutusuna taşıma ve geri yükleme (TASARIM.md "Projeyi çöp kutusuna taşıma"). Projeler listesi ve
// proje kartı aynı işlemi kullanır; onay penceresi hangi ekrandan istendiyse orada, sonuç şeritleri listede görünür.
export interface CopKutusu {
  tasi: (kimlikler: string[], sonra?: () => void) => void // önce sorar; sonra: onaylanınca
  geriYukle: (kimlikler: string[]) => void // sorulmaz
  geriAl: (i: CopIslemi) => boolean // listedeki geri alma (Ctrl+Z); projelerin hepsi zaten eski yerindeyse false
  pencere: ReactNode
  seritler: ReactNode
}

interface Soru {
  kimlikler: string[]
  geriAlinan?: CopIslemi
  sonra?: () => void
}

export function useCopKutusu(satirlar: readonly ProjeSatiri[], duzenlemeAcik: boolean, gecmis: MutableRefObject<GeriAlinabilir[]>): CopKutusu {
  const [soru, setSoru] = useState<Soru | null>(null)
  const [tasinan, setTasinan] = useState<{ islem: CopIslemi; kimlikler: string[] } | null>(null) // "3 proje çöp kutusuna taşındı · Geri al"; kimlikler: sonradan geri yüklenmeyenler
  const [yazilmayan, setYazilmayan] = useState<{ copte: boolean; yazi: string }[]>([])
  const adi = (kimlik: string): string => satirlar.find((s) => s.kimlik === kimlik)?.ad ?? kimlik

  // Projenin istenen son yeri. İşlemler sırayla yazıldığı için liste geriden gelir; sonucu gelip listede de görünene kadar
  // geçerli olan budur. Yoksa Ctrl+Z, süren işlemi yapılmamış sayıp bir öncekini geri alırdı.
  const sonIstek = useRef(new Map<string, CopIslemi>())
  const sonSatirlar = useRef(satirlar)
  sonSatirlar.current = satirlar
  const listede = (kimlik: string): boolean => sonSatirlar.current.find((s) => s.kimlik === kimlik)?.copte != null
  const copteMi = (kimlik: string): boolean => sonIstek.current.get(kimlik)?.copte ?? listede(kimlik)
  const gorunenleriBirak = (): void => sonIstek.current.forEach((i, k) => void (i.bitti && listede(k) === i.copte && sonIstek.current.delete(k)))
  useEffect(gorunenleriBirak, [satirlar])

  const uygula = async (kimlikler: string[], copte: boolean, geriAlinan?: CopIslemi): Promise<void> => {
    setYazilmayan([])
    // Geçmiş, sonuç beklenmeden değişir: işlem sürerken basılan Ctrl+Z de doğru işlemi geri alır.
    const islem: CopIslemi = { kimlikler, copte }
    gecmis.current = geriAlinan === undefined ? [...gecmis.current, islem] : gecmis.current.filter((g) => g !== geriAlinan)
    kimlikler.forEach((k) => sonIstek.current.set(k, islem))
    if (!copte) {
      setTasinan((t) => {
        const kalan = t?.kimlikler.filter((k) => !kimlikler.includes(k)) ?? []
        return t === null || kalan.length === 0 ? null : { ...t, kimlikler: kalan }
      })
    }
    const s = await window.arge.copKutusu({ kimlikler, copte }).catch((): CopSonucu => ({ yapilan: [], yazilmayan: kimlikler.map((kimlik) => ({ kimlik, hata: 'BEKLENMEYEN' })) }))
    islem.kimlikler = s.yapilan
    if (s.yapilan.length === 0) gecmis.current = gecmis.current.filter((g) => g !== islem)
    for (const { kimlik } of s.yazilmayan) if (sonIstek.current.get(kimlik) === islem) sonIstek.current.delete(kimlik)
    const tasindi = copte ? s.yapilan.filter((k) => sonIstek.current.get(k) === islem) : [] // bu sırada geri alınanlar sayılmaz
    if (tasindi.length > 0) setTasinan({ islem, kimlikler: tasindi })
    islem.bitti = true
    gorunenleriBirak()
    // Sıradaki işlem de yazılamadıysa öncekinin nedenleri silinmez.
    setYazilmayan((y) => [...y, ...s.yazilmayan.map(({ kimlik, hata }) => ({ copte, yazi: SEBEPLER[hata] === undefined ? adi(kimlik) : `${adi(kimlik)} (${SEBEPLER[hata]})` }))])
  }
  const geriAl = (i: CopIslemi): boolean => {
    if (!i.kimlikler.some((k) => copteMi(k) === i.copte)) return false
    if (i.copte) void uygula(i.kimlikler, false, i)
    else setSoru({ kimlikler: i.kimlikler, geriAlinan: i })
    return true
  }

  return {
    tasi: (kimlikler, sonra) => setSoru({ kimlikler, sonra }),
    geriYukle: (kimlikler) => void uygula(kimlikler, false),
    geriAl,
    pencere: soru !== null && (
      <OnayPenceresi
        baslik={`${soru.kimlikler.length} proje çöp kutusuna taşınsın mı?`}
        onayAdi="Çöp kutusuna taşı"
        onayKapali={!duzenlemeAcik} // pencere açıkken bakım başladıysa
        onOnay={() => {
          setSoru(null)
          void uygula(soru.kimlikler, true, soru.geriAlinan)
          soru.sonra?.()
        }}
        onVazgec={() => setSoru(null)}
      >
        <AdListesi adlar={soru.kimlikler.map(adi)} nesne="proje" />
        Projeler silinmez, çöp kutusundan geri yüklenebilir.
      </OnayPenceresi>
    ),
    seritler: (
      <>
        {yazilmayan.length > 0 && (
          <UyariSeridi tur="uyari" eylem={{ ad: 'Kapat', onSec: () => setYazilmayan([]) }}>
            {[true, false].map((copte) => {
              const adlar = yazilmayan.filter((y) => y.copte === copte).map((y) => y.yazi)
              return (
                adlar.length > 0 && (
                  <Fragment key={String(copte)}>
                    {copte ? 'Çöp kutusuna taşınamayan projeler:' : 'Geri yüklenemeyen projeler:'}
                    <AdListesi adlar={adlar} nesne="proje" enCok={adlar.length} />
                  </Fragment>
                )
              )
            })}
          </UyariSeridi>
        )}
        {tasinan !== null && (
          <UyariSeridi tur="bilgi" eylem={[...(duzenlemeAcik ? [{ ad: 'Geri al', onSec: () => void uygula(tasinan.kimlikler, false, tasinan.islem) }] : []), { ad: 'Kapat', onSec: () => setTasinan(null) }]}>
            {tasinan.kimlikler.length} proje çöp kutusuna taşındı
          </UyariSeridi>
        )}
      </>
    )
  }
}
