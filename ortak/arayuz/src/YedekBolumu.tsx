import { useState } from 'react'
import { zamanYaz } from './bicim'
import { Dugme } from './Dugme'
import { OnayPenceresi } from './Pencere'
import { DIKEY, ETIKET, KUTU } from './pencereParcalari'
import { AdListesi } from './SecimSatiri'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'
import { GirisHatasi } from './YaziliGiris'

// Kişisel Ayarlar › "Yedek" (F5-35; TASARIM.md "İkinci yedek yeri" 1, 8, 11). Klasör penceresini program açar, yeri
// program dener ve kaydeder.

const YER_NEDENLERI = {
  yazilamiyor: 'Bu klasöre yazılamıyor.',
  ortakKlasor: 'Ortak klasörün kendisi ya da içi seçilemez.',
  kendiDiski: 'Bilgisayarın kendi diski seçilemez, ağdaki bir klasörü seçin.'
} as const

export type YerSecilememeNedeni = keyof typeof YER_NEDENLERI

export interface YedekBolumuOzellikleri {
  // İkinci yedek yerinin yolu; null: seçilmemiş.
  yer: string | null
  // Seçilen klasör deneniyor.
  deneniyor?: boolean
  // Son seçimin kabul edilmeme nedeni; eski yer kalır.
  neden?: YerSecilememeNedeni | null
  // Zamanlar ISO 8601; null: henüz alınmadı.
  sonGunluk: string | null
  sonDokuman: string | null
  // Yedeği alınamayan dokümanların adları.
  alinamayanlar?: readonly string[]
  // "Klasör seç" ya da onaylanan "Değiştir". Verilmezse yer değiştirilemez (program salt okunur).
  onSec?: () => void
}

export function YedekBolumu({ yer, deneniyor = false, neden, sonGunluk, sonDokuman, alinamayanlar = [], onSec }: YedekBolumuOzellikleri) {
  const [onay, setOnay] = useState(false)
  const gri = { fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil } as const
  const son = (ad: string, zaman: string | null) => (
    <span>
      {ad}: {zaman === null ? 'Henüz alınmadı' : zamanYaz(zaman)}
    </span>
  )
  return (
    <section
      aria-label="Yedek"
      style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 14, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, background: RENKLER.beyaz, color: RENKLER.lacivert, fontSize: YAZI_BOYUTU.tablo }}
    >
      <h2 style={{ margin: 0, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin }}>Yedek</h2>
      <div role="group" aria-label="İkinci yedek yeri" style={{ ...DIKEY, maxWidth: 640 }}>
        <span aria-hidden="true" style={ETIKET}>
          İkinci yedek yeri
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ ...KUTU, flex: 1, minWidth: 0, display: 'flex', alignItems: 'center' }}>
            <span title={yer ?? undefined} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: yer === null ? RENKLER.yaziIkincil : undefined }}>
              {yer ?? 'Seçilmedi'}
            </span>
          </div>
          {onSec && (
            <Dugme kapali={deneniyor} onTikla={() => (yer === null ? onSec() : setOnay(true))}>
              {deneniyor ? 'Deneniyor…' : yer === null ? 'Klasör seç' : 'Değiştir'}
            </Dugme>
          )}
        </div>
        <GirisHatasi metin={neden && !deneniyor ? YER_NEDENLERI[neden] : null} />
        {yer === null && <span style={gri}>Seçilmezse dokümanlar yedeklenmez, günlük yedek yalnızca ortak klasörde durur.</span>}
        <span style={gri}>Bütün bilgisayarlar için geçerlidir.</span>
      </div>
      <div style={{ ...DIKEY, gap: 4 }}>
        {son('Son günlük yedek', sonGunluk)}
        {yer !== null && son('Son doküman yedeği', sonDokuman)}
      </div>
      {yer !== null && alinamayanlar.length > 0 && (
        <div>
          <span style={{ fontWeight: YAZI_KALINLIGI.yariKalin }}>{alinamayanlar.length} dokümanın yedeği alınamadı</span>
          <AdListesi adlar={alinamayanlar} nesne="doküman" />
        </div>
      )}
      {onay && onSec && (
        <OnayPenceresi
          baslik="Yedek yeri değiştirilsin mi?"
          onayAdi="Değiştir"
          onOnay={() => {
            setOnay(false)
            onSec()
          }}
          onVazgec={() => setOnay(false)}
        >
          Bundan sonraki yedekler yeni yere alınır. Eski yerdeki dosyalara dokunulmaz.
        </OnayPenceresi>
      )}
    </section>
  )
}
