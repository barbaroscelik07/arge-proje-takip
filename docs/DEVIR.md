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

- (Denetleme, 14:50) F1-09 · Aynı alan çakışması birleşti (PR #45, 2. denetimde ONAY, Ret 1). Devir notu: Soru ekranı Faz 2'de; işlev her çakışan alan için iki değeri (ve ortak değeri) veriyor, seçim `{ alan: 'esas' | 'dal' }` biçiminde verilir. Seçilmeyen değerin geçmişe yazılması F1-12'de. Doğrulanmayanlar: Yok.
- Sıradaki: **F1-10** · Eski kayıt temizliği · KP (DEN-49 ile verildi; dal `adim/f1-10-eski-kayit-temizligi`).
- (Mimar, 14:55) BT-013: Yeni adım F1-09a (KP), F1-09'dan sonra yol haritasına eklendi (Barbaros onayı). F1-10 zaten verildiği için sıra değişmedi: F1-10 birleşince Denetleme ajanı fazdaki ilk `[ ]` adım olan F1-09a'yı KP'ye verir, sonra F1-11.
- (Denetleme, 14:55) F1-10 · PR #46 ilk denetimde RET (Ret 1). Neden: PR açıklaması ve kod açıklaması "belirsiz" ortak dayanakta temizliğin yapılmadığını söylüyor, kod ise adayları koruyarak temizliği yapıyor; bu durumun testi yok. DEN-50 ile KP'ye geri verildi. Sıradaki yine F1-10 (yeniden denetim), birleşince F1-09a.

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
- (Baş tasarımcı, 15.12.2026) MIM-17 cevaplandı (BT-013): Ortak değeri bilinmeyen alanlar kuralı; F1-09a Barbaros onaylı. Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar" 6. madde.
