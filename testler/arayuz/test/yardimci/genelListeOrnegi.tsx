import { useState } from 'react'
import {
  AramaKutusu,
  DokumanAdi,
  FiltreCubugu,
  FiltreMenusu,
  GorevDurumuEtiketi,
  IkiSatir,
  ListeGirisi,
  MetinGirisi,
  Sekmeler,
  SiparisDurumuEtiketi,
  siparisOzeti,
  TabloKarti,
  Tablo,
  TarihGirisi,
  TarihHucresi,
  UstAlan,
  type GorevDurumuAdi,
  type TabloSirasi,
  type TabloSutunu
} from '../../../../ortak/arayuz/src/index'

// Görevler, Tedarik ve Dokümanlar ekranlarının uydurma veriyle bütünü (F6-02): hangi ortak parçanın nerede kullanıldığını
// da gösterir. Süzme ve sıralama burada yalnızca tek sütun için yapılır; asıl ekranlarda programın işidir.
export type Bildir = (ne: string, ...degerler: unknown[]) => void

const DURUMLAR: GorevDurumuAdi[] = ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı', 'Uygulanamaz']
const GOREVLER = Array.from({ length: 60 }, (_, i) => ({
  kimlik: `g${i + 1}`,
  ad: i % 7 === 0 ? 'Kolon-reaktif-standart-impürite siparişi' : `Deneme üretimleri ${i + 1}`,
  grup: '2 · Hammadde ve malzeme tedariki',
  proje: `Ürün ${(i % 6) + 1} 25 mg Tablet`,
  sorumlu: 'A. Deneme',
  durum: DURUMLAR[i % 3],
  baslangic: '2026-11-02',
  bitis: `2026-12-${String((i % 28) + 1).padStart(2, '0')}`,
  gecikme: i % 28 < 27 ? 27 - (i % 28) : 0,
  gercekBaslangic: '2026-11-05' as string | null
}))
type Gorev = (typeof GOREVLER)[number]

export function GorevlerOrnegi({ bildir }: { bildir: Bildir }) {
  const [gorunum, setGorunum] = useState('bitmemis')
  const [siralama, setSiralama] = useState<TabloSirasi>({ sutun: 'bitis', yon: 'artan' })
  const [secili, setSecili] = useState<string[]>([])
  const [degisen, setDegisen] = useState<Record<string, GorevDurumuAdi>>({})
  const [arama, setArama] = useState('')
  const satirlar = GOREVLER.map((g) => ({ ...g, durum: degisen[g.kimlik] ?? g.durum })).sort((a, b) => (siralama.yon === 'artan' ? 1 : -1) * a.bitis.localeCompare(b.bitis))
  const sutunlar: TabloSutunu<Gorev>[] = [
    { kimlik: 'ad', baslik: 'Görev', siralanir: true, satirBasligi: true, hucre: (g, _, etkin) => <IkiSatir ust={g.ad} alt={g.grup} sekmeDisi={!etkin} onTikla={() => bildir('gorev', g.kimlik)} /> },
    { kimlik: 'proje', baslik: 'Proje', siralanir: true, hucre: (g, _, etkin) => <IkiSatir ince ust={g.proje} sekmeDisi={!etkin} onTikla={() => bildir('proje', g.proje)} /> },
    { kimlik: 'sorumlu', baslik: 'Sorumlu', siralanir: true, hucre: (g) => g.sorumlu },
    { kimlik: 'durum', baslik: 'Durum', siralanir: true, hucre: (g, s) => <GorevDurumuEtiketi alcak durum={g.durum} seciliSatirda={s} />, duzenle: (g, giris) => <ListeGirisi {...giris} zorunlu deger={g.durum} secenekler={DURUMLAR} /> },
    { kimlik: 'baslangic', baslik: 'Planlanan başlangıç', siralanir: true, hucre: (g) => <TarihHucresi tarih={g.baslangic} />, duzenle: (g, giris) => <TarihGirisi {...giris} deger={g.baslangic} /> },
    { kimlik: 'bitis', baslik: 'Planlanan bitiş', siralanir: true, hucre: (g) => <TarihHucresi tarih={g.bitis} gecikti={g.gecikme > 0} alt={g.gecikme > 0 ? `${g.gecikme} gün gecikti` : undefined} /> },
    { kimlik: 'gercekBaslangic', baslik: 'Gerçekleşen başlangıç', siralanir: true, hucre: (g) => <TarihHucresi tarih={g.gercekBaslangic} /> },
    { kimlik: 'gercekBitis', baslik: 'Gerçekleşen bitiş', siralanir: true, hucre: () => <TarihHucresi tarih={null} /> }
  ]
  return (
    <>
      <UstAlan baslik="Görevler" aciklama="Bütün projelerin görevleri">
        <AramaKutusu metin={arama} onDegis={setArama} ipucu="Görev, proje veya sorumlu ara" />
      </UstAlan>
      <Sekmeler
        kutulu
        ad="Görevler"
        secili={gorunum}
        onSec={setGorunum}
        sekmeler={[
          { kimlik: 'bitmemis', ad: 'Bitmemiş', sayi: 214 },
          { kimlik: 'geciken', ad: 'Geciken', sayi: 11 },
          { kimlik: 'yaklasan', ad: 'Yaklaşan', sayi: 0 },
          { kimlik: 'tamamlanan', ad: 'Tamamlanan', sayi: 312 }
        ]}
      />
      <FiltreCubugu sayi="60 görev · 54 tanesi gecikti" onTemizle={secili.length > 0 ? () => setSecili([]) : undefined}>
        {['Proje', 'Sorumlu', 'Durum', 'Görev grubu'].map((ad) => (
          <FiltreMenusu key={ad} ad={ad} secenekler={DURUMLAR.map((d) => ({ kimlik: ad + d, ad: d, sayi: 3 }))} secili={secili.filter((s) => s.startsWith(ad))} onDegis={(yeni) => setSecili([...secili.filter((s) => !s.startsWith(ad)), ...yeni])} />
        ))}
      </FiltreCubugu>
      <TabloKarti>
        <Tablo
          yogun
          ad="Görevler"
          enAzGenislik={980}
          sutunlar={sutunlar}
          satirlar={satirlar}
          satirKimligi={(g) => g.kimlik}
          siralama={siralama}
          onSirala={setSiralama}
          onDuzenle={(satir, sutun, deger) => {
            bildir('duzenle', satir, sutun, deger)
            if (sutun === 'durum') setDegisen({ ...degisen, [satir]: deger as GorevDurumuAdi })
          }}
        />
      </TabloKarti>
    </>
  )
}

const SIPARISLER = [
  { kimlik: 's1', ad: 'Madde A', kategori: 'Etkin madde', gelis: '2026-12-21', gecti: true, aciklama: 'Teklif 2. üreticiden' },
  { kimlik: 's2', ad: 'Laktoz monohidrat', kategori: 'Yardımcı madde', gelis: '2026-12-30', gecti: false, aciklama: '' },
  { kimlik: 's3', ad: 'Polietilen oksit', kategori: 'Yardımcı madde', gelis: null, gecti: false, aciklama: 'Teklif bekleniyor' }
]
type Siparis = (typeof SIPARISLER)[number]

export function TedarikOrnegi({ bildir }: { bildir: Bildir }) {
  const metin = (kimlik: string, baslik: string, deger: (s: Siparis) => string): TabloSutunu<Siparis> => ({ kimlik, baslik, siralanir: true, hucre: (s) => deger(s) || '—', duzenle: (s, g) => <MetinGirisi {...g} deger={deger(s)} /> })
  const tarih = (kimlik: string, baslik: string, deger: (s: Siparis) => string | null, gecti = (_: Siparis) => false): TabloSutunu<Siparis> => ({ kimlik, baslik, siralanir: true, hucre: (s) => <TarihHucresi tarih={deger(s)} gecikti={gecti(s)} />, duzenle: (s, g) => <TarihGirisi {...g} deger={deger(s)} /> })
  return (
    <>
      <FiltreCubugu sayi={siparisOzeti(3, 1)}>
        <FiltreMenusu ad="Kategori" secenekler={[]} secili={[]} onDegis={() => {}} />
      </FiltreCubugu>
      <TabloKarti>
        <Tablo
          yogun
          ad="Siparişler"
          enAzGenislik={1080}
          satirlar={SIPARISLER}
          satirKimligi={(s) => s.kimlik}
          siralama={{ sutun: 'tahmini', yon: 'artan' }}
          onSirala={(s) => bildir('sirala', s)}
          onDuzenle={(...o) => bildir('duzenle', ...o)}
          saltOkunurSatir={{ mu: (s) => s.kategori === 'Etkin madde', onDene: (s) => bildir('saltOkunur', s) }}
          sutunlar={[
            { kimlik: 'ad', baslik: 'Malzeme / madde', siralanir: true, satirBasligi: true, hucre: (s) => <IkiSatir ust={s.ad} alt={s.kategori} />, duzenle: (s, g) => <MetinGirisi {...g} deger={s.ad} /> },
            { kimlik: 'proje', baslik: 'Proje', siralanir: true, hucre: (s, _, etkin) => <IkiSatir ince ust="Ürün 1 50 mg Tablet" sekmeDisi={!etkin} onTikla={() => bildir('proje', s.kimlik)} /> },
            { kimlik: 'durum', baslik: 'Durum', siralanir: true, hucre: (s) => <SiparisDurumuEtiketi durum={s.gelis ? 'Sipariş edildi' : 'Sipariş edilecek'} />, duzenle: (_, g) => <MetinGirisi {...g} deger="Sipariş edildi" /> },
            metin('miktar', 'Sipariş miktarı', () => '25 kg'),
            tarih('siparis', 'Sipariş tarihi', () => '2026-12-10'),
            tarih('tahmini', 'Tahmini geliş', (s) => s.gelis, (s) => s.gecti),
            tarih('gelis', 'Geliş tarihi', () => null),
            metin('gelen', 'Gelen miktar', () => ''),
            metin('lot', 'Lot', () => ''),
            metin('skt', 'SKT', () => ''),
            metin('aciklama', 'Açıklama', (s) => s.aciklama)
          ]}
        />
      </TabloKarti>
    </>
  )
}

const DOKUMANLAR = Array.from({ length: 6 }, (_, i) => ({ kimlik: `d${i}`, ad: ['Deneme serisi 2 sonuçları.xlsx', 'Rapor.pdf'][i % 2], bulunamadi: i === 1 }))

export function DokumanlarOrnegi({ bildir }: { bildir: Bildir }) {
  return (
    <TabloKarti>
      <Tablo
        yogun
        ad="Dokümanlar"
        enAzGenislik={900}
        satirlar={DOKUMANLAR}
        satirKimligi={(d) => d.kimlik}
        satirMenusu={{ islemler: ['ac', 'listedenKaldir'], onSec: (s, i) => bildir('menu', s, i) }}
        sutunlar={[
          { kimlik: 'ad', baslik: 'Doküman', satirBasligi: true, hucre: (d) => <DokumanAdi ad={d.ad} bulunamadi={d.bulunamadi} onAc={() => bildir('ac', d.kimlik)} /> },
          { kimlik: 'proje', baslik: 'Proje', hucre: () => 'Ürün 1 50 mg Tablet' },
          { kimlik: 'gorev', baslik: 'Görev', hucre: () => '6 · Deneme üretimleri ve analizleri' },
          { kimlik: 'saklama', baslik: 'Saklama', hucre: () => 'Projeye kopyalandı' },
          { kimlik: 'tarih', baslik: 'Eklenme tarihi', hucre: () => <TarihHucresi tarih="2026-12-28" /> },
          { kimlik: 'aciklama', baslik: 'Açıklama', hucre: () => '—' }
        ]}
      />
    </TabloKarti>
  )
}
