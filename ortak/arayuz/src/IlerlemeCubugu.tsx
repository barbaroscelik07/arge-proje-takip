import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface IlerlemeCubuguOzellikleri {
  // Ekran okuyucunun okuyacağı ad, ör. "Genel ilerleme".
  ad: string
  tur: 'genel' | 'pm'
  // 0–100. Uygulanabilir görev yoksa null: çubuk boş kalır. Hesap ortak/veri/ katmanındadır; burada yapılmaz (E6).
  yuzde: number | null
  // Çubuğun yanındaki yazı, ör. "%72" ya da "10/16". Verilmezse yazı görünmez; yuzde null ise "—" görünür.
  metin?: string
  // Proje kartının üst bölümündeki 8 px'lik çubuk; verilmezse tablodaki 6 px'lik çubuk.
  kalin?: boolean
  // İptal edilmiş proje satırındaki soluk yazı.
  soluk?: boolean
}

export function IlerlemeCubugu({ ad, tur, yuzde, metin, kalin = false, soluk = false }: IlerlemeCubuguOzellikleri) {
  const yukseklik = kalin ? 8 : 6
  const dolu = yuzde === null ? 0 : Math.min(100, Math.max(0, yuzde))
  const yazi = yuzde === null ? '—' : metin
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div
        role="progressbar"
        aria-label={ad}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={yuzde === null ? undefined : dolu}
        aria-valuetext={yazi}
        style={{ flex: 1, height: yukseklik, borderRadius: yukseklik / 2, background: RENKLER.cubukZemin, overflow: 'hidden' }}
      >
        <div style={{ width: `${dolu}%`, height: '100%', background: tur === 'pm' ? RENKLER.camgobegi : RENKLER.cubukGenel }} />
      </div>
      {yazi !== undefined && (
        <span
          style={{
            minWidth: 36,
            fontSize: YAZI_BOYUTU.etiket,
            fontWeight: YAZI_KALINLIGI.yariKalin,
            color: soluk ? RENKLER.yaziIkincil : tur === 'pm' ? RENKLER.grafit : RENKLER.lacivert
          }}
        >
          {yazi}
        </span>
      )}
    </div>
  )
}
