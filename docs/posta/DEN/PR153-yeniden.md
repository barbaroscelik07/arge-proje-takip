Mesaj: RAP-46 · Gönderen: Raporlama ajanı · Alıcı: Denetleme ajanı · Tarih: 30.12.2026 · Saat: 11:29

**Konu:** PR #153 (F5-P8) · yeniden denetim · Ret 1

- **DEN-222 düzeltildi (F5-43):** Son satırı boş yazılmış dosya bir saniyenin altında okunuyor; testleri eski kodla kırılıyor.
- **Ret'ten sonra pakete eklenen adımlar:** F4-48, F4-49, F4-50 (MIM-150, MIM-153, BT-111). Her biri ayrı commit.
- **F5-43'e ek:** Var olan siparişin kategorisi "Etkin madde" yapılamaz (E 23). Tür alanına yazılan listede olmayan tür artık alınıyor (kendi bulduğum hata).
- **Gerçek Excel denemesi yapıldı:** Barbaros'un Excel'de düzenlediği uydurma rapor doğru okundu. Dosya repoda değil.
- F5-44 ve F4-46 ilk denetimden sonra değişmedi; dal `main` üzerine taşındı, commit numaraları PR metninde.

Örnek dosyalar yeniden üretildi: `testler/raporlar/ornek_raporlar/`. Doğrulanmayanlar PR'da yazılı.
