import { useContext, useId, useState, type ReactNode } from 'react'
import { Alan, ProjeDurumuEtiketi, RENKLER, tarihYaz, YAZI_BOYUTU, type AlanOzellikleri } from '@arge/arayuz'
import type { KartIslemi, KartBilgiBolumu, FiltreSecenekleri } from '../../kopru'
import { bagliDosyasi, DosyaOrtamiBaglami } from './dosyaBagi'
import { BELIRLENMEDI, durumOku, metin, oncelikOku } from './projelerListesi'
import { duzenlenenMi } from './tabloAlanlari'

type Alani = KartBilgiBolumu['alanlar'][number]
// F2-64: Projeler listesinden girilen altı bilgi burada değişmez (TASARIM.md "Başka sekmede girilen bilgiler" 6). Değere
// tıklanınca nereden değiştirileceği yazar; başka yere tıklanınca yazı kalkar.
function ListedenGirilen({ ad, children }: { ad: string; children: ReactNode }) {
  const [acik, setAcik] = useState(false)
  const kimlik = useId()
  return (
    <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
      <button
        type="button"
        aria-label={ad}
        aria-describedby={`${kimlik}-deger ${kimlik}-yazi`}
        onClick={() => setAcik(true)}
        onBlur={() => setAcik(false)}
        style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'default' }}
      >
        <span id={`${kimlik}-deger`}>{children}</span>
      </button>
      <span id={`${kimlik}-yazi`} role="status" style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>
        {acik && 'Projeler listesinden değiştirilir.'}
      </span>
    </span>
  )
}

function listedenGosterim(a: Alani): ReactNode {
  const yazi = metin(a.deger)
  if (a.tur === 'proje_durumu') {
    const durum = durumOku(a.deger) // girilmemiş durum "Başlamadı"dır (F2-26); listede olmayan yazıldığı gibi gösterilir
    return durum === null ? yazi : <ProjeDurumuEtiketi durum={durum} alcak />
  }
  if (a.tur === 'oncelik') {
    const oncelik = oncelikOku(a.deger)
    return oncelik === null ? BELIRLENMEDI : `Öncelik ${oncelik}`
  }
  return (a.tur === 'tarih' ? tarihYaz(yazi || null) : yazi) || <span style={{ color: RENKLER.yaziIkincil }}>—</span>
}

export type DegerDegistir = (deger: Extract<KartIslemi, { tur: 'deger' }>['deger']) => void

// F2-34: Bilgiler sekmesindeki alan: veri katmanındaki alan türü → ortak alan bileşeni (F2-10). onDegis verilmezse alan
// salt okunurdur (ör. bakım modu).
export function BilgiAlani({ a, secenekler, onDegis, onDosyaSec, ...menu }: { a: Alani; secenekler: FiltreSecenekleri; onDegis?: DegerDegistir; onDosyaSec?: () => void } & Pick<AlanOzellikleri, 'onIslem' | 'kapaliIslemler' | 'ekIslem' | 'tutamac'>) {
  const dosyalar = useContext(DosyaOrtamiBaglami)
  const ortak = { ad: a.ad, zorunlu: a.zorunlu, ozel: !a.sablondan, ...menu }
  const yazi = metin(a.deger)
  const metinDegis = onDegis && ((d: string): void => onDegis(d || null))
  if (a.sablondan && duzenlenenMi(a.kimlik)) return <Alan {...ortak} tur="kisaMetin" deger="" gosterim={<ListedenGirilen ad={a.ad}>{listedenGosterim(a)}</ListedenGirilen>} />
  switch (a.tur) {
    case 'tarih':
      return <Alan {...ortak} tur="tarih" deger={yazi || null} onDegis={onDegis} />
    case 'kisi':
      return <Alan {...ortak} tur="liste" serbest deger={yazi} secenekler={secenekler.roller[a.kimlik as keyof FiltreSecenekleri['roller']] ?? secenekler.kisiler} onDegis={metinDegis} />
    case 'proje': // ana ve alt proje Faz 6'dadır; o zamana kadar salt okunur
      return <Alan {...ortak} tur="kisaMetin" deger={yazi} gosterim={yazi === '' ? '— (bu proje bir ana projedir)' : undefined} />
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
    case 'dosya': // F3-31
      return <Alan {...ortak} tur="dosya" deger={bagliDosyasi(a.deger, dosyalar)} onAc={() => dosyalar.ac(a.deger)} onSec={onDosyaSec} onKaldir={onDegis && (() => onDegis(null))} />
    default:
      return <Alan {...ortak} tur="kisaMetin" deger={yazi} onDegis={metinDegis} />
  }
}
