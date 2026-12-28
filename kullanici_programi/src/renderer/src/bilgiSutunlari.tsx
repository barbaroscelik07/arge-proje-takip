import {
  ayYaz,
  CokluSecimGirisi,
  ListeGirisi,
  MetinGirisi,
  RENKLER,
  SayiBirimGirisi,
  SayiGirisi,
  SiparisDurumuEtiketi,
  TarihGirisi,
  tarihYaz,
  UzunMetinGirisi,
  YAZI_BOYUTU,
  YAZI_KALINLIGI,
  type SutunMenusu,
  type TabloSutunu,
  type VarYokBelge
} from '@arge/arayuz'
import type { KartDokumani, KartTabloSatiri, KartTablosuGorunumu } from '../../kopru'
import { hucreYazisi, type BilgiSutunu as Sutun } from './bilgiPanosu'
import { DegerEtiketi } from './DegerEtiketi'
import { DosyaHucresi } from './dosyaBagi'
import { metin } from './projelerListesi'

// F2-36: Bilgiler sekmesindeki tabloların sütunları: veri katmanındaki sütun türü → hücre ve düzenleme kutusu. F3-30: kullanıcının
// sütunlarında alan türleri kullanılır.
const IKINCIL = { fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil } as const
const BOS = <span style={{ color: RENKLER.yaziIkincil }}>—</span>

type Siparis = NonNullable<KartTabloSatiri['siparisler']>[number]
const siparisEki = (s: Siparis): string =>
  s.gelis_tarihi !== null ? [tarihYaz(s.gelis_tarihi), s.skt !== null && `SKT ${ayYaz(s.skt)}`].filter(Boolean).join(' · ') : s.tahmini_gelis !== null ? `tahmini geliş ${tarihYaz(s.tahmini_gelis)}` : ''

// Referans ürünün siparişleri: her sipariş kendi satırında.
function Siparisler({ liste }: { liste: readonly Siparis[] }) {
  if (liste.length === 0) return BOS
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {liste.map((s) => {
        const ek = siparisEki(s)
        return (
          <span key={s.kimlik} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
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

// Düzenleme kutusu olmayan hücrenin (onay kutusu) değerini verir; salt okunur tabloda yoktur.
export type HucreDegis = (satir: string, sutun: string, deger: unknown) => void

export interface SutunAyarlari {
  degis?: HucreDegis
  menu?: (s: Sutun) => SutunMenusu | undefined
  dosyaSec?: (satir: string, sutun: string) => void // F3-31: dosya hücresinin penceresini açar
}

// Kullanıcının sütunu; türü alan türlerinden biridir. Metin, tarih ve liste aşağıdaki hazır sütunlarla ortaktır.
function eklenenSutun(s: Sutun, ortak: Pick<TabloSutunu<KartTabloSatiri>, 'kimlik' | 'baslik' | 'menu'>, { degis, dosyaSec }: SutunAyarlari): TabloSutunu<KartTabloSatiri> | null {
  const { kimlik } = s
  const hucre = (satir: KartTabloSatiri) => hucreYazisi(s, satir[kimlik]) || BOS
  switch (s.tur) {
    case 'uzun_metin':
      return { ...ortak, hucre: (satir) => <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{hucre(satir)}</span>, duzenle: (satir, g) => <UzunMetinGirisi {...g} deger={typeof satir[kimlik] === 'string' ? (satir[kimlik] as string) : ''} /> }
    case 'sayi':
      return { ...ortak, hucre, duzenle: (satir, g) => <SayiGirisi {...g} deger={typeof satir[kimlik] === 'number' ? (satir[kimlik] as number) : null} /> }
    case 'sayi_birim':
      return {
        ...ortak,
        hucre,
        duzenle: (satir, g) => <SayiBirimGirisi {...g} deger={(satir[kimlik] ?? { sayi: null, birim: '' }) as { sayi: number | null; birim: string }} birimler={s.birimler ?? []} onBitir={(d) => g.onBitir(d.sayi === null ? null : { sayi: d.sayi, birim: d.birim })} />
      }
    case 'liste':
      return { ...ortak, hucre, duzenle: (satir, g) => <ListeGirisi {...g} deger={metin(satir[kimlik])} secenekler={s.secenekler ?? []} /> }
    case 'coklu_secim':
      return { ...ortak, hucre, duzenle: (satir, g) => <CokluSecimGirisi {...g} deger={Array.isArray(satir[kimlik]) ? (satir[kimlik] as string[]) : []} secenekler={s.secenekler ?? []} onBitir={(d) => g.onBitir(d.length === 0 ? null : [...d])} /> }
    case 'onay_kutusu':
      return {
        ...ortak,
        hucre: (satir) =>
          degis === undefined ? (
            hucre(satir)
          ) : (
            <input type="checkbox" aria-label={s.ad} checked={satir[kimlik] === true} onChange={(e) => degis(satir.kimlik, kimlik, e.target.checked)} style={{ width: 18, height: 18, margin: 0, verticalAlign: 'middle', accentColor: RENKLER.grafit, cursor: 'pointer' }} />
          )
      }
    case 'dosya':
      return {
        ...ortak,
        hucre: (satir) => <DosyaHucresi ad={s.ad} deger={satir[kimlik]} onSec={dosyaSec && (() => dosyaSec(satir.kimlik, kimlik))} onKaldir={degis && (() => degis(satir.kimlik, kimlik, null))} />
      }
    default:
      return null
  }
}

function sutun(s: Sutun, ilk: boolean, ayar: SutunAyarlari): TabloSutunu<KartTabloSatiri> {
  const menu = ayar.menu?.(s)
  const ortak = { kimlik: s.kimlik, baslik: s.ad, ...(menu && { menu }) }
  const eklenen = s.sablondan ? null : eklenenSutun(s, ortak, ayar)
  if (eklenen !== null) return eklenen
  const yazi = (satir: KartTabloSatiri): string => metin(satir[s.kimlik])
  switch (s.tur) {
    case 'tedarikten': // yalnızca görünür (F2-65)
      return { ...ortak, hucre: (satir) => <Siparisler liste={satir.siparisler ?? []} /> }
    case 'var_yok_belge': // yalnızca görünür (F2-66)
      return { ...ortak, hucre: (satir) => <Belge deger={satir[s.kimlik]} /> }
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

export const bilgiSutunlari = (t: KartTablosuGorunumu, ayar: SutunAyarlari = {}): TabloSutunu<KartTabloSatiri>[] => t.sutunlar.map((s, i) => sutun(s, i === 0, ayar))

// Silme onayında satırın adı: ilk dolu yazı hücresi.
export function satirAdi(t: KartTablosuGorunumu, satir: KartTabloSatiri, dokumanlar: readonly KartDokumani[] = []): string {
  return t.sutunlar.map((s) => (s.tur === 'onay_kutusu' ? '' : hucreYazisi(s, satir[s.kimlik], dokumanlar))).find((m) => m !== '') ?? 'Bu satır'
}
