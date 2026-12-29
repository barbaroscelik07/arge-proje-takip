import { useState } from 'react'
import {
  DozDurumlari,
  DozEklePenceresi,
  IlerlemeCubugu,
  OncelikIsareti,
  OrtakBilgiSeridi,
  ProjeAdiHucresi,
  ProjeDurumuEtiketi,
  Tablo,
  TabloKarti,
  type FarkliBilgi,
  type Oncelik,
  type ProjeDurumu
} from '../../../../ortak/arayuz/src/index'

// Aynı ürünün dozları, uydurma veriyle (F6-06).
type Bildir = (...d: unknown[]) => void

interface Satir {
  kimlik: string
  ad: string
  ana?: string // dozun ana projesi
  anaMi?: boolean
  durum: ProjeDurumu
  oncelik: Oncelik
  yuzde: number
}
const SATIRLAR: Satir[] = [
  { kimlik: 'a', ad: 'Ürün A 10 mg', durum: 'Devam ediyor', oncelik: 1, yuzde: 72 },
  { kimlik: 'ana', ad: 'Ürün B Film Tablet', anaMi: true, durum: 'Başlamadı', oncelik: null, yuzde: 46 },
  { kimlik: 'b10', ad: 'Ürün B 10 mg', ana: 'ana', durum: 'Devam ediyor', oncelik: 2, yuzde: 79 },
  { kimlik: 'b20', ad: 'Ürün B 20 mg', ana: 'ana', durum: 'Beklemede', oncelik: 2, yuzde: 58 }
]

export function DozListesiOrnegi({ bildir }: { bildir: Bildir }) {
  const [acik, setAcik] = useState(true)
  return (
    <>
      <OrtakBilgiSeridi onAnaProje={() => bildir('anaProje')} />
      <TabloKarti>
        <Tablo
          yogun
          ad="Projeler"
          enAzGenislik={800}
          satirlar={SATIRLAR.filter((s) => s.ana === undefined || acik)}
          satirKimligi={(s) => s.kimlik}
          vurguluSatir={(s) => s.anaMi === true && acik}
          sutunlar={[
            {
              kimlik: 'ad',
              baslik: 'Proje',
              satirBasligi: true,
              hucre: (s, _, etkin) => <ProjeAdiHucresi ad={s.ad} alt={s.anaMi ? 'Ana proje · 2 doz' : 'Jenerik'} doz={s.ana !== undefined} sekmeDisi={!etkin} {...(s.anaMi ? { acik, onAcKapat: () => setAcik(!acik) } : {})} />
            },
            { kimlik: 'durum', baslik: 'Durum', hucre: (s) => (s.anaMi ? <DozDurumlari sayilar={[{ durum: 'Devam ediyor', sayi: 1 }, { durum: 'İptal edildi', sayi: 1 }, { durum: null, sayi: 2 }]} /> : <ProjeDurumuEtiketi durum={s.durum} />) },
            { kimlik: 'oncelik', baslik: 'Öncelik', hucre: (s) => (s.anaMi ? '—' : <OncelikIsareti oncelik={s.oncelik} />) },
            { kimlik: 'genel', baslik: 'Genel ilerleme', hucre: (s) => <IlerlemeCubugu ad="Genel ilerleme" tur="genel" yuzde={s.yuzde} metin={`%${s.yuzde}`} /> }
          ]}
        />
      </TabloKarti>
    </>
  )
}

export const FARKLAR: FarkliBilgi[] = [
  { kimlik: 'bcs', yer: 'Etkin madde · BCS sınıfı', degerler: ['II', 'IV'] },
  { kimlik: 'ulke', yer: 'Menşei · Üretici A · Ülke', degerler: ['Hindistan', 'Çin'] },
  { kimlik: 'not', yer: 'Patent · Not', degerler: ['Kısa not', 'Uzun not, birkaç cümle. '.repeat(30)] }
]

export function DozEkleOrnegi({ bildir, anaProje = null, farklar = [] }: { bildir: Bildir; anaProje?: string | null; farklar?: FarkliBilgi[] }) {
  const [soru, setSoru] = useState(false)
  return (
    <DozEklePenceresi
      projeAdi="Ürün B 10 mg"
      anaProje={anaProje}
      gorevSayisi={32}
      projeler={[
        { kimlik: 'b20', ad: 'Ürün B 20 mg' },
        { kimlik: 'c', ad: 'Ürün C' }
      ]}
      farklar={soru ? farklar : undefined}
      onOnay={(girdi, secimler) => {
        bildir('onay', girdi, secimler)
        if (girdi.tur === 'var' && farklar.length > 0) setSoru(true)
      }}
      onGeri={() => setSoru(false)}
      onVazgec={() => bildir('vazgec')}
    />
  )
}
