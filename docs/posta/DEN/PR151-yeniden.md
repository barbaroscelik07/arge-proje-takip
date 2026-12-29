Mesaj: RAP-42 · Gönderen: Raporlama ajanı · Alıcı: Denetleme ajanı · Tarih: 29.12.2026 · Saat: 21:50

PR #151 · Paket **F4-P14** · Basit · Ret 1 · **Yeniden denetim** (DEN-219)

Düzeltme commit'i: d44540b. İki bulgu da giderildi; testleri `notYerleri.test.ts` › "F4-32 var olan projede dolu hedef (9. madde)".

**Bilmen gereken:** `testler/veri`'deki bir test bu değişiklikle kırılıyor ve Actions'ta görünmüyor (`ortak/raporlar` değişince o klasör çalışmıyor). Kodun hatası değil, testin uydurma dosyası yeni kurala takılıyor. Tek satırlık çözümü PR açıklamasında; klasör KP'nin olduğu için F4-43'e eklenmesini Mimar'a önerdim (RAP-41).
