import {
  AyGirisi,
  ayYaz,
  ListeGirisi,
  MetinGirisi,
  RENKLER,
  SayiBirimGirisi,
  SayiGirisi,
  sayiYaz,
  SiparisDurumuEtiketi,
  SiparisGelenGirisi,
  TarihGirisi,
  tarihYaz,
  YAZI_KALINLIGI,
  type SayiBirim,
  type TabloSutunu
} from '@arge/arayuz'
import type { SiparisSutunu } from '../../kopru'
import { metin } from './projelerListesi'

// F2-37, F2-38: Etkin Madde (sipariş/lot) ve Tedarik tablolarının sütunları: veri katmanındaki sütun türü → hücre ve
// düzenleme kutusu.
export interface SiparisMiktari {
  sayi: number
  birim: string
}
interface SiparisSatiri {
  kimlik: string
  durum: { metin: string }
}
export interface Listeler {
  birimler: readonly string[]
  durumlar: readonly string[]
  kategoriler?: readonly { kimlik: string; ad: string }[]
}

const BOS = <span style={{ color: RENKLER.yaziIkincil }}>—</span>
export const miktarYaz = (m: SiparisMiktari | null | undefined): string => (m == null ? '—' : `${sayiYaz(m.sayi)} ${m.birim}`)

// Kayıtta girilmemiş miktar null'dur; giriş kutusunda sayısı null olan miktardır.
const girise = (m: SiparisMiktari | null | undefined): SayiBirim => m ?? { sayi: null, birim: '' }
const kayda = ({ sayi, birim }: SayiBirim): SiparisMiktari | null => (sayi === null ? null : { sayi, birim })

// adi: satırın adı olan sütun.
export function siparisSutunu<S extends SiparisSatiri>(s: SiparisSutunu, adi: boolean, l: Listeler): TabloSutunu<S> {
  const ortak = { kimlik: s.kimlik, baslik: s.ad }
  const deger = (satir: S): unknown => (satir as Record<string, unknown>)[s.kimlik]
  const yazi = (satir: S): string => metin(deger(satir))
  switch (s.tur) {
    case 'tarih':
      return { ...ortak, hucre: (x) => tarihYaz(yazi(x) || null) || BOS, duzenle: (x, g) => <TarihGirisi {...g} deger={yazi(x) || null} /> }
    case 'ay':
      return { ...ortak, hucre: (x) => ayYaz(yazi(x)) || BOS, duzenle: (x, g) => <AyGirisi {...g} deger={yazi(x) || null} /> }
    case 'sayi': {
      const sayi = (x: S): number | null => (typeof deger(x) === 'number' ? (deger(x) as number) : null)
      return { ...ortak, hucre: (x) => sayiYaz(sayi(x)) || BOS, duzenle: (x, g) => <SayiGirisi {...g} deger={sayi(x)} /> }
    }
    case 'miktar':
      return { ...ortak, hucre: (x) => (deger(x) == null ? BOS : miktarYaz(deger(x) as SiparisMiktari)), duzenle: (x, g) => <SayiBirimGirisi {...g} serbestBirim birimler={l.birimler} deger={girise(deger(x) as SiparisMiktari | null)} onBitir={(m) => g.onBitir(kayda(m))} /> }
    case 'siparis_gelen_miktar': {
      const m = (x: S) => (deger(x) ?? {}) as Partial<Record<'siparis' | 'gelen', SiparisMiktari | null>>
      return {
        ...ortak,
        hucre: (x) => (m(x).siparis == null && m(x).gelen == null ? BOS : `${miktarYaz(m(x).siparis)} / ${miktarYaz(m(x).gelen)}`),
        duzenle: (x, g) => <SiparisGelenGirisi {...g} serbestBirim birimler={l.birimler} deger={{ siparis: girise(m(x).siparis), gelen: girise(m(x).gelen) }} onBitir={(y) => g.onBitir({ siparis: kayda(y.siparis), gelen: kayda(y.gelen) })} />
      }
    }
    case 'siparis_durumu': // boş bırakılırsa elle girilmiş durum kalkar, durum yeniden tarihlerden bulunur (F2-16)
      return { ...ortak, hucre: (x) => <SiparisDurumuEtiketi durum={x.durum.metin} />, duzenle: (x, g) => <ListeGirisi {...g} serbest deger={x.durum.metin} secenekler={l.durumlar} /> }
    case 'kategori': {
      const kategoriler = l.kategoriler ?? []
      const ad = (x: S): string => kategoriler.find((k) => k.kimlik === deger(x))?.ad ?? ''
      return {
        ...ortak,
        hucre: (x) => ad(x) || BOS,
        duzenle: (x, g) => <ListeGirisi {...g} deger={ad(x)} secenekler={kategoriler.map((k) => k.ad)} onBitir={(m) => g.onBitir(kategoriler.find((k) => k.ad === m)?.kimlik ?? null)} />
      }
    }
    default:
      return {
        ...ortak,
        satirBasligi: adi,
        hucre: (x) => (yazi(x) === '' ? (s.kimlik === 'aciklama' ? '' : BOS) : adi ? <span style={{ fontWeight: YAZI_KALINLIGI.orta }}>{yazi(x)}</span> : yazi(x)),
        duzenle: (x, g) => <MetinGirisi {...g} deger={yazi(x)} />
      }
  }
}

// Listelerde adı girilmemiş kayıt (TASARIM.md'deki "adsız satır").
export const ADSIZ = 'adsız satır'

// Aynı adlı seçenekler ayırt edilsin diye adın yanına ek (ör. DMF belge no), yoksa sırası yazılır: yazı → kimlik.
export function adliSecenekler(liste: readonly { kimlik: string; ad: string; ek?: string | null }[]): Map<string, string> {
  const secenekler = new Map<string, string>()
  for (const { kimlik, ad, ek } of liste) {
    const tekrar = liste.filter((x) => x.ad === ad).length > 1
    const ilk = tekrar && ek ? `${ad} · ${ek}` : ad
    let yazi = ilk
    for (let i = 2; secenekler.has(yazi); i++) yazi = `${ilk} (${i})`
    secenekler.set(yazi, kimlik)
  }
  return secenekler
}
