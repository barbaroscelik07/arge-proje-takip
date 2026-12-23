import { Alan, ProjeDurumuEtiketi, type AlanOzellikleri } from '@arge/arayuz'
import type { BilgiIslemi, KartBolumu, FiltreSecenekleri } from '../../kopru'
import { durumOku, metin, oncelikOku } from './projelerListesi'
import { DURUM_SECENEKLERI, oncelikDegeri, oncelikYazisi, ONCELIK_SECENEKLERI } from './tabloAlanlari'

type Alani = KartBolumu['alanlar'][number]
export type DegerDegistir = (deger: Extract<BilgiIslemi, { tur: 'deger' }>['deger']) => void

// F2-34: Bilgiler sekmesindeki alan: veri katmanındaki alan türü → ortak alan bileşeni (F2-10). onDegis verilmezse alan
// salt okunurdur (ör. bakım modu).
export function BilgiAlani({ a, secenekler, onDegis, ...menu }: { a: Alani; secenekler: FiltreSecenekleri; onDegis?: DegerDegistir } & Pick<AlanOzellikleri, 'onIslem' | 'kapaliIslemler'>) {
  const ortak = { ad: a.ad, zorunlu: a.zorunlu, ozel: !a.sablondan, ...menu }
  const yazi = metin(a.deger)
  const metinDegis = onDegis && ((d: string): void => onDegis(d || null))
  const durum = a.tur === 'proje_durumu' ? durumOku(a.deger) : null // listede olmayan durum null: yazıldığı gibi gösterilir
  const oncelik = oncelikOku(a.deger)
  switch (a.tur) {
    case 'tarih':
      return <Alan {...ortak} tur="tarih" deger={yazi || null} onDegis={onDegis} />
    case 'proje_durumu': // girilmemiş durum "Başlamadı"dır (F2-26)
      return <Alan {...ortak} tur="liste" deger={yazi || DURUM_SECENEKLERI[0]} secenekler={DURUM_SECENEKLERI} onDegis={metinDegis} gosterim={durum === null ? undefined : <ProjeDurumuEtiketi durum={durum} alcak />} />
    case 'oncelik':
      return <Alan {...ortak} tur="liste" deger={oncelikYazisi(oncelik)} gosterim={oncelik === null ? undefined : `Öncelik ${oncelik}`} secenekler={ONCELIK_SECENEKLERI} onDegis={onDegis && ((d) => onDegis(oncelikDegeri(d)))} />
    case 'proje_turu':
      return <Alan {...ortak} tur="liste" serbest deger={yazi} secenekler={secenekler.turler} onDegis={metinDegis} />
    case 'kisi':
      return <Alan {...ortak} tur="liste" serbest deger={yazi} secenekler={secenekler.kisiler} onDegis={metinDegis} />
    case 'proje': // ana ve alt proje Faz 6'dadır; o zamana kadar salt okunur
      return <Alan {...ortak} tur="kisaMetin" deger={yazi} gosterim={yazi === '' ? '— (bu proje bir ana projedir)' : undefined} />
    case 'aciklama': // kutuların düzenlenmesi ve geçmişi F2-36'dadır
      return <Alan {...ortak} tur="uzunMetin" deger={metin((a.deger as { metin?: unknown } | null)?.metin)} />
    // F2-35a: kullanıcının eklediği alanların türleri; boş değer null yazılır
    case 'uzun_metin':
      return <Alan {...ortak} tur="uzunMetin" deger={typeof a.deger === 'string' ? a.deger : ''} onDegis={metinDegis} />
    case 'sayi':
      return <Alan {...ortak} tur="sayi" deger={typeof a.deger === 'number' ? a.deger : null} onDegis={onDegis} />
    case 'sayi_birim': {
      const d = (a.deger ?? { sayi: null, birim: '' }) as { sayi: number | null; birim: string }
      return <Alan {...ortak} tur="sayiBirim" deger={d} birimler={a.birimler ?? []} onDegis={onDegis && (({ sayi, birim }) => onDegis(sayi === null ? null : { sayi, birim }))} />
    }
    case 'liste':
      return <Alan {...ortak} tur="liste" deger={yazi} secenekler={a.secenekler ?? []} onDegis={metinDegis} />
    case 'coklu_secim':
      return <Alan {...ortak} tur="cokluSecim" deger={Array.isArray(a.deger) ? (a.deger as string[]) : []} secenekler={a.secenekler ?? []} onDegis={onDegis && ((d) => onDegis(d.length === 0 ? null : [...d]))} />
    case 'onay_kutusu':
      return <Alan {...ortak} tur="onayKutusu" deger={a.deger === true} onDegis={onDegis} />
    default:
      return <Alan {...ortak} tur="kisaMetin" deger={yazi} onDegis={metinDegis} />
  }
}
