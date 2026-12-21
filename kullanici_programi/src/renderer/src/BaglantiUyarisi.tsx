import type { ArayuzBaglantiDurumu } from '../../kopru'

// F2-04: Bağlantı durumu uyarısı. Ağ klasörüne ulaşılabiliyorsa (ya da durum henüz bilinmiyorsa) bir şey göstermez.
// Görünüşü sonraki adımlarda tasarıma göre yapılır.
export const BAGLANTI_UYARILARI: Record<Exclude<ArayuzBaglantiDurumu, 'hazır'>, string> = {
  'ulaşılamıyor': 'Ağ klasörüne ulaşılamıyor.',
  'yol girilmedi': 'Ortak ağ klasörü seçilmedi. Program yeniden açılınca sorulacak.',
  'ayar okunamadı': 'Bağlantı ayarı dosyası okunamadı.',
  'ayar yazılamadı': 'Bağlantı ayarı dosyası program klasörüne yazılamadı.'
}

export function BaglantiUyarisi({ durum }: { durum: ArayuzBaglantiDurumu | null }) {
  if (durum === null || durum === 'hazır') return null
  return <div role="alert">{BAGLANTI_UYARILARI[durum]}</div>
}
