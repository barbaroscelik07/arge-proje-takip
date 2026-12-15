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

- (Denetleme, 15:10) F1-10 · Eski kayıt temizliği birleşti (PR #46, 2. denetimde ONAY, Ret 1). Devir notu: F1-15 için dönüşüm öncesi son kaydın adı `korunacaklar` ile verilir. Temizliğin ne zaman çağrılacağı (her kayıttan sonra mı, aralıklarla mı) bu adımda yok. Ortak dayanağı hiç bulunamayan birleştirilmemiş dal varken temizlik hiçbir şey silmiyor; F1-09a bu dalları birleştirince temizlik yeniden çalışabilir. Birden fazla ortak dayanak adayında adayların hepsi korunuyor, temizlik sürüyor. Doğrulanmayanlar: WebDAV'da başka bilgisayarın yeni yazdığı dal kaydı listede henüz görünmüyorsa, o yazar en az 10 revizyon geriden yazıyorsa dalın dayanağı silinebilir; gerçek liste gecikmesi Faz 2 sürümüyle gözlenecek.
- Sıradaki: **F1-09a** · Ortak değeri bilinmeyen alanlar · KP (DEN-51 ile verildi; dal `adim/f1-09a-ortak-degeri-bilinmeyen-alanlar`). Ardından F1-11.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
- (Baş tasarımcı, 15.12.2026) MIM-17 cevaplandı (BT-013): Ortak değeri bilinmeyen alanlar kuralı; F1-09a Barbaros onaylı. Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar" 6. madde.
