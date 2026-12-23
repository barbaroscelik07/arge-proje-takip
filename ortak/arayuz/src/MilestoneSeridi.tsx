import type { CSSProperties, ReactNode } from 'react'
import { tarihYaz } from './bicim'
import { BekliyorIkonu, TamamIkonu } from './ikonlar'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export type MilestoneAdimDurumu = 'Başlamadı' | 'Devam ediyor' | 'Tamamlandı' | 'Uygulanamaz' | 'Eşleştirilmemiş'

export interface MilestoneAdimi {
  no: number
  ad: string
  durum: MilestoneAdimDurumu
  tamamlanmaTarihi: string | null // "YYYY-AA-GG"; bağlı görevlerden birinin bile gerçekleşen bitişi yoksa null
  planlananBitis: string | null
  gecikmeli: boolean
  // Bağlı görevler; uygulanamaz olanın yanında "(uygulanamaz)" yazar.
  gorevler: readonly { no: number; uygulanamaz?: boolean }[]
}

// Sayılar ve yüzde veri katmanından gelir; burada hesap yapılmaz (E6). Uygulanabilir adım yoksa yuzde null'dur.
interface AdimSayilari {
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null
}

export interface MilestoneFazi extends AdimSayilari {
  no: number
  ad: string
  adimlar: readonly MilestoneAdimi[]
}

export interface MilestoneSeridiOzellikleri extends AdimSayilari {
  fazlar: readonly MilestoneFazi[]
}

const YARDIMCI = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const
const UC = 16 // şeridin ok ucu (px)

function Isaret({ ad, renk, children }: { ad: string; renk: string; children: ReactNode }) {
  return (
    <span role="img" aria-label={ad} style={{ flex: 'none', minWidth: 18, paddingTop: 1, color: renk, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.kalin, lineHeight: 1.35 }}>
      {children}
    </span>
  )
}

// Fazın şeridi. Renk yalnızca tamamlanan adıma bakar: hepsi grafit, bir kısmı camgöbeği, hiçbiri gri (TASARIM.md
// "Milestone sekmesi ve DMF / CEP etiketlerinin halleri").
function FazSeridi({ faz, ilk, son }: { faz: MilestoneFazi; ilk: boolean; son: boolean }) {
  const { tamamlanan, uygulanabilir, yuzde } = faz
  const bitti = uygulanabilir > 0 && tamamlanan === uygulanabilir
  const renkler: CSSProperties = bitti
    ? { background: RENKLER.grafit, color: RENKLER.beyaz }
    : tamamlanan > 0
      ? { background: RENKLER.camgobegi, color: RENKLER.grafit }
      : { background: RENKLER.pasifFaz, color: RENKLER.yaziPasif }
  const sag = son ? '100% 0, 100% 100%' : `calc(100% - ${UC}px) 0, 100% 50%, calc(100% - ${UC}px) 100%`
  return (
    <div
      style={{
        ...renkler,
        height: 56,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: `0 ${son ? 12 : 24}px 0 ${ilk ? 16 : 28}px`,
        clipPath: `polygon(0 0, ${sag}, 0 100%${ilk ? '' : `, ${UC}px 50%`})`,
        lineHeight: 1.2
      }}
    >
      <h3 style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.kalin }}>
        {faz.no} · {faz.ad}
      </h3>
      <span style={{ fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta }}>
        {uygulanabilir === 0 ? 'U.Y.' : bitti ? '✔ Tamamlandı' : `%${yuzde ?? 0} · ${tamamlanan} / ${uygulanabilir}`}
      </span>
    </div>
  )
}

const BEKLEYEN_KART: CSSProperties = { background: RENKLER.acikZemin, border: `1px dashed ${RENKLER.bekleyenCizgi}` }

function AdimKarti({ adim: a }: { adim: MilestoneAdimi }) {
  const satir = (metin: string, renk: string) => <span style={{ fontSize: YAZI_BOYUTU.etiket, color: renk }}>{metin}</span>
  const bekliyor = {
    kart: BEKLEYEN_KART,
    isaret: (
      <Isaret ad="Bekliyor" renk={RENKLER.yaziSekme}>
        <BekliyorIkonu />
      </Isaret>
    ),
    // Kırmızı yalnızca geciken tarih yazısındadır; ekranda sarı bulunmaz (G2).
    tarih: satir(`Plan: ${tarihYaz(a.planlananBitis) || '—'}`, a.gecikmeli ? RENKLER.gecikmeKirmizi : RENKLER.yaziSekme)
  }
  const gorunumler: Record<MilestoneAdimDurumu, { kart: CSSProperties; isaret: ReactNode; tarih: ReactNode }> = {
    Tamamlandı: {
      kart: { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}` },
      isaret: (
        <Isaret ad="Tamamlandı" renk={RENKLER.tamamIsaret}>
          <TamamIkonu />
        </Isaret>
      ),
      tarih: a.tamamlanmaTarihi ? satir(tarihYaz(a.tamamlanmaTarihi), RENKLER.lacivert) : satir('Tarih girilmedi', RENKLER.yaziIkincil)
    },
    Başlamadı: bekliyor,
    'Devam ediyor': bekliyor,
    Uygulanamaz: {
      kart: { background: RENKLER.pasifZemin, border: `1px solid ${RENKLER.cizgi}` },
      isaret: (
        <Isaret ad="Uygulanamaz" renk={RENKLER.yaziSekme}>
          U.Y.
        </Isaret>
      ),
      tarih: null
    },
    Eşleştirilmemiş: {
      kart: BEKLEYEN_KART,
      isaret: (
        <Isaret ad="Eşleştirilmemiş" renk={RENKLER.yaziSekme}>
          —
        </Isaret>
      ),
      tarih: satir('Eşleştirilmemiş', RENKLER.yaziIkincil)
    }
  }
  const g = gorunumler[a.durum]
  const altSatir = [
    a.gorevler.length > 0 && `Görev ${a.gorevler.map((x) => (x.uygulanamaz ? `${x.no} (uygulanamaz)` : x.no)).join(', ')}`,
    a.durum === 'Devam ediyor' && a.durum
  ].filter((m) => m !== false)
  return (
    <li style={{ ...g.kart, borderRadius: 10, padding: '12px 14px', display: 'flex', gap: 10 }}>
      {g.isaret}
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
        <span style={{ fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin, lineHeight: 1.35, overflowWrap: 'break-word', color: a.durum === 'Uygulanamaz' ? RENKLER.yaziIkincil : RENKLER.lacivert }}>
          {a.ad}
        </span>
        {g.tarih}
        {altSatir.length > 0 && <span style={YARDIMCI}>{altSatir.join(' · ')}</span>}
      </span>
    </li>
  )
}

// Milestone sekmesi (F2-11l, A4): PM ilerleme satırı, faz şeridi ve fazların altında adımları.
export function MilestoneSeridi({ fazlar, tamamlanan, uygulanabilir, yuzde }: MilestoneSeridiOzellikleri) {
  const aciklama = (ikon: ReactNode, renk: string, metin: string) => (
    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>
      <span style={{ display: 'inline-flex', color: renk }}>{ikon}</span> {metin}
    </span>
  )
  return (
    <section aria-label="Milestone" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <span style={{ flex: 1, fontSize: YAZI_BOYUTU.govde, whiteSpace: 'nowrap' }}>
          <b>Product Management</b>{' '}
          <span style={{ color: RENKLER.yaziIkincil }}>
            · {tamamlanan} / {uygulanabilir} adım · {yuzde === null ? '—' : `%${yuzde}`}
          </span>
        </span>
        {aciklama(<TamamIkonu />, RENKLER.tamamIsaret, 'bağlı görevlerin hepsi tamamlandı')}
        {aciklama(<BekliyorIkonu />, RENKLER.yaziSekme, 'bekliyor, planlanan tarih')}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${fazlar.length}, minmax(150px, 1fr))`, gap: 8 }}>
          {fazlar.map((faz, i) => (
            <div key={faz.no} role="group" aria-label={`Faz ${faz.no}`} style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
              <FazSeridi faz={faz} ilk={i === 0} son={i === fazlar.length - 1} />
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {faz.adimlar.map((a) => (
                  <AdimKarti key={a.no} adim={a} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
