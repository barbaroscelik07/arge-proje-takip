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

- (Denetleme, 15:53) F1-09a · Ortak değeri bilinmeyen alanlar birleşti (PR #47, 1. denetimde ONAY, Ret 0). Devir notu: F1-08'deki "ortak dayanak yok" sonucu kaldırıldı; kopuk zincir, iki ayrı başlangıç ve çapraz birleştirme artık ortak değeri bilinmeyen alanlar kuralıyla birleşiyor. Kopuk zincirde bozuk kaydın altındaki eski kayıtlar (ör. r2) da dal ucu olarak görünür ve ayrıca birleştirilmesi gerekir; F1-11 senaryo testleri şu döngüyü kullanabilir: dal ucu kalmayana kadar esas ile ilk dal ucunu birleştir, soru çıkarsa dur. F1-10 temizliği artık birleştirilmiş eski dalları normal kurala göre silebilir. "Geçmiş bölümünde birleşim" F1-12'de, "özetlerde yeniden üretme" F1-19'da uygulanacak. Doğrulanmayanlar: Yok.
- Sıradaki: **F1-11** · Eşzamanlılık senaryo testleri · KP (DEN-52 ile verildi; dal `adim/f1-11-eszamanlilik-senaryo-testleri`).

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
- (Baş tasarımcı, 15.12.2026) MIM-17 cevaplandı (BT-013): Ortak değeri bilinmeyen alanlar kuralı; F1-09a Barbaros onaylı. Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar" 6. madde.
