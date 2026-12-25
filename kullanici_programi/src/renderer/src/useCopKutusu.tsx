import { useState, type MutableRefObject, type ReactNode } from 'react'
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
  geriAl: (i: CopIslemi) => void // listedeki geri alma (Ctrl+Z)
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
  const [tasinan, setTasinan] = useState<CopIslemi | null>(null) // "3 proje çöp kutusuna taşındı · Geri al"
  const [yazilmayan, setYazilmayan] = useState<{ copte: boolean; liste: string[] } | null>(null)
  const adi = (kimlik: string): string => satirlar.find((s) => s.kimlik === kimlik)?.ad ?? kimlik

  const uygula = async (kimlikler: string[], copte: boolean, geriAlinan?: CopIslemi): Promise<void> => {
    setYazilmayan(null)
    if (!copte) setTasinan((t) => (t === null || t.kimlikler.every((k) => kimlikler.includes(k)) ? null : t))
    // Geçmiş, sonuç beklenmeden değişir: işlem sürerken basılan Ctrl+Z de doğru işlemi geri alır.
    const islem: CopIslemi = { kimlikler, copte }
    gecmis.current = geriAlinan === undefined ? [...gecmis.current, islem] : gecmis.current.filter((g) => g !== geriAlinan)
    const s = await window.arge.copKutusu({ kimlikler, copte }).catch((): CopSonucu => ({ yapilan: [], yazilmayan: kimlikler.map((kimlik) => ({ kimlik, hata: 'BEKLENMEYEN' })) }))
    const olan: CopIslemi = { kimlikler: s.yapilan, copte }
    gecmis.current = gecmis.current.flatMap((g) => (g !== islem ? [g] : olan.kimlikler.length > 0 ? [olan] : []))
    if (copte && olan.kimlikler.length > 0) setTasinan(olan)
    if (s.yazilmayan.length > 0) setYazilmayan({ copte, liste: s.yazilmayan.map(({ kimlik, hata }) => (SEBEPLER[hata] === undefined ? adi(kimlik) : `${adi(kimlik)} (${SEBEPLER[hata]})`)) })
  }
  const geriAl = (i: CopIslemi): void => (i.copte ? void uygula(i.kimlikler, false, i) : setSoru({ kimlikler: i.kimlikler, geriAlinan: i }))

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
        {yazilmayan !== null && (
          <UyariSeridi tur="uyari" eylem={{ ad: 'Kapat', onSec: () => setYazilmayan(null) }}>
            {yazilmayan.copte ? 'Çöp kutusuna taşınamayan projeler:' : 'Geri yüklenemeyen projeler:'}
            <AdListesi adlar={yazilmayan.liste} nesne="proje" enCok={yazilmayan.liste.length} />
          </UyariSeridi>
        )}
        {tasinan !== null && (
          <UyariSeridi tur="bilgi" eylem={[...(duzenlemeAcik ? [{ ad: 'Geri al', onSec: () => geriAl(tasinan) }] : []), { ad: 'Kapat', onSec: () => setTasinan(null) }]}>
            {tasinan.kimlikler.length} proje çöp kutusuna taşındı
          </UyariSeridi>
        )}
      </>
    )
  }
}
