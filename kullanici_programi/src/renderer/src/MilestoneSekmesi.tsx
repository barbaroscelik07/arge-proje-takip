import { MilestoneSeridi, RENKLER, UyariSeridi, YAZI_BOYUTU } from '@arge/arayuz'
import type { KartGorunumu } from '../../kopru'

// F2-41: Milestone sekmesi (A4), salt okunur. Adım durumları ve yüzdeler veri katmanından (F2-19) gelir; Görevler
// sekmesindeki değişiklik hemen yansır. Ekranda kırmızı tarih olabileceği için yazılar sarı şeritte verilmez (G2).
export function MilestoneSekmesi({ veri }: { veri: KartGorunumu['milestone'] }) {
  if (veri === null) return <UyariSeridi tur="bilgi">Milestone tanımı okunamadı.</UyariSeridi>
  const { eslestirilmemis, ...serit } = veri
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {eslestirilmemis > 0 && <UyariSeridi tur="bilgi">{eslestirilmemis} adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar</UyariSeridi>}
      <MilestoneSeridi {...serit} />
      <p style={{ margin: 0, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        Bir adım, bağlı uygulanabilir görevlerin hepsi tamamlanınca ✔ alır ve en geç gerçekleşen bitiş tarihini gösterir. Bağlantıları yönetici Kontrol Paneli'nden değiştirir.
      </p>
    </div>
  )
}
