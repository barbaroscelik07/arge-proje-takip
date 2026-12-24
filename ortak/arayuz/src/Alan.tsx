import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from 'react'
import { sayiYaz, tarihYaz } from './bicim'
import { DosyaAlani, type DosyaAlaniOzellikleri } from './DosyaAlani'
import { CokluSecimGirisi, ListeGirisi, SayiGirisi, TarihGirisi, UzunMetinGirisi } from './girisler'
import { IslemMenusu, type EkIslem, type Islem } from './IslemMenusu'
import { CokluMetinGirisi, SayiBirimGirisi, type SayiBirim } from './ParcaliGirisler'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { MetinGirisi } from './YaziliGiris'

// Alan türleri ve değerleri (TASARIM.md "Proje kartı"). Tarih "YYYY-AA-GG" metnidir. Boş değer: metin ve listede '',
// sayı ve tarihte null, çoklu seçimde [].
export type AlanTuru =
  | { tur: 'kisaMetin'; deger: string; onDegis?: (deger: string) => void }
  | { tur: 'uzunMetin'; deger: string; onDegis?: (deger: string) => void }
  | { tur: 'sayi'; deger: number | null; onDegis?: (deger: number | null) => void }
  | { tur: 'sayiBirim'; deger: SayiBirim; birimler: readonly string[]; onDegis?: (deger: SayiBirim) => void }
  | { tur: 'tarih'; deger: string | null; onDegis?: (deger: string | null) => void }
  | { tur: 'liste'; deger: string; secenekler: readonly string[]; serbest?: boolean; onDegis?: (deger: string) => void }
  | { tur: 'cokluSecim'; deger: readonly string[]; secenekler: readonly string[]; onDegis?: (deger: readonly string[]) => void }
  // Tek alanda birkaç metin (F2-11l), ör. hedef PSD: parcalar ['D10', 'D50', 'D90'].
  | { tur: 'cokluMetin'; deger: readonly string[]; parcalar: readonly string[]; onDegis?: (deger: readonly string[]) => void }
  | { tur: 'onayKutusu'; deger: boolean; onDegis?: (deger: boolean) => void }
  // Dosya / bağlantı (F3-27). Yerinde yazılmaz: onSec pencereyi açar; verilmezse alan salt okunurdur.
  | ({ tur: 'dosya'; onDegis?: undefined } & Omit<DosyaAlaniOzellikleri, 'ad'>)

export type AlanOzellikleri = AlanTuru & {
  ad: string
  zorunlu?: boolean
  // Kullanıcının yalnızca bu projeye eklediği alan: adının yanında "Bu projeye özel" etiketi görünür.
  ozel?: boolean
  // Değerin yazı yerine gösterileceği öğe, ör. durum etiketi. Düzenleme kutusu değişmez.
  gosterim?: ReactNode
  // Alan adının sağındaki "⋯" menüsü (F2-11i); verilmezse yoktur. Seçim yalnızca bildirilir; "sil" için program önce
  // OnayPenceresi ile sorar.
  onIslem?: (islem: Islem) => void
  // Yapılamayan işlemler menüde soluk görünür ve seçilemez, ör. programın kullandığı alanda ['yenidenAdlandir', 'sil'].
  kapaliIslemler?: readonly Islem[]
  // Menüdeki ek seçenek (F2-11n), ör. "Seçenekleri düzenle", "Birimleri düzenle". Yalnızca onIslem ile birlikte görünür.
  ekIslem?: EkIslem
  // Alanın sürükleme tutamacı (F2-11o), TasinabilirListe'den gelir. "⋯" menüsü gibi yalnızca fare alanın üstündeyken ya
  // da alan klavyeyle seçiliyken, adın solunda görünür; adın yerini değiştirmez.
  tutamac?: ReactNode
}
// onDegis verilmezse alan salt okunurdur (ör. bakım modu, başka sekmeden okunan bilgi).

export function BuProjeyeOzel() {
  return (
    <span
      style={{
        padding: '1px 7px',
        borderRadius: 999,
        border: `1px solid ${RENKLER.camgobegi}`,
        color: RENKLER.baglanti,
        fontSize: 11,
        fontWeight: YAZI_KALINLIGI.yariKalin,
        whiteSpace: 'nowrap'
      }}
    >
      Bu projeye özel
    </span>
  )
}

function degerMetni(o: AlanTuru): string {
  switch (o.tur) {
    case 'sayi':
      return sayiYaz(o.deger)
    case 'sayiBirim':
      return o.deger.sayi === null ? '' : `${sayiYaz(o.deger.sayi)} ${o.deger.birim}`.trim()
    case 'tarih':
      return tarihYaz(o.deger)
    case 'cokluSecim':
      return o.deger.join(', ')
    case 'cokluMetin':
      return o.deger.some((m) => m !== '') ? o.parcalar.map((_, i) => o.deger[i] || '—').join(' · ') : ''
    case 'onayKutusu':
      return o.deger ? 'Evet' : 'Hayır'
    case 'dosya':
      return '' // DosyaAlani gösterir
    default:
      return o.deger
  }
}

const AD_STILI: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  fontSize: YAZI_BOYUTU.kucuk,
  fontWeight: YAZI_KALINLIGI.orta,
  color: RENKLER.yaziIkincil
}

// Proje kartındaki alan (A4): üstte adı, altında değeri. Değere tıklanınca yerinde düzenlenir.
export function Alan(o: AlanOzellikleri) {
  const [duzenleniyor, setDuzenleniyor] = useState(false)
  const [fareUstunde, setFareUstunde] = useState(false)
  const [odakIcinde, setOdakIcinde] = useState(false)
  const kap = useRef<HTMLDivElement>(null)
  const odakIste = useRef(false)
  const adKimligi = useId()
  const degerKimligi = useId()

  useLayoutEffect(() => {
    if (duzenleniyor || !odakIste.current) return
    odakIste.current = false
    kap.current?.querySelector('button')?.focus()
  }, [duzenleniyor])

  const kapat = () => {
    // Klavyeyle ya da listeden seçerek bittiyse odak değere döner; başka yere tıklanarak bittiyse dönmez.
    odakIste.current = kap.current?.contains(document.activeElement) ?? false
    setDuzenleniyor(false)
  }
  const ver = <D,>(onDegis: ((d: D) => void) | undefined) => ({
    ad: o.ad,
    zorunlu: o.zorunlu,
    onVazgec: kapat,
    onBitir: (deger: D) => {
      kapat()
      onDegis?.(deger)
    }
  })

  const kutu = (): ReactNode => {
    switch (o.tur) {
      case 'kisaMetin':
        return <MetinGirisi {...ver(o.onDegis)} deger={o.deger} />
      case 'uzunMetin':
        return <UzunMetinGirisi {...ver(o.onDegis)} deger={o.deger} />
      case 'sayi':
        return <SayiGirisi {...ver(o.onDegis)} deger={o.deger} />
      case 'sayiBirim':
        return <SayiBirimGirisi {...ver(o.onDegis)} deger={o.deger} birimler={o.birimler} />
      case 'tarih':
        return <TarihGirisi {...ver(o.onDegis)} deger={o.deger} />
      case 'liste':
        return <ListeGirisi {...ver(o.onDegis)} deger={o.deger} secenekler={o.secenekler} serbest={o.serbest} />
      case 'cokluSecim':
        return <CokluSecimGirisi {...ver(o.onDegis)} deger={o.deger} secenekler={o.secenekler} />
      case 'cokluMetin':
        return <CokluMetinGirisi {...ver(o.onDegis)} deger={o.deger} parcalar={o.parcalar} />
      case 'onayKutusu':
        return null // onay kutusu düzenleme açılmadan doğrudan işaretlenir
      case 'dosya':
        return null // pencerede seçilir
    }
  }

  const metin = degerMetni(o)
  const degerStili: CSSProperties = {
    fontSize: YAZI_BOYUTU.govde,
    lineHeight: o.tur === 'uzunMetin' ? 1.55 : undefined,
    whiteSpace: o.tur === 'uzunMetin' ? 'pre-wrap' : undefined,
    overflowWrap: 'anywhere',
    color: metin === '' ? RENKLER.yaziIkincil : RENKLER.lacivert
  }
  const icerik = o.gosterim ?? (metin === '' ? '—' : metin)

  return (
    <div
      ref={kap}
      {...((o.onIslem || o.tutamac) && {
        onMouseEnter: () => setFareUstunde(true),
        onMouseLeave: () => setFareUstunde(false),
        onFocus: () => setOdakIcinde(true),
        onBlur: (e: FocusEvent) => setOdakIcinde(e.currentTarget.contains(e.relatedTarget))
      })}
      style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}
    >
      {o.tutamac && <span style={{ position: 'absolute', left: -20, top: -5, opacity: fareUstunde || odakIcinde ? 1 : 0 }}>{o.tutamac}</span>}
      <span style={AD_STILI}>
        <span id={adKimligi}>
          {o.ad}
          {o.zorunlu && (
            <span title="Zorunlu alan" style={{ color: RENKLER.baglanti }}>
              {' *'}
            </span>
          )}
        </span>
        {o.ozel && <BuProjeyeOzel />}
        {o.onIslem && (
          // Görünmezken de Tab sırasındadır: odak gelince görünür. Eksi kenar boşluğu, satırın boyu uzamasın diyedir.
          <span data-menu style={{ display: 'inline-flex', margin: '-6px 0', opacity: fareUstunde || odakIcinde ? 1 : 0 }}>
            <IslemMenusu kucuk hiza="sol" ad={`${o.ad}: alan işlemleri`} onSec={o.onIslem} kapali={o.kapaliIslemler} ekIslem={o.ekIslem} />
          </span>
        )}
      </span>
      {o.tur === 'dosya' ? (
        <DosyaAlani ad={o.ad} deger={o.deger} onAc={o.onAc} onSec={o.onSec} onKaldir={o.onKaldir} />
      ) : o.tur === 'onayKutusu' && o.onDegis ? (
        <input
          type="checkbox"
          aria-labelledby={adKimligi}
          checked={o.deger}
          onChange={(e) => o.onDegis?.(e.target.checked)}
          style={{ width: 18, height: 18, margin: 0, accentColor: RENKLER.grafit, cursor: 'pointer' }}
        />
      ) : o.onDegis === undefined ? (
        <span style={degerStili}>{icerik}</span>
      ) : duzenleniyor ? (
        <div>{kutu()}</div>
      ) : (
        <button
          type="button"
          id={degerKimligi}
          aria-labelledby={`${adKimligi} ${degerKimligi}`}
          title="Düzenlemek için tıklayın"
          onClick={() => setDuzenleniyor(true)}
          style={{ ...degerStili, padding: 0, border: 'none', background: 'transparent', fontFamily: 'inherit', textAlign: 'left', cursor: 'text' }}
        >
          {icerik}
        </button>
      )}
    </div>
  )
}
