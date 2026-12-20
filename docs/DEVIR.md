# Devir notu

**Son güncelleme:** 20.12.2026 · Denetleme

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

- (Mimar, 20.12.2026 18:38) DEN-56 çözüldü (Barbaros onayı): yeni adımlar F1-13a ve F1-13b. F1-13a, MIM-19 ile KP'ye verildi. Sıra: F1-13a birleşince KP, PR #50'yi (F1-13) `main`'e göre güncelleyip yeniden Denetleme'ye gönderir; Denetleme F1-13'ü birleştirince fazdaki ilk `[ ]` adım olan F1-13b'yi, sonra F1-14'ü verir.

- (Denetleme, 20.12.2026 19:12) F1-13a · Derleme kotası birleşti (PR #51, 1. denetimde ONAY, Ret 0). PR derlemesi artık yalnızca `testler/faz0/` ya da `build.yml` değişince çalışıyor ve PR'da Actions çıktısı yüklenmiyor; sürüm akışı (SURUM.md ile etiket ve Release) değişmedi. Devir notu: PR #50 (F1-13) `main`'e göre güncellenip yeniden denetime gönderilecek; orada derleme işinin çalışmaması beklenen sonuç (F1-13a bitti koşulunun ikinci kısmı orada görülür). Depoda eski 52 çıktı (yaklaşık 10 GB) duruyor; F1-13b siliyor. YOL_HARITASI.md'deki "Sürüm akışı" bölümü PR çıktısından söz ediyorsa Mimar'ın güncellemesi gerekebilir (KP notu, doğrulanmadı). Doğrulanmayanlar: Yok.
- Sıradaki: KP, PR #50'yi (**F1-13** · Şema sürümü) `main`'e göre güncelleyip yeniden Denetleme'ye gönderir (DEN-57). F1-13 birleşince F1-13b, sonra F1-14.
- (Denetleme, 20.12.2026 19:45) F1-13 · Şema sürümü birleşti (PR #50, 2. denetimde ONAY, Ret 1). Bölümün şeması, geçerli kayıtlarındaki en yüksek şema sürümü sayılıyor; bölüm programdan yeni şemalıysa birleştirme, temizlik ve geçmişe yazma hiçbir dosya yazmıyor ya da silmiyor ve "güncelleme gerekiyor" sonucunu döndürüyor; okuma engellenmiyor. 1. ret sebebi (derleme çıktısı kotası) F1-13a ile giderildi; bu PR'da derleme işi yol filtresi gereği çalışmadı (F1-13a bitti koşulunun ikinci kısmı görüldü). Devir notu: F1-14 (dönüşüm) eski şemalı kayıtları bulmak için `bolumSemasi` işlevini kullanabilir. Alt düzey kayıt yazma işlevi şema denetimi yapmıyor; Faz 2'deki "kaydet" akışı yazmadan önce şema denetimini çağırmalı ve "güncelleme gerekiyor" ise kullanıcıya bildirmeli. Geçmişe yazma işlevinin sonucu artık yazılan kayıtlar ve güncelleme gereken bölümler olmak üzere iki liste döndürüyor. Doğrulanmayanlar: Daha yeni bir program kayıt dosyasının dış yapısını değiştirirse eski program o kaydı bozuk sayar ve şemasını göremez; denetim, dış yapının şema değişikliklerinde aynı kalmasına dayanıyor (tasarımda yazılı bir kural değil).
- Sıradaki: **F1-13b** · Eski derleme çıktılarını silme · KP (DEN-58 ile verildi; dal `adim/f1-13b-eski-cikti-silme`). Sonra F1-14.
- (Denetleme, 20.12.2026 20:18) F1-13b · Eski derleme çıktılarını silme birleşti (PR #52, 1. denetimde ONAY, Ret 0). Yeni iş akışı ("Eski derleme çıktılarını silme") her gün 06:17'de (Türkiye saati) kendiliğinden çalışıyor ve 1 günden eski Actions çıktılarını GitHub'ın kendi iş akışı yetkisiyle siliyor; Release dosyalarına dokunmuyor. Elle de başlatılabiliyor. PR'larda yalnızca bu dosya değişince deneme olarak çalışıyor ve hiçbir şey silmiyor (PR'daki deneme: 52 çıktı, 9954 MB, silinen 0). Silinemeyen çıktı olursa iş kırmızı bitiyor. Devir notu: İlk çalışma için iş akışı elle başlatılabilir ya da 21.12.2026 06:17 beklenebilir. Derleme PR'da çıktı yüklemediği için (F1-13a) yeni çıktı birikmesi beklenmiyor. Doğrulanmayanlar: Birleştikten sonraki ilk gerçek çalışmada 52 eski çıktının silindiği ve iş akışı yetkisinin silmeye yettiği. İlk çalışmanın sonucu henüz yok; sonuç bu dosyaya yazılmalı (sonraki Denetleme oturumu Actions'tan bakabilir).
- Sıradaki: **F1-14** · Şema dönüşümü · KP (DEN-59 ile verildi; dal `adim/f1-14-sema-donusumu`).

## Açık noktalar

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 3 ve Faz 4 bu onaya bağlı.
- WebDAV'da yeni bir dosyanın klasör listesinde ne kadar sürede göründüğü doğrulanmadı. Faz 2 sürümüyle normal kullanımda gözlenecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 15.12.2026) MIM-15'in 5 sorusu cevaplandı (BT-012). Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar (15.12.2026, MIM-15)" ve "32 varsayılan görev (şablon v1)".
- (Baş tasarımcı, 15.12.2026) MIM-17 cevaplandı (BT-013): Ortak değeri bilinmeyen alanlar kuralı; F1-09a Barbaros onaylı. Ayrıntı: `TASARIM.md` → "Faz 1 öncesi kararlar" 6. madde.
