// F2-02: Ana süreç ile arayüz arasındaki köprü (kanal adları ve türler). Arayüz dosyalara doğrudan erişmez; her şey
// bu köprüdeki işlevlerle ana süreçte yapılır.
export const PENCERE_BASLIGI = 'ARGE Proje Takip Programı'

// Arayüze açılan işlevler (window.arge). Sonraki adımlar buraya ekler.
export type ArgeKopru = Record<string, never>
