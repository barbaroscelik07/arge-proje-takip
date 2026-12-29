import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { useAcilirYer } from './acilirYer'
import { kisaAyYaz, tarihYaz } from './bicim'
import { Dugme } from './Dugme'
import { AcKapaIkonu, SagOkIkonu, SolOkIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { TabloKarti } from './KartParcalari'
import { Sekmeler } from './Sekmeler'
import { ayKaydir } from './Takvim'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Projeler · Zaman Çizelgesi (F6-05; TASARIM.md "Projeler: Kartlar ve Zaman Çizelgesi" 5–8, 10; çizim "Projeler · Zaman
// Çizelgesi"). Çubuk sürüklenmez, burada tarih değişmez. Satırları, tarihlerin en erkenini ve en gecini, gecikme gününü
// program verir.

export const ARALIKLAR = [6, 12, 24] as const
export type Aralik = (typeof ARALIKLAR)[number]

export interface CizelgeGorunumu {
  baslangic: string // görünen ilk ay, "YYYY-AA"
  aralik: Aralik // ay
}

const GUN = 86_400_000
const gunNo = (tarih: string): number => Date.parse(`${tarih}T00:00:00Z`) / GUN

// Bugünün aralığın ilk dörtte biri dolayında olduğu görünüm.
export function bugununGorunumu(bugun: string, aralik: Aralik): CizelgeGorunumu {
  const ay = bugun.slice(0, 7)
  const [bas, son] = [gunNo(`${ay}-01`), gunNo(`${ayKaydir(ay, 1)}-01`)]
  const gecen = (gunNo(bugun) - bas) / (son - bas)
  return { baslangic: ayKaydir(ay, Math.round(gecen - aralik / 4)), aralik }
}

// Geri ve ileri düğmesi aralığın dörtte biri kadar kaydırır: 6 ayda 1, 12 ayda 3, 24 ayda 6 ay.
const adim = (aralik: Aralik): number => Math.floor(aralik / 4)

// Görünüm satırının sağı: geri, Bugün, ileri ve görünen süre.
export function CizelgeAraligi({ gorunum, bugun, onGorunum }: { gorunum: CizelgeGorunumu; bugun: string; onGorunum: (gorunum: CizelgeGorunumu) => void }) {
  const kaydir = (yon: 1 | -1) => onGorunum({ ...gorunum, baslangic: ayKaydir(gorunum.baslangic, yon * adim(gorunum.aralik)) })
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <button type="button" aria-label="Geri" title="Geri" onClick={() => kaydir(-1)} style={IKON_DUGMESI}>
        <SolOkIkonu />
      </button>
      <Dugme onTikla={() => onGorunum(bugununGorunumu(bugun, gorunum.aralik))}>Bugün</Dugme>
      <button type="button" aria-label="İleri" title="İleri" onClick={() => kaydir(1)} style={{ ...IKON_DUGMESI, marginRight: 6 }}>
        <SagOkIkonu />
      </button>
      <Sekmeler
        kutulu
        ad="Görünen süre"
        sekmeler={ARALIKLAR.map((a) => ({ kimlik: String(a), ad: `${a} ay` }))}
        secili={String(gorunum.aralik)}
        onSec={(a) => {
          // Bugün görünüyorsa yeni sürede de yerinde görünür; kullanıcı başka bir zamana kaydırdıysa ilk ay değişmez.
          const aralik = Number(a) as Aralik
          const gorunuyor = bugun >= gorunum.baslangic && bugun < ayKaydir(gorunum.baslangic, gorunum.aralik)
          onGorunum(gorunuyor ? bugununGorunumu(bugun, aralik) : { ...gorunum, aralik })
        }}
      />
    </div>
  )
}

export interface CizelgeTarihleri {
  planBaslangic: string | null
  planBitis: string | null
  gercekBaslangic: string | null
  gercekBitis: string | null // başlamış işte null: sürüyor, çubuk bugüne kadar çizilir
}

export interface CizelgeSatiri {
  kimlik: string // çizelgede tek olmalı
  tur: 'anaProje' | 'proje' | 'grup' | 'gorev'
  ad: string // ör. "Ürün A 50 mg", "4 · Analitik geliştirme", "5 · Hammadde analizleri"
  sag: string // projede "%35", grupta "1 / 4", görevde sorumlu
  tarihler: CizelgeTarihleri // proje ve grupta altındaki görevlerin en erkeni ve en geci
  hedefBitis?: string | null // projede
  gecikme?: number // geciken görevde gün
  durum?: string // görevde; küçük pencerede yazar
  // Açılınca görünen satırlar. null: henüz okunmadı ("Okunuyor…" yazar). Görevde verilmez.
  altlar?: readonly CizelgeSatiri[] | null
}

export interface ZamanCizelgesiOzellikleri {
  satirlar: readonly CizelgeSatiri[]
  acik: readonly string[] // açık satırların kimlikleri
  onAcKapat: (kimlik: string) => void
  gorunum: CizelgeGorunumu
  bugun: string // "YYYY-AA-GG"
  // Küçük penceredeki "Görevi aç".
  onGorevAc: (kimlik: string) => void
  // Karttan gelinince üstte "Bütün projeleri göster" düğmesi.
  onButunProjeler?: () => void
}

const SOL_GENISLIK = 396
const GIRINTI = 20
const SATIR_BOYU = 38

export function ZamanCizelgesi({ satirlar, acik, onAcKapat, gorunum, bugun, onGorevAc, onButunProjeler }: ZamanCizelgesiOzellikleri) {
  const { baslangic, aralik } = gorunum
  const ilkGun = gunNo(`${baslangic}-01`)
  const toplam = gunNo(`${ayKaydir(baslangic, aralik)}-01`) - ilkGun
  // Günün başının aralıktaki yeri, yüzde; aralığın dışında 0'dan küçük ya da 100'den büyüktür.
  const yer = (tarih: string): number => ((gunNo(tarih) - ilkGun) / toplam) * 100
  const aylar = Array.from({ length: aralik }, (_, i) => ayKaydir(baslangic, i)).map((ay) => ({ ay, sol: yer(`${ay}-01`) }))
  // 24 ayda her ayın adı sığmaz: üç ayda bir (Ocak, Nisan, Temmuz, Ekim) yazılır.
  const yazilanAylar = aralik === 24 ? aylar.filter(({ ay }) => Number(ay.slice(5)) % 3 === 1) : aylar
  const cizgiler = yazilanAylar.filter((a) => a.sol > 0)
  const bugunYeri = yer(bugun)
  const bugunGorunur = bugunYeri >= 0 && bugunYeri <= 100
  const ortak = { bugun, bugunYeri, bugunGorunur, yer, cizgiler, onGorevAc }

  const satir = (s: CizelgeSatiri, derinlik: number): ReactNode => {
    const acikMi = s.altlar !== undefined && acik.includes(s.kimlik)
    return (
      <Fragment key={s.kimlik}>
        <Satir satir={s} derinlik={derinlik} acik={acikMi} onAcKapat={() => onAcKapat(s.kimlik)} {...ortak} />
        {acikMi && s.altlar === null && (
          <tr>
            <td colSpan={2} role="status" style={{ ...HUCRE, height: SATIR_BOYU, paddingLeft: 34 + (derinlik + 1) * GIRINTI, color: RENKLER.yaziIkincil }}>
              Okunuyor…
            </td>
          </tr>
        )}
        {acikMi && s.altlar?.map((a) => satir(a, derinlik + 1))}
      </Fragment>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>
        <Aciklama ad="Planlanan" stil={{ width: 26, height: 13, borderRadius: 4, background: RENKLER.planlanan }} />
        <Aciklama ad="Gerçekleşen" stil={{ width: 26, height: 7, borderRadius: 3, background: RENKLER.baglanti }} />
        <Aciklama ad="Hedef bitiş" stil={{ width: 10, height: 10, borderRadius: 2, transform: 'rotate(45deg)', background: RENKLER.grafit }} />
        {onButunProjeler && (
          <span style={{ marginLeft: 'auto', color: RENKLER.lacivert }}>
            <Dugme onTikla={onButunProjeler}>Bütün projeleri göster</Dugme>
          </span>
        )}
      </div>
      <TabloKarti>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Zaman Çizelgesi" style={{ width: '100%', minWidth: 860, tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0, fontSize: YAZI_BOYUTU.yardimci }}>
            <thead style={{ fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>
              <tr>
                <th scope="col" style={{ ...BASLIK, width: SOL_GENISLIK, padding: '0 14px 0 34px', borderRight: `1px solid ${RENKLER.cizgi}` }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Proje / görev</span>
                    <span>İlerleme</span>
                  </span>
                </th>
                <th scope="col" aria-label="Takvim" style={{ ...BASLIK, position: 'relative', height: 46 }}>
                  {aylar.map(({ ay, sol }, i) => {
                    // Yıl, ilk sütunda ve her ocakta yazar. Hemen ardından ocak geliyorsa ilk sütundaki yazmaz: üst üste binerler.
                    if (i > 0 ? !ay.endsWith('-01') : aralik === 24 && Number(ay.slice(5)) === 12) return null
                    // "Bugün" yazısı yılın üstüne gelecekse yıl onun sağına geçer.
                    const kaydi = bugunGorunur && bugunYeri >= sol && bugunYeri - sol < 9
                    return (
                      <span key={ay} style={{ position: 'absolute', left: `${kaydi ? bugunYeri : sol}%`, top: 5, paddingLeft: kaydi ? 10 : 6, fontWeight: YAZI_KALINLIGI.normal }}>
                        {ay.slice(0, 4)}
                      </span>
                    )
                  })}
                  {yazilanAylar.map(({ ay, sol }) => (
                    <span key={ay} data-ay={ay} style={{ position: 'absolute', left: `${sol}%`, bottom: 7, paddingLeft: 6 }}>
                      {kisaAyYaz(ay)}
                    </span>
                  ))}
                  {bugunGorunur && (
                    <span
                      style={{
                        position: 'absolute',
                        left: `${bugunYeri}%`,
                        top: 4,
                        padding: '1px 7px',
                        background: RENKLER.grafit,
                        color: RENKLER.beyaz,
                        // Yazı çizginin solundadır; solda yer yoksa sağına geçer.
                        ...(bugunYeri < 8 ? { borderRadius: '5px 5px 5px 0' } : { transform: 'translateX(-100%)', marginLeft: 2, borderRadius: '5px 5px 0 5px' })
                      }}
                    >
                      Bugün
                    </span>
                  )}
                </th>
              </tr>
            </thead>
            <tbody>{satirlar.map((s) => satir(s, 0))}</tbody>
          </table>
        </div>
      </TabloKarti>
    </div>
  )
}

const BASLIK: CSSProperties = { boxSizing: 'border-box', background: RENKLER.acikZemin, borderBottom: `1px solid ${RENKLER.cizgi}`, fontWeight: YAZI_KALINLIGI.yariKalin, textAlign: 'left' }
const HUCRE: CSSProperties = { boxSizing: 'border-box', borderBottom: `1px solid ${RENKLER.satirCizgisi}`, fontWeight: YAZI_KALINLIGI.normal, textAlign: 'left' }

function Aciklama({ ad, stil }: { ad: string; stil: CSSProperties }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span aria-hidden="true" style={stil} />
      {ad}
    </span>
  )
}

interface SatirOzellikleri {
  satir: CizelgeSatiri
  derinlik: number
  acik: boolean
  onAcKapat: () => void
  bugun: string
  bugunYeri: number
  bugunGorunur: boolean
  yer: (tarih: string) => number
  cizgiler: readonly { ay: string; sol: number }[]
  onGorevAc: (kimlik: string) => void
}

interface Cubuk {
  sol: number
  sag: number
}

const ertesiGun = (tarih: string): string => new Date((gunNo(tarih) + 1) * GUN).toISOString().slice(0, 10)

// Başlangıcı ya da bitişi girilmemiş çubuk o tek gündedir. Aralığa hiç girmeyen çubuk çizilmez.
function cubuk(bas: string | null, son: string | null, yer: (tarih: string) => number): Cubuk | null {
  const [ilk, bitis] = [bas ?? son, son ?? bas]
  if (ilk === null || bitis === null) return null
  const [sol, sag] = [Math.max(0, yer(ilk)), Math.min(100, yer(ertesiGun(bitis)))]
  return sag > sol ? { sol, sag } : null
}

function Satir({ satir: s, derinlik, acik, onAcKapat, bugun, bugunYeri, bugunGorunur, yer, cizgiler, onGorevAc }: SatirOzellikleri) {
  const [pencere, setPencere] = useState(false)
  const dugme = useRef<HTMLButtonElement>(null)
  const t = s.tarihler
  const plan = cubuk(t.planBaslangic, t.planBitis, yer)
  const suruyor = t.gercekBaslangic !== null && t.gercekBitis === null
  // Süren işin çubuğu bugünün çizgisinde biter; bugün başladıysa bir günlüktür.
  const gercek = !suruyor ? cubuk(t.gercekBaslangic, t.gercekBitis, yer) : t.gercekBaslangic! < bugun ? sinirla(yer(t.gercekBaslangic!), bugunYeri) : cubuk(t.gercekBaslangic, null, yer)
  const tarihsiz = Object.values(t).every((x) => x === null) && !s.hedefBitis
  const cubuklar = [plan, gercek].filter((c): c is Cubuk => c !== null)
  const kapsam = cubuklar.length > 0 ? { sol: Math.min(...cubuklar.map((c) => c.sol)), sag: Math.max(...cubuklar.map((c) => c.sag)) } : null
  const hedefYeri = s.hedefBitis ? yer(s.hedefBitis) : null
  const gorev = s.tur === 'gorev'
  const kalin = s.tur === 'proje' || s.tur === 'anaProje'
  const kapat = (odakDon: boolean) => {
    setPencere(false)
    if (odakDon) dugme.current?.focus()
  }
  const cizim = (c: Cubuk | null, boy: number, stil: CSSProperties, ad: string) =>
    c && <span data-cubuk={ad} style={{ position: 'absolute', left: `${c.sol}%`, width: `${c.sag - c.sol}%`, minWidth: 3, top: '50%', height: boy, marginTop: -boy / 2, pointerEvents: 'none', ...stil }} />

  return (
    <tr style={{ background: pencere ? RENKLER.acikZemin : acik && kalin ? RENKLER.ayrintiZemini : undefined }}>
      <th scope="row" style={{ ...HUCRE, height: SATIR_BOYU, padding: 0, borderRight: `1px solid ${RENKLER.cizgi}` }}>
        <AdHucresi satir={s} derinlik={derinlik} acik={acik} kalin={kalin} onAcKapat={onAcKapat} />
      </th>
      <td style={{ ...HUCRE, position: 'relative', padding: 0, overflow: 'hidden' }}>
        {cizgiler.map(({ ay, sol }) => (
          <span key={ay} style={{ position: 'absolute', left: `${sol}%`, top: 0, bottom: 0, width: 1, background: RENKLER.satirCizgisi }} />
        ))}
        {bugunGorunur && <span data-bugun style={{ position: 'absolute', left: `${bugunYeri}%`, top: 0, bottom: 0, width: 2, background: RENKLER.grafit, zIndex: 1, pointerEvents: 'none' }} />}
        {gorev && kapsam && <CubukDugmesi dugme={dugme} ad={s.ad} acik={pencere} onTikla={() => setPencere(!pencere)} stil={{ left: `${kapsam.sol}%`, width: `${kapsam.sag - kapsam.sol}%`, minWidth: 8, top: 0, bottom: 0 }} />}
        {cizim(plan, 16, { borderRadius: 4, background: RENKLER.planlanan }, 'planlanan')}
        {cizim(gercek, 7, { borderRadius: 3, background: RENKLER.baglanti }, 'gerceklesen')}
        {hedefYeri !== null && hedefYeri >= 0 && hedefYeri <= 100 && (
          <span role="img" aria-label={`Hedef bitiş ${tarihYaz(s.hedefBitis!)}`} title={`Hedef bitiş: ${tarihYaz(s.hedefBitis!)}`} style={{ position: 'absolute', left: `clamp(9px, ${hedefYeri}%, calc(100% - 9px))`, top: '50%', width: 11, height: 11, margin: '-5.5px 0 0 -5.5px', borderRadius: 2, transform: 'rotate(45deg)', background: RENKLER.grafit, zIndex: 1 }} />
        )}
        {gorev && s.gecikme !== undefined && kapsam && (
          <span
            style={{
              position: 'absolute',
              top: '50%',
              transform: 'translateY(-50%)',
              padding: '0 4px',
              zIndex: 1,
              fontSize: YAZI_BOYUTU.kucuk,
              fontWeight: YAZI_KALINLIGI.yariKalin,
              whiteSpace: 'nowrap',
              color: RENKLER.gecikmeKirmizi,
              background: RENKLER.beyaz,
              pointerEvents: 'none',
              // Çubuğun sağındadır; sağda yer yoksa soluna, orada da yoksa sağ kenara geçer.
              ...(kapsam.sag < 80 ? { left: `calc(${kapsam.sag}% + 6px)` } : kapsam.sol > 20 ? { right: `calc(${100 - kapsam.sol}% + 6px)` } : { right: 6 })
            }}
          >
            {s.gecikme} gün gecikti
          </span>
        )}
        {tarihsiz &&
          (gorev ? (
            <CubukDugmesi dugme={dugme} ad={s.ad} acik={pencere} onTikla={() => setPencere(!pencere)} stil={{ ...TARIHSIZ, cursor: 'pointer' }}>
              Tarih girilmemiş
            </CubukDugmesi>
          ) : (
            <span style={TARIHSIZ}>Tarih girilmemiş</span>
          ))}
        {pencere && <GorevPenceresi satir={s} suruyor={suruyor} dugme={dugme} onKapat={kapat} onGorevAc={() => onGorevAc(s.kimlik)} />}
      </td>
    </tr>
  )
}

const sinirla = (sol: number, sag: number): Cubuk | null => (Math.min(100, sag) > Math.max(0, sol) ? { sol: Math.max(0, sol), sag: Math.min(100, sag) } : null)

const TARIHSIZ: CSSProperties = { position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', padding: '0 4px', fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil, background: RENKLER.beyaz }

function AdHucresi({ satir: s, derinlik, acik, kalin, onAcKapat }: { satir: CizelgeSatiri; derinlik: number; acik: boolean; kalin: boolean; onAcKapat: () => void }) {
  const stil: CSSProperties = {
    width: '100%',
    height: SATIR_BOYU - 1,
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    padding: `0 14px 0 ${12 + derinlik * GIRINTI}px`,
    fontWeight: kalin ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal
  }
  const icerik = (
    <>
      <span style={{ flex: 'none', width: 16, display: 'inline-flex', color: RENKLER.yaziIkincil }}>{s.altlar !== undefined && <AcKapaIkonu acik={acik} />}</span>
      <span title={s.ad} style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {s.ad}
      </span>
      <span style={{ flex: 'none', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.normal, fontVariantNumeric: 'tabular-nums', color: RENKLER.yaziIkincil }}>{s.sag}</span>
    </>
  )
  if (s.altlar === undefined) return <div style={stil}>{icerik}</div>
  return (
    <button type="button" aria-expanded={acik} onClick={onAcKapat} style={{ ...stil, border: 'none', background: 'transparent', fontFamily: 'inherit', fontSize: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
      {icerik}
    </button>
  )
}

function CubukDugmesi({ dugme, ad, acik, onTikla, stil, children }: { dugme: RefObject<HTMLButtonElement>; ad: string; acik: boolean; onTikla: () => void; stil: CSSProperties; children?: ReactNode }) {
  return (
    <button
      ref={dugme}
      type="button"
      aria-label={`${ad}: ayrıntı`}
      aria-haspopup="dialog"
      aria-expanded={acik}
      onMouseDown={(e) => acik && e.preventDefault()} // açıkken basınca önce odak kaybıyla kapanıp yeniden açılmasın
      onClick={onTikla}
      style={{ position: 'absolute', padding: 0, border: 'none', background: 'transparent', font: 'inherit', cursor: 'pointer', ...stil }}
    >
      {children}
    </button>
  )
}

const PENCERE_GENISLIGI = 306

// Çubuğa tıklayınca açılan küçük pencere; dışarı tıklamak ve Esc kapatır.
function GorevPenceresi({ satir: s, suruyor, dugme, onKapat, onGorevAc }: { satir: CizelgeSatiri; suruyor: boolean; dugme: RefObject<HTMLButtonElement>; onKapat: (odakDon: boolean) => void; onGorevAc: () => void }) {
  const yer = useAcilirYer(dugme, true, 'sol', PENCERE_GENISLIGI)
  const kap = useRef<HTMLDivElement>(null)
  const gorunur = yer.visibility !== 'hidden'
  useEffect(() => {
    if (gorunur) kap.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [gorunur])
  const t = s.tarihler
  const aralikYaz = (bas: string | null, son: string | null, sonYok = '—') => (bas === null && son === null ? '—' : `${bas === null ? '—' : tarihYaz(bas)} – ${son === null ? sonYok : tarihYaz(son)}`)
  const bilgiler = [
    ['Durum', s.durum || '—'],
    ['Sorumlu', s.sag || '—'],
    ['Planlanan', aralikYaz(t.planBaslangic, t.planBitis)],
    ['Gerçekleşen', aralikYaz(t.gercekBaslangic, t.gercekBitis, suruyor ? 'sürüyor' : '—')]
  ]
  return (
    <div
      ref={kap}
      role="dialog"
      aria-label={s.ad}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        onKapat(true)
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onKapat(false)}
      tabIndex={-1}
      style={{ ...yer, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 12, boxShadow: '0 12px 28px rgba(15, 27, 45, 0.18)', outline: 'none' }}
    >
      <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{s.ad}</b>
      <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: '92px 1fr', gap: '5px 8px' }}>
        {bilgiler.map(([ad, deger]) => (
          <Fragment key={ad}>
            <dt style={{ color: RENKLER.yaziIkincil }}>{ad}</dt>
            <dd style={{ margin: 0, overflowWrap: 'anywhere' }}>{deger}</dd>
          </Fragment>
        ))}
      </dl>
      <button type="button" onClick={onGorevAc} style={{ alignSelf: 'flex-start', padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.baglanti, cursor: 'pointer' }}>
        Görevi aç
      </button>
    </div>
  )
}
