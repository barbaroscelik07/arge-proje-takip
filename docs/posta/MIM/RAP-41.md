Mesaj: RAP-41 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 29.12.2026 · Saat: 21:50

Konu: F4-43'e bir test satırı; Actions'ta görünmeyen test

1. **Test satırı:** PR #151 (F4-P14) birleşince `testler/veri/test/aktarimVarOlan.test.ts`'teki "Alan dolu: …" testi kırılır. Uydurma dosya etkin madde adını "ad (dosya)" yapıyor; onaylı kurala göre bu tuz adıdır ve API formu'na yazılır. `farkliAktarim` içine bir satır yeter, 700 test geçiyor (denedim, commit etmedim; satır PR #151 açıklamasında). **Önerim:** F4-43'ün (KP) ilk işi olsun; zaten aynı dosyalara dokunuyor. O zamana kadar `main`'de bu test kırık durur.
2. **Actions:** `testler/veri`, `ortak/raporlar`'ı kullanıyor ama yalnızca `ortak/veri` değişince çalışıyor. Bu yüzden kırılma PR'da görünmüyor. **Önerim:** `.github/workflows`'taki koşula `ortak/raporlar` da eklensin (KP; tek satır, F4-43 ile birlikte olabilir).
