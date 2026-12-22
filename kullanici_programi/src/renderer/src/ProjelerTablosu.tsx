import { IlerlemeCubugu, OncelikIsareti, PROJE_DURUMLARI, ProjeDurumuEtiketi, RENKLER, Tablo, tarihYaz, YAZI_BOYUTU, YAZI_KALINLIGI, type TabloSirasi, type TabloSutunu } from '@arge/arayuz'
import { bugunTarihi, gecikti, type IlerlemeDegeri, type ProjeSatiri } from './projelerListesi'

// F2-26: Proje tablosu (A4; sütunlar F2-20, "Tür" Öncelik'ten sonra). Proje satırı çoğaltılmaz ve sürüklenmez (BT-021).

const soluk = (s: ProjeSatiri): boolean => s.durum !== null && PROJE_DURUMLARI[s.durum].soluk
const YOK = <span style={{ color: RENKLER.yaziIkincil }}>—</span>
const IKINCI_SATIR = { fontSize: YAZI_BOYUTU.kucuk, color: RENKLER.yaziIkincil } as const

function Ilerleme({ s, tur, deger, secili }: { s: ProjeSatiri; tur: 'genel' | 'pm'; deger: IlerlemeDegeri | null; secili: boolean }) {
  if (deger === null) return YOK
  return (
    <IlerlemeCubugu
      ad={tur === 'genel' ? 'Genel ilerleme' : 'PM ilerleme'}
      tur={tur}
      yuzde={deger.yuzde}
      metin={tur === 'genel' ? `%${deger.yuzde}` : `${deger.tamamlanan}/${deger.uygulanabilir}`}
      soluk={soluk(s)}
      seciliSatirda={secili}
    />
  )
}

function sutunlar(bugun: string): TabloSutunu<ProjeSatiri>[] {
  return [
    {
      kimlik: 'proje',
      baslik: 'Proje',
      genislik: '22%',
      siralanir: true,
      satirBasligi: true,
      hucre: (s) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: YAZI_BOYUTU.govde, fontWeight: YAZI_KALINLIGI.yariKalin, color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{s.ad}</span>
          {s.form !== '' && <span style={IKINCI_SATIR}>{s.form}</span>}
        </div>
      )
    },
    { kimlik: 'durum', baslik: 'Durum', genislik: '13%', siralanir: true, hucre: (s, secili) => (s.durum === null ? YOK : <ProjeDurumuEtiketi durum={s.durum} seciliSatirda={secili} />) },
    { kimlik: 'oncelik', baslik: 'Öncelik', genislik: '12%', siralanir: true, hucre: (s) => (s.ozetVar ? <OncelikIsareti oncelik={s.oncelik} soluk={soluk(s)} /> : YOK) },
    { kimlik: 'tur', baslik: 'Tür', genislik: '9%', siralanir: true, hucre: (s) => s.tur || YOK },
    { kimlik: 'genel', baslik: 'Genel ilerleme', genislik: '11%', siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="genel" deger={s.genel} secili={secili} /> },
    { kimlik: 'pm', baslik: 'PM ilerleme', genislik: '11%', siralanir: true, hucre: (s, secili) => <Ilerleme s={s} tur="pm" deger={s.pm} secili={secili} /> },
    {
      kimlik: 'sorumlular',
      baslik: 'Sorumlular',
      genislik: '13%',
      siralanir: true,
      hucre: (s) =>
        !s.ozetVar ? (
          YOK
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: YAZI_BOYUTU.etiket, color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>
            <span>F: {s.formulasyon || '—'}</span>
            <span style={{ color: RENKLER.yaziIkincil }}>A: {s.analitik || '—'}</span>
          </div>
        )
    },
    {
      kimlik: 'hedef',
      baslik: 'Hedef bitiş',
      genislik: '9%',
      siralanir: true,
      hucre: (s) =>
        s.hedefBitis === null ? YOK : <span style={gecikti(s, bugun) ? { whiteSpace: 'nowrap', fontWeight: YAZI_KALINLIGI.yariKalin, color: RENKLER.gecikmeKirmizi } : { whiteSpace: 'nowrap', color: soluk(s) ? RENKLER.yaziIkincil : undefined }}>{tarihYaz(s.hedefBitis)}</span>
    }
  ]
}

export interface ProjelerTablosuOzellikleri {
  satirlar: readonly ProjeSatiri[]
  siralama: TabloSirasi | null
  onSirala: (s: TabloSirasi) => void
  secili: readonly string[]
  onSec: (kimlikler: string[]) => void
}

export function ProjelerTablosu({ satirlar, siralama, onSirala, secili, onSec }: ProjelerTablosuOzellikleri) {
  return (
    <div style={{ background: RENKLER.beyaz, border: `1px solid ${RENKLER.cizgi}`, borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
      <Tablo ad="Projeler" sutunlar={sutunlar(bugunTarihi())} satirlar={satirlar} satirKimligi={(s) => s.kimlik} siralama={siralama} onSirala={onSirala} seciliSatirlar={secili} onSatirSec={onSec} enAzGenislik={940} />
    </div>
  )
}
