import { useContext, useState, type CSSProperties } from 'react'
import { Dugme, OnayPenceresi, RENKLER, Tablo, YAZI_BOYUTU, type TabloSutunu } from '@arge/arayuz'
import type { KartTabloSatiri, KartTablosuGorunumu } from '../../kopru'
import { bilgiSutunlari, satirAdi } from './bilgiSutunlari'
import { GosterilecekSatir } from './gosterilecekYer'
import type { KartIslemiYap } from './KartTablosu'

// F2-65, F2-66: Bilgiler sekmesinde yalnızca görünen, başka sekmede girilen tablo (TASARIM.md "Başka sekmede girilen bilgiler" 1
// ve 4). Yalnızca bağsız satırda "Sil" düğmesi vardır. Bölüm → girildiği sekme.
export const KAYNAK_SEKMELERI: Readonly<Record<string, { kimlik: string; ad: string }>> = {
  referans: { kimlik: 'tedarik', ad: 'Tedarik' },
  dmf_cep: { kimlik: 'etkin_madde', ad: 'Etkin Madde' }
}
const NOT: CSSProperties = { margin: 0, padding: '10px 20px 14px', fontSize: YAZI_BOYUTU.etiket, color: RENKLER.yaziIkincil }

export function KaynakTablosu({ bolum, t, yap, duzenlemeAcik, onSekme }: { bolum: string; t: KartTablosuGorunumu; yap: KartIslemiYap; duzenlemeAcik: boolean; onSekme: (sekme: string) => void }) {
  const [silinecek, setSilinecek] = useState<string | null>(null)
  const gosterilecek = useContext(GosterilecekSatir)
  const sekme = KAYNAK_SEKMELERI[bolum]
  const bagsizMi = (s: KartTabloSatiri): boolean => s.bagli === 0
  const sil: TabloSutunu<KartTabloSatiri> = { kimlik: 'sil', baslik: '', genislik: 80, hucre: (s) => bagsizMi(s) && <Dugme onTikla={() => setSilinecek(s.kimlik)}>Sil</Dugme> }
  // Satır bu arada başka bilgisayarda bağlandıysa pencere kapanır.
  const silinen = t.satirlar.find((s) => s.kimlik === silinecek && bagsizMi(s))
  return (
    <>
      <Tablo
        sik
        ad={t.ad}
        enAzGenislik={640}
        sutunlar={[...bilgiSutunlari(t), ...(duzenlemeAcik && t.satirlar.some(bagsizMi) ? [sil] : [])]}
        satirlar={t.satirlar}
        satirKimligi={(s) => s.kimlik}
        gosterilecekSatir={gosterilecek}
      />
      {t.satirlar.length === 0 && <p style={{ ...NOT, padding: '12px 20px', fontSize: YAZI_BOYUTU.yardimci }}>Henüz satır yok.</p>}
      <p style={NOT}>
        Bu bilgiler{' '}
        <button type="button" onClick={() => onSekme(sekme.kimlik)} style={{ padding: 0, border: 'none', background: 'transparent', font: 'inherit', color: RENKLER.baglanti, cursor: 'pointer' }}>
          {sekme.ad}
        </button>{' '}
        sekmesinde girilir.
      </p>
      {silinen !== undefined && (
        <OnayPenceresi
          baslik="Satır silinsin mi?"
          onayAdi="Sil"
          onayKapali={!duzenlemeAcik}
          onOnay={() => {
            setSilinecek(null)
            void yap({ tur: 'satirSil', yer: { tur: 'bilgi', bolum, tablo: t.kimlik }, satir: silinen.kimlik })
          }}
          onVazgec={() => setSilinecek(null)}
        >
          "{satirAdi(t, silinen)}" silinecek. Silinen bilgi geçmişte durur.
        </OnayPenceresi>
      )}
    </>
  )
}
