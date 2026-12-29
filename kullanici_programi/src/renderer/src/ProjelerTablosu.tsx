import { useEffect, useLayoutEffect, useReducer, useRef, useSyncExternalStore, type FocusEvent, type ReactNode } from 'react'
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
  TurSecimi,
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
import { ProjeOzetIcerigi } from './ProjeOzetIcerigi'
import { hucreMetni, panoOku, panoYaz, yapistirmaPlani, type YapistirmaPlani } from './tabloPanosu'
import { useCubuklarSigar } from './useCubuklarSigar'
import { useHucrePanosu } from './useHucrePanosu'

// F2-26: Proje tablosu (A4; sütunlar TASARIM.md "Projeler tablosunda düzenleme"). Proje satırı çoğaltılmaz ve
// sürüklenmez (BT-021). F2-29: Proje ve iki ilerleme salt okunurdur, diğer sütunlar hücre içinde düzenlenir. F4-25: Tür, ürün
// adının altındadır.

const soluk = (s: ProjeSatiri): boolean => s.durum !== null && PROJE_DURUMLARI[s.durum].soluk
const YOK = <span style={{ color: RENKLER.yaziIkincil }}>—</span>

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
const dinleyenler = new Set<() => void>()
function duzenleniyor(s: ProjeSatiri | null): void {
  duzenlenen = s
  dinleyenler.forEach((f) => f())
}
const dinle = (f: () => void): (() => void) => {
  dinleyenler.add(f)
  return () => void dinleyenler.delete(f)
}
export const duzenlenenSatir = (): ProjeSatiri | null => duzenlenen
export const useDuzenlenenSatir = (): ProjeSatiri | null => useSyncExternalStore(dinle, duzenlenenSatir, duzenlenenSatir)
function AcikHucre({ satir, children }: { satir: ProjeSatiri; children: ReactNode }) {
  useEffect(() => {
    duzenleniyor(satir)
    return () => {
      if (duzenlenen === satir) duzenleniyor(null)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return children
}

// F4-25: Ürün adının altındaki tür. Menü açıkken proje, açılırken görülen haliyle tutulur: başkasının o sırada yazdığı tür
// sorusuz ezilmez (F3-50), satır kalkarken ya da ekran salt okunur olurken yazılan ad alınır (F3-42). Değer, odak menüden
// çıkarken ya da çıktıktan hemen sonra verilir; bu yüzden bir sonraki adımda bırakılır.
function TurHucresi({ satir, turler, sekmeDisi, onDegis }: { satir: ProjeSatiri; turler: readonly string[]; sekmeDisi: boolean; onDegis?: (tur: string) => void }) {
  const acilirken = useRef<ProjeSatiri | null>(null)
  const [, ciz] = useReducer((n: number) => n + 1, 0)
  const birak = (): void => {
    if (acilirken.current !== null && duzenlenen === acilirken.current) duzenleniyor(null)
    acilirken.current = null
  }
  useEffect(() => birak, [])
  const menude = (oge: EventTarget | null): boolean => oge instanceof Element && oge.closest('[role="listbox"], input') !== null
  return (
    <div
      role="group"
      aria-label={DUZENLENEN_SUTUNLAR.proje_turu}
      style={{ alignSelf: 'flex-start', maxWidth: '100%' }} // yanındaki boşluk satırındır: tıklanınca özet açılır
      onFocus={(o: FocusEvent) => {
        if (menude(o.target) && acilirken.current === null) duzenleniyor((acilirken.current = satir))
      }}
      onBlur={(o: FocusEvent) => {
        if (menude(o.relatedTarget) && o.currentTarget.contains(o.relatedTarget)) return
        setTimeout(() => {
          birak()
          ciz()
        }, 0)
      }}
    >
      <TurSecimi
        key={String(onDegis === undefined)} // salt okunurken açık menü kapanır
        ad={`${satir.ad}: ${DUZENLENEN_SUTUNLAR.proje_turu}`}
        tur={(acilirken.current ?? satir).tur}
        secenekler={turler}
        onDegis={onDegis}
        sekmeDisi={sekmeDisi}
      />
    </div>
  )
}

// F2-32a: Sütun genişlikleri. Çubuklar gizliyken açılan yer Proje, Formülasyon ve Analitik sütunlarınındır.
type Genislikler = Record<'proje' | 'genel' | 'pm' | Exclude<TabloAlani, 'proje_turu'>, string>
const CUBUKLU: Genislikler = { proje: '22%', durum: '12.5%', oncelik: '11%', genel: '11.5%', pm: '11.5%', formulasyon_sorumlusu: '11%', analitik_sorumlusu: '11%', hedef_bitis_tarihi: '9.5%' }
const CUBUKSUZ: Genislikler = { proje: '25.5%', durum: '12.5%', oncelik: '11.5%', genel: '7%', pm: '7%', formulasyon_sorumlusu: '13.5%', analitik_sorumlusu: '13.5%', hedef_bitis_tarihi: '9.5%' }

// F3-24: Çöp kutusu açıkken sonda "Çöpe taşındı" sütunu vardır; ötekiler ona yer açacak kadar daralır.
const COP_GENISLIGI = 12
const daralt = (g: string): string => `${((Number.parseFloat(g) * (100 - COP_GENISLIGI)) / 100).toFixed(2)}%`
const COP_SUTUNU: TabloSutunu<ProjeSatiri> = { kimlik: 'copte', baslik: 'Çöpe taşındı', genislik: `${COP_GENISLIGI}%`, siralanir: true, hucre: (s) => (s.copte === null ? YOK : zamanYaz(s.copte)) }

function sutunlar(bugun: string, secenekler: FiltreSecenekleri, cubuklu: boolean, turler: readonly string[], turDegisti?: (kimlik: string, tur: string) => void): TabloSutunu<ProjeSatiri>[] {
  const yazi = (s: ProjeSatiri, m: string): ReactNode => (m === '' ? YOK : <span style={{ color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{m}</span>)
  const g = cubuklu ? CUBUKLU : CUBUKSUZ
  return [
    {
      kimlik: 'proje',
      baslik: 'Proje',
      genislik: g.proje,
      siralanir: true,
      satirBasligi: true,
      hucre: (s, _secili, etkin) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin, color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{s.ad}</span>
          {s.ozetVar && (turDegisti !== undefined || s.tur !== '') && <TurHucresi satir={s} turler={turler} sekmeDisi={!etkin} onDegis={turDegisti && ((tur) => turDegisti(s.kimlik, tur))} />}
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
  turler: readonly string[] // F4-25: tür listesi
  secenekler: FiltreSecenekleri // düzenleme kutularının önerileri: kişi listesi (F2-14)
  onDuzenle?: (kimlik: string, alan: TabloAlani, deger: TabloDegeri) => void // verilmezse tablo salt okunurdur
  onYapistir?: (plan: YapistirmaPlani) => void // F2-30; verilmezse yapıştırılamaz
  copte?: boolean // F3-24: çöp kutusundaki projeler gösteriliyor
  satirMenusu?: SatirMenusu // F3-24
  onKartAc: (kimlik: string) => void // F4-27: özetteki "Proje kartını aç" ya da ürün adına çift tıklama
  ozetSurumu: unknown // değişince açık özetin içeriği yenilenir
  acilacakOzet?: string // F2-28: yeni oluşan proje; satırı gelince özeti açılır ve onOzetAcildi çağrılır
  onOzetAcildi?: () => void
}

export function ProjelerTablosu({ satirlar, siralama, onSirala, secili, onSec, turler, secenekler, onDuzenle, onYapistir, copte = false, satirMenusu, onKartAc, ozetSurumu, acilacakOzet, onOzetAcildi }: ProjelerTablosuOzellikleri) {
  const kutu = useRef<HTMLDivElement>(null)
  const asil = sutunlar(bugunTarihi(), secenekler, useCubuklarSigar(kutu, satirlar), turler, onDuzenle && ((kimlik, tur) => onDuzenle(kimlik, 'proje_turu', tur || null)))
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
  // Özeti yalnızca tablo açar: satırın düzenlenmeyen hücresine tıklanmış gibi yapılır.
  const acilacakSira = satirlar.findIndex((s) => s.kimlik === acilacakOzet)
  useLayoutEffect(() => {
    if (acilacakSira < 0) return
    kutu.current?.querySelectorAll<HTMLElement>('tbody [role="rowheader"]')[acilacakSira]?.click()
    onOzetAcildi?.()
  }, [acilacakOzet, acilacakSira >= 0]) // eslint-disable-line react-hooks/exhaustive-deps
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
        ozet={{ ad: (s) => s.ad, acAdi: 'Proje kartını aç', onAc: onKartAc, icerik: (s) => <ProjeOzetIcerigi kimlik={s.kimlik} surum={ozetSurumu} /> }}
        enAzGenislik={940}
      />
    </div>
  )
}
