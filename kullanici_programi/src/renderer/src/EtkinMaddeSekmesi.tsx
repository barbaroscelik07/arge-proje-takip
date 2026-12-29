import { useContext, useEffect, useState } from 'react'
import { Alan, BelgeEtiketleri, BosHal, Dugme, EtkinMaddeKarti, IslemMenusu, MenseiKarti, MetinEkleme, OnayPenceresi, RENKLER, SekmeSatiri, UyariSeridi, YAZI_BOYUTU, YAZI_KALINLIGI } from '@arge/arayuz'
import type { KartEtkinMadde, KartGorunumu, KartMensei } from '../../kopru'
import { AdPenceresi } from './AdPenceresi'
import { BelgePenceresi, MenseiEklePenceresi } from './EtkinMaddePencereleri'
import { GosterilecekSatir, YER_OZELLIGI } from './gosterilecekYer'
import { KartTablosu, useYeniSatir, type KartIslemiYap } from './KartTablosu'
import { metin } from './projelerListesi'
import { useBosMetinler } from './useBosMetinler'
import { miktarYaz, siparisSutunu } from './siparisSutunlari'

// F2-37: Etkin Madde sekmesi (A4): etkin madde kartı → menşei kartları → sipariş ve lot satırları. DMF / CEP etiketleri
// Bilgiler › DMF / CEP tablosundaki bağlı satırdan gelir; o bilgi yalnızca buradan, etikete basılarak girilir (F2-59, F2-66).
type Veri = KartGorunumu['etkinMadde']
type LotSatiri = KartMensei['satirlar'][number]
type KartMenuIslemi = 'yukariTasi' | 'asagiTasi' | 'sil'
type AcikPencere = { tur: 'emEkle' } | { tur: 'menseiEkle' | 'emSil'; em: string } | { tur: 'menseiSil' | 'belge'; em: string; mensei: string }

const KART_ISLEMLERI: readonly KartMenuIslemi[] = ['yukariTasi', 'asagiTasi', 'sil']
const tasinamaz = (i: number, sayi: number): KartMenuIslemi[] => [...(i === 0 ? (['yukariTasi'] as const) : []), ...(i === sayi - 1 ? (['asagiTasi'] as const) : [])]
const YON = { yukariTasi: 'yukari', asagiTasi: 'asagi' } as const
const BOS_LOT: Omit<LotSatiri, 'kimlik'> = {
  lot: null,
  durum: { metin: 'Sipariş edilecek', elle: false },
  miktar: { siparis: null, gelen: null },
  siparis_tarihi: null,
  tahmini_gelis: null,
  gelis_tarihi: null,
  skt: null,
  d10: null,
  d50: null,
  d90: null,
  kalite_degerlendirmesi: null
}

// Silme onayının yazısı. Lot: malzemesi gelmiş satır; ötekiler sipariştir.
function silmeYazisi(mensei: number, lot: number, satir: number): string {
  const sayilar = [mensei > 0 && `${mensei} menşei`, lot > 0 && `${lot} lot`, satir > lot && `${satir - lot} sipariş`].filter((m) => m !== false)
  return sayilar.length === 0 ? 'İçinde lot ya da sipariş yok.' : `İçindeki ${sayilar.join(', ')} de silinecek. Silinen bilgi geçmişte durur.`
}

interface MenseiOzellikleri {
  em: string
  m: KartMensei
  veri: Veri
  kapaliIslemler: KartMenuIslemi[]
  yap: KartIslemiYap
  duzenlemeAcik: boolean
  setPencere: (p: AcikPencere) => void
  kapaliGelir: boolean
}

function Mensei({ em, m, veri, kapaliIslemler, yap, duzenlemeAcik, setPencere, kapaliGelir }: MenseiOzellikleri) {
  const yeni = useYeniSatir()
  const [genis, setGenis] = useState(!kapaliGelir)
  const gosterilecek = useContext(GosterilecekSatir)
  useEffect(() => {
    if (m.satirlar.some((s) => s.kimlik === gosterilecek)) setGenis(true) // F2-41c: satır kapalı kartta kalmasın
  }, [gosterilecek])
  const yer = { etkinMadde: em, mensei: m.kimlik }
  const alanYaz = (alan: 'uretici' | 'ulke') => (duzenlemeAcik ? (deger: string) => void yap({ tur: 'menseiAlani', ...yer, alan, deger: deger || null }) : undefined)
  const islem = (i: KartMenuIslemi): void => (i === 'sil' ? setPencere({ tur: 'menseiSil', em, mensei: m.kimlik }) : void yap({ tur: 'menseiTasi', ...yer, yon: YON[i] }))
  return (
    <MenseiKarti
      uretici={m.uretici}
      ulke={m.ulke ?? ''}
      onUretici={alanYaz('uretici')} // bağlıyken ad DMF / CEP tablosunda değişir
      onUlke={alanYaz('ulke')}
      etiketler={<BelgeEtiketleri belgeler={m.belgeler} onTikla={duzenlemeAcik ? () => setPencere({ tur: 'belge', em, mensei: m.kimlik }) : undefined} />}
      toplamGelen={m.toplamGelen.map(miktarYaz).join(' + ')}
      acik={genis}
      onAcKapat={() => {
        setGenis(!genis)
        yeni.kapat()
      }}
      eylemler={
        duzenlemeAcik && (
          <>
            <Dugme
              onTikla={() => {
                setGenis(true)
                yeni.ac()
              }}
            >
              + Sipariş / lot ekle
            </Dugme>
            <IslemMenusu ad={`${m.uretici}: menşei işlemleri`} islemler={KART_ISLEMLERI} kapali={kapaliIslemler} onSec={islem} />
          </>
        )
      }
    >
      <KartTablosu<LotSatiri>
        ad={`${m.uretici}: siparişler ve lotlar`}
        yer={{ tur: 'lot', ...yer }}
        enAzGenislik={1240}
        sutunlar={veri.sutunlar.map((s, i) => siparisSutunu<LotSatiri>(s, i === 0, veri))}
        satirlar={m.satirlar}
        bosSatir={(kimlik) => ({ ...BOS_LOT, kimlik })}
        yeni={yeni}
        yap={yap}
        duzenlemeAcik={duzenlemeAcik}
        silMetni={(s) => `${s.lot === null ? 'Bu sipariş' : `"${s.lot}" lotu`} silinecek. Silinen bilgi geçmişte durur.`}
        bosYazi="Henüz sipariş ya da lot yok."
      />
    </MenseiKarti>
  )
}

interface EtkinMaddeOzellikleri {
  em: KartEtkinMadde
  veri: Veri
  kapaliIslemler: KartMenuIslemi[]
  yap: KartIslemiYap
  duzenlemeAcik: boolean
  setPencere: (p: AcikPencere) => void
  kapaliGelenler: ReadonlySet<string>
}

function EtkinMadde({ em, veri, kapaliIslemler, yap, duzenlemeAcik, setPencere, kapaliGelenler }: EtkinMaddeOzellikleri) {
  const { dolular, boslar, yazma } = useBosMetinler(em.metinler, (m) => m.deger !== '') // F4-30
  const metinYaz = (alan: string, yazi: string): Promise<unknown> => yap({ tur: 'etkinMaddeAlani', etkinMadde: em.kimlik, alan, deger: yazi || null })
  const islem = (i: KartMenuIslemi): void => (i === 'sil' ? setPencere({ tur: 'emSil', em: em.kimlik }) : void yap({ tur: 'etkinMaddeTasi', etkinMadde: em.kimlik, yon: YON[i] }))
  return (
    <>
      <EtkinMaddeKarti
        ad={em.ad}
        eylemler={
          duzenlemeAcik && (
            <>
              <Dugme onTikla={() => setPencere({ tur: 'menseiEkle', em: em.kimlik })}>+ Menşei ekle</Dugme>
              <IslemMenusu ad={`${em.ad}: etkin madde işlemleri`} islemler={KART_ISLEMLERI} kapali={kapaliIslemler} onSec={islem} />
            </>
          )
        }
      >
        {em.alanlar.map((a) => {
          const onDegis = duzenlemeAcik ? (deger: string) => void yap({ tur: 'etkinMaddeAlani', etkinMadde: em.kimlik, alan: a.kimlik, deger: deger || null }) : undefined
          const ortak = { ad: a.ad, zorunlu: a.kimlik === 'api_adi', ozel: !a.sablondan }
          if (a.tur === 'hedef_psd') {
            const d = (a.deger ?? {}) as Partial<Record<'d10' | 'd50' | 'd90', string | null>>
            return (
              <Alan
                key={a.kimlik}
                {...ortak}
                tur="cokluMetin"
                parcalar={['D10', 'D50', 'D90']}
                deger={[d.d10 ?? '', d.d50 ?? '', d.d90 ?? '']}
                onDegis={duzenlemeAcik ? ([d10, d50, d90]) => void yap({ tur: 'etkinMaddeAlani', etkinMadde: em.kimlik, alan: a.kimlik, deger: { d10, d50, d90 } }) : undefined}
              />
            )
          }
          return a.secenekler === undefined ? (
            <Alan key={a.kimlik} {...ortak} tur="kisaMetin" deger={metin(a.deger)} onDegis={onDegis} />
          ) : (
            <Alan key={a.kimlik} {...ortak} tur="liste" serbest secenekler={a.secenekler} deger={metin(a.deger)} onDegis={onDegis} />
          )
        })}
        {(dolular.length > 0 || (duzenlemeAcik && boslar.length > 0)) && (
          <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {dolular.map((m) => (
              <div key={m.kimlik} {...yazma([m])}>
                <Alan ad={m.ad} tur="uzunMetin" deger={m.deger} onDegis={duzenlemeAcik ? (yazi: string) => void metinYaz(m.kimlik, yazi) : undefined} />
              </div>
            ))}
            {duzenlemeAcik && boslar.length > 0 && (
              <div {...yazma(boslar)}>
                <MetinEkleme alanlar={boslar.map(({ kimlik, ad }) => ({ kimlik, ad }))} onEkle={metinYaz} />
              </div>
            )}
          </div>
        )}
      </EtkinMaddeKarti>
      {em.menseiler.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span style={{ fontSize: YAZI_BOYUTU.yardimci, fontWeight: YAZI_KALINLIGI.orta, color: RENKLER.yaziIkincil }}>Menşeiler ve lotlar</span>
          {em.menseiler.map((m, i) => (
            <div key={m.kimlik} {...{ [YER_OZELLIGI]: m.kimlik }}>
              <Mensei em={em.kimlik} m={m} veri={veri} kapaliIslemler={tasinamaz(i, em.menseiler.length)} yap={yap} duzenlemeAcik={duzenlemeAcik} setPencere={setPencere} kapaliGelir={kapaliGelenler.has(m.kimlik)} />
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export function EtkinMaddeSekmesi({ veri, degistir }: { veri: Veri; degistir?: KartIslemiYap }) {
  const [pencere, setPencere] = useState<AcikPencere | null>(null)
  // F2-66: Lotu ve siparişi olmayan menşei kartları sekme açılınca kapalı gelir; sonradan eklenen kart açıktır.
  const [kapaliGelenler] = useState(() => new Set(veri.etkinMaddeler.flatMap((x) => x.menseiler).filter((x) => x.satirlar.length === 0).map((x) => x.kimlik)))
  const acik = degistir !== undefined
  const yap: KartIslemiYap = async (islem) => degistir?.(islem)
  const kapat = (): void => setPencere(null)
  const yapVeKapat: KartIslemiYap = (islem) => {
    kapat()
    return yap(islem)
  }
  const { etkinMadde, mensei, lot, bekleyen } = veri.ozet
  // Pencere açıkken kart başka bilgisayarda silindiyse pencere görünmez.
  const em = pencere !== null && 'em' in pencere ? veri.etkinMaddeler.find((x) => x.kimlik === pencere.em) : undefined
  const m = pencere !== null && 'mensei' in pencere ? em?.menseiler.find((x) => x.kimlik === pencere.mensei) : undefined
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SekmeSatiri aciklama={`${etkinMadde} etkin madde · ${mensei} menşei · ${lot} lot, ${bekleyen} bekleyen sipariş · PSD değerleri µm`}>
        {acik && (
          <Dugme tur="ana" onTikla={() => setPencere({ tur: 'emEkle' })}>
            + Etkin madde ekle
          </Dugme>
        )}
      </SekmeSatiri>
      {veri.etkinMaddeler.length === 0 && <BosHal baslik="Henüz etkin madde yok." />}
      {veri.etkinMaddeler.map((x, i) => (
        <div key={x.kimlik} {...{ [YER_OZELLIGI]: x.kimlik }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <EtkinMadde em={x} veri={veri} kapaliIslemler={tasinamaz(i, veri.etkinMaddeler.length)} yap={yap} duzenlemeAcik={acik} setPencere={setPencere} kapaliGelenler={kapaliGelenler} />
        </div>
      ))}
      <UyariSeridi tur="bilgi">
        Etkin madde siparişleri ve lotları yalnızca bu sekmede girilir; sipariş verilince satır açılır, malzeme gelince aynı satıra lot, geliş tarihi ve PSD yazılır. Tarihlerin ve durumun kuralları Tedarik sekmesindekiyle aynıdır. DMF / CEP bilgisi de yalnızca burada, menşei kartındaki etikete basılarak girilir; Bilgiler › DMF / CEP bölümünde de görünür.
      </UyariSeridi>
      {pencere?.tur === 'emEkle' && <AdPenceresi baslik="Etkin madde ekle" etiket="API adı" onayAdi="Ekle" kapali={!acik} onOnay={(ad) => void yapVeKapat({ tur: 'etkinMaddeEkle', ad })} onVazgec={kapat} />}
      {pencere?.tur === 'menseiEkle' && em !== undefined && (
        <MenseiEklePenceresi ureticiler={veri.ureticiler} kapali={!acik} onOnay={(uretici, ulke) => void yapVeKapat({ tur: 'menseiEkle', etkinMadde: em.kimlik, uretici, ulke })} onVazgec={kapat} />
      )}
      {pencere?.tur === 'emSil' && em !== undefined && (
        <OnayPenceresi baslik={`"${em.ad}" silinsin mi?`} onayAdi="Sil" onayKapali={!acik} onOnay={() => void yapVeKapat({ tur: 'etkinMaddeSil', etkinMadde: em.kimlik })} onVazgec={kapat}>
          {silmeYazisi(em.menseiler.length, em.lotSayisi, em.menseiler.reduce((t, x) => t + x.satirlar.length, 0))}
        </OnayPenceresi>
      )}
      {pencere?.tur === 'menseiSil' && em !== undefined && m !== undefined && (
        <OnayPenceresi baslik={`"${m.uretici}" menşei kartı silinsin mi?`} onayAdi="Sil" onayKapali={!acik} onOnay={() => void yapVeKapat({ tur: 'menseiSil', etkinMadde: em.kimlik, mensei: m.kimlik })} onVazgec={kapat}>
          {silmeYazisi(0, m.lotSayisi, m.satirlar.length)}
        </OnayPenceresi>
      )}
      {pencere?.tur === 'belge' && em !== undefined && m !== undefined && (
        <BelgePenceresi mensei={m} ureticiler={veri.ureticiler} degerlendirmeler={veri.degerlendirmeler} kapali={!acik} onOnay={(kayit, degisen) => void yapVeKapat({ tur: 'menseiBelgesi', etkinMadde: em.kimlik, mensei: m.kimlik, kayit, degisen })} onVazgec={kapat} />
      )}
    </div>
  )
}
