import { useEffect, useRef, useState } from 'react'
import { BolumBasligi, Dugme, EkleDugmesi, RENKLER, TasinabilirListe, YAZI_BOYUTU, YAZI_KALINLIGI, type Islem } from '@arge/arayuz'
import type { KartIslemi, KartTabloSatiri, FiltreSecenekleri, KartBilgiBolumu } from '../../kopru'
import { AciklamaKutusu } from './AciklamaKutusu'
import { BilgiAlani } from './BilgiAlani'
import { BilgiPencereleri, secenekDuzenlemeAdi, type AcikPencere } from './BilgiPencereleri'
import { bilgiSutunlari, satirAdi } from './bilgiSutunlari'
import { alanYeri, ortala, YER_OZELLIGI } from './gosterilecekYer'
import { BOS_SECENEKLER } from './projeFiltresi'
import { KAYNAK_SEKMELERI, KaynakTablosu } from './KaynakTablosu'
import { KartTablosu, useYeniSatir, type KartIslemiYap, type YeniSatir } from './KartTablosu'

// F2-34: Proje kartının Bilgiler sekmesi (A4): solda bölüm listesi, sağda bölüm kartları. Listeden seçilen bölüm ekranın
// ortasına kaydırılır (en alttakiler sayfa sonuna kadar; ekrandan uzun bölüm baştan) ve listede vurgulanır. F2-36: tablolar
// (KartTablosu) ve açıklama kutuları (AciklamaKutusu) düzenlenir.
// F2-35: "+ Bölüm ekle" ve bölüm başlığındaki "⋯". F2-35a: bölümün "+" düğmesi ve alan adının "⋯" menüsü. Pencereler
// BilgiPencereleri.tsx'tedir. Tablolu bölümde "+" sona boş satır açar.
// F2-41b: bölümler soldaki listeden, alanlar adlarının solundaki tutamaçtan sürüklenerek de taşınır.
type Bolum = KartBilgiBolumu
const KUTU = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14 } as const
const KALIN = { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.menuSecili } as const
const NOT = { margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil } as const

// Tabloların altındaki notlar (A4). Bölüm → not.
const BOLUM_NOTLARI: Readonly<Record<string, string>> = {
  dmf_cep: "Üreticinin DMF / CEP durumu Etkin Madde sekmesinde, o üreticinin menşei kartında da görünür.",
  grls: 'Henüz çalışılmayan alternatif üreticiler burada tutulur.',
  durum: 'Önceki açıklamalar tarihleriyle saklanır; raporda güncel açıklamalar yer alır.'
}

interface BolumTablosuOzellikleri {
  bolum: string
  t: Bolum['tablolar'][number]
  adli: boolean
  yeni: YeniSatir
  yap: KartIslemiYap
  duzenlemeAcik: boolean
}

// adli: tablonun adı üstünde yazar ve tablo çerçeve içindedir (A4: Formülasyon ve Üretim › Birim formül). Bölümde alan ya
// da başka tablo yoksa tabloyu bölümün adı anlatır, ayrıca ad yazılmaz.
function BolumTablosu({ bolum, t, adli, yeni, yap, duzenlemeAcik }: BolumTablosuOzellikleri) {
  const tablo = (
    <KartTablosu<KartTabloSatiri>
      ad={t.ad}
      yer={{ tur: 'bilgi', bolum, tablo: t.kimlik }}
      enAzGenislik={adli ? 520 : 640}
      sutunlar={bilgiSutunlari(t)}
      satirlar={t.satirlar}
      bosSatir={(kimlik) => ({ kimlik })}
      yeni={yeni}
      yap={yap}
      duzenlemeAcik={duzenlemeAcik}
      silMetni={(s) => (
        <>
          "{satirAdi(t, s)}" silinecek. Silinen bilgi geçmişte durur.
          {s.bagli ? ` Bu üreticiye bağlı ${s.bagli} menşei kartı var.` : ''}
        </>
      )}
      bosYazi="Henüz satır yok."
    />
  )
  if (!adli) return tablo
  return (
    <div style={{ padding: '0 20px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>{t.ad}</h3>
      <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>{tablo}</div>
      {duzenlemeAcik && <EkleDugmesi ad="Satır ekle" onTikla={yeni.ac} />}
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
  yap: KartIslemiYap
  setPencere: (p: AcikPencere) => void
  duzenlemeAcik: boolean
  onSekme: (sekme: string) => void
}

function BolumKarti({ b, ilk, son, secenekler, kutu, yap, setPencere, duzenlemeAcik, onSekme }: BolumKartiOzellikleri) {
  const yeni = useYeniSatir()
  const tablolu = b.tablolar.length > 0 && b.alanlar.length === 0
  const kaynakli = b.kimlik in KAYNAK_SEKMELERI // başka sekmede girilir: burada eklenmez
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
      {...{ [YER_OZELLIGI]: b.kimlik }}
      aria-labelledby={`bolum-${b.kimlik}`}
      style={KUTU}
    >
      <BolumBasligi
        ad={b.ad}
        kimlik={`bolum-${b.kimlik}`}
        eklenen={tablolu ? 'satır' : 'alan'}
        onEkle={duzenlemeAcik && !kaynakli ? () => (tablolu ? yeni.ac() : setPencere({ tur: 'alanEkle', bolum: b.kimlik })) : undefined}
        onIslem={duzenlemeAcik ? bolumIslemi : undefined}
        kapaliIslemler={kapaliIslemler(ilk, son, b.korunan ? ['sil'] : [])}
      />
      {b.alanlar.length === 0 && b.tablolar.length === 0 && <p style={{ ...NOT, padding: '18px 20px' }}>Henüz alan yok.</p>}
      {b.alanlar.length > 0 && (
        <TasinabilirListe
          ogeler={b.alanlar}
          kimlik={(a) => a.kimlik}
          onTasi={duzenlemeAcik ? (alan, yeniSira) => void yap({ tur: 'alanTasi', bolum: b.kimlik, alan, yon: yeniSira }) : undefined}
          stil={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${b.alanlar.some((a) => a.tur === 'aciklama') ? 300 : 200}px, 1fr))`, gap: '18px 24px', padding: '18px 20px' }}
        >
          {(a, tutamac) => {
            const i = b.alanlar.indexOf(a)
            const menu = {
              tutamac,
              onIslem: duzenlemeAcik ? (islem: Islem) => alanIslemi(a.kimlik, islem) : undefined,
              kapaliIslemler: kapaliIslemler(i === 0, i === b.alanlar.length - 1, a.korunan ? ['yenidenAdlandir', 'sil'] : [])
            }
            const yer = { [YER_OZELLIGI]: alanYeri(b.kimlik, a.kimlik) }
            if (a.tur === 'aciklama') {
              return (
                <div {...yer}>
                  <AciklamaKutusu ad={a.ad} deger={a.deger} gecmis={a.gecmis} {...menu} onDegis={duzenlemeAcik ? (m) => void yap({ tur: 'aciklama', alan: a.kimlik, metin: m }) : undefined} />
                </div>
              )
            }
            const secenekIslemi = secenekDuzenlemeAdi(a)
            return (
              <div {...yer}>
                <BilgiAlani
                  {...menu}
                  ekIslem={secenekIslemi === undefined ? undefined : { ad: secenekIslemi, onSec: () => setPencere({ tur: 'alanSecenekleri', bolum: b.kimlik, alan: a.kimlik }) }}
                  a={a}
                  secenekler={secenekler}
                  onDegis={duzenlemeAcik ? (deger) => void yap({ tur: 'deger', bolum: b.kimlik, alan: a.kimlik, deger }) : undefined}
                />
              </div>
            )
          }}
        </TasinabilirListe>
      )}
      {b.tablolar.map((t) =>
        kaynakli ? (
          <KaynakTablosu key={t.kimlik} bolum={b.kimlik} t={t} yap={yap} duzenlemeAcik={duzenlemeAcik} onSekme={onSekme} />
        ) : (
          <BolumTablosu key={t.kimlik} bolum={b.kimlik} t={t} adli={b.alanlar.length > 0 || b.tablolar.length > 1} yeni={yeni} yap={yap} duzenlemeAcik={duzenlemeAcik} />
        )
      )}
      {b.kimlik in BOLUM_NOTLARI && <p style={{ ...NOT, fontSize: YAZI_BOYUTU.etiket, padding: '10px 20px 14px' }}>{BOLUM_NOTLARI[b.kimlik]}</p>}
    </section>
  )
}

// gosterilecekBolum: geri almanın değiştirdiği bölüm (F2-41c); listede vurgulanır.
// onSekme: kartın başka bir sekmesini açar (F2-65).
export function BilgilerSekmesi({ bolumler, gosterilecekBolum, degistir, onSekme }: { bolumler: readonly Bolum[]; gosterilecekBolum?: string; degistir?: (islem: KartIslemi) => Promise<string | undefined>; onSekme: (sekme: string) => void }) {
  const [secili, setSecili] = useState<string | null>(null)
  useEffect(() => {
    if (gosterilecekBolum !== undefined) setSecili(gosterilecekBolum)
  }, [gosterilecekBolum])
  const [secenekler, setSecenekler] = useState<FiltreSecenekleri>(BOS_SECENEKLER)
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
  const yap: KartIslemiYap = async (islem) => {
    const eklenen = await degistir?.(islem)
    if (islem.tur === 'bolumEkle') bolumuGoster(eklenen)
    else if (islem.tur === 'bolumTasi') bolumuGoster(islem.bolum)
    return eklenen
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
            <TasinabilirListe
              ogeler={bolumler}
              kimlik={(b) => b.kimlik}
              onTasi={degistir && ((bolum, yeniSira) => void yap({ tur: 'bolumTasi', bolum, yon: yeniSira }))}
              stil={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              {(b, tutamac) => (
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  {tutamac}
                  <button
                    type="button"
                    aria-current={b.kimlik === vurgulanan}
                    onClick={() => {
                      setSecili(b.kimlik)
                      ortala(kartlar.current.get(b.kimlik)!)
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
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
                </div>
              )}
            </TasinabilirListe>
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
              onSekme={onSekme}
            />
          ))}
        </div>
      </div>
      {pencere !== null && <BilgiPencereleri key={JSON.stringify(pencere)} pencere={pencere} bolumler={bolumler} kapali={degistir === undefined} onYap={yap} onKapat={() => setPencere(null)} />}
    </div>
  )
}
