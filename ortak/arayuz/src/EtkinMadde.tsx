import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { DURUM_GORUNUSLERI } from './DurumEtiketi'
import { kucuk } from './girisler'
import { AcKapaIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import type { VarYokBelge } from './ParcaliGirisler'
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

export type BelgeEtiketiGorunusu = 'uygun' | 'inceleniyor' | 'notr' | 'bagsiz'

const ETIKET_GORUNUSLERI: Readonly<Record<BelgeEtiketiGorunusu, CSSProperties>> = {
  uygun: DURUM_GORUNUSLERI.tamamlandi,
  inceleniyor: DURUM_GORUNUSLERI.suruyor,
  notr: DURUM_GORUNUSLERI.bekliyor,
  bagsiz: { padding: '2px 8px', border: `1px dashed ${RENKLER.soluk}`, background: RENKLER.beyaz, color: RENKLER.yaziSekme }
}

export interface BelgeEtiketiOzellikleri {
  gorunus: BelgeEtiketiGorunusu
  metin: string
  // Program bağı kurma ya da değiştirme penceresini açar. Verilmezse etiket basılamaz.
  onTikla?: () => void
}

// Menşei kartındaki basılabilir DMF / CEP etiketi (F2-11m); görünüşünü ve yazısını program verir.
export function BelgeEtiketi({ gorunus, metin, onTikla }: BelgeEtiketiOzellikleri) {
  const stil: CSSProperties = {
    padding: '3px 9px',
    border: 'none',
    borderRadius: 6,
    font: 'inherit',
    fontSize: YAZI_BOYUTU.etiket,
    fontWeight: YAZI_KALINLIGI.yariKalin,
    textAlign: 'left',
    ...ETIKET_GORUNUSLERI[gorunus]
  }
  return onTikla ? (
    <button type="button" title="DMF / CEP bağı" onClick={onTikla} style={{ ...stil, cursor: 'pointer' }}>
      {metin}
    </button>
  ) : (
    <span style={stil}>{metin}</span>
  )
}

export interface UreticiBelgeleri {
  dmf: VarYokBelge
  cep: VarYokBelge
  degerlendirme: string // serbest metin, ör. "Uygun"
}

export interface BelgeEtiketleriOzellikleri {
  // Bağlı DMF / CEP satırının değerleri; bağ yoksa null.
  belgeler: UreticiBelgeleri | null
  onTikla?: () => void
}

// DMF ve CEP etiketleri, yazı ve renk kuralı uygulanmış halde (TASARIM.md "Milestone sekmesi ve DMF / CEP etiketlerinin
// halleri"): değerlendirme "Uygun" yeşil, "İnceleniyor" mavi, başka metin ya da boş gri; harf büyüklüğü fark etmez.
export function BelgeEtiketleri({ belgeler, onTikla }: BelgeEtiketleriOzellikleri) {
  if (belgeler === null) return <BelgeEtiketi gorunus="bagsiz" metin="DMF/CEP: girilmedi" onTikla={onTikla} />
  const { dmf, cep } = belgeler
  const degerlendirme = belgeler.degerlendirme.trim()
  const m = kucuk(degerlendirme).replace(/ı/g, 'i') // "INCELENIYOR" gibi noktasız yazılışlar da tanınsın
  const varGorunusu = m === 'uygun' || m === 'inceleniyor' ? m : 'notr'
  const etiket = (ad: string, durum: VarYokBelge['durum'], ekler: string[]) => (
    <BelgeEtiketi gorunus={durum === 'Var' ? varGorunusu : 'notr'} metin={`${ad}: ${durum === 'Var' ? ['Var', ...ekler].filter((x) => x !== '').join(' · ') : (durum ?? '—')}`} onTikla={onTikla} />
  )
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {etiket('DMF', dmf.durum, [dmf.versiyon.trim(), degerlendirme])}
      {etiket('CEP', cep.durum, [cep.belge_no.trim(), dmf.durum === 'Var' ? '' : degerlendirme])}
    </div>
  )
}

// Bir kartı daraltıp genişleten ok düğmesi (F2-11m). ad: ör. "Üretici A menşeini".
export function DaraltDugmesi({ ad, acik, onTikla }: { ad: string; acik: boolean; onTikla: () => void }) {
  return (
    <button type="button" aria-expanded={acik} aria-label={`${ad} ${acik ? 'daralt' : 'genişlet'}`} onClick={onTikla} style={{ ...IKON_DUGMESI, border: 'none' }}>
      <AcKapaIkonu acik={acik} />
    </button>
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
  // DMF ve CEP etiketleri: BelgeEtiketleri ya da BelgeEtiketi.
  etiketler?: ReactNode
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
        <DaraltDugmesi ad={`${o.uretici} menşeini`} acik={o.acik} onTikla={o.onAcKapat} />
        <div style={{ flex: '1 1 260px', minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 3 }}>
          <h3 style={{ margin: 0, width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 5, fontSize: 15, fontWeight: YAZI_KALINLIGI.yariKalin }}>
            <BaslikMetni ad="Üretici" deger={o.uretici} zorunlu onDegis={o.onUretici} />
            <span style={{ display: 'contents', fontWeight: YAZI_KALINLIGI.normal, color: RENKLER.yaziIkincil }}>
              <span>·</span>
              <BaslikMetni ad="Ülke" deger={o.ulke} onDegis={o.onUlke} />
            </span>
          </h3>
          {o.etiketler}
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
