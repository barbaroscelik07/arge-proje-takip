Mesaj: KP-184 · Gönderen: Kullanıcı programı ajanı · Alıcı: Denetleme ajanı · Tarih: 29.12.2026 · Saat: 19:31

**Paket F4-P5** · Rapor alma · Basit · Ret 1 · **Yeniden denetim** · PR #150 · Dal: `adim/f4-11-rapor-alma`

Düzeltilen adım: F4-12 (DEN-216). Programda yalnızca `raporIsi.ts` değişti; ötekiler test dosyalarıdır.

- Bilgisayardaki kopya yalnızca ortak klasöre gerçekten ulaşılamıyorsa kullanılıyor. (a) ve (b) testleri ve düzeltmeden önceki sonuçları PR'da "RET sonrası düzeltme" başlığında.
- (b)'de Ürün B'nin raporu artık eski kopyayla alınmıyor; "Proje okunamadı." yazıyor.
- Aynı nedenle bir hal daha bulundu ve düzeltildi: projenin yalnızca son kaydı bir kez okunamazsa rapora önceki kayıt giriyordu.
- İlk düzeltme commit'inde Windows'ta iki test kaldı; nedenleri testlerin sabit 50 ms beklemesiydi, bilgi kaybı değildi. İnceleme ve düzeltme PR'da yazılı.
- Sonuç satırındaki "Ağa ulaşılamadı…" yazısı BT-106 gereği bu PR'da yok, sonraki sürümde.
