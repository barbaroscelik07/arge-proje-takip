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
  type HucreGirisi,
  type TabloSirasi,
  type TabloSutunu
} from '@arge/arayuz'
import type { FiltreSecenekleri, TabloAlani, TabloDegeri } from '../../kopru'
import { bugunTarihi, gecikti, type IlerlemeDegeri, type ProjeSatiri } from './projelerListesi'
import { DURUM_SECENEKLERI, DUZENLENEN_SUTUNLAR, duzenlenenMi, ONCELIK_SECENEKLERI, oncelikDegeri, oncelikYazisi } from './tabloAlanlari'
import { hucreMetni, panoOku, panoYaz, yapistirmaPlani, type YapistirmaPlani } from './tabloPanosu'

// F2-26: Proje tablosu (A4; sütunlar TASARIM.md "Projeler tablosunda düzenleme"). Proje satırı çoğaltılmaz ve
// sürüklenmez (BT-021). F2-29: Proje ve iki ilerleme salt okunurdur, diğer sütunlar hücre içinde düzenlenir.

const soluk = (s: ProjeSatiri): boolean => s.durum !== null && PROJE_DURUMLARI[s.durum].soluk
const YOK = <span style={{ color: RENKLER.yaziIkincil }}>—</span>
const IKINCI_SATIR = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const

function Ilerleme({ s, tur, deger, secili }: { s: ProjeSatiri; tur: 'genel' | 'pm'; deger: IlerlemeDegeri | null; secili: boolean }) {
  if (deger === null) return YOK
  return (
    <IlerlemeCubugu
      ad={tur === 'genel' ? 'Genel ilerleme' : 'PM ilerleme'}
      tur={tur}
      yuzde={deger.yuzde}
      metin={tur === 'genel' ? `%${deger.yuzde}` : `${deger.tamamlanan}/${deger.uygulanabilir}`}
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
    s.ozetVar ? kutu(s, g) : <Duzenlenmez {...g} />

function sutunlar(bugun: string, secenekler: FiltreSecenekleri): TabloSutunu<ProjeSatiri>[] {
  const yazi = (s: ProjeSatiri, m: string): ReactNode => (m === '' ? YOK : <span style={{ color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{m}</span>)
  return [
    {
      kimlik: 'proje',
      baslik: 'Proje',
      genislik: '20%',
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
      genislik: '13%',
      siralanir: true,
      hucre: (s, secili) => (s.durum === null ? YOK : <ProjeDurumuEtiketi durum={s.durum} seciliSatirda={secili} />),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} zorunlu deger={s.durum ?? ''} secenekler={DURUM_SECENEKLERI} />)
    },
    {
      kimlik: 'oncelik',
      baslik: DUZENLENEN_SUTUNLAR.oncelik,
      genislik: '12%',
      siralanir: true,
      hucre: (s) => (s.ozetVar ? <OncelikIsareti oncelik={s.oncelik} soluk={soluk(s)} /> : YOK),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} deger={oncelikYazisi(s.oncelik)} secenekler={ONCELIK_SECENEKLERI} />)
    },
    {
      kimlik: 'proje_turu',
      baslik: DUZENLENEN_SUTUNLAR.proje_turu,
      genislik: '9%',
      siralanir: true,
      hucre: (s) => s.tur || YOK,
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.tur} secenekler={secenekler.turler} />)
    },
    { kimlik: 'genel', baslik: 'Genel ilerleme', genislik: '9%', siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="genel" deger={s.genel} secili={secili} /> },
    { kimlik: 'pm', baslik: 'PM ilerleme', genislik: '9%', siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="pm" deger={s.pm} secili={secili} /> },
    {
      kimlik: 'formulasyon_sorumlusu',
      baslik: DUZENLENEN_SUTUNLAR.formulasyon_sorumlusu,
      genislik: '10%',
      siralanir: true,
      hucre: (s) => yazi(s, s.formulasyon),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.formulasyon} secenekler={secenekler.kisiler} />)
    },
    {
      kimlik: 'analitik_sorumlusu',
      baslik: DUZENLENEN_SUTUNLAR.analitik_sorumlusu,
      genislik: '10%',
      siralanir: true,
      hucre: (s) => yazi(s, s.analitik),
      duzenle: duzenle((s, g) => <ListeGirisi {...g} serbest deger={s.analitik} secenekler={secenekler.kisiler} />)
    },
    {
      kimlik: 'hedef_bitis_tarihi',
      baslik: DUZENLENEN_SUTUNLAR.hedef_bitis_tarihi,
      genislik: '8%',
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
}

// Tabloda o an seçili görünen hücrelerin satır ve sütun numaraları. Seçimi Tablo bileşeni tutar; sıralama ve filtre
// değişince seçilen aralık da değişebildiği için ekranda görünen seçim okunur.
function seciliHucreler(kutu: HTMLElement): { satirlar: number[]; sutunlar: number[] } {
  const secim = [...kutu.querySelectorAll<HTMLTableRowElement>('tbody tr')].map((tr) => [...tr.cells].flatMap((h, c) => (h.getAttribute('aria-selected') === 'true' ? [c] : [])))
  return { satirlar: secim.flatMap((c, r) => (c.length > 0 ? [r] : [])), sutunlar: secim.find((c) => c.length > 0) ?? [] }
}

export function ProjelerTablosu({ satirlar, siralama, onSirala, secili, onSec, secenekler, onDuzenle, onYapistir }: ProjelerTablosuOzellikleri) {
  const liste = sutunlar(bugunTarihi(), secenekler)
  const duzenlendi = (kimlik: string, sutun: string, deger: unknown): void => {
    if (!duzenlenenMi(sutun)) return
    onDuzenle?.(kimlik, sutun, sutun === 'oncelik' ? oncelikDegeri(deger as string) : ((deger as string | null) || null))
  }
  // Kopyalama ve yapıştırma olayı, odak bir hücredeyken hücreye değil sayfaya gelir; bu yüzden belgede dinlenir ve yalnızca
  // odak tablonun bir hücresindeyse işlenir. Hücre düzenleniyorsa olay düzenleme kutusunundur.
  const kutu = useRef<HTMLDivElement>(null)
  const panoda = useRef<(olay: ClipboardEvent) => void>(() => undefined)
  panoda.current = (olay) => {
    const odak = document.activeElement
    if (kutu.current === null || olay.clipboardData === null || !kutu.current.contains(odak) || !odak?.matches('td, th')) return
    const secim = seciliHucreler(kutu.current)
    if (secim.satirlar.length === 0) return
    if (olay.type === 'copy') {
      olay.clipboardData.setData('text/plain', panoYaz(secim.satirlar.map((r) => secim.sutunlar.map((c) => hucreMetni(satirlar[r], liste[c].kimlik)))))
    } else {
      const metin = olay.clipboardData.getData('text/plain')
      if (metin === '') return
      onYapistir?.(yapistirmaPlani(panoOku(metin), secim, satirlar, liste, secenekler))
    }
    olay.preventDefault()
  }
  useEffect(() => {
    const dinle = (olay: ClipboardEvent): void => panoda.current(olay)
    document.addEventListener('copy', dinle)
    document.addEventListener('paste', dinle)
    return () => {
      document.removeEventListener('copy', dinle)
      document.removeEventListener('paste', dinle)
    }
  }, [])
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
        enAzGenislik={940}
      />
    </div>
  )
}
