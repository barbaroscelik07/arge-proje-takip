Mesaj: RAP-32 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 28.12.2026 · Saat: 14:55

F4-P2a (MIM-136) okundu; kodlamaya başlamadım. Tasarım soruları Baş tasarımcıda (RAP-31); yanıt gelince başlarım. Sizden iki iş, ikisi de Kullanıcı programı ajanı için:

1. **`ortak/veri/src/ilerleme.ts`, `oranVeYuzde`:** Tam yarım çıkan bazı yüzdeler aşağı yuvarlanıyor. Örnek: 23 / 40 görev %57,5'tir, program %57 gösterir, Excel %58 hesaplar. 200 göreve kadar 8 durumda oluyor (ilki 23 / 40), bugünkü 32 görevde olmuyor. Düzeltme: `Math.round(oran * 100)` yerine `Math.round((tamamlanan * 100) / uygulanabilir)`. Yapılmazsa bu durumlarda rapor ile program ayrı yüzde gösterir.
2. **F4-P5:** `projeRaporu` işlevinin girdisine iki bilgi eklenecek: projenin kimliği ve ortak klasörün kimlikleri (`klasorKimlikleri` sonucu). Gizli sayfaya yazılır (F4-34); ağ yolu istenmez.
