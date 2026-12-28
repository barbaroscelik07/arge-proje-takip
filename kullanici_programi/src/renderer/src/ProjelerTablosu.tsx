import { useEffect, useRef, type ReactNode } from 'react'
import {
  IlerlemeCubugu,
  ListeGirisi,
  OncelikIsareti,
  PROJE_DURUMLARI,
  ProjeDurumuEtiketi,
  RENKLER,
  Tablo,
  TarihGirisi,
  tarihYaz,
  YAZI_BOYUTU,
  YAZI_KALINLIGI,
  zamanYaz,
  type HucreGirisi,
  type SatirMenusu,
  type TabloSirasi,
  type TabloSutunu
} from '@arge/arayuz'
import type { FiltreSecenekleri, TabloAlani, TabloDegeri } from '../../kopru'
import { bugunTarihi, gecikti, type IlerlemeDegeri, type ProjeSatiri } from './projelerListesi'
import { DURUM_SECENEKLERI, DUZENLENEN_SUTUNLAR, duzenlenenMi, ONCELIK_SECENEKLERI, oncelikDegeri, oncelikYazisi } from './tabloAlanlari'
import { hucreMetni, panoOku, panoYaz, yapistirmaPlani, type YapistirmaPlani } from './tabloPanosu'
import { useCubuklarSigar } from './useCubuklarSigar'
import { useHucrePanosu } from './useHucrePanosu'

// F2-26: Proje tablosu (A4; sütunlar TASARIM.md "Projeler tablosunda düzenleme"). Proje satırı çoğaltılmaz ve
// sürüklenmez (BT-021). F2-29: Proje ve iki ilerleme salt okunurdur, diğer sütunlar hücre içinde düzenlenir.

const soluk = (s: ProjeSatiri): boolean => s.durum !== null && PROJE_DURUMLARI[s.durum].soluk
const YOK = <span style={{ color: RENKLER.yaziIkincil }}>—</span>
const IKINCI_SATIR = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const

// F2-32a: Çubuk sığmıyorsa yalnızca yüzde ya da sayı yazılır.
function Ilerleme({ s, tur, deger, secili, cubuklu }: { s: ProjeSatiri; tur: 'genel' | 'pm'; deger: IlerlemeDegeri | null; secili: boolean; cubuklu: boolean }) {
  if (deger === null) return YOK
  const metin = tur === 'genel' ? `%${deger.yuzde}` : `${deger.tamamlanan}/${deger.uygulanabilir}`
  if (!cubuklu) {
    if (deger.yuzde === null) return YOK
    return <span style={{ fontSize: YAZI_BOYUTU.etiket, fontWeight: YAZI_KALINLIGI.yariKalin, color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{metin}</span>
  }
  return (
    <IlerlemeCubugu
      ad={tur === 'genel' ? 'Genel ilerleme' : 'Milestone ilerleme'}
      tur={tur}
      yuzde={deger.yuzde}
      metin={metin}
      soluk={soluk(s)}
      seciliSatirda={secili}
    />
  )
}

// Geçerli özeti olmayan projenin hücresi düzenlenmez: kutu açılmadan kapanır.
function Duzenlenmez({ onVazgec }: HucreGirisi) {
  useEffect(onVazgec, []) // eslint-disable-line react-hooks/exhaustive-deps
  return YOK
}
const duzenle =
  (kutu: (s: ProjeSatiri, g: HucreGirisi) => ReactNode) =>
  (s: ProjeSatiri, g: HucreGirisi): ReactNode =>
    s.ozetVar ? <AcikHucre satir={s}>{kutu(s, g)}</AcikHucre> : <Duzenlenmez {...g} />

// F3-42: Düzenlenen hücrenin projesi, kutu açılırken görülen haliyle.
let duzenlenen: ProjeSatiri | null = null
export const duzenlenenSatir = (): ProjeSatiri | null => duzenlenen
function AcikHucre({ satir, children }: { satir: ProjeSatiri; children: ReactNode }) {
  useEffect(() => {
    duzenlenen = satir
    return () => {
      if (duzenlenen === satir) duzenlenen = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return children
}

// F2-32a: Sütun genişlikleri. Çubuklar gizliyken açılan yer Proje, Formülasyon ve Analitik sütunlarınındır.
type Genislikler = Record<'proje' | 'genel' | 'pm' | TabloAlani, string>
const CUBUKLU: Genislikler = { proje: '17.5%', durum: '12%', oncelik: '11%', proje_turu: '8%', genel: '11%', pm: '11%', formulasyon_sorumlusu: '10%', analitik_sorumlusu: '10%', hedef_bitis_tarihi: '9.5%' }
const CUBUKSUZ: Genislikler = { proje: '20%', durum: '12.5%', oncelik: '11.5%', proje_turu: '8.5%', genel: '7%', pm: '7%', formulasyon_sorumlusu: '12%', analitik_sorumlusu: '12%', hedef_bitis_tarihi: '9.5%' }

// F3-24: Çöp kutusu açıkken sonda "Çöpe taşındı" sütunu vardır; ötekiler ona yer açacak kadar daralır.
const COP_GENISLIGI = 12
const daralt = (g: string): string => `${((Number.parseFloat(g) * (100 - COP_GENISLIGI)) / 100).toFixed(2)}%`
const COP_SUTUNU: TabloSutunu<ProjeSatiri> = { kimlik: 'copte', baslik: 'Çöpe taşındı', genislik: `${COP_GENISLIGI}%`, siralanir: true, hucre: (s) => (s.copte === null ? YOK : zamanYaz(s.copte)) }

function sutunlar(bugun: string, secenekler: FiltreSecenekleri, cubuklu: boolean): TabloSutunu<ProjeSatiri>[] {
  const yazi = (s: ProjeSatiri, m: string): ReactNode => (m === '' ? YOK : <span style={{ color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{m}</span>)
  const g = cubuklu ? CUBUKLU : CUBUKSUZ
  return [
    {
      kimlik: 'proje',
      baslik: 'Proje',
      genislik: g.proje,
      siralanir: true,
      satirBasligi: true,
      hucre: (s) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin, color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{s.ad}</span>
          {s.form !== '' && <span style={IKINCI_SATIR}>{s.form}</span>}
        </div>
      )
    },
    {
      kimlik: 'durum',
      baslik: DUZENLENEN_SUTUNLAR.durum,
      genislik: g.durum,
      siralanir: true,
      hucre: (s, secili) => (s.durum === null ? YOK : <ProjeDurumuEtiketi durum={s.durum} seciliSatirda={secili} />),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} zorunlu deger={s.durum ?? ''} secenekler={DURUM_SECENEKLERI} />)
    },
    {
      kimlik: 'oncelik',
      baslik: DUZENLENEN_SUTUNLAR.oncelik,
      genislik: g.oncelik,
      siralanir: true,
      hucre: (s) => (s.ozetVar ? <OncelikIsareti oncelik={s.oncelik} soluk={soluk(s)} /> : YOK),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} deger={oncelikYazisi(s.oncelik)} secenekler={ONCELIK_SECENEKLERI} />)
    },
    {
      kimlik: 'proje_turu',
      baslik: DUZENLENEN_SUTUNLAR.proje_turu,
      genislik: g.proje_turu,
      siralanir: true,
      hucre: (s) => s.tur || YOK,
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.tur} secenekler={secenekler.turler} />)
    },
    { kimlik: 'genel', baslik: 'Genel ilerleme', genislik: g.genel, siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="genel" deger={s.genel} secili={secili} cubuklu={cubuklu} /> },
    { kimlik: 'pm', baslik: 'Milestone ilerleme', genislik: g.pm, siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="pm" deger={s.pm} secili={secili} cubuklu={cubuklu} /> },
    {
      kimlik: 'formulasyon_sorumlusu',
      baslik: DUZENLENEN_SUTUNLAR.formulasyon_sorumlusu,
      genislik: g.formulasyon_sorumlusu,
      siralanir: true,
      hucre: (s) => yazi(s, s.formulasyon),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.formulasyon} secenekler={secenekler.roller.formulasyon_sorumlusu} />)
    },
    {
      kimlik: 'analitik_sorumlusu',
      baslik: DUZENLENEN_SUTUNLAR.analitik_sorumlusu,
      genislik: g.analitik_sorumlusu,
      siralanir: true,
      hucre: (s) => yazi(s, s.analitik),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.analitik} secenekler={secenekler.roller.analitik_sorumlusu} />)
    },
    {
      kimlik: 'hedef_bitis_tarihi',
      baslik: DUZENLENEN_SUTUNLAR.hedef_bitis_tarihi,
      genislik: g.hedef_bitis_tarihi,
      siralanir: true,
      hucre: (s) =>
        s.hedefBitis === null ? (
          YOK
        ) : (
          <span style={gecikti(s, bugun) ? { whiteSpace: 'nowrap', fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi } : { whiteSpace: 'nowrap', color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>
            {tarihYaz(s.hedefBitis)}
          </span>
        ),
      duzenle: duzenle((s, g) => <TarihGirisi {...g} deger={s.hedefBitis} />)
    }
  ]
}

export interface ProjelerTablosuOzellikleri {
  satirlar: readonly ProjeSatiri[]
  siralama: TabloSirasi | null
  onSirala: (s: TabloSirasi) => void
  secili: readonly string[]
  onSec: (kimlikler: string[]) => void
  secenekler: FiltreSecenekleri // düzenleme kutularının önerileri: türler ve kişi listesi (F2-14)
  onDuzenle?: (kimlik: string, alan: TabloAlani, deger: TabloDegeri) => void // verilmezse tablo salt okunurdur
  onYapistir?: (plan: YapistirmaPlani) => void // F2-30; verilmezse yapıştırılamaz
  copte?: boolean // F3-24: çöp kutusundaki projeler gösteriliyor
  satirMenusu?: SatirMenusu // F3-24
}

export function ProjelerTablosu({ satirlar, siralama, onSirala, secili, onSec, secenekler, onDuzenle, onYapistir, copte = false, satirMenusu }: ProjelerTablosuOzellikleri) {
  const kutu = useRef<HTMLDivElement>(null)
  const asil = sutunlar(bugunTarihi(), secenekler, useCubuklarSigar(kutu, satirlar))
  const liste = copte ? [...asil.map((s) => ({ ...s, genislik: daralt(String(s.genislik)) })), COP_SUTUNU] : asil
  const duzenlendi = (kimlik: string, sutun: string, deger: unknown): void => {
    if (!duzenlenenMi(sutun)) return
    onDuzenle?.(kimlik, sutun, sutun === 'oncelik' ? oncelikDegeri(deger as string) : ((deger as string | null) || null))
  }
  useHucrePanosu(
    kutu,
    (secim) => panoYaz(secim.satirlar.map((r) => secim.sutunlar.map((c) => hucreMetni(satirlar[r], liste[c].kimlik)))),
    (metin, secim) => onYapistir?.(yapistirmaPlani(panoOku(metin), secim, satirlar, liste, secenekler))
  )
  return (
    <div ref={kutu} style={{ background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
      <Tablo
        ad="Projeler"
        sutunlar={liste}
        satirlar={satirlar}
        satirKimligi={(s) => s.kimlik}
        siralama={siralama}
        onSirala={onSirala}
        seciliSatirlar={secili}
        onSatirSec={onSec}
        onDuzenle={onDuzenle && duzenlendi}
        satirMenusu={satirMenusu}
        enAzGenislik={940}
      />
    </div>
  )
}
