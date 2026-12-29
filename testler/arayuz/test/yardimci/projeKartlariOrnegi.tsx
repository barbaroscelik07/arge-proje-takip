import { useState } from 'react'
import { FiltreCubugu, FiltreMenusu, ProjeGorunumleri, ProjeKartlari, SutunSecimi, UstAlan, type KartProjesi, type KartSutunlari } from '../../../../ortak/arayuz/src/index'

// Projeler · Kartlar'ın uydurma veriyle bütünü (F6-04).
const proje = (kimlik: string, ad: string, ek: Partial<KartProjesi> = {}): KartProjesi => ({
  kimlik,
  ad,
  durum: 'Devam ediyor',
  oncelik: 3,
  genel: { yuzde: 41, metin: '%41' },
  milestone: { yuzde: 31, metin: '5/16' },
  siradaki: { ad: 'Hammadde analizleri', planlananBitis: '2027-01-20' },
  geciken: 0,
  ...ek
})

export const PROJELER: KartProjesi[] = [
  proje('a', 'Ürün A 10 mg', { geciken: 2 }),
  proje('b', 'Ürün B 10 mg', { oncelik: 1 }),
  proje('c', 'Ürün Ç 5 mg', { oncelik: null, siradaki: { ad: 'Tarihsiz görev', planlananBitis: null } }),
  proje('d', 'Ürün D', { durum: 'Başlamadı', genel: { yuzde: null, metin: '' } }),
  proje('e', 'Ürün E', { durum: 'Beklemede', geciken: 1 }),
  proje('f', 'Ürün F', { durum: 'Tamamlandı', geciken: 4 }),
  proje('g', 'Ürün G', { durum: 'İptal edildi', geciken: 3 }),
  proje('h', 'Ürün H', { kilitli: true })
]

export function ProjeKartlariOrnegi({ bildir, ilk = PROJELER, ilkSutunlar = 'durum' }: { bildir: (...d: unknown[]) => void; ilk?: KartProjesi[]; ilkSutunlar?: KartSutunlari }) {
  const [projeler, setProjeler] = useState(ilk)
  const [sutunlar, setSutunlar] = useState<KartSutunlari>(ilkSutunlar)
  const degistir = (kimlik: string, ek: Partial<KartProjesi>) => setProjeler((p) => p.map((x) => (x.kimlik === kimlik ? { ...x, ...ek } : x)))
  return (
    <>
      <UstAlan baslik="Projeler" aciklama="Ar-Ge projelerinin güncel durumu" />
      <ProjeGorunumleri secili="kartlar" onSec={(g) => bildir('gorunum', g)}>
        <SutunSecimi secili={sutunlar} onSec={setSutunlar} />
      </ProjeGorunumleri>
      <FiltreCubugu sayi={`${projeler.length} proje`}>
        <FiltreMenusu ad="Tür" secenekler={[]} secili={[]} onDegis={() => {}} />
      </FiltreCubugu>
      <ProjeKartlari
        projeler={projeler}
        sutunlar={sutunlar}
        onAc={(p) => bildir('ac', p)}
        onDurum={(p, durum) => {
          bildir('durum', p, durum)
          degistir(p, { durum })
        }}
        onOncelik={(p, oncelik) => {
          bildir('oncelik', p, oncelik)
          degistir(p, { oncelik })
        }}
      />
    </>
  )
}
