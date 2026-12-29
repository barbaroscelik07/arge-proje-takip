import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AramaliSecim } from './AramaliSecim'
import type { ProjeDurumu } from './DurumEtiketi'
import { radyoStili } from './Dokuman'
import { IkiSatir } from './HucreParcalari'
import { AcKapaIkonu } from './ikonlar'
import { KUCUK_DUGME } from './IslemMenusu'
import { OnayPenceresi } from './Pencere'
import { DIKEY, KUTU } from './pencereParcalari'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { UyariSeridi } from './UyariSeridi'

// Aynı ürünün dozları (F6-06; TASARIM.md "Ana ve alt proje: aynı ürünün dozları" 3, 4, 6; çizimler "Projeler · ana ve alt
// proje", "Doz ekle ve ortak bilgiler").

export interface ProjeAdiHucresiOzellikleri {
  ad: string
  alt?: string // ana projede "Ana proje · 3 doz", ötekilerde ör. farmasötik form
  // Ana projenin dozu: girintilidir.
  doz?: boolean
  // Yalnızca ana projede: dozları görünüyor mu.
  acik?: boolean
  onAcKapat?: () => void
  // Tablo'nun "hucre" işlevine verdiği "etkin" ile: sekmeDisi={!etkin}.
  sekmeDisi?: boolean
}

// Projeler tablosunun ad hücresi, listede ana proje varken. Oku olmayan satırda da okun yeri boş durur, adlar hizalı kalır.
export function ProjeAdiHucresi({ ad, alt, doz = false, acik, onAcKapat, sekmeDisi = false }: ProjeAdiHucresiOzellikleri) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingLeft: doz ? 26 : 0 }}>
      <span style={{ flex: 'none', width: 20, display: 'inline-flex' }}>
        {onAcKapat && (
          <button type="button" tabIndex={sekmeDisi ? -1 : undefined} aria-expanded={acik === true} aria-label={`${ad}: dozlar`} onClick={onAcKapat} style={{ ...KUCUK_DUGME, width: 22, marginLeft: -4 }}>
            <AcKapaIkonu acik={acik === true} />
          </button>
        )}
      </span>
      <IkiSatir ust={ad} alt={alt} />
    </div>
  )
}

// Ana projenin Durum hücresi: dozların durumlara göre sayısı, ör. "2 devam ediyor", "1 başlamadı". null: girilmemiş.
export function DozDurumlari({ sayilar }: { sayilar: readonly { durum: ProjeDurumu | null; sayi: number }[] }) {
  return (
    <span style={{ display: 'flex', flexDirection: 'column', fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>
      {sayilar.map(({ durum, sayi }) => (
        <span key={durum ?? ''}>
          {sayi} {(durum ?? 'durumu girilmemiş').toLocaleLowerCase('tr-TR')}
        </span>
      ))}
    </span>
  )
}

// Doz kartındaki salt okunur ortak bölümlerin üstünde.
export function OrtakBilgiSeridi({ onAnaProje }: { onAnaProje: () => void }) {
  return (
    <UyariSeridi tur="bilgi" eylem={{ ad: 'Ana projede düzenle', onSec: onAnaProje }}>
      Bu bilgiler bütün dozlarda ortaktır.
    </UyariSeridi>
  )
}

export type DozGirdisi = {
  // Yeni açılacak ana projenin adı; proje zaten bir ana projeye bağlıysa null.
  anaProjeAdi: string | null
} & ({ tur: 'yeni'; dozAdi: string } | { tur: 'var'; proje: string })

export interface FarkliBilgi {
  kimlik: string
  yer: string // ör. "Etkin madde · BCS sınıfı", tabloda "Menşei · Üretici A · Ülke"
  // Ana projedeki (ana proje yeni açılıyorsa ilk projedeki) değer ve eklenen projedeki değer; ikisi de doludur.
  degerler: readonly [string, string]
}

// Alanın kimliği → kalacak değer.
export type FarkSecimleri = Readonly<Record<string, 'ilk' | 'eklenen'>>

export interface DozEklePenceresiOzellikleri {
  projeAdi: string // "⋯" menüsünden "Doz ekle" denen proje
  anaProje: string | null // bağlı olduğu ana projenin adı; null: bağlı değil, ad sorulur
  // Programdaki uygun projeler. Projenin kendisi, ana projeler, bağlı, arşivdeki ve çöpteki projeler verilmez.
  projeler: readonly { kimlik: string; ad: string }[]
  gorevSayisi: number // şablondaki görev sayısı
  // "Programdaki bir proje" onaylanınca farklı bilgi çıkarsa verilir: aynı pencerede ikinci adım açılır. Boş dizi verilmez.
  farklar?: readonly FarkliBilgi[]
  // Birinci adımda farklar yokken "secimler" boştur; ikinci adımda her fark için bir seçim taşır.
  onOnay: (girdi: DozGirdisi, secimler: FarkSecimleri) => void
  // İkinci adımda "Geri" ya da Esc: program farkları kaldırır, yazılanlar yerinde kalır.
  onGeri: () => void
  onVazgec: () => void
  // Karşılaştırma ya da kayıt sürerken "Dozu ekle" basılamaz.
  bekliyor?: boolean
}

const GRI: CSSProperties = { margin: 0, fontSize: YAZI_BOYUTU.etiket, lineHeight: 1.5, color: RENKLER.yaziIkincil }
const KUTU_ADI: CSSProperties = { fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin }
const DUZEN: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 18 }

export function DozEklePenceresi(o: DozEklePenceresiOzellikleri) {
  const [anaAd, setAnaAd] = useState('')
  const [tur, setTur] = useState<'yeni' | 'var'>('yeni')
  const [dozAdi, setDozAdi] = useState('')
  const [proje, setProje] = useState<string | null>(null)
  const [secimler, setSecimler] = useState<FarkSecimleri>({})

  const anaProjeAdi = o.anaProje === null ? anaAd.trim() : null
  const girdi: DozGirdisi | null =
    anaProjeAdi === '' ? null
    : tur === 'yeni' ? (dozAdi.trim() === '' ? null : { anaProjeAdi, tur, dozAdi: dozAdi.trim() })
    : proje === null ? null
    : { anaProjeAdi, tur, proje }

  if (o.farklar !== undefined && girdi !== null) {
    const farklar = o.farklar
    const adlar = [o.anaProje === null ? o.projeAdi : 'Ana projede', o.projeler.find((p) => p.kimlik === proje)?.ad ?? 'Eklenen proje'] as const
    const secilen = (f: FarkliBilgi) => secimler[f.kimlik] ?? 'ilk'
    return (
      // key: ikinci adım kendi odağıyla açılır; birinci adımda basılan Enter burada onaylamasın.
      <OnayPenceresi
        key="farklar"
        baslik="Farklı bilgiler"
        vazgecAdi="Geri"
        onayAdi="Dozu ekle"
        onayKapali={o.bekliyor}
        onOnay={() => o.onOnay(girdi, Object.fromEntries(farklar.map((f) => [f.kimlik, secilen(f)])))}
        onVazgec={() => {
          setSecimler({})
          o.onGeri()
        }}
      >
        <div style={DUZEN}>
          <p style={{ margin: 0, fontSize: YAZI_BOYUTU.tablo }}>Bu bilgiler iki projede farklı. Ortak bilgide hangisi kalsın?</p>
          <div style={{ maxHeight: '50vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {farklar.map((f) => (
              <Radyolar
                key={f.kimlik}
                ad={f.yer}
                adGorunur
                secili={secilen(f)}
                onSec={(s) => setSecimler({ ...secimler, [f.kimlik]: s })}
                secenekler={[
                  { kimlik: 'ilk', ad: adlar[0], deger: f.degerler[0] },
                  { kimlik: 'eklenen', ad: adlar[1], deger: f.degerler[1] }
                ]}
              />
            ))}
          </div>
          <p style={GRI}>Seçmediğiniz değeri projenin Geçmiş sekmesinde görebilirsiniz.</p>
        </div>
      </OnayPenceresi>
    )
  }

  return (
    <OnayPenceresi key="girdi" baslik="Doz ekle" onayAdi="Dozu ekle" onayKapali={girdi === null || o.bekliyor} onOnay={() => girdi && o.onOnay(girdi, {})} onVazgec={o.onVazgec}>
      <div style={DUZEN}>
        <p style={{ margin: 0, fontSize: YAZI_BOYUTU.tablo, lineHeight: 1.55, color: RENKLER.cubukGenel }}>
          {o.anaProje === null
            ? `"${o.projeAdi}" projesinin yanına bir doz eklenir. İkisi ${anaProjeAdi ? `"${anaProjeAdi}" ana projesinde` : 'aynı ana projede'} toplanır.`
            : `Doz, "${o.anaProje}" ana projesine eklenir.`}
        </p>
        {o.anaProje === null && (
          <label style={DIKEY}>
            <span style={KUTU_ADI}>Ana projenin adı</span>
            <input data-odaklan type="text" value={anaAd} onChange={(e) => setAnaAd(e.target.value)} style={KUTU} />
          </label>
        )}
        <Radyolar
          ad="Eklenecek doz"
          secili={tur}
          onSec={setTur}
          secenekler={[
            { kimlik: 'yeni', ad: 'Yeni doz' },
            { kimlik: 'var', ad: 'Programdaki bir proje' }
          ]}
        />
        {tur === 'yeni' ? (
          <div style={DIKEY}>
            <label style={DIKEY}>
              <span style={KUTU_ADI}>Yeni dozun adı</span>
              <input data-odaklan={o.anaProje !== null || undefined} type="text" value={dozAdi} onChange={(e) => setDozAdi(e.target.value)} style={KUTU} />
            </label>
            <p style={GRI}>Görevleri ve tarihleri boş, şablondaki {o.gorevSayisi} görevle açılır. Etkin madde, patent, DMF / CEP ve referans ürün bilgileri ortak olur.</p>
          </div>
        ) : (
          <div style={DIKEY}>
            <span style={KUTU_ADI}>Proje</span>
            <AramaliSecim ad="Proje" secenekler={o.projeler} secili={proje} yerTutucu="Proje seçin" aramaAdi="Proje ara" uyanYok="Aramaya uyan proje yok." onSec={setProje} />
            <p style={GRI}>Görevleri, tarihleri ve öteki siparişleri olduğu gibi kalır. Etkin madde ve siparişleri, patent, DMF / CEP ve referans ürün bilgileri ortak olur.</p>
          </div>
        )}
      </div>
    </OnayPenceresi>
  )
}

interface RadyolarOzellikleri<K extends string> {
  ad: string
  adGorunur?: boolean
  // deger verilirse "ad: değer" yazar.
  secenekler: readonly { kimlik: K; ad: string; deger?: string }[]
  secili: K
  onSec: (kimlik: K) => void
}

// Alt alta, çerçevesiz seçenekler. Klavye: Tab ile girilir, oklarla seçilir.
function Radyolar<K extends string>({ ad, adGorunur = false, secenekler, secili, onSec }: RadyolarOzellikleri<K>) {
  const grup = useId()
  return (
    <div role="radiogroup" aria-label={ad} style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: YAZI_BOYUTU.govde }}>
      {adGorunur && (
        <span aria-hidden="true" style={{ ...KUTU_ADI, overflowWrap: 'anywhere' }}>
          {ad}
        </span>
      )}
      {secenekler.map((s) => (
        <div key={s.kimlik} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <input id={`${grup}-${s.kimlik}`} type="radio" name={grup} checked={s.kimlik === secili} onChange={() => onSec(s.kimlik)} style={{ ...radyoStili(s.kimlik === secili, 18), marginTop: 1, cursor: 'pointer' }} />
          <UzunYazi ad={s.ad}>
            <label htmlFor={`${grup}-${s.kimlik}`} style={{ cursor: 'pointer' }}>
              {s.deger === undefined ? (
                s.ad
              ) : (
                <>
                  <span style={{ color: RENKLER.yaziIkincil }}>{s.ad}: </span>
                  <span style={{ whiteSpace: 'pre-wrap' }}>{s.deger}</span>
                </>
              )}
            </label>
          </UzunYazi>
        </div>
      ))}
    </div>
  )
}

// Üç satırdan uzun yazı kesilir, "Tamamını göster" açar.
function UzunYazi({ ad, children }: { ad: string; children: ReactNode }) {
  const yazi = useRef<HTMLDivElement>(null)
  const [uzun, setUzun] = useState(false)
  const [acik, setAcik] = useState(false)
  // Pencere önce görünür olmalı (Pencere'nin useLayoutEffect'i); kapalı pencerede ölçüler sıfırdır.
  useEffect(() => {
    const y = yazi.current
    if (y) setUzun(y.scrollHeight > y.clientHeight + 1)
  }, [])
  return (
    <div style={{ minWidth: 0, flex: 1 }}>
      <div ref={yazi} style={{ overflowWrap: 'anywhere', lineHeight: 1.45, ...(acik ? {} : { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden' }) }}>{children}</div>
      {uzun && !acik && (
        <button
          type="button"
          aria-label={`Tamamını göster: ${ad}`}
          onClick={() => setAcik(true)}
          style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.baglanti, cursor: 'pointer' }}
        >
          Tamamını göster
        </button>
      )}
    </div>
  )
}
