import { AktarimBitti, AktarimIlerlemesi, AktarimListesi } from '@arge/arayuz'
import type { AktarimIlerlemesi as Ilerleme } from '../../kopru'

// F3-21: "Excel'den aktar" › Aktarım (E3). İlerleme ana süreçten gelir (aktarimIsi.ts); düğmeler ona istek gönderir.
export function AktarimSonuclari({ aktarim, onProjeAc, onProjeler }: { aktarim: Ilerleme; onProjeAc: (kimlik: string) => void; onProjeler: () => void }) {
  const { satirlar, suruyor, durduruluyor } = aktarim
  const sayi = (durum: Ilerleme['satirlar'][number]['durum']): number => satirlar.filter((s) => s.durum === durum).length
  const [aktarilan, aktarilamayan] = [sayi('aktarildi'), sayi('aktarilamadi')]
  const islenen = aktarilan + aktarilamayan
  const yenidenDene = (satir?: string): void => void window.arge.aktarimYenidenDene(satir)
  return (
    <>
      {suruyor ? (
        <AktarimIlerlemesi
          islenen={islenen}
          toplam={satirlar.length}
          aktarilan={aktarilan}
          aktarilamayan={aktarilamayan}
          yuzde={Math.floor((islenen / satirlar.length) * 100)}
          durduruluyor={durduruluyor}
          onDurdur={() => void window.arge.aktarimDurdur()}
        />
      ) : (
        <AktarimBitti aktarilan={aktarilan} aktarilamayan={aktarilamayan} aktarilmayan={sayi('aktarilmadi')} onProjeler={onProjeler} onAktarilamayanlar={() => yenidenDene()} onKalanlar={() => yenidenDene()} />
      )}
      <AktarimListesi
        satirlar={satirlar}
        onAc={(kimlik) => {
          const proje = satirlar.find((s) => s.kimlik === kimlik)?.proje
          if (proje != null) onProjeAc(proje)
        }}
        onYenidenDene={yenidenDene}
      />
    </>
  )
}
