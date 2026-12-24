import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { CarpiIkonu } from './ikonlar'
import { IKON_DUGMESI } from './IslemMenusu'
import { EkleDugmesi } from './KartParcalari'
import { OnayPenceresi } from './Pencere'
import { SecimDugmesi } from './SecimDugmesi'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI, GirisHatasi } from './YaziliGiris'

// Kullanıcının kendi tablosu ve sütunu: ekleme pencereleri (F3-25, F3-26). Kaydı program yapar.
// Yeniden adlandırma, seçenekleri düzenleme ve silme onayı programdaki pencerelerle yapılır.

// Hazır sütunlar dahil (Proje Raporu'na sığması için).
export const EN_COK_SUTUN = 10
export const SUTUN_SINIRI = `Bir tabloda en çok ${EN_COK_SUTUN} sütun olabilir.`

// Sütun türü; listeyi program verir, ilki varsayılandır. liste: o türde yazılması gereken listenin adı.
export interface SutunTuru<T extends string> {
  tur: T
  ad: string
  liste?: 'Seçenekler' | 'Birimler'
}

export interface YeniSutun<T extends string> {
  ad: string
  tur: T
  // Yalnızca listeli türlerde: seçenekler ya da birimler.
  secenekler?: string[]
}

const KUTU: CSSProperties = { ...GIRIS_STILI, height: 40, padding: '0 12px', border: `1px solid ${RENKLER.dugmeCizgisi}`, borderRadius: 9, outline: undefined }
const ETIKET: CSSProperties = { fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }
const DIKEY: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6 }
const Yildiz = () => (
  <span title="Zorunlu alan" style={{ color: RENKLER.baglanti }}>
    {' *'}
  </span>
)

// Adlar boşluk ve büyük/küçük harf ayrımı olmadan karşılaştırılır: "Ay" ile " ay " aynı addır.
const anahtar = (ad: string) => ad.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
const listeyiOku = (metin: string) => metin.split('\n').map((s) => s.trim()).filter((s) => s !== '')

interface Taslak<T> {
  no: number
  ad: string
  tur: T
  liste: string
}

const listeAdi = <T extends string>(turler: readonly SutunTuru<T>[], t: Taslak<T>) => turler.find((x) => x.tur === t.tur)?.liste
const eksikMi = <T extends string>(turler: readonly SutunTuru<T>[], t: Taslak<T>) => t.ad.trim() === '' || (listeAdi(turler, t) !== undefined && listeyiOku(t.liste).length === 0)
const sutunYap = <T extends string>(turler: readonly SutunTuru<T>[], t: Taslak<T>): YeniSutun<T> => ({
  ad: t.ad.trim(),
  tur: t.tur,
  ...(listeAdi(turler, t) === undefined ? {} : { secenekler: listeyiOku(t.liste) })
})

function ListeKutusu({ ad, metin, onDegis }: { ad: string; metin: string; onDegis: (metin: string) => void }) {
  const kimlik = useId()
  return (
    <div style={{ ...DIKEY, gap: 5 }}>
      <label htmlFor={kimlik} style={ETIKET}>
        {ad} (her satıra bir tane)
      </label>
      <textarea id={kimlik} rows={3} aria-required value={metin} onChange={(o) => onDegis(o.target.value)} style={{ ...KUTU, height: 'auto', padding: '8px 12px', lineHeight: 1.55, resize: 'vertical' }} />
    </div>
  )
}

const turSecenekleri = <T extends string>(turler: readonly SutunTuru<T>[]) => turler.map((t) => ({ kimlik: t.tur, ad: t.ad }))
const AYNI_AD = 'Bu ad zaten var.'
const SATIR: CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 190px 36px', gap: 8, alignItems: 'start' }

export interface TabloEklePenceresiOzellikleri<T extends string> {
  turler: readonly SutunTuru<T>[]
  // Pencere açıkken eklenemez oldu, ör. bakım başladı.
  kapali?: boolean
  onOnay: (tablo: { ad: string; sutunlar: YeniSutun<T>[] }) => void
  onVazgec: () => void
}

// Bir boş sütunla açılır. Tablo adı, her sütunun adı ve listeli türlerin listesi dolmadan "Tablo ekle" basılamaz.
export function TabloEklePenceresi<T extends string>({ turler, kapali = false, onOnay, onVazgec }: TabloEklePenceresiOzellikleri<T>) {
  const bos = (no: number): Taslak<T> => ({ no, ad: '', tur: turler[0].tur, liste: '' })
  const [ad, setAd] = useState('')
  const [sutunlar, setSutunlar] = useState<Taslak<T>[]>(() => [bos(0)])
  const sonNo = useRef(0)
  const [odaklanacak, setOdaklanacak] = useState<number | null>(null)
  const liste = useRef<HTMLDivElement>(null)
  const kimlik = useId()
  useEffect(() => {
    if (odaklanacak !== null) liste.current?.querySelector<HTMLInputElement>(`[data-sutun="${odaklanacak}"]`)?.focus()
  }, [odaklanacak])

  const degis = (no: number, d: Partial<Taslak<T>>) => setSutunlar((e) => e.map((s) => (s.no === no ? { ...s, ...d } : s)))
  const cikar = (sira: number) => {
    setOdaklanacak(sutunlar[sira === 0 ? 1 : sira - 1].no)
    setSutunlar(sutunlar.filter((_, i) => i !== sira))
  }
  const ekle = () => {
    sonNo.current += 1
    setSutunlar([...sutunlar, bos(sonNo.current)])
    setOdaklanacak(sonNo.current)
  }
  // Aynı adın ikincisi uyarılır.
  const ayni = (sira: number) => sutunlar[sira].ad.trim() !== '' && sutunlar.slice(0, sira).some((s) => anahtar(s.ad) === anahtar(sutunlar[sira].ad))
  const eksik = ad.trim() === '' || sutunlar.some((s, i) => eksikMi(turler, s) || ayni(i))

  return (
    <OnayPenceresi baslik="Tablo ekle" onayAdi="Tablo ekle" onayKapali={kapali || eksik} onOnay={() => onOnay({ ad: ad.trim(), sutunlar: sutunlar.map((s) => sutunYap(turler, s)) })} onVazgec={onVazgec}>
      <div style={{ ...DIKEY, gap: 16, paddingTop: 8 }}>
        <div style={DIKEY}>
          <label htmlFor={kimlik} style={ETIKET}>
            Tablo adı
            <Yildiz />
          </label>
          <input id={kimlik} data-odaklan type="text" aria-required value={ad} onChange={(o) => setAd(o.target.value)} style={KUTU} />
        </div>
        <div ref={liste} style={{ ...DIKEY, gap: 8 }}>
          <div aria-hidden="true" style={SATIR}>
            <span style={ETIKET}>
              Sütun adı
              <Yildiz />
            </span>
            <span style={ETIKET}>Tür</span>
          </div>
          {sutunlar.map((s, i) => {
            const l = listeAdi(turler, s)
            return (
              <div key={s.no} role="group" aria-label={`${i + 1}. sütun`} style={{ ...DIKEY, gap: 8 }}>
                <div style={SATIR}>
                  <div style={{ minWidth: 0 }}>
                    <input type="text" data-sutun={s.no} aria-label="Sütun adı" aria-required aria-invalid={ayni(i)} value={s.ad} onChange={(o) => degis(s.no, { ad: o.target.value })} style={KUTU} />
                    <GirisHatasi metin={ayni(i) ? AYNI_AD : null} />
                  </div>
                  <SecimDugmesi hucrede="pencere" ad="Sütun türü" secenekler={turSecenekleri(turler)} secili={s.tur} onSec={(tur) => degis(s.no, { tur })} />
                  <button
                    type="button"
                    aria-label={s.ad.trim() === '' ? `${i + 1}. sütunu çıkar` : `${s.ad.trim()} sütununu çıkar`}
                    title="Sütunu çıkar"
                    disabled={sutunlar.length === 1} // en az bir sütun
                    onClick={() => cikar(i)}
                    style={{ ...IKON_DUGMESI, height: 40, border: 'none', ...(sutunlar.length === 1 ? { color: RENKLER.soluk, cursor: 'default' } : {}) }}
                  >
                    <CarpiIkonu />
                  </button>
                </div>
                {l !== undefined && (
                  <div style={{ margin: '0 44px 4px 14px', paddingLeft: 12, borderLeft: `2px solid ${RENKLER.cizgi}` }}>
                    <ListeKutusu ad={l} metin={s.liste} onDegis={(m) => degis(s.no, { liste: m })} />
                  </div>
                )}
              </div>
            )
          })}
          <EkleDugmesi ad="Sütun ekle" onTikla={ekle} kapaliNedeni={sutunlar.length >= EN_COK_SUTUN ? SUTUN_SINIRI : undefined} />
          <span style={{ fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>{SUTUN_SINIRI} Sütunları sonra da ekleyebilirsiniz.</span>
        </div>
      </div>
    </OnayPenceresi>
  )
}

export interface SutunEklePenceresiOzellikleri<T extends string> {
  tabloAdi: string // ör. "Patent Bilgileri"
  // Tablodaki sütunların adları (hazır sütunlar dahil); bunlardan biri yeniden verilemez.
  kullanilan: readonly string[]
  turler: readonly SutunTuru<T>[]
  kapali?: boolean
  onOnay: (sutun: YeniSutun<T>) => void
  onVazgec: () => void
}

export function SutunEklePenceresi<T extends string>({ tabloAdi, kullanilan, turler, kapali = false, onOnay, onVazgec }: SutunEklePenceresiOzellikleri<T>) {
  const [s, setS] = useState<Taslak<T>>({ no: 0, ad: '', tur: turler[0].tur, liste: '' })
  const kimlik = useId()
  const ayni = s.ad.trim() !== '' && kullanilan.some((k) => anahtar(k) === anahtar(s.ad))
  const l = listeAdi(turler, s)
  return (
    <OnayPenceresi baslik={`Sütun ekle · ${tabloAdi}`} onayAdi="Sütun ekle" onayKapali={kapali || ayni || eksikMi(turler, s)} onOnay={() => onOnay(sutunYap(turler, s))} onVazgec={onVazgec}>
      <div style={{ ...DIKEY, gap: 16, paddingTop: 8 }}>
        <div style={DIKEY}>
          <label htmlFor={kimlik} style={ETIKET}>
            Sütun adı
            <Yildiz />
          </label>
          <div>
            <input id={kimlik} data-odaklan type="text" aria-required aria-invalid={ayni} value={s.ad} onChange={(o) => setS({ ...s, ad: o.target.value })} style={KUTU} />
            <GirisHatasi metin={ayni ? AYNI_AD : null} />
          </div>
        </div>
        <div style={DIKEY}>
          <span aria-hidden="true" style={ETIKET}>
            Tür
          </span>
          <SecimDugmesi hucrede="pencere" ad="Sütun türü" secenekler={turSecenekleri(turler)} secili={s.tur} onSec={(tur) => setS({ ...s, tur })} />
        </div>
        {l !== undefined && <ListeKutusu ad={l} metin={s.liste} onDegis={(liste) => setS({ ...s, liste })} />}
      </div>
    </OnayPenceresi>
  )
}
