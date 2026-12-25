import { DosyaBirakmaKutusu, Dugme, EslestirmeTablosu, RENKLER, TaninmayanDosyalar, UyariSeridi, YAZI_BOYUTU } from '@arge/arayuz'
import type { AktarimDegisikligi, AktarimDurumu, AktarimKutusu } from '../../kopru'

// F3-19: "Excel'den aktar" › Dosyalar (E1): iki kutu, eşleştirme tablosu, tanınmayan dosyalar.
const KUTULAR: { kimlik: AktarimKutusu; ad: string; aciklama: string }[] = [
  { kimlik: 'timeline', ad: 'Timeline dosyaları', aciklama: 'Süreç takibi olan dosyalar' },
  { kimlik: 'durum', ad: 'Durum dosyaları', aciklama: 'Tek sayfalık proje durumu dosyaları' }
]

export interface AktarimDosyalariOzellikleri {
  durum: AktarimDurumu
  okunuyor: boolean
  hazirlaniyor: boolean // önizleme hazırlanıyor
  okunamadi: boolean // önizleme için gereken bilgiler ortak klasörden okunamadı
  onEkle: (kutu: AktarimKutusu, yollar: string[]) => void
  onDegistir: (d: AktarimDegisikligi) => void
  onVazgec: () => void
  onOnizle: () => void
}

export function AktarimDosyalari({ durum, okunuyor, hazirlaniyor, okunamadi, onEkle, onDegistir, onVazgec, onOnizle }: AktarimDosyalariOzellikleri) {
  const { satirlar } = durum
  const kontrol = satirlar.filter((s) => s.sonuc === 'adiKontrol').length
  const sec = (kutu: AktarimKutusu, tur: 'dosya' | 'klasor'): void => void window.arge.aktarimDosyaSec(tur).then((yollar) => onEkle(kutu, yollar))
  return (
    <>
      {/* Önizleme hazırlanırken satırlar ve kutular kapalıdır (inert: tıklanmaz, odaklanmaz, dosya bırakılamaz). */}
      <div {...(hazirlaniyor ? { inert: '' } : {})} style={{ display: 'flex', flexDirection: 'column', gap: 'inherit' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          {KUTULAR.map(({ kimlik, ad, aciklama }) => (
            <DosyaBirakmaKutusu
              key={kimlik}
              ad={ad}
              aciklama={aciklama}
              dosyaSayisi={durum.dosyaSayisi[kimlik]}
              okunuyor={okunuyor}
              onBirak={(dosyalar) => onEkle(kimlik, dosyalar.map((d) => window.arge.dosyaYolu(d)).filter((yol) => yol !== ''))}
              onDosyaSec={() => sec(kimlik, 'dosya')}
              onKlasorSec={() => sec(kimlik, 'klasor')}
            />
          ))}
        </div>
        {durum.uyarilar.length > 0 && (
          <UyariSeridi tur="uyari" eylem={{ ad: 'Tamam', onSec: () => onDegistir({ tur: 'uyarilariKapat' }) }}>
            {durum.uyarilar.map((u, i) => (
              <div key={i}>{u}</div>
            ))}
          </UyariSeridi>
        )}
        {satirlar.length > 0 && (
          <>
            <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
              {satirlar.length} proje{kontrol > 0 && ` · ${kontrol} proje kontrol bekliyor`}
            </span>
            <EslestirmeTablosu
              satirlar={satirlar}
              eslesmemis={durum.eslesmemis}
              projeler={durum.projeler}
              onAd={(satir, ad) => onDegistir({ tur: 'ad', satir, ad })}
              onDosya={(satir, taraf, dosya) => onDegistir({ tur: 'dosya', satir, taraf, dosya })}
              onIslem={(satir, islem) => onDegistir({ tur: 'islem', satir, islem })}
              onProje={(satir, proje) => onDegistir({ tur: 'proje', satir, proje })}
            />
          </>
        )}
        <TaninmayanDosyalar dosyalar={durum.taninmayan} />
      </div>
      {okunamadi && (
        <UyariSeridi tur="uyari" eylem={{ ad: 'Yeniden dene', onSec: onOnizle }}>
          Ortak klasördeki bazı bilgiler okunamadı; önizleme hazırlanamadı.
        </UyariSeridi>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <span role="status" style={{ flex: '1 1 260px', fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
          {hazirlaniyor ? 'Önizleme hazırlanıyor…' : satirlar.length > 0 ? 'Atlanan projede hiçbir şey değişmez.' : null}
        </span>
        <Dugme buyuk kapali={hazirlaniyor} onTikla={onVazgec}>
          Vazgeç
        </Dugme>
        <Dugme tur="ana" buyuk kapali={!durum.onizlenebilir || okunuyor || hazirlaniyor} onTikla={onOnizle}>
          Önizle
        </Dugme>
      </div>
    </>
  )
}
