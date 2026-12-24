import { useState } from 'react'
import { Dugme, EkleDugmesi, KalemIkonu, KUCUK_DUGME, ListeGirisi, RENKLER, SekmeSatiri, TabloKarti, TerimAciklamalari, YAZI_BOYUTU, type TabloSutunu } from '@arge/arayuz'
import type { KartGorunumu } from '../../kopru'
import { AdPenceresi } from './AdPenceresi'
import { KartTablosu, useYeniSatir, type KartIslemiYap } from './KartTablosu'
import { ADSIZ, adliSecenekler, siparisSutunu } from './siparisSutunlari'
import { UrunPenceresi } from './UrunPenceresi'

// F2-38, F2-56: Tedarik sekmesi (A4): etkin madde dışındaki siparişler; Kategori ilk sütundur. Satır Bilgiler tablolarındaki gibi eklenir (KartTablosu).
type Veri = KartGorunumu['tedarik']
type Satir = Veri['satirlar'][number]

const TERIMLER = [
  { ad: 'Sipariş tarihi', aciklama: 'Siparişin verildiği gün. Girilince durum "Sipariş edildi" olur.' },
  { ad: 'Tahmini geliş', aciklama: 'Tedarikçinin bildirdiği beklenen geliş günü.' },
  { ad: 'Geliş tarihi', aciklama: 'Malzemenin gerçekten geldiği gün. Girilince durum "Temin edildi" olur.' },
  { ad: 'Durum', aciklama: 'Listeden seçilir ya da serbest yazılır. Kendiliğinden değişen durum elle değiştirilebilir.' }
]
const YENI_URUN = '+ Yeni referans ürün'

const BOS_SATIR: Omit<Satir, 'kimlik'> = {
  malzeme: null,
  kategori: null,
  kategoriAdi: null,
  siparis_miktari: null,
  gelen_miktar: null,
  siparis_tarihi: null,
  tahmini_gelis: null,
  gelis_tarihi: null,
  lot: null,
  skt: null,
  durum: { metin: 'Sipariş edilecek', elle: false },
  aciklama: null
}

export function TedarikSekmesi({ veri, degistir }: { veri: Veri; degistir?: KartIslemiYap }) {
  const yeni = useYeniSatir()
  const [pencere, setPencere] = useState<{ tur: 'kategori' } | { tur: 'yeniUrun' | 'urun'; satir: string } | null>(null)
  const acik = degistir !== undefined
  const yap: KartIslemiYap = async (islem) => degistir?.(islem)
  const urunler = adliSecenekler(veri.urunler.map((u) => (u.ad === '' ? { ...u, ad: ADSIZ, ek: u.doz_form } : u)))
  const sutunlar = veri.sutunlar.map((s): TabloSutunu<Satir> => {
    const sutun = siparisSutunu<Satir>(s, s.kimlik === 'malzeme', veri)
    if (s.kimlik !== 'malzeme') return sutun
    // Kategori "Referans ürün" ise malzeme, Referans Ürün bölümünden seçilir; bağlı satırda ad bölümden gelir.
    // Bağsız satırda kutu boş açılır: seçim yapılmazsa yazılı ad durur, aynı adlı ürün de seçilebilir.
    // F2-65: Bağlı satırda adın yanındaki kalem, ürünün bilgilerini açar.
    return {
      ...sutun,
      hucre: (x, secili) =>
        x.kategori !== 'referans_urun' || x.referans_urun == null || !acik ? (
          sutun.hucre(x, secili)
        ) : (
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {sutun.hucre(x, secili)}
            <button type="button" aria-label={`${x.malzeme ?? 'Referans ürün'}: ürün bilgisini düzenle`} title="Ürün bilgisini düzenle" onClick={() => setPencere({ tur: 'urun', satir: x.kimlik })} style={{ ...KUCUK_DUGME, flex: 'none', margin: '-5px 0' }}>
              <KalemIkonu />
            </button>
          </span>
        ),
      duzenle: (x, g) =>
        x.kategori !== 'referans_urun' ? (
          sutun.duzenle!(x, g)
        ) : (
          <ListeGirisi {...g} deger={[...urunler].find(([, k]) => k === x.referans_urun)?.[0] ?? ''} secenekler={[...urunler.keys(), YENI_URUN]} />
        )
    }
  })
  const ozelIslem = (satir: string, sutun: string, deger: unknown): (() => void) | undefined => {
    if (sutun !== 'malzeme' || veri.satirlar.find((s) => s.kimlik === satir)?.kategori !== 'referans_urun') return undefined
    if (deger === YENI_URUN) return () => setPencere({ tur: 'yeniUrun', satir })
    const urun = urunler.get(String(deger))
    return urun === undefined ? undefined : () => void yap({ tur: 'referansBagla', satir, urun })
  }
  const duzenlenen = pencere?.tur === 'urun' ? veri.urunler.find((u) => u.kimlik === veri.satirlar.find((s) => s.kimlik === pencere.satir)?.referans_urun) : undefined
  const { siparis, teminEdildi, bekleyen } = veri.ozet
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <SekmeSatiri aciklama={`${siparis} sipariş · ${teminEdildi} temin edildi · ${bekleyen} bekleniyor · istenen kadar satır açılabilir`}>
        {acik && (
          <>
            <Dugme onTikla={() => setPencere({ tur: 'kategori' })}>+ Kategori ekle</Dugme>
            <Dugme tur="ana" onTikla={yeni.ac}>
              + Sipariş ekle
            </Dugme>
          </>
        )}
      </SekmeSatiri>
      <TerimAciklamalari terimler={TERIMLER} />
      <TabloKarti alt={acik && <EkleDugmesi ad="Satır ekle" onTikla={yeni.ac} />}>
        <KartTablosu<Satir>
          ad="Tedarik"
          yer={{ tur: 'tedarik' }}
          enAzGenislik={1280}
          sutunlar={sutunlar}
          satirlar={veri.satirlar}
          bosSatir={(kimlik) => ({ ...BOS_SATIR, kimlik })}
          yeni={yeni}
          yap={yap}
          duzenlemeAcik={acik}
          ozelIslem={ozelIslem}
          ilkHucredenSonra="malzeme" // yeni satır kategori listesiyle açılır, seçilince malzemeye geçilir (F2-56)
          silMetni={(s) => `"${s.malzeme ?? s.lot ?? 'Bu sipariş'}" silinecek. Silinen bilgi geçmişte durur.`}
          bosYazi="Henüz sipariş yok."
        />
      </TabloKarti>
      <p style={{ margin: 0, fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }}>
        Etkin madde (API) siparişleri burada değil, Etkin Madde sekmesinde girilir. Referans ürünün bilgileri yalnızca burada girilir, Bilgiler › Referans Ürün bölümünde de görünür. Kategoriler:{' '}
        {veri.kategoriler.map((k) => k.ad.toLocaleLowerCase('tr-TR')).join(', ')}; yeni kategori eklenebilir.
      </p>
      {pencere?.tur === 'kategori' && (
        <AdPenceresi
          baslik="Kategori ekle"
          etiket="Kategori adı"
          onayAdi="Ekle"
          kapali={!acik}
          kullanilan={veri.kategoriler.map((k) => k.ad)}
          kullanilanYazisi="Bu kategori zaten var. Satır ekleyip Kategori hücresinden seçin."
          onOnay={(ad) => {
            setPencere(null)
            void yap({ tur: 'kategoriEkle', ad })
          }}
          onVazgec={() => setPencere(null)}
        />
      )}
      {pencere?.tur === 'yeniUrun' && (
        <UrunPenceresi
          kapali={!acik}
          onOnay={({ ad, doz_form = null, aciklama = null }) => {
            setPencere(null)
            void yap({ tur: 'yeniReferansUrun', satir: pencere.satir, ad: ad!, doz_form, aciklama })
          }}
          onVazgec={() => setPencere(null)}
        />
      )}
      {pencere?.tur === 'urun' && duzenlenen !== undefined && (
        <UrunPenceresi
          urun={duzenlenen}
          kapali={!acik}
          onOnay={(degisen) => {
            setPencere(null)
            void yap({ tur: 'referansUrunDuzenle', satir: pencere.satir, urun: duzenlenen.kimlik, degisen })
          }}
          onVazgec={() => setPencere(null)}
        />
      )}
    </div>
  )
}
