import { useState } from 'react'
import { BasitTablo, BilgiPenceresi, UyariSeridi, zamanYaz } from '@arge/arayuz'
import type { AyrilanKayit } from '../../kopru'
import { panoYaz } from './tabloPanosu'

// F4-17: Program başka bir ortak klasöre bağlandıysa, öncekine yazılamamış değişikliklerin şeridi ve listesi (TASARIM.md
// "Ortak klasörün kimliği ve yerel bilgiler" 5 ve 6). "Tamam" program kapanana kadar gizler; sayı artarsa şerit yine çıkar.
const SUTUNLAR = [
  { kimlik: 'proje', baslik: 'Proje', genislik: '24%', satirBasligi: true, hucre: (s: AyrilanKayit) => s.proje },
  { kimlik: 'alan', baslik: 'Alan', genislik: '34%', hucre: (s: AyrilanKayit) => s.alan },
  { kimlik: 'deger', baslik: 'Değer', hucre: (s: AyrilanKayit) => s.deger },
  { kimlik: 'tarih', baslik: 'Tarih', genislik: '150px', hucre: (s: AyrilanKayit) => zamanYaz(s.tarih) }
]
const panoMetni = (liste: readonly AyrilanKayit[]): string => panoYaz([SUTUNLAR.map((s) => s.baslik), ...liste.map((x) => SUTUNLAR.map((s) => s.hucre(x)))])

export function AyrilanKayitlar({ sayi }: { sayi: number }) {
  const [gorulen, setGorulen] = useState(0) // "Tamam" denince görülen sayı
  const [liste, setListe] = useState<AyrilanKayit[] | null>(null) // açık pencere
  const [kopyalandi, setKopyalandi] = useState(false)
  if (sayi <= gorulen && liste === null) return null
  const goster = (): void => {
    setKopyalandi(false)
    void window.arge.ayrilanKayitlar().then(setListe)
  }
  return (
    <>
      {sayi > gorulen && (
        <UyariSeridi tur="uyari" eylem={[{ ad: 'Göster', onSec: goster }, { ad: 'Tamam', onSec: () => setGorulen(sayi) }]}>
          Program başka bir ortak klasöre bağlandı. Önceki klasöre yazılamamış {sayi} değişiklik bu bilgisayarda saklanıyor.
        </UyariSeridi>
      )}
      {liste !== null && (
        <BilgiPenceresi
          baslik="Önceki klasöre yazılamamış değişiklikler"
          genis
          onKapat={() => setListe(null)}
          eylemler={[{ ad: kopyalandi ? 'Kopyalandı' : 'Kopyala', onSec: () => void navigator.clipboard.writeText(panoMetni(liste)).then(() => setKopyalandi(true), () => undefined) }]}
          altEylem={{
            ad: 'Bir daha gösterme',
            aciklama: 'Kayıtlar silinmez, bu bilgisayarda kalır.',
            onSec: () => void window.arge.ayrilanlariGizle().then(() => setListe(null))
          }}
        >
          <BasitTablo ad="Yazılamamış değişiklikler" sutunlar={SUTUNLAR} satirlar={liste} satirKimligi={(s) => s.kimlik} enAzGenislik={640} />
        </BilgiPenceresi>
      )}
    </>
  )
}
