import { useEffect, useState, type ReactNode } from 'react'
import { KapaliNedeni, RaporAlPenceresi, RaporSonucu, type RaporTuru } from '@arge/arayuz'
import type { RaporDurumu, RaporIstegi } from '../../kopru'
import { durumRaporuKapsami, raporAdi } from '../../raporAdi'
import { bugunTarihi, sirala, type ProjeSatiri } from './projelerListesi'

// F4-11, F4-12: Rapor alma (TASARIM.md "Raporlar › Ortak kurallar" 2–7, 11): "Rapor al" penceresi ve sonuç satırı. Raporu ana süreç
// hazırlar (main/raporIsi.ts); kullanıcı o sırada çalışmayı sürdürür. Çöpteki projeler hiç girmez.
export interface Raporlar {
  hazirlaniyor: boolean // "Rapor al" düğmeleri soluktur
  // projeler: karttan ve seçim satırından seçilmiş gelenler; verilmezse (Raporlar ekranı) pencerede listeden seçilir.
  al: (rapor: RaporTuru, projeler?: readonly string[]) => void
  sonuc: ReactNode // açık olan ekranın en üstünde durur
  pencere: ReactNode
}

// Dosyanın pencerede görünen adı. Çok dosyada proje adının yerine "<proje adı>" yazar.
function dosyasi({ rapor, icerik }: Pick<RaporIstegi, 'rapor' | 'icerik'>, adlar: readonly string[]): { sayi: number; ad: string } {
  const gun = bugunTarihi()
  const yaz = (neyin: string): string => {
    const { ad, uzanti } = raporAdi(rapor, neyin, gun)
    return ad + uzanti
  }
  if (rapor === 'durum') return { sayi: 1, ad: yaz(durumRaporuKapsami(adlar, icerik)) }
  return adlar.length === 1 ? { sayi: 1, ad: yaz(adlar[0]) } : { sayi: adlar.length, ad: yaz('PROJE').replace('PROJE', '<proje adı>') }
}

export function useRaporlar(tumu: readonly ProjeSatiri[], agaUlasilamiyor: boolean): Raporlar {
  const [durum, setDurum] = useState<RaporDurumu | null>(null)
  const [acik, setAcik] = useState<{ rapor: RaporTuru; projeler?: readonly string[]; klasor: string } | null>(null)
  useEffect(() => {
    const oku = (): void => void window.arge.raporDurumu?.().then(setDurum)
    oku()
    return window.arge.raporDegisti?.(oku)
  }, [])
  const hazirlaniyor = durum?.durum === 'hazirlaniyor'
  const satirlar = sirala(tumu.filter((s) => s.copte === null), null)
  const kapat = (): void => setAcik(null)
  const pencere = ({ rapor, projeler, klasor }: NonNullable<typeof acik>): ReactNode => {
    const secilebilen = projeler === undefined ? satirlar : satirlar.filter((s) => projeler.includes(s.kimlik))
    // Rapor, program salt okunurken de alınır: "Şu an kaydedilemez" yazısı bu pencerede çıkmaz.
    return (
      <KapaliNedeni.Provider value={null}>
        <RaporAlPenceresi
          rapor={rapor}
          projeler={secilebilen.map(({ kimlik, ad }) => ({ kimlik, ad }))}
          secilir={projeler === undefined}
          butunSayisi={satirlar.length}
          klasor={klasor}
          onKlasorSec={() => void window.arge.raporKlasoruSec().then((k) => setAcik((a) => a && { ...a, klasor: k }))}
          dosya={(s) => dosyasi({ rapor, icerik: s.icerik }, s.kapsam === 'butun' ? satirlar.map((x) => x.ad) : satirlar.filter((x) => s.projeler.includes(x.kimlik)).map((x) => x.ad))}
          agaUlasilamiyor={agaUlasilamiyor}
          onOnay={(s) => {
            kapat()
            void window.arge.raporAl({ rapor, ...s })
          }}
          onVazgec={kapat}
        />
      </KapaliNedeni.Provider>
    )
  }
  return {
    hazirlaniyor,
    al: (rapor, projeler) => void window.arge.raporKlasoru().then((klasor) => setAcik({ rapor, projeler, klasor })),
    sonuc: durum && <RaporSonucu sonuc={durum} onDosyaAc={() => void window.arge.raporAc('dosya')} onKlasorAc={() => void window.arge.raporAc('klasor')} onKapat={() => void window.arge.raporKapat()} />,
    pencere: acik && pencere(acik)
  }
}
