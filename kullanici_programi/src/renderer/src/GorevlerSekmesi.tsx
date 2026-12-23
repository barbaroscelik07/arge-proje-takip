import { useEffect, useState } from 'react'
import { Alan, GorevDurumuEtiketi, GorevGrubu, ListeGirisi, MetinGirisi, RENKLER, SekmeSatiri, Tablo, TarihGirisi, tarihYaz, YAZI_BOYUTU, YAZI_KALINLIGI, type TabloSutunu } from '@arge/arayuz'
import type { KartGorevi, KartGorunumu } from '../../kopru'
import type { KartIslemiYap } from './KartTablosu'

// F2-39: Görevler sekmesi (A4): görev grupları; göreve tıklayınca ayrıntısı açılır. Hesaplanan tarihler, sapma ve sayılar
// veri katmanından gelir. Durum, Sorumlu ve Gerçekleşen bitiş tabloda da düzenlenir (TASARIM.md "Görevler, sürükleme,
// doküman ekleme ve geri alma ayrıntıları").
type Grup = KartGorunumu['gorevler']['gruplar'][number]
interface Listeler {
  durumlar: readonly KartGorevi['durum'][]
  kisiler: readonly string[]
  gorevler: readonly KartGorevi[] // projenin bütün görevleri, öncül listesi için
}

const GRI = { color: RENKLER.yaziIkincil } as const
const GECIKME = { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi } as const
const BOS = <span style={GRI}>—</span>
const gorevYazisi = (g: KartGorevi): string => `${g.no} · ${g.ad}`
const sapmaYaz = (s: number): string => `${s > 0 ? '+' : s < 0 ? '−' : ''}${Math.abs(s)} g`

// Uygulanamaz görevin girilmiş bilgileri silinmez; tabloda "—" görünür, ayrıntıda durur.
const uygulanir = (hucre: TabloSutunu<KartGorevi>['hucre']): TabloSutunu<KartGorevi>['hucre'] => (g, secili) => (g.durum === 'Uygulanamaz' ? BOS : hucre(g, secili))

function sutunlar({ durumlar, kisiler }: Listeler): TabloSutunu<KartGorevi>[] {
  return [
    { kimlik: 'no', baslik: 'No', genislik: '6%', hucre: (g) => <span style={GRI}>{g.no}</span> },
    { kimlik: 'ad', baslik: 'Görev', genislik: '34%', satirBasligi: true, hucre: (g) => <span style={{ fontWeight: YAZI_KALINLIGI.orta, ...(g.durum === 'Uygulanamaz' && GRI) }}>{g.ad}</span> },
    {
      kimlik: 'durum',
      baslik: 'Durum',
      genislik: '14%',
      hucre: (g, secili) => <GorevDurumuEtiketi alcak durum={g.durum} seciliSatirda={secili} />,
      duzenle: (g, giris) => <ListeGirisi {...giris} zorunlu deger={g.durum} secenekler={durumlar} />
    },
    { kimlik: 'sorumlu', baslik: 'Sorumlu', genislik: '12%', hucre: uygulanir((g) => g.sorumlu ?? BOS), duzenle: (g, giris) => <ListeGirisi {...giris} serbest deger={g.sorumlu ?? ''} secenekler={kisiler} /> },
    { kimlik: 'planlanan_bitis', baslik: 'Planlanan bitiş', genislik: '12%', hucre: uygulanir((g) => <span style={g.gecikmeli ? GECIKME : undefined}>{tarihYaz(g.planlananBitis.tarih) || BOS}</span>) },
    {
      kimlik: 'gerceklesen_bitis',
      baslik: 'Gerçekleşen bitiş',
      genislik: '12%',
      hucre: uygulanir((g) => tarihYaz(g.gerceklesenBitis) || (g.durum === 'Tamamlandı' ? <span style={GRI}>Tarih girilmedi</span> : BOS)),
      duzenle: (g, giris) => <TarihGirisi {...giris} deger={g.gerceklesenBitis} />
    },
    { kimlik: 'sapma', baslik: 'Sapma', genislik: '10%', hucre: uygulanir((g) => (g.sapma === null ? BOS : sapmaYaz(g.sapma))) }
  ]
}

function GorevAyrintisi({ g, listeler, yap }: { g: KartGorevi; listeler: Listeler; yap?: KartIslemiYap }) {
  const degis = (alan: Extract<Parameters<KartIslemiYap>[0], { tur: 'gorevAlani' }>['alan']) => yap && ((deger: unknown): void => void yap({ tur: 'gorevAlani', gorev: g.kimlik, alan, deger: deger === '' ? null : deger }))
  // Öncülden ya da süreden bulunan tarihin yanında "hesaplandı" yazar; elle girilince kalkar.
  const tarih = (t: KartGorevi['planlananBitis'], gecikmeli = false) =>
    t.tarih === null ? undefined : (
      <>
        <span style={gecikmeli ? GECIKME : undefined}>{tarihYaz(t.tarih)}</span>
        {t.hesaplandi && <span style={{ ...GRI, marginLeft: 6, fontSize: YAZI_BOYUTU.kucuk }}>hesaplandı</span>}
      </>
    )
  const onculler = new Map(listeler.gorevler.filter((x) => !g.onculOlamaz.includes(x.kimlik)).map((x) => [gorevYazisi(x), x.kimlik]))
  const oncul = listeler.gorevler.find((x) => x.kimlik === g.oncul)
  const onculDegis = degis('oncul')
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px 24px' }}>
      <Alan ad="Görev adı" zorunlu tur="kisaMetin" deger={g.ad} onDegis={degis('ad')} />
      <Alan ad="Durum" tur="liste" zorunlu deger={g.durum} secenekler={listeler.durumlar} gosterim={<GorevDurumuEtiketi alcak durum={g.durum} />} onDegis={degis('durum')} />
      <Alan ad="Sorumlu" tur="liste" serbest deger={g.sorumlu ?? ''} secenekler={listeler.kisiler} onDegis={degis('sorumlu')} />
      <Alan ad="Öncül görev" tur="liste" deger={oncul ? gorevYazisi(oncul) : ''} secenekler={[...onculler.keys()]} onDegis={onculDegis && ((d) => onculDegis(onculler.get(d) ?? null))} />
      <Alan ad="Planlanan başlangıç" tur="tarih" deger={g.planlananBaslangic.tarih} gosterim={tarih(g.planlananBaslangic)} onDegis={degis('planlanan_baslangic')} />
      <Alan ad="Süre" tur="sayi" deger={g.sure} gosterim={g.sure === null ? undefined : `${g.sure} gün`} onDegis={degis('sure')} />
      <Alan ad="Planlanan bitiş" tur="tarih" deger={g.planlananBitis.tarih} gosterim={tarih(g.planlananBitis, g.gecikmeli)} onDegis={degis('planlanan_bitis')} />
      <Alan ad="Gerçekleşen başlangıç" tur="tarih" deger={g.gerceklesenBaslangic} onDegis={degis('gerceklesen_baslangic')} />
      <Alan ad="Gerçekleşen bitiş" tur="tarih" deger={g.gerceklesenBitis} onDegis={degis('gerceklesen_bitis')} />
      <div style={{ gridColumn: '1 / -1' }}>
        <Alan ad="Açıklama" tur="uzunMetin" deger={g.aciklama ?? ''} onDegis={degis('aciklama')} />
      </div>
    </div>
  )
}

interface GrupOzellikleri {
  grup: Grup
  acik: boolean
  onAcKapat: () => void
  listeler: Listeler
  yap?: KartIslemiYap
}

function Gorevler({ grup, acik, onAcKapat, listeler, yap }: GrupOzellikleri) {
  const ad = `${grup.no} · ${grup.ad}`
  return (
    <GorevGrubu ad={ad} tamamlanan={grup.tamamlanan} uygulanabilir={grup.uygulanabilir} uygulanamaz={grup.uygulanamaz} yuzde={grup.yuzde} acik={acik} onAcKapat={onAcKapat}>
      {grup.gorevler.length === 0 ? (
        <p style={{ ...GRI, margin: 0, padding: '12px 18px', fontSize: YAZI_BOYUTU.yardimci }}>Bu grupta görev yok.</p>
      ) : (
        <Tablo<KartGorevi>
          sik
          ad={ad}
          enAzGenislik={860}
          sutunlar={sutunlar(listeler)}
          satirlar={grup.gorevler}
          satirKimligi={(g) => g.kimlik}
          onDuzenle={yap && ((gorev, sutun, deger) => void yap({ tur: 'gorevAlani', gorev, alan: sutun as 'durum' | 'sorumlu' | 'gerceklesen_bitis', deger: deger === '' ? null : deger }))}
          ayrinti={(g) => <GorevAyrintisi g={g} listeler={listeler} yap={yap} />}
        />
      )}
    </GorevGrubu>
  )
}

export function GorevlerSekmesi({ veri, degistir }: { veri: KartGorunumu['gorevler']; degistir?: KartIslemiYap }) {
  const [kisiler, setKisiler] = useState<readonly string[]>([])
  const [aciklar, setAciklar] = useState<readonly string[]>([])
  useEffect(() => void window.arge.filtreSecenekleri().then((s) => setKisiler(s.kisiler)), [])
  const gorevler = veri.gruplar.flatMap((x) => x.gorevler)
  const listeler: Listeler = { durumlar: veri.durumlar, kisiler, gorevler: [...gorevler].sort((a, b) => a.no - b.no) }
  return (
    <section aria-label="Görevler" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SekmeSatiri aciklama={`${gorevler.length} görev · ${veri.gruplar.length} grup · bir göreve tıklayınca ayrıntısı açılır`} />
      {veri.gruplar.map((grup) => (
        <Gorevler
          key={grup.kimlik}
          grup={grup}
          acik={aciklar.includes(grup.kimlik)}
          onAcKapat={() => setAciklar(aciklar.includes(grup.kimlik) ? aciklar.filter((k) => k !== grup.kimlik) : [...aciklar, grup.kimlik])}
          listeler={listeler}
          yap={degistir}
        />
      ))}
    </section>
  )
}
