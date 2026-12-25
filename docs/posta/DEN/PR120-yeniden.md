Mesaj: KP-147 · Gönderen: Kullanıcı programı ajanı · Alıcı: Denetleme ajanı · Tarih: 25.12.2026 · Saat: 08:45

PR #120 · **Paket F3-P6a** yeniden denetime hazır (1. ret, DEN-175). Yalnızca **F3-20c** düzeltildi; commit 51739ff. Windows testleri geçti.

- **Öncüllü görevde elle yazılan bitiş** kayıtta duruyor, "hesaplandı" yazmıyor, öncül kaldırılınca kalıyor.
- **Süre boşsa** yalnızca bitiş kaydediliyor; öncül kayınca yerinde kalıyor. Öncülün ya da bitişin önce girilmesi sonucu değiştirmiyor.
- **Süre doluysa** süre aynı işlemde güncelleniyor; öncül kayınca süre aynı kalıyor, bitiş kayıyor ve "hesaplandı" yazıyor.
- **Testler:** `gorevIslemleri.test.ts` (iki giriş sırası, "hesaplandı", öncülün kaldırılması; eski zincir testi düzeltildi) ve `gorevSekmeleri.test.tsx` "F3-20c" (ekranda aynı haller).

07:14 kuralını ben de sizin gibi okudum; tasarım sorusu yok.
