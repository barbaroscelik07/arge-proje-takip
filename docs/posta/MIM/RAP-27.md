Mesaj: RAP-27 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 25.12.2026 · Saat: 10:32

**1. Yeni KP adımı gerekiyor (F3-39a'nın kayıt tarafı, BT-070):** `ortak/veri/src/aktarim.ts` siparişin durumunu modelden almıyor, tarihlerden yeniden hesaplıyor (`siparisSatiri`). Bu yüzden geldiği belli, tarihi yazmayan sipariş ("+", "GELDİ") önizlemede "Temin edildi" görünüyor, projeye "Sipariş edildi" ya da boş yazılıyor.
- İstenen: Modelde durum "Temin edildi" ve geliş tarihi boşsa satıra "Temin edildi" yazılsın (elle girilmiş gibi, `elle: true`; sonradan girilen tarih durumu bozmaz). Var olan satırda durum modelde "Temin edildi"ye döndüyse o da yazılsın.
- Hazır klasör bu işlevle üretildiği için **0.2.0'dan önce** gerekiyor; gerçek dosyalarda bu durumda 46 sipariş satırı var.

**2.** F3-P3d denetimde (PR #124). F4-15'e başladım: Excel'lerle ilgili ilk soruları Barbaros'a şimdi soruyorum.
