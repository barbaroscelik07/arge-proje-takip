import { useState } from 'react'
import { AramaliSecim } from './AramaliSecim'
import { BasitTablo } from './BasitTablo'
import { DurumEtiketi, type DurumGorunusu } from './DurumEtiketi'
import { SecimDugmesi } from './SecimDugmesi'
import { TabloKarti } from './KartParcalari'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GIRIS_STILI, GirisHatasi } from './YaziliGiris'

// "Excel'den aktar" › Dosyalar ekranındaki eşleştirme tablosu (F3-15). Eşleştirmeyi ve sonucu program verir.

export type EslesmeSonucu = 'hazir' | 'yalnizcaTimeline' | 'yalnizcaDurum' | 'adiKontrol' | 'programdaVar'

const SONUCLAR: Readonly<Record<EslesmeSonucu, { gorunus: DurumGorunusu; metin: string }>> = {
  hazir: { gorunus: 'tamamlandi', metin: 'Hazır' },
  yalnizcaTimeline: { gorunus: 'bekliyor', metin: 'Yalnızca Timeline' },
  yalnizcaDurum: { gorunus: 'bekliyor', metin: 'Yalnızca Durum' },
  adiKontrol: { gorunus: 'beklemede', metin: 'Adı kontrol edin' },
  programdaVar: { gorunus: 'suruyor', metin: 'Programda var' }
}

export type AktarimIslemi = 'yeni' | 'ekle' | 'atla'

const ISLEM_ADLARI: Readonly<Record<AktarimIslemi, string>> = { yeni: 'Yeni proje oluştur', ekle: 'Var olan projeye ekle', atla: 'Atla' }

export interface AktarimDosyasi {
  kimlik: string
  ad: string
}

export type DosyaTarafi = 'timeline' | 'durum'

export interface EslestirmeSatiri {
  kimlik: string
  ad: string
  timeline: AktarimDosyasi | null
  durum: AktarimDosyasi | null
  sonuc: EslesmeSonucu
  sonucAciklamasi?: string // ör. "Dosyada ürün adı yok; dosya adından önerildi."
  islem: AktarimIslemi
  // Bu satırda seçilebilen işlemler.
  islemler: readonly AktarimIslemi[]
  // Yalnızca işlem 'ekle' iken görünür (F3-16b): seçilen proje; null ya da verilmemiş: "Proje seçin".
  proje?: string | null
  // Proje listesinin altındaki uyarı, ör. "Bu proje başka satırda seçili."
  projeUyarisi?: string
}

export interface EslestirmeTablosuOzellikleri {
  satirlar: readonly EslestirmeSatiri[]
  // Eşleşmemiş dosyalar, bütün satırlar için ortak. Eşleşmemiş bir satırın kendi dosyası da burada olabilir (öteki
  // satırlar seçebilsin diye); o satırın listesinde bir kez görünür.
  eslesmemis: Readonly<Record<DosyaTarafi, readonly AktarimDosyasi[]>>
  onAd: (satir: string, ad: string) => void
  // dosya null: "Dosya yok" seçildi, eşleşme ayrılır.
  onDosya: (satir: string, taraf: DosyaTarafi, dosya: string | null) => void
  onIslem: (satir: string, islem: AktarimIslemi) => void
  // Eklenebilecek projeler, ör. "Ürün A 10 mg Tablet · P-0012". Hem ad hem numara bu yazıda aranır. Arşivdekileri ve
  // çöptekileri program çıkarır.
  projeler: readonly { kimlik: string; ad: string }[]
  onProje: (satir: string, proje: string) => void
}

const DOSYA_YOK = ''

// Her zaman açık duran ad kutusu. Enter ya da kutudan çıkmak verir, Esc eski ada döner; boş ad kabul edilmez.
function AdKutusu({ ad, onAd }: { ad: string; onAd: (ad: string) => void }) {
  const [yazilan, setYazilan] = useState<string | null>(null) // null: kullanıcı değiştirmedi
  const bitir = () => {
    const yeni = yazilan?.trim() ?? ''
    setYazilan(null)
    if (yeni !== '' && yeni !== ad) onAd(yeni)
  }
  return (
    <input
      type="text"
      aria-label="Proje adı"
      value={yazilan ?? ad}
      onChange={(o) => setYazilan(o.target.value)}
      onBlur={bitir}
      onKeyDown={(o) => {
        if (o.key === 'Enter') bitir()
        else if (o.key === 'Escape') setYazilan(null)
      }}
      style={{ ...GIRIS_STILI, border: `1px solid ${RENKLER.dugmeCizgisi}`, outline: undefined, fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin }}
    />
  )
}

export function EslestirmeTablosu({ satirlar, eslesmemis, onAd, onDosya, onIslem, projeler, onProje }: EslestirmeTablosuOzellikleri) {
  const dosyaSecimi = (s: EslestirmeSatiri, taraf: DosyaTarafi, ad: string) => {
    const dosya = s[taraf]
    return (
      <SecimDugmesi
        hucrede
        ad={`${s.ad}: ${ad}`}
        yerTutucu="Dosya seç"
        secenekler={[{ kimlik: DOSYA_YOK, ad: 'Dosya yok' }, ...(dosya ? [dosya] : []), ...eslesmemis[taraf].filter((d) => d.kimlik !== dosya?.kimlik)]}
        secili={dosya?.kimlik ?? null}
        onSec={(k) => {
          if (k !== DOSYA_YOK) onDosya(s.kimlik, taraf, k)
          else if (dosya) onDosya(s.kimlik, taraf, null)
        }}
      />
    )
  }
  return (
    <TabloKarti>
      <BasitTablo
        ad="Eşleştirme"
        enAzGenislik={1040}
        satirlar={satirlar}
        satirKimligi={(s) => s.kimlik}
        sutunlar={[
          { kimlik: 'ad', baslik: 'Proje adı', genislik: '20%', hucre: (s) => <AdKutusu ad={s.ad} onAd={(ad) => onAd(s.kimlik, ad)} /> },
          { kimlik: 'timeline', baslik: 'Timeline dosyası', genislik: '25%', hucre: (s) => dosyaSecimi(s, 'timeline', 'Timeline dosyası') },
          { kimlik: 'durum', baslik: 'Durum dosyası', genislik: '20%', hucre: (s) => dosyaSecimi(s, 'durum', 'Durum dosyası') },
          {
            kimlik: 'sonuc',
            baslik: 'Sonuç',
            genislik: '17%',
            hucre: (s) => (
              <>
                <DurumEtiketi alcak {...SONUCLAR[s.sonuc]} />
                {s.sonucAciklamasi && <div style={{ marginTop: 4, fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil }}>{s.sonucAciklamasi}</div>}
              </>
            )
          },
          {
            kimlik: 'islem',
            baslik: 'Yapılacak işlem',
            genislik: '18%',
            hucre: (s) => (
              <>
                <SecimDugmesi hucrede ad={`${s.ad}: Yapılacak işlem`} secenekler={s.islemler.map((k) => ({ kimlik: k, ad: ISLEM_ADLARI[k] }))} secili={s.islem} onSec={(k) => onIslem(s.kimlik, k)} />
                {s.islem === 'ekle' && (
                  <div style={{ marginTop: 6 }}>
                    <AramaliSecim
                      ad={`${s.ad}: Var olan proje`}
                      yerTutucu="Proje seçin"
                      aramaAdi="Proje ara"
                      uyanYok="Aramaya uyan proje yok."
                      secenekler={projeler}
                      secili={s.proje ?? null}
                      onSec={(p) => onProje(s.kimlik, p)}
                    />
                    <GirisHatasi metin={s.projeUyarisi ?? null} />
                  </div>
                )}
              </>
            )
          }
        ]}
      />
    </TabloKarti>
  )
}

const AKTARILMAMA_NEDENLERI = {
  duzen: 'Timeline ya da durum düzeninde değil, aktarılmaz.',
  // Bozuk, parolalı ya da eski .xls (F3-16c)
  acilamadi: "Dosya açılamadı, aktarılmaz. Parolası varsa kaldırın, eski biçimdeyse Excel'de .xlsx olarak kaydedin.",
  // Proje Raporu'nun gizli bilgileri silinmiş ya da dosya bozulmuş (F5-42)
  programBilgisiYok: 'Bu dosyada program bilgisi yok, aktarılamıyor.'
} as const

export interface TaninmayanDosya {
  ad: string
  neden: keyof typeof AKTARILMAMA_NEDENLERI
}

// İki düzene de uymayan ve açılamayan dosyalar; dosya yoksa görünmez.
export function TaninmayanDosyalar({ dosyalar }: { dosyalar: readonly TaninmayanDosya[] }) {
  if (dosyalar.length === 0) return null
  return (
    <section aria-label="Tanınmayan dosyalar" style={{ padding: '14px 20px', border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, background: RENKLER.beyaz, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: YAZI_BOYUTU.tablo, fontWeight: YAZI_KALINLIGI.yariKalin }}>Tanınmayan dosya ({dosyalar.length})</span>
      {dosyalar.map((d, i) => (
        <span key={i} style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil, overflowWrap: 'anywhere' }}>
          {d.ad} · {AKTARILMAMA_NEDENLERI[d.neden]}
        </span>
      ))}
    </section>
  )
}
