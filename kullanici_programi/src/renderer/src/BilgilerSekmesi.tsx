import { useEffect, useRef, useState } from 'react'
import { BolumBasligi, Dugme, RENKLER, Tablo, tarihYaz, YAZI_BOYUTU, YAZI_KALINLIGI, type Islem } from '@arge/arayuz'
import type { BilgiIslemi, FiltreSecenekleri, KartBolumu } from '../../kopru'
import { BilgiAlani } from './BilgiAlani'
import { BilgiPencereleri, type AcikPencere } from './BilgiPencereleri'
import { metin } from './projelerListesi'

// F2-34: Proje kartının Bilgiler sekmesi (A4): solda bölüm listesi, sağda bölüm kartları. Listeden seçilen bölüm ekranın
// ortasına kaydırılır (en alttakiler sayfa sonuna kadar; ekrandan uzun bölüm baştan) ve listede vurgulanır. Tabloların
// ve açıklama kutularının düzenlenmesi F2-36'dadır; burada salt okunur görünürler.
// F2-35: "+ Bölüm ekle" ve bölüm başlığındaki "⋯". F2-35a: bölümün "+" düğmesi ve alan adının "⋯" menüsü. Pencereler
// BilgiPencereleri.tsx'tedir. Tablolu bölümde "+" sona boş satır açar; satır, ilk değer girilince kaydedilir (F2-36).
type Bolum = KartBolumu
const KUTU = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14 } as const
const KALIN = { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.menuSecili } as const
const NOT = { margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil } as const

// adli: tablonun adı üstünde yazar ve tablo çerçeve içindedir (A4: Formülasyon ve Üretim › Birim formül). Bölümde alan ya
// da başka tablo yoksa tabloyu bölümün adı anlatır, ayrıca ad yazılmaz.
const BOS_SATIR = 'bos-satir'
function BolumTablosu({ t, adli }: { t: Bolum['tablolar'][number]; adli: boolean }) {
  if (adli) {
    return (
      <div style={{ padding: '0 20px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: 0, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>{t.ad}</h3>
        <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>
          <TabloIcerigi t={t} enAzGenislik={520} />
        </div>
      </div>
    )
  }
  return <TabloIcerigi t={t} enAzGenislik={640} />
}

function TabloIcerigi({ t, enAzGenislik }: { t: Bolum['tablolar'][number]; enAzGenislik: number }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <Tablo
        sik
        ad={t.ad}
        enAzGenislik={enAzGenislik}
        satirlar={t.satirlar}
        satirKimligi={(s) => s.kimlik}
        sutunlar={t.sutunlar.map((s) => ({ kimlik: s.kimlik, baslik: s.ad, hucre: (satir: Record<string, unknown>) => (s.tur === 'tarih' ? tarihYaz(metin(satir[s.kimlik]) || null) : metin(satir[s.kimlik])) || '—' }))}
      />
      {t.satirlar.length === 0 && <p style={{ ...NOT, padding: '12px 20px' }}>Henüz satır yok.</p>}
    </div>
  )
}

const YON = { yukariTasi: 'yukari', asagiTasi: 'asagi' } as const
// İlk öğe yukarı, son öğe aşağı taşınamaz; kapali: programın kullandığı bölüm ya da alanda yapılamayanlar.
const kapaliIslemler = (ilk: boolean, son: boolean, kapali: Islem[]): Islem[] => [...(ilk ? ['yukariTasi' as const] : []), ...(son ? ['asagiTasi' as const] : []), ...kapali]

interface BolumKartiOzellikleri {
  b: Bolum
  ilk: boolean
  son: boolean
  secenekler: FiltreSecenekleri
  kutu: (oge: HTMLElement | null) => void
  yap: (islem: BilgiIslemi) => Promise<void>
  setPencere: (p: AcikPencere) => void
  duzenlemeAcik: boolean
}

function BolumKarti({ b, ilk, son, secenekler, kutu, yap, setPencere, duzenlemeAcik }: BolumKartiOzellikleri) {
  const [bosSatir, setBosSatir] = useState(false) // "+" ile açılan, henüz kaydedilmemiş satır
  const tablolu = b.tablolar.length > 0 && b.alanlar.length === 0
  const bolumIslemi = (islem: Islem): void => {
    if (islem === 'yukariTasi' || islem === 'asagiTasi') void yap({ tur: 'bolumTasi', bolum: b.kimlik, yon: YON[islem] })
    else setPencere({ tur: islem === 'sil' ? 'bolumSil' : 'bolumAdi', bolum: b.kimlik })
  }
  const alanIslemi = (alan: string, islem: Islem): void => {
    if (islem === 'yukariTasi' || islem === 'asagiTasi') void yap({ tur: 'alanTasi', bolum: b.kimlik, alan, yon: YON[islem] })
    else setPencere({ tur: islem === 'sil' ? 'alanSil' : 'alanAdi', bolum: b.kimlik, alan })
  }
  return (
    <section
      ref={kutu}
      aria-labelledby={`bolum-${b.kimlik}`}
      style={KUTU}
    >
      <BolumBasligi
        ad={b.ad}
        kimlik={`bolum-${b.kimlik}`}
        eklenen={tablolu ? 'satır' : 'alan'}
        onEkle={duzenlemeAcik ? () => (tablolu ? setBosSatir(true) : setPencere({ tur: 'alanEkle', bolum: b.kimlik })) : undefined}
        onIslem={duzenlemeAcik ? bolumIslemi : undefined}
        kapaliIslemler={kapaliIslemler(ilk, son, b.korunan ? ['sil'] : [])}
      />
      {b.alanlar.length === 0 && b.tablolar.length === 0 && <p style={{ ...NOT, padding: '18px 20px' }}>Henüz alan yok.</p>}
      {b.alanlar.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${b.alanlar.every((a) => a.tur === 'aciklama') ? 300 : 200}px, 1fr))`, gap: '18px 24px', padding: '18px 20px' }}>
          {b.alanlar.map((a, i) => (
            <BilgiAlani
              key={a.kimlik}
              a={a}
              secenekler={secenekler}
              onIslem={duzenlemeAcik ? (islem) => alanIslemi(a.kimlik, islem) : undefined}
              kapaliIslemler={kapaliIslemler(i === 0, i === b.alanlar.length - 1, a.korunan ? ['yenidenAdlandir', 'sil'] : [])}
              onDegis={duzenlemeAcik ? (deger) => void yap({ tur: 'deger', bolum: b.kimlik, alan: a.kimlik, deger }) : undefined}
            />
          ))}
        </div>
      )}
      {b.tablolar.map((t) => (
        <BolumTablosu key={t.kimlik} t={bosSatir && t === b.tablolar[0] ? { ...t, satirlar: [...t.satirlar, { kimlik: BOS_SATIR }] } : t} adli={b.alanlar.length > 0 || b.tablolar.length > 1} />
      ))}
    </section>
  )
}

function ortala(kart: HTMLElement): void {
  kart.scrollIntoView({ block: kart.offsetHeight > window.innerHeight ? 'start' : 'center', behavior: 'smooth' })
}

export function BilgilerSekmesi({ bolumler, degistir }: { bolumler: readonly Bolum[]; degistir?: (islem: BilgiIslemi) => Promise<string | undefined> }) {
  const [secili, setSecili] = useState<string | null>(null)
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>({ turler: [], kisiler: [] })
  const kartlar = useRef(new Map<string, HTMLElement>())
  useEffect(() => void window.arge.filtreSecenekleri().then(setSecenekler), [])
  const [pencere, setPencere] = useState<AcikPencere | null>(null)
  const [ortalanacak, setOrtalanacak] = useState<{ kimlik: string } | null>(null) // eklenen ya da taşınan bölüm
  useEffect(() => {
    const kart = ortalanacak === null ? undefined : kartlar.current.get(ortalanacak.kimlik)
    if (kart !== undefined) ortala(kart)
  }, [ortalanacak])
  const bolumuGoster = (kimlik: string | undefined): void => {
    if (kimlik === undefined) return
    setSecili(kimlik)
    setOrtalanacak({ kimlik })
  }
  const yap = async (islem: BilgiIslemi): Promise<void> => {
    const eklenen = await degistir?.(islem)
    if (islem.tur === 'bolumEkle') bolumuGoster(eklenen)
    else if (islem.tur === 'bolumTasi') bolumuGoster(islem.bolum)
  }
  const vurgulanan = bolumler.some((b) => b.kimlik === secili) ? secili : bolumler[0]?.kimlik

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <p style={{ ...NOT, flex: 1 }}>{bolumler.length} bölüm · bir değere tıklayınca yerinde düzenlenir · soldan seçilen bölüm ekranın ortasına gelir · yalnızca ürün adı zorunlu</p>
        {degistir && (
          <Dugme tur="ana" onTikla={() => setPencere({ tur: 'bolumEkle' })}>
            + Bölüm ekle
          </Dugme>
        )}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 20 }}>
        <div style={{ flex: '0 1 240px', position: 'sticky', top: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <nav aria-label="Bölümler" style={{ ...KUTU, padding: '12px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ padding: '0 12px 6px', fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>Bölümler</span>
            {bolumler.map((b) => (
              <button
                key={b.kimlik}
                type="button"
                aria-current={b.kimlik === vurgulanan}
                onClick={() => {
                  setSecili(b.kimlik)
                  ortala(kartlar.current.get(b.kimlik)!)
                }}
                style={{
                  padding: '8px 12px',
                  border: 'none',
                  borderRadius: 8,
                  font: 'inherit',
                  fontSize: YAZI_BOYUTU.tablo,
                  textAlign: 'left',
                  cursor: 'pointer',
                  ...(b.kimlik === vurgulanan
                    ? { background: RENKLER.vurguZemini, color: RENKLER.lacivert, fontWeight: YAZI_KALINLIGI.yariKalin }
                    : { background: 'transparent', color: RENKLER.menuSecili })
                }}
              >
                {b.ad}
              </button>
            ))}
          </nav>
          <p style={{ ...NOT, fontSize: YAZI_BOYUTU.etiket }}>
            Etkin madde ve API lotları <b style={KALIN}>Etkin Madde</b>, malzeme siparişleri <b style={KALIN}>Tedarik</b>, dosyalar <b style={KALIN}>Dokümanlar</b> sekmesindedir.
          </p>
        </div>
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {bolumler.map((b, sira) => (
            <BolumKarti
              key={b.kimlik}
              b={b}
              ilk={sira === 0}
              son={sira === bolumler.length - 1}
              secenekler={secenekler}
              kutu={(e) => void (e === null ? kartlar.current.delete(b.kimlik) : kartlar.current.set(b.kimlik, e))}
              yap={yap}
              setPencere={setPencere}
              duzenlemeAcik={degistir !== undefined}
            />
          ))}
        </div>
      </div>
      {pencere !== null && <BilgiPencereleri key={JSON.stringify(pencere)} pencere={pencere} bolumler={bolumler} kapali={degistir === undefined} onYap={yap} onKapat={() => setPencere(null)} />}
    </div>
  )
}
