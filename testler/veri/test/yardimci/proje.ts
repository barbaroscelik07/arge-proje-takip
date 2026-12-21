import { yeniProjeOlustur, type YeniProjeAyarlari, type YeniProjeSonucu } from '../../../../ortak/veri/src/index'

// Yalnızca test: yeni proje oluşturur ve oluşturulduğunu doğrular (F1-18a'dan beri sonuç "okunamadı" da olabilir).
export async function projeOlustur(kok: string, ayar: YeniProjeAyarlari = {}): Promise<Extract<YeniProjeSonucu, { durum: 'oluşturuldu' }>> {
  const s = await yeniProjeOlustur(kok, ayar)
  if (s.durum !== 'oluşturuldu') throw new Error(`Proje oluşturulamadı: ${JSON.stringify(s.kaynaklar)}`)
  return s
}
