import { useContext, useEffect, useRef, useState } from 'react'
import { BolumBasligi, Dugme, MetinEkleme, OzelTablo, RENKLER, SatirSutunEkle, TasinabilirListe, YAZI_BOYUTU, YAZI_KALINLIGI, type Islem, type SutunIslemi, type SutunMenusu, UyariSeridi } from '@arge/arayuz'
import type { KartIslemi, KartTabloSatiri, FiltreSecenekleri, KartBilgiBolumu, KartDokumani } from '../../kopru'
import { AciklamaKutusu } from './AciklamaKutusu'
import { BilgiAlani } from './BilgiAlani'
import { BilgiPencereleri, secenekDuzenlemeAdi, type AcikPencere } from './BilgiPencereleri'
import { bilgiYapistir, hucreYazisi, panoYazisi, type BilgiSutunu } from './bilgiPanosu'
import { bilgiSutunlari, satirAdi } from './bilgiSutunlari'
import { DosyaOrtamiBaglami, DosyaPenceresi, useDosyaOrtami } from './dosyaBagi'
import { alanYeri, ortala, YER_OZELLIGI } from './gosterilecekYer'
import { BOS_SECENEKLER } from './projeFiltresi'
import { KAYNAK_SEKMELERI, KaynakTablosu } from './KaynakTablosu'
import { KartTablosu, useYeniSatir, type KartIslemiYap } from './KartTablosu'
import { panoOku, panoYaz } from './tabloPanosu'
import { useBosMetinler } from './useBosMetinler'
import { YazilmayanHucreler, type YazilmayanHucre } from './YazilmayanHucreler'

// F2-34: Proje kartının Bilgiler sekmesi (A4): solda bölüm listesi, sağda bölüm kartları. Listeden seçilen bölüm ekranın
// ortasına kaydırılır (en alttakiler sayfa sonuna kadar; ekrandan uzun bölüm baştan) ve listede vurgulanır. F2-36: tablolar
// (KartTablosu) ve açıklama kutuları (AciklamaKutusu) düzenlenir.
// F2-35: "+ Bölüm ekle" ve bölüm başlığındaki "⋯". F2-35a: bölümün "+" düğmesi ve alan adının "⋯" menüsü. Pencereler
// BilgiPencereleri.tsx'tedir.
// F3-30: "+" menüsünde "Alan ekle" ve "Tablo ekle" vardır; satır ve sütun tablonun altındaki düğmelerle eklenir. Kullanıcının tablosu ve
// sütunu kendi "⋯" menüsünden düzenlenir (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı").
// F2-41b: bölümler soldaki listeden, alanlar adlarının solundaki tutamaçtan sürüklenerek de taşınır.
type Bolum = KartBilgiBolumu
const KUTU = { background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14 } as const
const KALIN = { fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.menuSecili } as const
const NOT = { margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil } as const

// Tabloların altındaki notlar (A4). Bölüm → not.
const BOLUM_NOTLARI: Readonly<Record<string, string>> = {
  grls: 'Henüz çalışılmayan alternatif üreticiler burada tutulur.',
  durum: 'Önceki açıklamalar tarihleriyle saklanır; raporda güncel açıklamalar yer alır.'
}

interface BolumTablosuOzellikleri {
  b: Bolum
  t: Bolum['tablolar'][number]
  adli: boolean
  yap: KartIslemiYap
  setPencere: (p: AcikPencere) => void
  duzenlemeAcik: boolean
}

// adli: hazır tablonun adı üstünde yazar ve tablo çerçeve içindedir (A4: Formülasyon ve Üretim › Birim formül). Bölümde alan ya
// da başka tablo yoksa tabloyu bölümün adı anlatır, ayrıca ad yazılmaz.
function BolumTablosu({ b, t, adli, yap, setPencere, duzenlemeAcik }: BolumTablosuOzellikleri) {
  const yeni = useYeniSatir()
  const { dokumanlar } = useContext(DosyaOrtamiBaglami)
  const [yazilmayan, setYazilmayan] = useState<YazilmayanHucre[]>([])
  const [dosyaHucresi, setDosyaHucresi] = useState<{ satir: string; sutun: string } | null>(null) // F3-31: penceresi açık hücre
  const yer = { bolum: b.kimlik, tablo: t.kimlik }
  const eklenenler = t.sutunlar.filter((s) => !s.sablondan)
  const sutunMenusu = (s: BilgiSutunu): SutunMenusu | undefined => {
    if (s.sablondan || !duzenlemeAcik) return undefined
    const secenekIslemi = secenekDuzenlemeAdi(s)
    return {
      onSec: (islem: SutunIslemi) => {
        if (islem === 'solaTasi' || islem === 'sagaTasi') void yap({ tur: 'sutunTasi', ...yer, sutun: s.kimlik, yon: islem === 'solaTasi' ? 'yukari' : 'asagi' })
        else setPencere({ tur: islem === 'sil' ? 'sutunSil' : 'sutunAdi', ...yer, sutun: s.kimlik })
      },
      kapali: [...(s === eklenenler[0] ? ['solaTasi' as const] : []), ...(s === eklenenler.at(-1) ? ['sagaTasi' as const] : []), ...(t.sutunlar.length === 1 ? ['sil' as const] : [])],
      ekIslem: secenekIslemi === undefined ? undefined : { ad: secenekIslemi, onSec: () => setPencere({ tur: 'sutunSecenekleri', ...yer, sutun: s.kimlik }) }
    }
  }
  const tablo = (
    <KartTablosu<KartTabloSatiri>
      ad={t.ad}
      yer={{ tur: 'bilgi', ...yer }}
      enAzGenislik={Math.max(adli || !t.sablondan ? 520 : 640, t.sutunlar.length * 110)}
      sutunlar={(degis) => bilgiSutunlari(t, { degis, menu: sutunMenusu, dosyaSec: degis && ((satir, sutun) => setDosyaHucresi({ satir, sutun })) })}
      satirlar={t.satirlar}
      bosSatir={(kimlik) => ({ kimlik })}
      yeni={yeni}
      yap={yap}
      duzenlemeAcik={duzenlemeAcik}
      pencereAcik={dosyaHucresi !== null}
      silMetni={(s) => `"${satirAdi(t, s, dokumanlar)}" silinecek. Silinen bilgi geçmişte durur.`}
      bosYazi="Henüz satır yok."
      pano={{
        kopyala: (secim, satirlar) => panoYaz(secim.satirlar.map((r) => secim.sutunlar.map((c) => panoYazisi(t.sutunlar[c], satirlar[r][t.sutunlar[c].kimlik], dokumanlar)))),
        yapistir: (metin, secim, satirlar) => {
          const plan = bilgiYapistir(panoOku(metin), secim, t, satirlar, dokumanlar)
          setYazilmayan(plan.yazilmayan)
          return plan.hucreler
        }
      }}
    >
      {(degis, satirlar) => {
        const satir = satirlar.find((s) => s.kimlik === dosyaHucresi?.satir)
        const s = t.sutunlar.find((x) => x.kimlik === dosyaHucresi?.sutun)
        if (satir === undefined || s === undefined) return null // pencere açıkken başka bilgisayarda silindi
        const ilk = t.sutunlar[0]
        const ilkYazi = ilk === s ? '' : hucreYazisi(ilk, satir[ilk.kimlik], dokumanlar)
        return (
          <DosyaPenceresi
            key={`${satir.kimlik}|${s.kimlik}`}
            baslik={[s.ad, ilkYazi].filter((m) => m !== '').join(' · ')}
            deger={satir[s.kimlik]}
            kapali={degis === undefined}
            onBagla={(deger) => degis?.(satir.kimlik, s.kimlik, deger)}
            onEkle={(islem) => degis?.(satir.kimlik, s.kimlik, null, islem)}
            onKapat={() => setDosyaHucresi(null)}
          />
        )
      }}
    </KartTablosu>
  )
  const uyari = yazilmayan.length > 0 && <YazilmayanHucreler liste={yazilmayan} onKapat={() => setYazilmayan([])} />
  const ekleme = duzenlemeAcik && <SatirSutunEkle onSatir={yeni.ac} onSutun={() => setPencere({ tur: 'sutunEkle', ...yer })} sutunSayisi={t.sutunlar.length} />
  if (!t.sablondan) {
    const kendi = b.tablolar.filter((x) => !x.sablondan)
    return (
      <div {...{ [YER_OZELLIGI]: alanYeri(b.kimlik, t.kimlik) }}>
        {uyari && <div style={{ padding: '16px 20px 0' }}>{uyari}</div>}
        <OzelTablo
          ad={t.ad}
          onIslem={
            duzenlemeAcik
              ? (islem) => {
                  if (islem === 'yukariTasi' || islem === 'asagiTasi') void yap({ tur: 'tabloTasi', ...yer, yon: YON[islem] })
                  else setPencere({ tur: islem === 'sil' ? 'tabloSil' : 'tabloAdi', ...yer })
                }
              : undefined
          }
          kapaliIslemler={kapaliIslemler(t === kendi[0], t === kendi.at(-1), [])}
          alt={ekleme}
        >
          {tablo}
        </OzelTablo>
      </div>
    )
  }
  if (!adli) {
    return (
      <div {...{ [YER_OZELLIGI]: alanYeri(b.kimlik, t.kimlik) }}>
        {uyari && <div style={{ padding: '16px 20px' }}>{uyari}</div>}
        {tablo}
        {ekleme && <div style={{ padding: '12px 20px 16px' }}>{ekleme}</div>}
      </div>
    )
  }
  return (
    <div {...{ [YER_OZELLIGI]: alanYeri(b.kimlik, t.kimlik) }} style={{ padding: '0 20px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <h3 style={{ margin: 0, fontSize: YAZI_BOYUTU.kucuk, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>{t.ad}</h3>
      {uyari}
      <div style={{ border: `1px solid ${RENKLER.cizgi}`, borderRadius: 10, overflow: 'clip' }}>{tablo}</div>
      {ekleme}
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
  const kaynakli = b.kimlik in KAYNAK_SEKMELERI // başka sekmede girilir: burada eklenmez
  const bolumIslemi = (islem: Islem): void => {
    if (islem === 'yukariTasi' || islem === 'asagiTasi') void yap({ tur: 'bolumTasi', bolum: b.kimlik, yon: YON[islem] })
    else setPencere({ tur: islem === 'sil' ? 'bolumSil' : 'bolumAdi', bolum: b.kimlik })
  }
  const alanIslemi = (alan: string, islem: Islem): void => {
    if (islem === 'yukariTasi' || islem === 'asagiTasi') void yap({ tur: 'alanTasi', bolum: b.kimlik, alan, yon: yeri(alanlar.findIndex((a) => a.kimlik === alan) + (islem === 'yukariTasi' ? -1 : 1)) })
    else setPencere({ tur: islem === 'sil' ? 'alanSil' : 'alanAdi', bolum: b.kimlik, alan })
  }
  // F4-29: Boş açıklama kutuları listede yer kaplamaz, altında düğmedir. Taşıma, ekranda görünen alanlara göredir.
  const bosAdlar = new Map((b.bosKutular ?? []).map((k) => [k.kimlik, k.ad]))
  const bosMu = (a: { kimlik: string }): boolean => bosAdlar.has(a.kimlik)
  const { dolular, boslar, yazma } = useBosMetinler<{ kimlik: string; ad: string }>([...b.alanlar, ...(b.bosKutular ?? []).filter((k) => !b.alanlar.some((a) => a.kimlik === k.kimlik))], (a) => !bosMu(a))
  const alanlar = b.alanlar.filter((a) => dolular.some((d) => d.kimlik === a.kimlik))
  const yeri = (i: number): number => b.alanlar.indexOf(alanlar[i])
  return (
    <section
      ref={kutu}
      {...{ [YER_OZELLIGI]: b.kimlik }}
      aria-labelledby={`bolum-${b.kimlik}`}
      style={KUTU}
      {...(b.bosKutular === undefined ? {} : yazma)}
    >
      <BolumBasligi
        ad={b.ad}
        kimlik={`bolum-${b.kimlik}`}
        onEkleSec={duzenlemeAcik && !kaynakli ? (ne) => setPencere({ tur: ne, bolum: b.kimlik }) : undefined}
        onIslem={duzenlemeAcik ? bolumIslemi : undefined}
        kapaliIslemler={kapaliIslemler(ilk, son, b.korunan ? ['sil'] : [])}
      />
      {b.alanlar.length === 0 && b.tablolar.length === 0 && <p style={{ ...NOT, padding: '18px 20px' }}>Henüz alan yok.</p>}
      {alanlar.length > 0 && (
        <TasinabilirListe
          ogeler={alanlar}
          kimlik={(a) => a.kimlik}
          onTasi={duzenlemeAcik ? (alan, yeniSira) => void yap({ tur: 'alanTasi', bolum: b.kimlik, alan, yon: yeri(yeniSira) }) : undefined}
          stil={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${b.alanlar.some((a) => a.tur === 'aciklama') ? 300 : 200}px, 1fr))`, gap: '18px 24px', padding: '18px 20px' }}
        >
          {(a, tutamac) => {
            const i = alanlar.indexOf(a)
            const menu = {
              tutamac,
              onIslem: duzenlemeAcik ? (islem: Islem) => alanIslemi(a.kimlik, islem) : undefined,
              kapaliIslemler: kapaliIslemler(i === 0, i === alanlar.length - 1, a.korunan ? ['yenidenAdlandir', 'sil'] : [])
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
                  onDosyaSec={duzenlemeAcik ? () => setPencere({ tur: 'alanDosyasi', bolum: b.kimlik, alan: a.kimlik }) : undefined}
                  secenekler={secenekler}
                  onDegis={duzenlemeAcik ? (deger) => void yap({ tur: 'deger', bolum: b.kimlik, alan: a.kimlik, deger }) : undefined}
                />
              </div>
            )
          }}
        </TasinabilirListe>
      )}
      {duzenlemeAcik && boslar.length > 0 && (
        <div style={{ padding: alanlar.length > 0 ? '0 20px 18px' : '18px 20px' }}>
          <MetinEkleme cerceveli alanlar={boslar.map(({ kimlik, ad }) => ({ kimlik, ad }))} onEkle={(alan, yazi) => yap({ tur: 'aciklama', alan, metin: yazi })} />
        </div>
      )}
      {!duzenlemeAcik && b.bosKutular !== undefined && alanlar.length === 0 && <p style={{ ...NOT, padding: '18px 20px' }}>Henüz açıklama yok.</p>}
      {b.tablolar.map((t) =>
        kaynakli && t.sablondan ? (
          <KaynakTablosu key={t.kimlik} bolum={b.kimlik} t={t} yap={yap} duzenlemeAcik={duzenlemeAcik} onSekme={onSekme} />
        ) : (
          <BolumTablosu key={t.kimlik} b={b} t={t} adli={b.alanlar.length > 0 || b.tablolar.length > 1} yap={yap} setPencere={setPencere} duzenlemeAcik={duzenlemeAcik} />
        )
      )}
      {b.kimlik in BOLUM_NOTLARI && <p style={{ ...NOT, fontSize: YAZI_BOYUTU.etiket, padding: '10px 20px 14px' }}>{BOLUM_NOTLARI[b.kimlik]}</p>}
    </section>
  )
}

// gosterilecekBolum: geri almanın değiştirdiği bölüm (F2-41c); listede vurgulanır.
// onSekme: kartın başka bir sekmesini açar (F2-65).
export interface BilgilerSekmesiOzellikleri {
  proje: string
  dokumanlar: readonly KartDokumani[] // F3-31: dosya / bağlantı alanları için
  bolumler: readonly Bolum[]
  gosterilecekBolum?: string
  degistir?: (islem: KartIslemi) => Promise<string | undefined>
  onSekme: (sekme: string) => void
}

export function BilgilerSekmesi({ proje, dokumanlar, bolumler, gosterilecekBolum, degistir, onSekme }: BilgilerSekmesiOzellikleri) {
  const { ortam, uyari } = useDosyaOrtami(proje, dokumanlar)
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
    <DosyaOrtamiBaglami.Provider value={ortam}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {uyari !== null && <UyariSeridi tur="uyari">{uyari}</UyariSeridi>}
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
    </DosyaOrtamiBaglami.Provider>
  )
}
