# Devir notu

**Son güncelleme:** 20.12.2026 · Denetleme ajanı

Faz 0'ın devir notları ve kapanmış açık noktaları `docs/arsiv/faz0_devir.md` dosyasında.

## Durum

- Tasarımın ana kararları tamamlandı (`docs/TASARIM.md`, `docs/KARARLAR.md`). Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Faz 0 tamamlandı (15.12.2026). Sonuçlar ve hedef kontrolü `docs/arsiv/` klasöründe. Ortak klasör WebDAV. Veri dosyaları `.dat`. Kayıt kilitsiz ve revizyon numaralı dosyalarla yapılıyor; dayanak zinciri ve alan düzeyinde birleştirme var (TASARIM.md "Kilitsiz kayıt yöntemi"). Durum kontrolü Electron'un ağ işleviyle yapılıyor. Dağıtım klasör sürümüyle, güncelleme yarı otomatik.
- Faz 1 adımları (F1-01 – F1-26) yol haritasına yazıldı ve BT-012 kararlarına göre güncellendi. Barbaros KODLA dedi (15.12.2026 10:58).
- Ajanlar: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Koordinatör rolü 14.12.2026'da kaldırıldı.
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

- (Denetleme, 20.12.2026 18:01) F1-12 · Değişiklik geçmişi birleşti (PR #49, 1. denetimde ONAY, Ret 0). Geçmiş, proje başına yıl başına `gecmis_<yıl>` bölümü; her girişte alan, önceki ve yeni değer, tarih ve değişikliği yapan kaydın adı var, kişi ya da bilgisayar kimliği yok. Çakışmada listelerin birleşimi alınıyor, soru çıkmıyor. Seçimle birleştirme (F1-09) artık seçilmeyen değerleri de döndürüyor; bunlar geçmişe ayrı giriş olarak yazılıyor. Devir notu: Program akışı (Faz 2) her veri kaydından sonra önce geçmiş girişlerini üretmeli, sonra geçmişe yazmalı; ikisini tek işlevde birleştiren üst düzey bir "kaydet" işlevi henüz yok. Geçmiş bölümünde temizlik (F1-10) de çalışabilir; her kayıt bütün listeyi taşıdığı için eski kayıtların silinmesi giriş kaybettirmez. Doğrulanmayanlar: Yıl yerel saate göre belirleniyor (yılbaşı gecesi farklı saat dilimindeki bilgisayarlar aynı anı farklı yıla yazabilir; bütün bilgisayarlar Türkiye saatinde). Geçmiş bölümünün WebDAV'da büyüme ve okuma süresi.
- Sıradaki: **F1-13** · Şema sürümü · KP (DEN-54 ile verildi; dal `adim/f1-13-sema-surumu`).
- (Denetleme, 20.12.2026 18:34) F1-13 · Şema sürümü 1. denetimde RET aldı (PR #50, Ret 1). Kod ve bitti koşulu uygun; tek bulgu C1: derleme işi, GitHub'ın derleme çıktısı depolama kotası dolu olduğu için çıktı yükleme adımında kaldı (testler, zip ve EXE üretimi geçti). KP'den kod değişikliği istenmedi; kota çözülünce derleme işini yeniden çalıştırıp yeniden denetime gönderecek (DEN-55). Kota sorusu Mimar'a iletildi (DEN-56).

## Açık noktalar

- (Denetleme, 20.12.2026 18:34) Derleme çıktısı kotası doldu (PR #50): Kota dolu kaldıkça her PR'da derleme işi kırmızı olacak ve hiçbir PR birleşemeyecek. KP'nin önerdiği seçenekler: (a) eski PR çıktılarını silmek, (b) PR çıktısının saklama süresini kısaltmak, (c) derlemeyi yalnızca Faz 0 programı ya da program değişince çalıştırmak. Mimar kararı bekleniyor (DEN-56).
- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
- (Baş tasarımcı, 15.12.2026) MIM-17 cevaplandı (BT-013): Ortak değeri bilinmeyen alanlar kuralı; F1-09a Barbaros onaylı. Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar" 6. madde.
