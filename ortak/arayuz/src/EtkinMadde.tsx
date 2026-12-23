import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DURUM_GORUNUSLERI } from './DurumEtiketi'
import { AcKapaIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { MetinGirisi } from './YaziliGiris'

// Etkin Madde sekmesinin kartları (F2-11l, A4). Kartların düğmeleri ve "⋯" menüsü (IslemMenusu) "eylemler" olarak verilir.

const KART: CSSProperties = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'clip' }
const BASLIK_SATIRI: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, borderBottom: `1px solid ${RENKLER.satirCizgisi}` }

export interface EtkinMaddeKartiOzellikleri {
  ad: string
  eylemler?: ReactNode
  // Kartın alanları (Alan bileşenleri); yan yana dizilir.
  children: ReactNode
}

export function EtkinMaddeKarti({ ad, eylemler, children }: EtkinMaddeKartiOzellikleri) {
  const kimlik = useId()
  return (
    <section aria-labelledby={kimlik} style={KART}>
      <div style={{ ...BASLIK_SATIRI, padding: '16px 20px' }}>
        <span
          aria-hidden="true"
          style={{ width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 9, background: RENKLER.grafit, color: RENKLER.camgobegi, fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.kalin }}
        >
          EM
        </span>
        <h2 id={kimlik} style={{ flex: 1, minWidth: 120, margin: 0, fontSize: 17, fontWeight: YAZI_KALINLIGI.yariKalin, overflowWrap: 'anywhere' }}>
          {ad}
        </h2>
        {eylemler}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '18px 24px', padding: '18px 20px' }}>{children}</div>
    </section>
  )
}

export interface UreticiBelgesi {
  durum: 'Var' | 'Yok' | null // null: seçilmemiş
  no: string // belge ya da versiyon no, ör. "v2"
}

export interface UreticiBelgeleri {
  dmf: UreticiBelgesi
  cep: UreticiBelgesi
  degerlendirme: string // serbest metin, ör. "Uygun"
}

const GRI: CSSProperties = { background: RENKLER.pasifZemin, color: RENKLER.yaziSekme }

// "Uygun" yeşil, "İnceleniyor" mavi; başka metin ya da boş gri. Büyük/küçük harf ve kenar boşlukları fark etmez.
function degerlendirmeRengi(degerlendirme: string): CSSProperties {
  // ı → i: "INCELENIYOR" gibi noktasız yazılışlar da tanınsın.
  const m = degerlendirme.trim().toLocaleLowerCase('tr-TR').replace(/ı/g, 'i')
  return m === 'uygun' ? DURUM_GORUNUSLERI.tamamlandi : m === 'inceleniyor' ? DURUM_GORUNUSLERI.suruyor : GRI
}

export interface BelgeEtiketleriOzellikleri {
  // Bağlı DMF / CEP satırının değerleri; bağ yoksa null.
  belgeler: UreticiBelgeleri | null
  // Etikete basılınca program bağı kurma ya da değiştirme penceresini açar. Verilmezse etiketler basılamaz.
  onTikla?: () => void
}

// Menşei kartındaki DMF ve CEP etiketleri (TASARIM.md "Milestone sekmesi ve DMF / CEP etiketlerinin halleri").
export function BelgeEtiketleri({ belgeler, onTikla }: BelgeEtiketleriOzellikleri) {
  const etiket = (metin: string, stil: CSSProperties) => {
    const ortak: CSSProperties = { padding: '3px 9px', border: 'none', borderRadius: 6, font: 'inherit', fontSize: YAZI_BOYUTU.etiket, fontWeight: YAZI_KALINLIGI.yariKalin, textAlign: 'left', ...stil }
    return onTikla ? (
      <button key={metin} type="button" title={belgeler === null ? 'Üreticiyi DMF / CEP tablosuna bağla' : 'Bağlı üreticiyi değiştir'} onClick={onTikla} style={{ ...ortak, cursor: 'pointer' }}>
        {metin}
      </button>
    ) : (
      <span key={metin} style={ortak}>
        {metin}
      </span>
    )
  }
  const belge = (ad: string, { durum, no }: UreticiBelgesi, degerlendirme: string, renk: CSSProperties) =>
    durum === 'Var'
      ? etiket(`${ad}: ${['Var', no.trim(), degerlendirme.trim()].filter((m) => m !== '').join(' · ')}`, renk)
      : etiket(`${ad}: ${durum ?? '—'}`, GRI)

  if (belgeler === null) {
    return etiket('DMF/CEP: girilmedi', { padding: '2px 8px', border: `1px dashed ${RENKLER.soluk}`, background: RENKLER.beyaz, color: RENKLER.yaziSekme })
  }
  const { dmf, cep, degerlendirme } = belgeler
  const renk = degerlendirmeRengi(degerlendirme)
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {belge('DMF', dmf, degerlendirme, renk)}
      {belge('CEP', cep, dmf.durum === 'Var' ? '' : degerlendirme, renk)}
    </div>
  )
}

// Başlık yazısı; onDegis verilirse tıklanınca yerinde düzenlenir.
function BaslikMetni({ ad, deger, zorunlu, onDegis }: { ad: string; deger: string; zorunlu?: boolean; onDegis?: (deger: string) => void }) {
  const [duzenleniyor, setDuzenleniyor] = useState(false)
  const kap = useRef<HTMLSpanElement>(null)
  const odakIste = useRef(false)
  useLayoutEffect(() => {
    if (duzenleniyor || !odakIste.current) return
    odakIste.current = false
    kap.current?.querySelector('button')?.focus()
  }, [duzenleniyor])
  const kapat = () => {
    odakIste.current = kap.current?.contains(document.activeElement) ?? false // başka yere tıklanarak bittiyse odak dönmez
    setDuzenleniyor(false)
  }
  if (!onDegis) return <>{deger || '—'}</>
  return (
    <span ref={kap} style={duzenleniyor ? { flex: '0 1 220px' } : undefined}>
      {duzenleniyor ? (
        <MetinGirisi
          ad={ad}
          deger={deger}
          zorunlu={zorunlu}
          onVazgec={kapat}
          onBitir={(yeni) => {
            kapat()
            onDegis(yeni)
          }}
        />
      ) : (
        <button
          type="button"
          aria-label={`${ad}: ${deger || 'boş'}`}
          title="Düzenlemek için tıklayın"
          onClick={() => setDuzenleniyor(true)}
          style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', color: 'inherit', textAlign: 'left', overflowWrap: 'anywhere', cursor: 'text' }}
        >
          {deger || '—'}
        </button>
      )}
    </span>
  )
}

export interface MenseiKartiOzellikleri {
  uretici: string
  ulke: string
  // Verilirse kartta yerinde düzenlenir. Üretici, DMF / CEP satırına bağlıysa verilmez.
  onUretici?: (deger: string) => void
  onUlke?: (deger: string) => void
  belgeler: UreticiBelgeleri | null
  onBelgeTikla?: () => void
  toplamGelen: string // ör. "15 kg + 500 g"; boşsa "—"
  acik: boolean
  onAcKapat: () => void
  eylemler?: ReactNode
  // Kart açıkken görünür (sipariş / lot tablosu).
  children: ReactNode
}

export function MenseiKarti(o: MenseiKartiOzellikleri) {
  return (
    <section aria-label={`Menşei: ${o.uretici}`} style={KART}>
      <div style={{ ...BASLIK_SATIRI, padding: '14px 20px', ...(o.acik ? {} : { borderBottom: 'none' }) }}>
        <button
          type="button"
          aria-expanded={o.acik}
          aria-label={`${o.uretici} menşeini ${o.acik ? 'daralt' : 'genişlet'}`}
          onClick={o.onAcKapat}
          style={{ ...IKON_DUGMESI, border: 'none' }}
        >
          <AcKapaIkonu acik={o.acik} />
        </button>
        <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
          <h3 style={{ margin: 0, width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5, fontSize: 15, fontWeight: YAZI_KALINLIGI.yariKalin }}>
            <BaslikMetni ad="Üretici" deger={o.uretici} zorunlu onDegis={o.onUretici} />
            <span style={{ display: 'contents', fontWeight: YAZI_KALINLIGI.normal, color: RENKLER.yaziIkincil }}>
              <span>·</span>
              <BaslikMetni ad="Ülke" deger={o.ulke} onDegis={o.onUlke} />
            </span>
          </h3>
          <BelgeEtiketleri belgeler={o.belgeler} onTikla={o.onBelgeTikla} />
        </div>
        <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.menuSecili }}>
          Toplam gelen <b style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{o.toplamGelen || '—'}</b>
        </span>
        {o.eylemler}
      </div>
      {o.acik && o.children}
    </section>
  )
}
