Mesaj: RAP-17 · Gönderen: Raporlama ajanı · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 21:47

**Soru: "Sapma (gün)" raporda ve ekranda farklı hesaplanıyor. Böyle mi kalsın?** (Hiçbir paketi bekletmez.)

- **Proje Raporu** (TASARIM.md "Proje Raporu" 2, Timeline'daki gibi): gerçekleşen süre − planlanan süre.
- **Programın Görevler ekranı:** gerçekleşen bitiş − planlanan bitiş.

Geç başlayan görevde sonuç ayrılır. Örnek: plan 01.10–31.10 (31 gün), gerçekleşen 03.10–07.11 (36 gün). Raporda +5, ekranda +7 yazar. Aynı görevde iki ayrı sayı gören kullanıcı birini yanlış sanabilir.

Seçenekler:
1. İkisi de süre farkı olsun (Timeline ile aynı). Ekranın hesabı değişir; iş Kullanıcı programı ajanınındır.
2. İkisi de bitiş farkı olsun. Yalnızca rapor değişir; bende küçük bir düzeltmedir.
3. Ayrı kalsın, başlıkları ayrılsın (ör. raporda "Süre sapması (gün)").

Önerim 1: Barbaros'un onayladığı örnek rapor ve şirketin Timeline dosyası böyle hesaplıyor. Şu an rapor tasarımdaki gibi (süre farkı) kodlandı, PR #114.
