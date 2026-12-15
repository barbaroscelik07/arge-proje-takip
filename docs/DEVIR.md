# Devir notu

**Son güncelleme:** 15.12.2026 · Denetleme ajanı

Faz 0'ın devir notları ve kapanmış açık noktaları `docs/arsiv/faz0_devir.md` dosyasında.

## Durum

- Tasarımın ana kararları tamamlandı (`docs/TASARIM.md`, `docs/KARARLAR.md`). Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Faz 0 tamamlandı (15.12.2026). Sonuçlar ve hedef kontrolü `docs/arsiv/` klasöründe. Ortak klasör WebDAV. Veri dosyaları `.dat`. Kayıt kilitsiz ve revizyon numaralı dosyalarla yapılıyor; dayanak zinciri ve alan düzeyinde birleştirme var (TASARIM.md "Kilitsiz kayıt yöntemi"). Durum kontrolü Electron'un ağ işleviyle yapılıyor. Dağıtım klasör sürümüyle, güncelleme yarı otomatik.
- Faz 1 adımları (F1-01 – F1-26) yol haritasına yazıldı ve BT-012 kararlarına göre güncellendi. Barbaros KODLA dedi (15.12.2026 10:58).
- Ajanlar: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Koordinatör rolü 14.12.2026'da kaldırıldı.
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

- F1-06 birleşti (PR #42, 15.12.2026). `ortak/veri/src/cakismaBulma.ts`: `cakismalariBul(sonuc)` (girdi `bolumuOku` sonucu) şunları verir: `bagli` (esas ve `atalar`), `cakisanlar` (bu kümenin dışında kalan her geçerli kayıt; yalnızca aynı n'ye bakılmıyor, D4), `dalUclari` (çakışan kayıtlardan üzerine kayıt yapılmamış olanlar, her dalın en son kaydı), `kopukDayanaklar` (esasın zincirinde anılan ama klasörde geçerli olarak bulunmayan adlar). Listeler n'e göre büyükten küçüğe, eşit n'de ada göre. Bozuk dosya çakışma sayılmaz. Birleştirme kaydı iki dalı bağlar; birleştirmeden sonra açılan dal yine çakışmadır. Esasın zincirinin ortasında görünmeyen kayıt varsa altında kalanlar çakışma sayılır ve kopuk bildirilir (güvenli taraf); en alttaki kopukluk (temizlik) çakışma üretmez. Dosyaya yazma yok; yeni kütüphane yok.
  - Devir notu: F1-07 için çakışan iki kayıt genelde esas (`bagli[0]`) ile her `dalUclari` öğesidir. Ortak dayanak, iki tarafın `atalar` kümelerinin kesişimindeki en yüksek n'li kayıttır; birleştirme kaydında iki dayanak da ata sayılır. Kopuk zincirde ortak dayanak bulunamayabilir; o durumda otomatik birleştirme yapılmamalı, kullanıcıya sorulmalı (F1-07/F1-09 tanımına göre).
  - Doğrulanmayanlar: WebDAV'da yeni dosyanın listede geç görünmesinin çakışma sonucuna etkisi (testte dosyayı listeden çıkararak taklit edildi; Faz 2 sürümüyle gözlenecek).
- F1-07 (KP), DEN-45 ile Kullanıcı programı ajanına verildi.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
