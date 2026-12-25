import { useContext, useEffect, useId, useState } from 'react'
import {
  Alan,
  AyrintiBolumu,
  Dugme,
  DokumanAdi,
  EkleDugmesi,
  GIRIS_STILI,
  GirisHatasi,
  GorevDurumuEtiketi,
  GorevGrubu,
  ListeGirisi,
  OnayPenceresi,
  RENKLER,
  SATIR_ISLEMLERI,
  SekmeSatiri,
  Tablo,
  TarihGirisi,
  tarihYaz,
  UyariSeridi,
  YAZI_BOYUTU,
  YAZI_KALINLIGI,
  type SatirIslemi,
  type TabloSutunu
} from '@arge/arayuz'
import type { KartDokumani, KartGorevi, KartGorunumu } from '../../kopru'
import { ETIKET_STILI } from './AdPenceresi'
import { DokumanEklePenceresi } from './DokumanEklePenceresi'
import { useDokumanAc } from './dokumanIslemleri'
import { AlinmayanGorev, GosterilecekSatir } from './gosterilecekYer'
import type { KartIslemiYap } from './KartTablosu'

// F2-39: Görevler sekmesi (A4): görev grupları; göreve tıklayınca ayrıntısı açılır. Hesaplanan tarihler, sapma ve sayılar
// veri katmanından gelir. Durum, Sorumlu ve Gerçekleşen bitiş tabloda da düzenlenir (TASARIM.md "Görevler, sürükleme,
// doküman ekleme ve geri alma ayrıntıları"). F2-40: görev ekleme penceresi ve satır menüsü.
// F2-41b: görev, kendi grubunun içinde sürüklenerek taşınır.
// F2-42b: görevin dokümanları ayrıntının altındadır; Dokümanlar sekmesindekiyle aynı kayıttır.
type Grup = KartGorunumu['gorevler']['gruplar'][number]
interface Listeler {
  durumlar: readonly KartGorevi['durum'][]
  kisiler: readonly string[]
  gorevler: readonly KartGorevi[] // projenin bütün görevleri, öncül listesi için
  proje: string
  dokumanlar: readonly KartDokumani[]
}

const GRI = { color: RENKLER.yaziIkincil } as const
const GECIKME = { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi } as const
const BOS = <span style={GRI}>—</span>
const gorevYazisi = (g: KartGorevi): string => `${g.no} · ${g.ad}`
// Bütün görevler, numara sırasıyla.
export const gorevleriSirala = (g: KartGorunumu['gorevler']): KartGorevi[] => g.gruplar.flatMap((x) => x.gorevler).sort((a, b) => a.no - b.no)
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

function GorevDokumanlari({ gorev, listeler, onEkle }: { gorev: string; listeler: Listeler; onEkle?: () => void }) {
  const { ac, uyari } = useDokumanAc(listeler.proje)
  return (
    <AyrintiBolumu ad="Dokümanlar">
      {listeler.dokumanlar
        .filter((d) => d.gorev === gorev)
        .map((d) => (
          <DokumanAdi key={d.kimlik} ad={d.ad} onAc={() => ac(d)} />
        ))}
      {uyari !== null && <UyariSeridi tur="uyari">{uyari}</UyariSeridi>}
      {onEkle && <EkleDugmesi ad="Doküman ekle" onTikla={onEkle} />}
    </AyrintiBolumu>
  )
}

function GorevAyrintisi({ g, listeler, yap }: { g: KartGorevi; listeler: Listeler; yap?: KartIslemiYap }) {
  const degis = (alan: Extract<Parameters<KartIslemiYap>[0], { tur: 'gorevAlani' }>['alan']) => yap && ((deger: unknown): void => void yap({ tur: 'gorevAlani', gorev: g.kimlik, alan, deger: deger === '' ? null : deger }))
  // Öncülden ya da süreden bulunan tarihin yanında "hesaplandı" yazar; elle girilince kalkar. Sarı "Beklemede" etiketi
  // tarihin hemen üstüne gelebildiği için o durumda gecikme yalnızca tabloda kırmızıdır (G2).
  const tarih = (t: KartGorevi['planlananBitis'], gecikmeli = false) =>
    t.tarih === null ? undefined : (
      <>
        <span style={gecikmeli ? GECIKME : undefined}>{tarihYaz(t.tarih)}</span>
        {t.hesaplandi && <span style={{ ...GRI, marginLeft: 6, fontSize: YAZI_BOYUTU.kucuk }}>hesaplandı</span>}
      </>
    )
  const onculler = new Map(listeler.gorevler.filter((x) => !g.onculOlamaz.includes(x.kimlik)).map((x) => [gorevYazisi(x), x.kimlik]))
  const oncul = listeler.gorevler.find((x) => x.kimlik === g.oncul)
  // F3-20c: Alınmayan tarihin yazısı, değiştirilen alanın altındadır; değer eski halinde durur.
  const alinmayan = useContext(AlinmayanGorev)
  const tarihAlani = (alan: 'planlanan_baslangic' | 'planlanan_bitis', icerik: JSX.Element): JSX.Element => (
    <div>
      {icerik}
      <GirisHatasi metin={alinmayan?.gorev === g.kimlik && alinmayan.alan === alan ? 'Planlanan bitiş, başlangıçtan önce olamaz.' : null} />
    </div>
  )
  const [onculDegis, durumDegis] = [degis('oncul'), degis('durum')]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px 24px' }}>
      <Alan ad="Görev adı" zorunlu tur="kisaMetin" deger={g.ad} onDegis={degis('ad')} />
      <Alan ad="Durum" tur="liste" deger={g.durum} secenekler={listeler.durumlar} gosterim={<GorevDurumuEtiketi alcak durum={g.durum} />} onDegis={durumDegis && ((d) => void (d !== '' && durumDegis(d)))} />
      <Alan ad="Sorumlu" tur="liste" serbest deger={g.sorumlu ?? ''} secenekler={listeler.kisiler} onDegis={degis('sorumlu')} />
      <Alan ad="Öncül görev" tur="liste" deger={oncul ? gorevYazisi(oncul) : ''} secenekler={[...onculler.keys()]} onDegis={onculDegis && ((d) => onculDegis(onculler.get(d) ?? null))} />
      {tarihAlani('planlanan_baslangic', <Alan ad="Planlanan başlangıç" tur="tarih" deger={g.planlananBaslangic.tarih} gosterim={tarih(g.planlananBaslangic)} onDegis={degis('planlanan_baslangic')} />)}
      <Alan ad="Süre" tur="sayi" deger={g.sure} gosterim={g.sure === null ? undefined : `${g.sure} gün`} onDegis={degis('sure')} />
      {tarihAlani('planlanan_bitis', <Alan ad="Planlanan bitiş" tur="tarih" deger={g.planlananBitis.tarih} gosterim={tarih(g.planlananBitis, g.gecikmeli && g.durum !== 'Beklemede')} onDegis={degis('planlanan_bitis')} />)}
      <Alan ad="Gerçekleşen başlangıç" tur="tarih" deger={g.gerceklesenBaslangic} onDegis={degis('gerceklesen_baslangic')} />
      <Alan ad="Gerçekleşen bitiş" tur="tarih" deger={g.gerceklesenBitis} onDegis={degis('gerceklesen_bitis')} />
      <div style={{ gridColumn: '1 / -1' }}>
        <Alan ad="Açıklama" tur="uzunMetin" deger={g.aciklama ?? ''} onDegis={degis('aciklama')} />
      </div>
    </div>
  )
}

const SUTUN = { display: 'flex', flexDirection: 'column', gap: 4 } as const

function GorevEklePenceresi({ gruplar, kapali, onOnay, onVazgec }: { gruplar: readonly Grup[]; kapali: boolean; onOnay: (ad: string, grup: Grup) => void; onVazgec: () => void }) {
  const [ad, setAd] = useState('')
  const [secili, setSecili] = useState('')
  const kimlik = useId()
  const grup = gruplar.find((g) => g.kimlik === secili)
  return (
    <OnayPenceresi baslik="Görev ekle" onayAdi="Ekle" onayKapali={kapali || ad.trim() === '' || grup === undefined} onOnay={() => onOnay(ad.trim(), grup!)} onVazgec={onVazgec}>
      <div style={{ ...SUTUN, gap: 12 }}>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-ad`} style={ETIKET_STILI}>
            Görev adı
          </label>
          <input id={`${kimlik}-ad`} data-odaklan type="text" aria-required value={ad} onChange={(e) => setAd(e.target.value)} style={GIRIS_STILI} />
        </div>
        <div style={SUTUN}>
          <label htmlFor={`${kimlik}-grup`} style={ETIKET_STILI}>
            Grup
          </label>
          <select id={`${kimlik}-grup`} aria-required value={secili} onChange={(e) => setSecili(e.target.value)} style={GIRIS_STILI}>
            <option value="" disabled>
              Grup seçin
            </option>
            {gruplar.map((g) => (
              <option key={g.kimlik} value={g.kimlik}>
                {g.no} · {g.ad}
              </option>
            ))}
          </select>
        </div>
      </div>
    </OnayPenceresi>
  )
}

// Silme onayının yazısı: başka görevlerin öncülüyse ve Milestone adımına bağlıysa ayrıca uyarır.
function silmeYazisi(g: KartGorevi, dokuman: number): string {
  const adimlar = g.milestonelar.map((m) => `"${m}"`).join(', ')
  return [
    `"${gorevYazisi(g)}" silinecek. Silinen bilgi geçmişte durur.`,
    g.ardillar > 0 && `Bu görev ${g.ardillar} görevin öncülü.`,
    g.milestonelar.length > 0 && `Bu görev Milestone'daki ${adimlar} ${g.milestonelar.length > 1 ? 'adımlarına' : 'adımına'} bağlı; silinirse ${g.milestonelar.length > 1 ? 'bu adımlar' : 'adım'} bu görev olmadan hesaplanır.`,
    dokuman > 0 && `Göreve bağlı ${dokuman} doküman silinmez, "Proje geneli" olur.`
  ]
    .filter((m) => m !== false)
    .join(' ')
}

interface GrupOzellikleri {
  grup: Grup
  acik: boolean
  onAcKapat: () => void
  listeler: Listeler
  yap?: KartIslemiYap
  onSil: (gorev: string) => void
  onDokumanEkle: (gorev: string) => void
  gosterilecek?: string // ekrana getirilecek görev: yeni eklenen ya da geri almanın değiştirdiği
}

function Gorevler({ grup, acik, onAcKapat, listeler, yap, onSil, onDokumanEkle, gosterilecek }: GrupOzellikleri) {
  const ad = `${grup.no} · ${grup.ad}`
  const menude = (gorev: string, islem: SatirIslemi): void => {
    if (islem === 'sil') onSil(gorev)
    else if (islem === 'cogalt') void yap?.({ tur: 'gorevCogalt', gorev })
    else void yap?.({ tur: 'gorevTasi', gorev, yon: islem === 'yukariTasi' ? 'yukari' : 'asagi' })
  }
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
          onTasi={yap && ((gorev, yeniSira) => void yap({ tur: 'gorevTasi', gorev, yon: yeniSira }))}
          satirMenusu={yap && { islemler: SATIR_ISLEMLERI, onSec: menude }}
          gosterilecekSatir={gosterilecek}
          ayrinti={(g) => (
            <>
              <GorevAyrintisi g={g} listeler={listeler} yap={yap} />
              <GorevDokumanlari gorev={g.kimlik} listeler={listeler} onEkle={yap && (() => onDokumanEkle(g.kimlik))} />
            </>
          )}
        />
      )}
    </GorevGrubu>
  )
}

export interface GorevlerSekmesiOzellikleri {
  proje: string
  veri: KartGorunumu['gorevler']
  dokumanlar: readonly KartDokumani[]
  degistir?: KartIslemiYap
}

export function GorevlerSekmesi({ proje, veri, dokumanlar, degistir }: GorevlerSekmesiOzellikleri) {
  const [kisiler, setKisiler] = useState<readonly string[]>([])
  const [aciklar, setAciklar] = useState<readonly string[]>([])
  const [ekleme, setEkleme] = useState(false)
  const [silinecek, setSilinecek] = useState<string | null>(null)
  const [eklenen, setEklenen] = useState<string>()
  const [dokumanGorevi, setDokumanGorevi] = useState<string | null>(null) // "+ Doküman ekle" penceresinin görevi
  useEffect(() => void window.arge.filtreSecenekleri().then((s) => setKisiler(s.kisiler)), [])
  const gorevler = gorevleriSirala(veri)
  const listeler: Listeler = { durumlar: veri.durumlar, kisiler, gorevler, proje, dokumanlar }
  const geriAlinan = useContext(GosterilecekSatir) // F2-41c
  useEffect(() => {
    const grup = veri.gruplar.find((x) => x.gorevler.some((g) => g.kimlik === geriAlinan))
    if (grup === undefined) return
    setEklenen(undefined)
    setAciklar((a) => [...new Set([...a, grup.kimlik])])
  }, [geriAlinan])
  const silinen = gorevler.find((g) => g.kimlik === silinecek)
  const ekle = (ad: string, grup: Grup): void => {
    setEkleme(false)
    void degistir?.({ tur: 'gorevEkle', ad, grup: grup.no }).then((k) => {
      if (k === undefined) return
      setAciklar((a) => [...new Set([...a, grup.kimlik])])
      setEklenen(k)
    })
  }
  return (
    <section aria-label="Görevler" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SekmeSatiri aciklama={`${gorevler.length} görev · ${veri.gruplar.length} grup · bir göreve tıklayınca ayrıntısı açılır`}>
        {degistir && (
          <Dugme tur="ana" onTikla={() => setEkleme(true)}>
            + Görev ekle
          </Dugme>
        )}
      </SekmeSatiri>
      {veri.gruplar.map((grup) => (
        <Gorevler
          key={grup.kimlik}
          grup={grup}
          acik={aciklar.includes(grup.kimlik)}
          onAcKapat={() => setAciklar(aciklar.includes(grup.kimlik) ? aciklar.filter((k) => k !== grup.kimlik) : [...aciklar, grup.kimlik])}
          listeler={listeler}
          yap={degistir}
          onSil={setSilinecek}
          onDokumanEkle={setDokumanGorevi}
          gosterilecek={geriAlinan ?? eklenen}
        />
      ))}
      {ekleme && <GorevEklePenceresi gruplar={veri.gruplar} kapali={degistir === undefined} onOnay={ekle} onVazgec={() => setEkleme(false)} />}
      {dokumanGorevi !== null && <DokumanEklePenceresi proje={proje} gorevler={gorevler} gorev={dokumanGorevi} yap={degistir} onKapat={() => setDokumanGorevi(null)} />}
      {silinen !== undefined && (
        <OnayPenceresi
          baslik="Görev silinsin mi?"
          onayAdi="Sil"
          onayKapali={degistir === undefined}
          onOnay={() => {
            setSilinecek(null)
            void degistir?.({ tur: 'gorevSil', gorev: silinen.kimlik })
          }}
          onVazgec={() => setSilinecek(null)}
        >
          {silmeYazisi(silinen, dokumanlar.filter((d) => d.gorev === silinen.kimlik).length)}
        </OnayPenceresi>
      )}
    </section>
  )
}
