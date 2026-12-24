import type { MutableRefObject, ReactNode } from 'react'
import { ayYaz, ListeGirisi, MetinGirisi, RENKLER, SiparisDurumuEtiketi, TarihGirisi, tarihYaz, VarYokBelgeGirisi, YAZI_BOYUTU, YAZI_KALINLIGI, type TabloSutunu, type VarYokBelge } from '@arge/arayuz'
import type { KartTabloSatiri, KartTablosuGorunumu } from '../../kopru'
import { DegerEtiketi } from './DegerEtiketi'
import { metin } from './projelerListesi'

// F2-36: Bilgiler sekmesindeki tabloların sütunları: veri katmanındaki sütun türü → hücre ve düzenleme kutusu.
type Sutun = KartTablosuGorunumu['sutunlar'][number]
const IKINCIL = { fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil } as const
const BOS = <span style={{ color: RENKLER.yaziIkincil }}>—</span>

// F2-57: Sipariş durumu hücresinin verdiği değer; durum Tedarik'teki satıra yazılır. siparis null: ürünün siparişi yok.
export interface SiparisDurumuDegeri {
  siparis: string | null
  durum: string | null
}
export const siparisDurumuMu = (d: unknown): d is SiparisDurumuDegeri => typeof d === 'object' && d !== null && 'siparis' in d && 'durum' in d

type Siparis = NonNullable<KartTabloSatiri['siparisler']>[number]
const siparisEki = (s: Siparis): string =>
  s.gelis_tarihi !== null ? [tarihYaz(s.gelis_tarihi), s.skt !== null && `SKT ${ayYaz(s.skt)}`].filter(Boolean).join(' · ') : s.tahmini_gelis !== null ? `tahmini geliş ${tarihYaz(s.tahmini_gelis)}` : ''

// Referans ürünün siparişleri: her sipariş kendi satırında. giris: durumu düzenlenen sipariş ve kutusu. onBas: farenin
// bastığı sipariş (çift tıklanınca onun durumu düzenlenir).
function Siparisler({ liste, giris, onBas }: { liste: readonly Siparis[]; giris?: { siparis: string; kutu: ReactNode }; onBas?: (siparis: string) => void }) {
  if (liste.length === 0) return BOS
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {liste.map((s) => {
        if (s.kimlik === giris?.siparis) return <span key={s.kimlik}>{giris.kutu}</span>
        const ek = siparisEki(s)
        return (
          <span key={s.kimlik} onMouseDown={() => onBas?.(s.kimlik)} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {s.durum.trim() === '' ? <span style={IKINCIL}>Durum girilmedi</span> : <SiparisDurumuEtiketi durum={s.durum} />}
            {ek !== '' && <span style={IKINCIL}>{ek}</span>}
          </span>
        )
      })}
    </span>
  )
}

// DMF ve CEP hücresi: "Var · belge no / versiyon". "Yok" iken saklı kalan belge bilgisi gösterilmez. Versiyon yalnızca
// DMF'de vardır.
const belgeOku = (deger: unknown): VarYokBelge => {
  const b = (deger ?? {}) as Partial<VarYokBelge>
  return { durum: b.durum ?? null, belge_no: metin(b.belge_no), versiyon: metin(b.versiyon) }
}
// Kayıtta boş metin null'dur; hiçbir şey girilmemiş hücre de null'dur.
const belgeYaz = (b: VarYokBelge): unknown => (b.durum === null && b.belge_no === '' && b.versiyon === '' ? null : { durum: b.durum, belge_no: b.belge_no || null, versiyon: b.versiyon || null })

function Belge({ deger }: { deger: unknown }) {
  const { durum, belge_no, versiyon } = belgeOku(deger)
  if (durum !== 'Var') return durum === 'Yok' ? <span style={{ color: RENKLER.yaziIkincil }}>Yok</span> : BOS
  const belge = [belge_no, versiyon].filter((m) => m !== '').join(' / ')
  return (
    <>
      <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>Var</b>
      {belge !== '' && ` · ${belge}`}
    </>
  )
}

function sutun(s: Sutun, ilk: boolean, basilan: MutableRefObject<string | null>): TabloSutunu<KartTabloSatiri> {
  const ortak = { kimlik: s.kimlik, baslik: s.ad }
  const yazi = (satir: KartTabloSatiri): string => metin(satir[s.kimlik])
  switch (s.tur) {
    case 'tedarikten':
      return {
        ...ortak,
        hucre: (satir) => <Siparisler liste={satir.siparisler ?? []} onBas={(k) => void (basilan.current = k)} />,
        duzenle: (satir, g) => {
          const liste = satir.siparisler ?? []
          const siparis = liste.find((x) => x.kimlik === basilan.current) ?? liste[0]
          const kutu = <ListeGirisi {...g} serbest deger={siparis?.durum ?? ''} secenekler={s.secenekler ?? []} onBitir={(d) => g.onBitir({ siparis: siparis?.kimlik ?? null, durum: d || null } satisfies SiparisDurumuDegeri)} />
          return siparis === undefined ? kutu : <Siparisler liste={liste} giris={{ siparis: siparis.kimlik, kutu }} />
        }
      }
    case 'var_yok_belge':
      return { ...ortak, hucre: (satir) => <Belge deger={satir[s.kimlik]} />, duzenle: (satir, g) => <VarYokBelgeGirisi {...g} versiyonlu={s.kimlik === 'dmf'} deger={belgeOku(satir[s.kimlik])} onBitir={(b) => g.onBitir(belgeYaz(b))} /> }
    case 'tarih':
      return { ...ortak, hucre: (satir) => tarihYaz(yazi(satir) || null) || BOS, duzenle: (satir, g) => <TarihGirisi {...g} deger={yazi(satir) || null} /> }
    default: {
      const { secenekler } = s
      return {
        ...ortak,
        hucre: (satir) => (yazi(satir) === '' ? BOS : s.etiketli ? <DegerEtiketi metin={yazi(satir)} /> : ilk ? <span style={{ fontWeight: YAZI_KALINLIGI.orta }}>{yazi(satir)}</span> : yazi(satir)),
        duzenle: (satir, g) => (secenekler === undefined ? <MetinGirisi {...g} deger={yazi(satir)} /> : <ListeGirisi {...g} serbest deger={yazi(satir)} secenekler={secenekler} />)
      }
    }
  }
}

// basilanSiparis: sipariş durumu hücresinde farenin en son bastığı sipariş.
export const bilgiSutunlari = (t: KartTablosuGorunumu, basilanSiparis: MutableRefObject<string | null>): TabloSutunu<KartTabloSatiri>[] => t.sutunlar.map((s, i) => sutun(s, i === 0, basilanSiparis))

// Silme onayında satırın adı: ilk dolu yazı hücresi.
export function satirAdi(t: KartTablosuGorunumu, satir: KartTabloSatiri): string {
  return t.sutunlar.map((s) => metin(satir[s.kimlik])).find((m) => m !== '') ?? 'Bu satır'
}
