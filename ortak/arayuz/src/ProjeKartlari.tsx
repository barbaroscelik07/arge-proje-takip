import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { tarihYaz } from './bicim'
import { PROJE_DURUMLARI, type ProjeDurumu } from './DurumEtiketi'
import { NOKTALAR, type OzetNoktasi } from './DurumOzetKarti'
import { ListeGirisi } from './girisler'
import { IlerlemeCubugu } from './IlerlemeCubugu'
import { IslemMenusu, type KartIslemi } from './IslemMenusu'
import { ONCELIKLER, OncelikIsareti, type Oncelik } from './OncelikIsareti'
import { Sekmeler } from './Sekmeler'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Projeler ekranının görünüm satırı ve Kartlar görünümü (F6-04; TASARIM.md "Projeler: Kartlar ve Zaman Çizelgesi" 1–4;
// çizim "Projeler · Kartlar").

export type ProjeGorunumu = 'tablo' | 'kartlar' | 'cizelge'
const GORUNUMLER: readonly { kimlik: ProjeGorunumu; ad: string }[] = [
  { kimlik: 'tablo', ad: 'Tablo' },
  { kimlik: 'kartlar', ad: 'Kartlar' },
  { kimlik: 'cizelge', ad: 'Zaman Çizelgesi' }
]

// Solda üç görünüm, sağda görünümün kendi seçimi (SutunSecimi ya da CizelgeAraligi).
export function ProjeGorunumleri({ secili, onSec, children }: { secili: ProjeGorunumu; onSec: (gorunum: ProjeGorunumu) => void; children?: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <Sekmeler kutulu ad="Görünüm" sekmeler={GORUNUMLER} secili={secili} onSec={(k) => onSec(k as ProjeGorunumu)} />
      {children}
    </div>
  )
}

export type KartSutunlari = 'durum' | 'oncelik'

export function SutunSecimi({ secili, onSec }: { secili: KartSutunlari; onSec: (sutunlar: KartSutunlari) => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
      Sütunlar
      <Sekmeler
        kutulu
        ad="Sütunlar"
        secili={secili}
        onSec={(k) => onSec(k as KartSutunlari)}
        sekmeler={[
          { kimlik: 'durum', ad: 'Durum' },
          { kimlik: 'oncelik', ad: 'Öncelik' }
        ]}
      />
    </div>
  )
}

interface Ilerleme {
  yuzde: number | null
  metin: string // ör. "%72", "10/16"
}

export interface KartProjesi {
  kimlik: string
  ad: string
  durum: ProjeDurumu | null // null: girilmemiş
  oncelik: Oncelik
  genel: Ilerleme
  milestone: Ilerleme
  // Tamamlandı ve İptal edildi projede sıradaki görev ve gecikme verilse de yazmaz.
  siradaki: { ad: string; planlananBitis: string | null } | null
  geciken: number // geciken görev sayısı
  // Çöpteki ya da salt okunur proje: sürüklenmez, "⋯" menüsü yoktur.
  kilitli?: boolean
}

export interface ProjeKartlariOzellikleri {
  // Sütunlara ayırmayı ve sütundaki sırayı (öncelik, sonra ad) bileşen yapar.
  projeler: readonly KartProjesi[]
  sutunlar: KartSutunlari
  onAc: (proje: string) => void
  // Yalnızca bildirilir; kaydı ve geri almayı program yapar.
  onDurum: (proje: string, durum: ProjeDurumu) => void
  onOncelik: (proje: string, oncelik: Oncelik) => void
}

interface Sutun {
  kimlik: string
  ad: string
  nokta?: OzetNoktasi
  dar: boolean
  uyar: (proje: KartProjesi) => boolean
  // Kart bırakılınca; "Durum girilmemiş" sütununa kart bırakılamaz.
  birak?: (proje: string) => void
}

const DURUM_NOKTALARI: Readonly<Record<ProjeDurumu, OzetNoktasi>> = {
  Başlamadı: 'baslamadi',
  'Devam ediyor': 'suruyor',
  Beklemede: 'beklemede',
  Tamamlandı: 'tamamlandi',
  'Yarım kaldı': 'pasif',
  'İptal edildi': 'baslamadi'
}
const DAR_DURUMLAR: readonly ProjeDurumu[] = ['Yarım kaldı', 'İptal edildi']
const BELIRLENMEDI = 'Belirlenmedi'

function sutunlariKur({ projeler, sutunlar, onDurum, onOncelik }: ProjeKartlariOzellikleri): Sutun[] {
  if (sutunlar === 'oncelik') {
    return [...ONCELIKLER, null].map((o) => ({
      kimlik: `oncelik-${o}`,
      ad: o === null ? BELIRLENMEDI : `Öncelik ${o}`,
      dar: !projeler.some((p) => p.oncelik === o),
      uyar: (p) => p.oncelik === o,
      birak: (p) => onOncelik(p, o)
    }))
  }
  const durumlar = (Object.keys(DURUM_NOKTALARI) as ProjeDurumu[]).map((d): Sutun => ({
    kimlik: d,
    ad: d,
    nokta: DURUM_NOKTALARI[d],
    dar: DAR_DURUMLAR.includes(d),
    uyar: (p) => p.durum === d,
    birak: (p) => onDurum(p, d)
  }))
  return projeler.some((p) => p.durum === null) ? [{ kimlik: 'girilmemis', ad: 'Durum girilmemiş', dar: false, uyar: (p) => p.durum === null }, ...durumlar] : durumlar
}

const kartSirasi = (a: KartProjesi, b: KartProjesi): number => (a.oncelik ?? 9) - (b.oncelik ?? 9) || a.ad.localeCompare(b.ad, 'tr', { numeric: true })

const ACILMA_BEKLEMESI = 600 // ms; kart dar sütunun üzerinde bu kadar durunca sütun açılır

// Kart fareyle başka sütuna sürüklenir; klavyede aynı iş kartın "⋯" menüsündedir.
export function ProjeKartlari(o: ProjeKartlariOzellikleri) {
  const sutunlar = sutunlariKur(o)
  const [acilanlar, setAcilanlar] = useState<readonly string[]>([]) // kullanıcının açtığı dar sütunlar
  const [suruklenen, setSuruklenen] = useState<string | null>(null)
  const [hedef, setHedef] = useState<string | null>(null) // kartın üzerinde durduğu sütun
  const [bekleyenAcik, setBekleyenAcik] = useState<string | null>(null) // sürüklerken beklenince açılan sütun
  const kap = useRef<HTMLDivElement>(null)
  // Menüden değiştirilen kart: öteki sütuna geçince odak onda kalır.
  const odak = useRef<{ kart: string; sutun: string } | null>(null)

  const acikMi = (s: Sutun) => !s.dar || acilanlar.includes(s.kimlik) || bekleyenAcik === s.kimlik
  const hedefDar = hedef !== null && sutunlar.some((s) => s.kimlik === hedef && !acikMi(s))
  useEffect(() => {
    if (!hedefDar) return
    const sayac = setTimeout(() => setBekleyenAcik(hedef), ACILMA_BEKLEMESI)
    return () => clearTimeout(sayac)
  }, [hedef, hedefDar])

  useEffect(() => {
    const bekleyen = odak.current
    if (bekleyen === null) return
    const kart = [...(kap.current?.querySelectorAll<HTMLElement>('[data-kart]') ?? [])].find((k) => k.dataset.kart === bekleyen.kart)
    const etkin = document.activeElement
    if (etkin !== document.body && !kart?.contains(etkin)) odak.current = null // kullanıcı başka yere geçti
    else if (kart) {
      kart.querySelector('button')?.focus()
      if (kart.closest<HTMLElement>('[data-sutun]')?.dataset.sutun === bekleyen.sutun) odak.current = null
    }
  })

  const bitti = () => {
    setSuruklenen(null)
    setHedef(null)
    setBekleyenAcik(null)
  }
  const birakmaOlaylari = (s: Sutun) => {
    const alir = () => {
      const p = o.projeler.find((x) => x.kimlik === suruklenen)
      return s.birak !== undefined && p !== undefined && !p.kilitli && !s.uyar(p)
    }
    return {
      onDragOver: (e: DragEvent) => {
        if (!alir()) return
        e.preventDefault()
        if (hedef !== s.kimlik) setHedef(s.kimlik)
      },
      onDragLeave: (e: DragEvent) => {
        if (hedef === s.kimlik && !e.currentTarget.contains(e.relatedTarget as Node | null)) setHedef(null)
      },
      onDrop: (e: DragEvent) => {
        if (!alir() || suruklenen === null) return
        e.preventDefault()
        // Beklerken açılan sütuna bırakıldıysa sütun açık kalır, kart görünür.
        if (s.dar && bekleyenAcik === s.kimlik) setAcilanlar([...acilanlar.filter((a) => a !== s.kimlik), s.kimlik])
        s.birak?.(suruklenen)
        bitti()
      }
    }
  }
  const acKapat = (s: Sutun) => setAcilanlar(acilanlar.includes(s.kimlik) ? acilanlar.filter((a) => a !== s.kimlik) : [...acilanlar, s.kimlik])

  return (
    <div ref={kap} style={{ display: 'flex', alignItems: 'stretch', gap: 12, minHeight: 420, overflowX: 'auto' }}>
      {sutunlar.map((s) => {
        const kartlar = o.projeler.filter(s.uyar).sort(kartSirasi)
        const uzerinde = hedef === s.kimlik
        const cerceve: CSSProperties = {
          boxSizing: 'border-box',
          borderRadius: 14,
          border: `2px ${uzerinde ? `dashed ${RENKLER.camgobegi}` : 'solid transparent'}`,
          background: uzerinde ? RENKLER.vurguZemini : RENKLER.pasifZemin
        }
        if (!acikMi(s)) {
          return (
            <button
              key={s.kimlik}
              type="button"
              aria-expanded={false}
              aria-label={`${s.ad}, ${kartlar.length} proje`}
              onClick={() => acKapat(s)}
              {...birakmaOlaylari(s)}
              style={{ ...cerceve, flex: '0 0 44px', padding: '12px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, font: 'inherit', fontSize: YAZI_BOYUTU.tablo, color: 'inherit', cursor: 'pointer' }}
            >
              <Nokta tur={s.nokta} />
              <span style={{ writingMode: 'vertical-rl', fontWeight: YAZI_KALINLIGI.yariKalin }}>
                {s.ad} <Sayi sayi={kartlar.length} />
              </span>
            </button>
          )
        }
        const baslik = (
          <>
            <Nokta tur={s.nokta} />
            {s.ad}
            <Sayi sayi={kartlar.length} />
          </>
        )
        const baslikStili: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, padding: '2px 4px', fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin }
        return (
          <section key={s.kimlik} data-sutun={s.kimlik} aria-label={s.ad} {...birakmaOlaylari(s)} style={{ ...cerceve, flex: '1 1 0', minWidth: 184, padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {s.dar ? (
              <button type="button" aria-expanded onClick={() => acKapat(s)} style={{ ...baslikStili, width: '100%', border: 'none', background: 'transparent', fontFamily: 'inherit', color: 'inherit', cursor: 'pointer' }}>
                {baslik}
              </button>
            ) : (
              <div style={baslikStili}>{baslik}</div>
            )}
            {uzerinde && <div data-birakma style={{ flex: 'none', height: 74, boxSizing: 'border-box', border: `1.5px dashed ${RENKLER.camgobegi}`, borderRadius: 11 }} />}
            {kartlar.map((p) => (
              <Kart
                key={p.kimlik}
                proje={p}
                suruklenen={suruklenen === p.kimlik}
                onSurukle={() => setSuruklenen(p.kimlik)}
                onBitti={bitti}
                onAc={() => o.onAc(p.kimlik)}
                onDurum={(durum) => {
                  odak.current = { kart: p.kimlik, sutun: o.sutunlar === 'durum' ? durum : s.kimlik }
                  // Kart dar sütuna gidiyorsa sütun açılır ki kart görünsün.
                  if (o.sutunlar === 'durum' && DAR_DURUMLAR.includes(durum) && !acilanlar.includes(durum)) setAcilanlar([...acilanlar, durum])
                  o.onDurum(p.kimlik, durum)
                }}
                onOncelik={(oncelik) => {
                  odak.current = { kart: p.kimlik, sutun: o.sutunlar === 'oncelik' ? `oncelik-${oncelik}` : s.kimlik }
                  o.onOncelik(p.kimlik, oncelik)
                }}
              />
            ))}
          </section>
        )
      })}
    </div>
  )
}

function Nokta({ tur }: { tur?: OzetNoktasi }) {
  return tur ? <span aria-hidden="true" style={{ flex: 'none', width: 9, height: 9, boxSizing: 'border-box', borderRadius: 5, ...NOKTALAR[tur] }} /> : null
}

function Sayi({ sayi }: { sayi: number }) {
  return <span style={{ fontWeight: YAZI_KALINLIGI.normal, color: RENKLER.yaziIkincil }}>{sayi}</span>
}

interface KartOzellikleri {
  proje: KartProjesi
  suruklenen: boolean
  onSurukle: () => void
  onBitti: () => void
  onAc: () => void
  onDurum: (durum: ProjeDurumu) => void
  onOncelik: (oncelik: Oncelik) => void
}

// Kartın içinde sarı yoktur; kırmızı yalnızca geciken görev sayısındadır (G2).
function Kart({ proje: p, suruklenen, onSurukle, onBitti, onAc, onDurum, onOncelik }: KartOzellikleri) {
  const [degisen, setDegisen] = useState<KartIslemi | null>(null)
  const [uzerinde, setUzerinde] = useState(false)
  const [odakta, setOdakta] = useState(false)
  const soluk = p.durum !== null && PROJE_DURUMLARI[p.durum].soluk
  const isBitti = p.durum === 'Tamamlandı' || p.durum === 'İptal edildi'
  const siradaki = isBitti ? null : p.siradaki
  const kapat = () => setDegisen(null)
  // Liste Esc ile kapanınca odak kartta kalır.
  const adDugmesi = useRef<HTMLButtonElement>(null)
  const escBasildi = useRef(false)
  useEffect(() => {
    if (degisen === null && escBasildi.current) adDugmesi.current?.focus()
    escBasildi.current = false
  }, [degisen])
  return (
    <article
      data-kart={p.kimlik}
      aria-label={p.ad}
      draggable={!p.kilitli && degisen === null}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', '')
        onSurukle()
      }}
      onDragEnd={onBitti}
      // Karttaki düğme, menü ve liste kendi işini yapar.
      onClick={(e) => (e.target as Element).closest('button, input, [role="listbox"], [role="menu"]') === null && onAc()}
      onMouseEnter={() => setUzerinde(true)}
      onMouseLeave={() => setUzerinde(false)}
      onFocus={() => setOdakta(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOdakta(false)}
      style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8, border: `1px solid ${uzerinde ? RENKLER.kesikCizgi : RENKLER.cizgi}`, borderRadius: 11, background: RENKLER.beyaz, opacity: suruklenen ? 0.5 : undefined, cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <button
          ref={adDugmesi}
          type="button"
          onClick={onAc}
          style={{ flex: 1, minWidth: 0, padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin, lineHeight: 1.35, color: soluk ? RENKLER.yaziIkincil : 'inherit', textAlign: 'left', overflowWrap: 'anywhere', cursor: 'pointer' }}
        >
          {p.ad}
        </button>
        <OncelikIsareti oncelik={p.oncelik} soluk={soluk} />
      </div>
      <Cubuk ad="Genel" uzunAd="Genel ilerleme" tur="genel" soluk={soluk} {...p.genel} />
      <Cubuk ad="Milestone" uzunAd="Milestone ilerleme" tur="pm" soluk={soluk} {...p.milestone} />
      {degisen !== null && (
        <div onKeyDownCapture={(e) => void (escBasildi.current = e.key === 'Escape')}>
          {degisen === 'durumuDegistir' ? (
            <ListeGirisi
              zorunlu={p.durum !== null}
              ad={`${p.ad}: Durum`}
              deger={p.durum ?? ''}
              secenekler={Object.keys(PROJE_DURUMLARI)}
              onVazgec={kapat}
              onBitir={(d) => {
                kapat()
                onDurum(d as ProjeDurumu)
              }}
            />
          ) : (
            <ListeGirisi
              zorunlu
              ad={`${p.ad}: Öncelik`}
              deger={p.oncelik === null ? BELIRLENMEDI : String(p.oncelik)}
              secenekler={[...ONCELIKLER.map(String), BELIRLENMEDI]}
              onVazgec={kapat}
              onBitir={(d) => {
                kapat()
                onOncelik(d === BELIRLENMEDI ? null : (Number(d) as Oncelik))
              }}
            />
          )}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6, fontSize: YAZI_BOYUTU.kucuk, lineHeight: 1.4, color: RENKLER.yaziIkincil, overflowWrap: 'anywhere' }}>
          {siradaki && (
            <span>
              {siradaki.ad}
              {siradaki.planlananBitis !== null && <span style={{ display: 'block' }}>{tarihYaz(siradaki.planlananBitis)}</span>}
            </span>
          )}
          {!isBitti && p.geciken > 0 && <span style={{ fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi }}>{p.geciken} geciken görev</span>}
        </div>
        {/* Menü, kartın üzerine gelince ya da klavyeyle karta girince görünür; yeri hep ayrılmıştır. */}
        {!p.kilitli && (
          <span style={{ flex: 'none', margin: '-4px -6px -6px 0', opacity: uzerinde || odakta ? 1 : 0 }}>
            <IslemMenusu kucuk ad={`${p.ad}: proje işlemleri`} islemler={['durumuDegistir', 'onceligiDegistir']} onSec={setDegisen} />
          </span>
        )}
      </div>
    </article>
  )
}

function Cubuk({ ad, uzunAd, ...o }: { ad: string; uzunAd: string; tur: 'genel' | 'pm'; soluk: boolean } & Ilerleme) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span aria-hidden="true" style={{ flex: 'none', width: 58, fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>
        {ad}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <IlerlemeCubugu ad={uzunAd} {...o} />
      </div>
    </div>
  )
}
