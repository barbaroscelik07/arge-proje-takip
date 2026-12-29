import { useState, type CSSProperties, type ReactNode } from 'react'
import { ayAdiYaz, uzunTarihYaz } from './bicim'
import { Dugme } from './Dugme'
import { SagOkIkonu, SolOkIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { TabloKarti } from './KartParcalari'
import { BilgiPenceresi } from './Pencere'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// Takvim'in ay görünümü (F6-03; TASARIM.md "Genel Tedarik ve Takvim ekranları" 8–11; çizim "Takvim"). Hangi işin
// görüneceğini, gecikme gününü ve proje süzgecini program verir. Sürükleme ve düzenleme yoktur.

// Türler hem renkle hem biçimle ayrılır: kare, halka, baklava.
export const TAKVIM_TURLERI = {
  gorev: 'Görev bitişi',
  siparis: 'Sipariş gelişi',
  hedef: 'Hedef bitiş'
} as const
export type TakvimTuru = keyof typeof TAKVIM_TURLERI

const ISARETLER: Readonly<Record<TakvimTuru, CSSProperties>> = {
  gorev: { width: 9, height: 9, borderRadius: 3, background: RENKLER.baglanti },
  siparis: { width: 9, height: 9, borderRadius: 5, border: `2px solid ${RENKLER.yaziSekme}` },
  hedef: { width: 8, height: 8, borderRadius: 2, background: RENKLER.grafit, transform: 'rotate(45deg)' }
}
const ZEMINLER: Readonly<Record<TakvimTuru, CSSProperties>> = {
  gorev: { background: RENKLER.vurguZemini },
  siparis: { background: RENKLER.pasifZemin },
  hedef: { background: RENKLER.beyaz, boxShadow: `inset 0 0 0 1px ${RENKLER.kesikCizgi}` }
}

export interface TakvimIsi {
  kimlik: string // takvimde tek olmalı
  tur: TakvimTuru
  ad: string // görevin ya da malzemenin adı; hedefte "Hedef bitiş"
  proje: string
  tarih: string // "YYYY-AA-GG"
  bitti: boolean // tamamlanan görev, gelen sipariş, tamamlanan projenin hedefi
  gecikme?: number // gün; geciken işte verilir
}

const EN_COK_IS = 4
const GUN_BASLIKLARI = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cmt', 'Paz']

const iki = (n: number) => String(n).padStart(2, '0')
const gunYaz = (t: Date) => `${t.getUTCFullYear()}-${iki(t.getUTCMonth() + 1)}-${iki(t.getUTCDate())}`

// "2026-12" ve 1 → "2027-01"
export function ayKaydir(ay: string, kac: number): string {
  const [yil, no] = ay.split('-').map(Number)
  return gunYaz(new Date(Date.UTC(yil, no - 1 + kac, 1))).slice(0, 7)
}

// Ayın haftaları, pazartesiden başlayarak; ilk ve son haftada öteki ayların günleri de bulunur.
export function ayinHaftalari(ay: string): string[][] {
  const [yil, no] = ay.split('-').map(Number)
  const bosluk = (new Date(Date.UTC(yil, no - 1, 1)).getUTCDay() + 6) % 7
  const gunSayisi = new Date(Date.UTC(yil, no, 0)).getUTCDate()
  return Array.from({ length: Math.ceil((bosluk + gunSayisi) / 7) }, (_, h) => Array.from({ length: 7 }, (_, g) => gunYaz(new Date(Date.UTC(yil, no - 1, 1 - bosluk + h * 7 + g)))))
}

// Geciken üstte, bitmiş altta; kendi içlerinde programın verdiği sıradadırlar.
const sirasi = (i: TakvimIsi) => (i.bitti ? 2 : i.gecikme === undefined ? 1 : 0)

export interface TakvimOzellikleri {
  ay: string // "YYYY-AA"
  onAy: (ay: string) => void
  bugun: string // "YYYY-AA-GG"
  isler: readonly TakvimIsi[]
  // Açık türler; kapalı türün işleri görünmez. Seçimi program saklar.
  turler: readonly TakvimTuru[]
  onTurler: (turler: TakvimTuru[]) => void
  onAc: (is: TakvimIsi) => void
  // Türlerin yanındaki proje süzgeci (FiltreMenusu).
  children?: ReactNode
}

export function Takvim({ ay, onAy, bugun, isler, turler, onTurler, onAc, children }: TakvimOzellikleri) {
  const [acikGun, setAcikGun] = useState<string | null>(null)
  const gunler = new Map<string, TakvimIsi[]>()
  for (const i of isler) if (turler.includes(i.tur)) gunler.set(i.tarih, [...(gunler.get(i.tarih) ?? []), i])
  for (const g of gunler.values()) g.sort((a, b) => sirasi(a) - sirasi(b))
  const acikIsler = acikGun === null ? undefined : gunler.get(acikGun)

  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
        <h2 aria-live="polite" style={{ margin: 0, minWidth: 150, fontSize: YAZI_BOYUTU.altBaslik, fontWeight: YAZI_KALINLIGI.kalin }}>
          {ayAdiYaz(ay)}
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginRight: 'auto' }}>
          <button type="button" aria-label="Önceki ay" title="Önceki ay" onClick={() => onAy(ayKaydir(ay, -1))} style={IKON_DUGMESI}>
            <SolOkIkonu />
          </button>
          <Dugme onTikla={() => onAy(bugun.slice(0, 7))}>Bugün</Dugme>
          <button type="button" aria-label="Sonraki ay" title="Sonraki ay" onClick={() => onAy(ayKaydir(ay, 1))} style={IKON_DUGMESI}>
            <SagOkIkonu />
          </button>
        </div>
        {(Object.keys(TAKVIM_TURLERI) as TakvimTuru[]).map((tur, _, hepsi) => (
          <label key={tur} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: YAZI_BOYUTU.yardimci, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={turler.includes(tur)}
              onChange={() => onTurler(hepsi.filter((t) => (t === tur) !== turler.includes(t)))}
              style={{ flex: 'none', width: 17, height: 17, margin: 0, accentColor: RENKLER.grafit }}
            />
            <Isaret tur={tur} />
            {TAKVIM_TURLERI[tur]}
          </label>
        ))}
        {children}
      </div>
      <TabloKarti>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label={ayAdiYaz(ay)} style={{ width: '100%', minWidth: 760, tableLayout: 'fixed', borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr>
                {GUN_BASLIKLARI.map((g, i) => (
                  <th key={g} scope="col" style={{ width: i > 4 ? '9.94%' : undefined, boxSizing: 'border-box', padding: '9px 12px', background: RENKLER.acikZemin, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.yaziIkincil, textAlign: 'left' }}>
                    {g}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ayinHaftalari(ay).map((hafta) => (
                <tr key={hafta[0]}>
                  {hafta.map((gun, i) => (
                    <Gun key={gun} gun={gun} sira={i} buAy={gun.startsWith(ay)} bugunMu={gun === bugun} isler={gunler.get(gun) ?? []} onAc={onAc} onTumu={() => setAcikGun(gun)} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TabloKarti>
      {acikGun !== null && acikIsler && (
        <BilgiPenceresi baslik={uzunTarihYaz(acikGun)} onKapat={() => setAcikGun(null)}>
          <Isler
            isler={acikIsler}
            onAc={(i) => {
              setAcikGun(null)
              onAc(i)
            }}
          />
        </BilgiPenceresi>
      )}
    </>
  )
}

function Isaret({ tur }: { tur: TakvimTuru }) {
  return <span data-isaret={tur} aria-hidden="true" style={{ flex: 'none', boxSizing: 'border-box', ...ISARETLER[tur] }} />
}

interface GunOzellikleri {
  gun: string
  sira: number // haftanın günü; 0: pazartesi
  buAy: boolean
  bugunMu: boolean
  isler: readonly TakvimIsi[]
  onAc: (is: TakvimIsi) => void
  onTumu: () => void
}

function Gun({ gun, sira, buAy, bugunMu, isler, onAc, onTumu }: GunOzellikleri) {
  const kalan = isler.length - EN_COK_IS
  const vurgulu = bugunMu && buAy
  return (
    <td
      aria-current={vurgulu ? 'date' : undefined}
      style={{ height: 128, boxSizing: 'border-box', padding: 6, verticalAlign: 'top', borderTop: `1px solid ${RENKLER.cizgi}`, borderLeft: sira === 0 ? undefined : `1px solid ${RENKLER.cizgi}`, background: buAy && sira < 5 ? RENKLER.beyaz : RENKLER.acikZemin }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin }}>
        <span
          style={{
            minWidth: 26,
            height: 26,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 13,
            fontSize: YAZI_BOYUTU.yardimci,
            ...(vurgulu ? { fontWeight: YAZI_KALINLIGI.kalin, background: RENKLER.grafit, color: RENKLER.beyaz } : { fontWeight: YAZI_KALINLIGI.orta, color: buAy ? RENKLER.lacivert : RENKLER.soluk })
          }}
        >
          {Number(gun.slice(8))}
        </span>
        {vurgulu && 'Bugün'}
      </div>
      {/* Öteki ayın günleri boştur; işleri o ay açılınca görünür. */}
      {buAy && isler.length > 0 && <Isler isler={isler.slice(0, EN_COK_IS)} onAc={onAc} />}
      {buAy && kalan > 0 && (
        <button
          type="button"
          aria-label={`+${kalan} daha: ${uzunTarihYaz(gun)}`}
          aria-haspopup="dialog"
          onClick={onTumu}
          style={{ marginTop: 5, padding: '2px 7px', border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.baglanti, cursor: 'pointer' }}
        >
          +{kalan} daha
        </button>
      )}
    </td>
  )
}

const TASMAZ: CSSProperties = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }

function Isler({ isler, onAc }: { isler: readonly TakvimIsi[]; onAc: (is: TakvimIsi) => void }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 5 }}>
      {isler.map((i) => (
        <li key={i.kimlik}>
          <button
            type="button"
            title={`${TAKVIM_TURLERI[i.tur]}: ${i.ad} · ${i.proje}`}
            onClick={() => onAc(i)}
            style={{
              width: '100%',
              padding: '5px 7px',
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              border: 'none',
              borderRadius: 7,
              font: 'inherit',
              fontSize: YAZI_BOYUTU.kucuk,
              textAlign: 'left',
              cursor: 'pointer',
              ...(i.bitti ? { background: RENKLER.sayfaZemini, color: RENKLER.yaziIkincil } : { ...ZEMINLER[i.tur], color: RENKLER.lacivert })
            }}
          >
            <span style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 6, fontWeight: YAZI_KALINLIGI.yariKalin }}>
              <Isaret tur={i.tur} />
              <span style={{ flex: 1, minWidth: 0, ...TASMAZ }}>{i.ad}</span>
              {i.bitti && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Tamamlandı" style={{ flex: 'none' }}>
                  <path d="M5 13l4 4 10-11" />
                </svg>
              )}
            </span>
            <span style={{ maxWidth: '100%', boxSizing: 'border-box', paddingLeft: 15, color: RENKLER.yaziIkincil, ...TASMAZ }}>{i.proje}</span>
            {!i.bitti && i.gecikme !== undefined && <span style={{ paddingLeft: 15, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi }}>{i.gecikme} gün gecikti</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
