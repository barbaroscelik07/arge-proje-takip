// F2-02: Ana süreç ile arayüz arasındaki köprü (kanal adları ve türler). Arayüz dosyalara doğrudan erişmez; her şey
// bu köprüdeki işlevlerle ana süreçte yapılır.
export const PENCERE_BASLIGI = 'ARGE Proje Takip Programı'

// F2-04: Bağlantı durumu (ağ klasörüne ulaşılıyor mu). Arayüz ağ yolunu görmez; yalnızca durumu alır.
export const BAGLANTI_DURUMU_KANALI = 'arge:baglanti-durumu'
export type ArayuzBaglantiDurumu = 'hazır' | 'ulaşılamıyor' | 'yol girilmedi' | 'ayar okunamadı' | 'ayar yazılamadı'

// Arayüze açılan işlevler (window.arge). Sonraki adımlar buraya ekler.
export interface ArgeKopru {
  baglantiDurumu: () => Promise<ArayuzBaglantiDurumu>
}
