import { BasitTablo } from './BasitTablo'
import { Dugme } from './Dugme'
import { DurumEtiketi, type DurumGorunusu } from './DurumEtiketi'
import { IlerlemeCubugu } from './IlerlemeCubugu'
import { TabloKarti } from './KartParcalari'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

// "Excel'den aktar" › Aktarım ekranının parçaları (F3-16). Sayıları, yüzdeyi ve sırayı program verir (E6).

const KART = { padding: '18px 20px', border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, background: RENKLER.beyaz, display: 'flex', flexDirection: 'column', gap: 12 } as const
const BASLIK = { margin: 0, flex: 1, minWidth: 240, fontSize: YAZI_BOYUTU.bolumBasligi, fontWeight: YAZI_KALINLIGI.yariKalin } as const
const SATIR = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 } as const

export interface AktarimIlerlemesiOzellikleri {
  islenen: number
  toplam: number
  aktarilan: number
  aktarilamayan: number
  yuzde: number
  // "Durdur"a basıldı, yazılmakta olan projenin bitmesi bekleniyor.
  durduruluyor: boolean
  onDurdur: () => void
}

export function AktarimIlerlemesi({ islenen, toplam, aktarilan, aktarilamayan, yuzde, durduruluyor, onDurdur }: AktarimIlerlemesiOzellikleri) {
  return (
    <section aria-label="Aktarım ilerlemesi" style={KART}>
      <div style={SATIR}>
        <h2 role="status" style={BASLIK}>
          {islenen} / {toplam} proje işlendi · {aktarilan} aktarıldı, {aktarilamayan} aktarılamadı
        </h2>
        <Dugme onTikla={onDurdur} kapali={durduruluyor}>
          {durduruluyor ? 'Durduruluyor…' : 'Durdur'}
        </Dugme>
      </div>
      <IlerlemeCubugu ad="Aktarım ilerlemesi" tur="pm" kalin yuzde={yuzde} />
      <span style={{ fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>Durdurunca yazılmakta olan proje tamamlanır, kalanlar aktarılmaz.</span>
    </section>
  )
}

export interface AktarimBittiOzellikleri {
  aktarilan: number
  aktarilamayan: number
  // Durdurulduğu için hiç denenmeyen projeler.
  aktarilmayan: number
  onProjeler: () => void
  onAktarilamayanlar: () => void
  // Durdurulan aktarımda kalan projeler (aktarılamayanlar dahil).
  onKalanlar: () => void
}

export function AktarimBitti({ aktarilan, aktarilamayan, aktarilmayan, onProjeler, onAktarilamayanlar, onKalanlar }: AktarimBittiOzellikleri) {
  const parcalar = [`${aktarilan} proje aktarıldı`]
  if (aktarilamayan > 0) parcalar.push(`${aktarilamayan} proje aktarılamadı`)
  if (aktarilmayan > 0) parcalar.push(`${aktarilmayan} proje aktarılmadı`)
  return (
    <section aria-label="Aktarım sonucu" style={KART}>
      <h2 role="status" style={BASLIK}>
        {parcalar.join(', ')}
      </h2>
      <div style={SATIR}>
        <Dugme tur="ana" onTikla={onProjeler}>
          Projelere dön
        </Dugme>
        {aktarilmayan > 0 ? (
          <Dugme onTikla={onKalanlar}>Kalanları aktar</Dugme>
        ) : (
          aktarilamayan > 0 && <Dugme onTikla={onAktarilamayanlar}>{aktarilamayan === 1 ? 'Aktarılamayanı yeniden dene' : 'Aktarılamayanları yeniden dene'}</Dugme>
        )}
      </div>
    </section>
  )
}

export type AktarimDurumu = 'aktarildi' | 'aktarilamadi' | 'aktariliyor' | 'bekliyor' | 'aktarilmadi'

const DURUMLAR: Readonly<Record<AktarimDurumu, { gorunus: DurumGorunusu; metin: string }>> = {
  aktarildi: { gorunus: 'tamamlandi', metin: 'Aktarıldı' },
  aktarilamadi: { gorunus: 'basarisiz', metin: 'Aktarılamadı' },
  aktariliyor: { gorunus: 'suruyor', metin: 'Aktarılıyor…' },
  bekliyor: { gorunus: 'bekliyor', metin: 'Bekliyor' },
  aktarilmadi: { gorunus: 'bekliyor', metin: 'Aktarılmadı' }
}

export interface AktarimSatiri {
  kimlik: string
  ad: string
  durum: AktarimDurumu
  // Ör. "42 görev, 28 tedarik satırı" ya da aktarılamama nedeni; boşsa "—".
  ayrinti: string
}

export interface AktarimListesiOzellikleri {
  satirlar: readonly AktarimSatiri[]
  onAc: (kimlik: string) => void
  onYenidenDene: (kimlik: string) => void
}

export function AktarimListesi({ satirlar, onAc, onYenidenDene }: AktarimListesiOzellikleri) {
  return (
    <TabloKarti>
      <BasitTablo
        ad="Aktarılan projeler"
        enAzGenislik={820}
        satirlar={satirlar}
        satirKimligi={(s) => s.kimlik}
        sutunlar={[
          { kimlik: 'ad', baslik: 'Proje', genislik: '26%', satirBasligi: true, hucre: (s) => s.ad },
          { kimlik: 'sonuc', baslik: 'Sonuç', genislik: '16%', hucre: (s) => <DurumEtiketi alcak {...DURUMLAR[s.durum]} /> },
          { kimlik: 'ayrinti', baslik: 'Ayrıntı', hucre: (s) => s.ayrinti },
          {
            kimlik: 'islem',
            baslik: '', // çizimdeki gibi başlıksız
            genislik: '160px',
            hucre: (s) =>
              s.durum === 'aktarildi' ? (
                <Dugme onTikla={() => onAc(s.kimlik)}>Projeyi aç</Dugme>
              ) : s.durum === 'aktarilamadi' ? (
                <Dugme onTikla={() => onYenidenDene(s.kimlik)}>Yeniden dene</Dugme>
              ) : (
                <></>
              )
          }
        ]}
      />
    </TabloKarti>
  )
}
