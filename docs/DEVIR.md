# Devir notu

**Son güncelleme:** 15.12.2026 · Mimar

## Durum

- Tasarımın ana kararları tamamlandı. Ayrıntılar `docs/TASARIM.md` ve `docs/KARARLAR.md` dosyalarında.
- Arayüz tasarımları Claude Design sayfasında duruyor: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB. Seçilen tasarım A4. Proje kartının Görevler ve Milestone ekranları çizildi.
- Repo kuruldu. Logo `ortak/arayuz/logo/` klasöründe, diyagramlar ve arayüz örneği `docs/gorseller/` klasöründe.
- `arge-durum` reposunda `durum.txt` dosyası var ve içinde `OK` yazıyor.
- Mimar oturumu tamamlandı:
  - `ajanlar/` klasöründe altı talimat dosyası var: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme. Koordinatör dosyası 14.12.2026'da kaldırıldı (BT-005); işleri Denetleme ajanına ve Mimar'a dağıtıldı.
  - Denetleme ajanının sabit başlatma mesajı `docs/DENETIM.md` dosyasının başında. Yol haritasında her adımın PR numarası ve ret sayısı yazılı.
  - Denetim listesi `docs/DENETIM.md` dosyasında.
  - Faz 0, 31 adıma bölündü (`docs/YOL_HARITASI.md`): 23 kodlama ve sürüm adımı, 6 şirket denemesi (Barbaros), kapanış ve hedef kontrolü.
  - (BT-002) Talimat dosyalarına `docs/HEDEF.md`, sapma işaretleri, Koordinatör için faz sonu hedef kontrolü ve Denetleme için kapsam dışı reddi eklendi. F0-05 adımına imza yazısı eklendi.
  - Birleşmiş olan `kurulum/dokumanlar` dalı silinemedi: Mimar oturumunun GitHub bağlantısı dal silmeye izin vermedi (git push reddedildi, GitHub API yazma yetkisi yok). Karar (13.12.2026): dal olduğu gibi kalır.
  - (BT-003, BT-004, 14.12.2026) Kısaltılmış mesaj akışı, `[d]` (denetimde) işareti, geliştirme araçları kuralı ve internete bağlanmama kuralı talimat dosyalarına ve denetim listesine (A7, F5) işlendi.
- F0-01 birleşti (PR #1, squash, 14.12.2026). `testler/faz0/` altında Electron + React + TypeScript iskeleti var.
- F0-23 tamamlandı (14.12.2026). `docs/SURUM.md` dosyasına `surum: 0.0.2` yazıldı; "Derleme" iş akışı (run 49273342267) yeşil; `v0.0.2` etiketi ve Release oluştu: https://github.com/barbaroscelik07/arge-proje-takip/releases/tag/v0.0.2 . Release'te `arge-faz0-test-0.0.2.zip` ve `arge-faz0-test-0.0.2-portable.exe` var.
- F0-22 birleşti (PR #22, squash, 14.12.2026). `testler/faz0/package.json` ve `package-lock.json` dosyalarında sürüm 0.0.2; yeni test pencerede "Sürüm 0.0.2" yazısını ve zip'e giren `surum.json` dosyasının 0.0.2 olduğunu doğruluyor. Actions: test programı 85/85, milestone işlevi 7/7, derleme yeşil (portable EXE `arge-faz0-test-0.0.2-portable.exe`). Devir notu (KP): `build.yml` sürüm isteğini paket sürümüyle karşılaştırıyor, ikisi F0-23 için eşleşiyor; F0-28'de v0.0.1 programı ağdaki `faz0_test\surum\` klasöründe bu sürümün zip'ini bulunca 0.0.2'ye geçecek. Doğrulanmadı: v0.0.2 Release'i (F0-23).
- F0-21 tamamlandı (14.12.2026). `docs/SURUM.md` dosyasına `surum: 0.0.1` yazıldı; "Derleme" iş akışı (run 49269170666) yeşil; `v0.0.1` etiketi ve Release oluştu: https://github.com/barbaroscelik07/arge-proje-takip/releases/tag/v0.0.1 . Release'te `arge-faz0-test-0.0.1.zip` ve `arge-faz0-test-0.0.1-portable.exe` var. F0-03'teki "Release kısmı doğrulanmadı" maddesi böylece doğrulandı.
- F0-20 birleşti (PR #21, squash, 14.12.2026). Test programında "MILESTONE testi" düğmesi var: kullanıcı xlsx dosyasını seçer; F0-19 işlevi (kopyalanmadan) "PM Şablon" sayfasına B3 = "ÜRÜN ADI:", C9 ve C10 = deneme metni yazar; çıktı `C:\ARGE_Takip\faz0_cikti\<seçilen ad>_faz0_<tarih>_<saat>.xlsx` dosyasına kaydedilir; seçilen dosyanın özeti önce ve sonra karşılaştırılır. Actions: test programı 82/82, milestone işlevi 7/7, derleme yeşil. Doğrulanmadı: gerçek MILESTONE.xlsx'te C9 ve C10'un uygun hücreler olduğu; gerçek dosyada faz oklarının korunması ve çıktının Excel'de açılması (F0-29); Windows'ta `C:\ARGE_Takip\faz0_cikti\` klasörüne yazma izni. Squash commit başlığına GitHub'ın eki "(#21)" girdi; önceki birleştirmelerde bu ek yoktu.
- F0-19 birleşti (PR #20, squash, 14.12.2026). `testler/faz0_milestone/` klasöründe xlsx dosyasının seçilen sayfasındaki hücrelere XML düzeyinde değer yazan ve sonucu yeni bir dosyaya kaydeden işlev var. Yalnızca Node.js'in yerleşik modüllerini kullanıyor; değişmeyen parçalar (çizimler, biçimler) bayt bayt kopyalanıyor; metin satır içi metin olarak yazılıyor, hücre biçimi korunuyor; formüllü hücreye yazınca formül siliniyor ve `calcChain.xml` kaldırılıyor; paylaşılan formülün ana hücresine yazmak açık hata veriyor; kaynak dosyaya yazılmıyor. Actions'taki "Faz 0 milestone işlevi (Windows)" işi ilk kez çalıştı ve 7/7 geçti (F0-18a'daki "doğrulanmadı" maddesi böylece doğrulandı). Doğrulanmadı: çıktının Microsoft Excel'de onarım uyarısı vermeden açılması; gerçek MILESTONE.xlsx'te paylaşılan formül, sayfa XML'inde önek ya da ZIP64 olup olmadığı (ZIP64 açık hatayla reddediliyor). F0-20 ve şirket denemesinde görülecek.
- F0-18a birleşti (PR #19, squash, 14.12.2026). `test.yml`'de iki yeni iş var: "Faz 0 milestone klasörü var mı" (Ubuntu'da `testler/faz0_milestone/package.json` var mı diye bakar) ve "Faz 0 milestone işlevi (Windows)" (Node 22, `npm ci`, `npm test`; dosya yoksa atlanır). Bu PR'da yeni iş atlandı, diğer işler yeşil (78/78). Doğrulanmadı: `package.json` varken işin çalışması (ilk kez F0-19'un PR'ında).
- F0-18 birleşti (PR #18, squash, 14.12.2026). Sürüme geçiş iki yoldan çalışıyor. Yol 1: klasör seçilince kopyalamadan sonra "Sürüme geçiş" testi `C:\ARGE_Takip\` altındaki en yeni tamamlanmış `v<sürüm>` klasörünü buluyor; listede "v0.0.2 başlatılıyor; bu program 3 saniye içinde kapanacak" yazıyor, 3 saniye sonra yeni sürüm ayrı işlem olarak başlatılıyor ve program kapanıyor. Yol 2: eski sürüm açılınca pencere açılmadan aynı arama yapılıyor ve yeni sürüme geçiliyor; arama hata verirse program normal açılıyor. Yarım kopyalar (`.kopyalaniyor_`), exe'siz klasörler ve sürüm adı taşımayan klasörler atlanıyor; yeni sürüm kendinden yenisini bulmadığı için döngü yok. Windows testleri 78/78 geçti. Doğrulanmadı: Windows'ta gerçek geçiş (yeni exe'nin başlatılması, eskisinin kapanması, Windows Defender ya da kurumsal kısıtlamalar; F0-28); yeni sürüm başlatılamazsa eski program bunu bildirmeden kapanır, ikinci açılışta aynısı tekrar eder; portable EXE ile geçiş denenmedi (F0-25).
- F0-17 birleşti (PR #17, squash, 14.12.2026). Klasör seçilince test sırasının sonunda, ağdaki sürüm çalışan sürümden yeniyse `faz0_test\surum\` klasörü `C:\ARGE_Takip\v<sürüm>\` klasörüne kopyalanıyor. Kopya önce `v<sürüm>.kopyalaniyor_<kimlik>` adına yapılıp bitince asıl ada çevriliyor; sonra kaynakla dosya listesi, boyut ve SHA-256 özeti karşılaştırılıyor. Klasör zaten varsa yeniden kopyalanmıyor, yalnızca aynı olduğu kontrol ediliyor. Kopyalama süresince `.asar` desteği geçici olarak kapatılıyor. Windows testleri 72/72 geçti. Doğrulanmadı: Windows'ta `C:\ARGE_Takip\` altına yazma izni ve gerçek ağ klasöründen kopyalama süresi; paketlenmiş Windows programında kopyalama; `.asar` desteği kapalıyken aynı anda çalışan başka bir testin etkilenmesi.
- F0-16 birleşti (PR #16, squash, 14.12.2026). Klasör seçilince test sırasının sonunda `faz0_test\surum\surum.json` okunuyor ve çalışan sürümle karşılaştırılıyor; listede "çalışan: x, ağdaki: y" ve durum (ağdaki sürüm eski / sürüm aynı / yeni sürüm var) görünüyor. Dosya yoksa test "ağda sürüm yok" ile kalıyor. Windows testleri 66/66 geçti. Doğrulanmadı: paketlenmiş Windows programında çalışan sürümün `package.json` sürümüne eşit okunması (F0-24); gerçek ağ klasöründe okuma.
- F0-15 birleşti (PR #15, squash, 14.12.2026). Klasör seçilince test sırasının sonunda `arge-durum` reposundaki `durum.txt` Node.js ile okunuyor (10 sn zaman aşımı); listede içerik (OK/OFF) ve süre görünüyor. Ulaşılamazsa "erişilemedi" yazılıyor, nedeni hata sütununda görünüyor ve program çalışmaya devam ediyor. OFF görülünce kapanma yok (Faz 7). Windows testleri 60/60 geçti. Doğrulanmadı: şirket ağından erişim (ara sunucu/proxy varsa "erişilemedi" olabilir); ulaşılamayan durum pencereli programda denenmedi.
- F0-14 birleşti (PR #14, squash, 14.12.2026). Klasör seçilince 100 özet üretiminden sonra `faz0_test/projeler/*/ozet.json` dosyaları sırayla okunup çözülüyor; listeleme, okuma ve çözme süresinin toplamı ms olarak ölçülüyor. Sonuç listede "100 özet okuma" satırı (Linux denemesinde 30 ms). 100 değil ya da bozuk özet varsa test kalıyor. Windows testleri 53/53 geçti. Doğrulanmadı: gerçek ağ klasöründeki okuma süresi (asıl değer şirket denemesinde çıkacak); dosyalar aynı anda okunursa sürenin kısalması denenmedi.
- F0-13 birleşti (PR #13, squash, 14.12.2026). Klasör seçilince diğer testlerden sonra `faz0_test/projeler/` altına uydurma verili 100 proje klasörü (`P-0001` … `P-0100`) ve her birine `ozet.json` yazılıyor; dosyalar silinmiyor, her çalışmada üstüne yazılıyor. Sonuç listede "100 özet üretimi" satırı. Windows testleri 49/49 geçti. Doğrulanmadı: gerçek ağ klasöründe 100 dosyanın yazılma süresi; `ozet.json` alanları gerçek programın özet biçimi değil (tasarımda tanımlı değil, Faz 1'de belirlenecek), yalnızca F0-14 için uydurma veri.
- F0-12 birleşti (PR #12, squash, 14.12.2026). Test ekranında "Eşzamanlı yazma" düğmesi var: 60 saniye boyunca `faz0_test/eszamanli/sayac.json` sayacı kilit, revizyon numarası ve geçici dosya + ad değiştirme ile artırılıyor; sonunda listede "bu bilgisayar: N artış, dosyadaki toplam: M" satırı görünüyor. İki ayrı işlemle testte toplam, artışların toplamına eşit; çakışma 0. Windows testleri 45/45 geçti (denetimde ikinci kez çalıştırıldı, yine geçti). Doğrulanmadı: iki ayrı bilgisayardan gerçek ağ klasöründe (SMB) eşzamanlı yazma (F0-27); Windows'taki ilk hatanın kesin sebebi; Windows'ta silinmekte olan kilit dosyasının `EPERM` vermesi ve virüs tarayıcısının ad değiştirmeyi engellemesi.
- F0-11 birleşti (PR #11, squash, 14.12.2026). Klasör seçilince kilit testinden sonra kilit süre aşımı testi de çalışıyor: süreden eski tarihli bir kilit dosyası yazılıyor, kilit süre aşımıyla düşürülüp alınıyor ve bırakılıyor; dosyalar sonunda siliniyor. Sonuç listede "Kilit süre aşımı" satırı. Süre aşımı 30 saniye. Windows testleri 37/37 geçti. Doğrulanmadı: 30 saniyenin uygunluğu; iki programın aynı anda takılı kilidi düşürmesi (testte oluşturulmadı); gerçek ağ klasöründe (SMB) dosya taşıma ve dosya zamanı; bilgisayar saatleri 30 saniyeden fazla farklıysa kilidin erken ya da geç düşmesi.
- F0-10 birleşti (PR #10, squash, 14.12.2026). Klasör seçilince okuma/yazma ve ad değiştirme testlerinden sonra kilit testi de çalışıyor: kilit dosyası alınıyor, kilit varken ikinci deneme reddediliyor, bırakılınca yeniden alınabiliyor; dosya sonunda siliniyor. Sonuç listede "Kilit" satırı. Windows testleri 31/31 geçti. Doğrulanmadı: gerçek ağ klasöründe (SMB/UNC) iki bilgisayar arasında kilidin çalışması (F0-12 ve şirket denemesi).
- F0-09 birleşti (PR #9, squash, 14.12.2026). Klasör seçilince okuma/yazma testinden sonra ad değiştirme testi de çalışıyor: içerik geçici dosyaya yazılıp asıl ada çevriliyor, sonra var olan dosyanın üstüne ad değiştirme deneniyor; dosyalar sonunda siliniyor. Sonuç listede "Ad değiştirme" satırı. Windows testleri 25/25 geçti. Doğrulanmadı: gerçek ağ klasöründe (UNC) üstüne ad değiştirme ve süresi (F0-26).
- F0-08 birleşti (PR #8, squash, 14.12.2026). Klasör seçilince okuma/yazma testi kendiliğinden çalışıyor: `faz0_test` içine dosya yazılır, geri okunur, karşılaştırılır, silinir; sonuç listede "Okuma/yazma" satırı. Windows testleri 22/22 geçti. Doğrulanmadı: gerçek ağ klasöründe (UNC) sonuç ve süre (F0-26); okunan içeriğin farklı çıktığı durum testte oluşturulmadı.
- F0-07 birleşti (PR #7, squash, 14.12.2026). Test ekranında sonuç listesi var: tek, salt okunur, seçilip kopyalanabilir metin kutusu; her test bir satır (ad | Geçti/Kaldı | süre ms | hata metni varsa). Sonuç yokken "Henüz sonuç yok." yazıyor. Windows testleri 19/19 geçti. Doğrulanmadı: kutunun Windows ekranında görünmesi ve metnin kopyalanması (F0-24/F0-26).
- F0-06 birleşti (PR #6, squash, 14.12.2026). Açılışta ağ klasörü seçim ekranı var; seçilen klasörde `faz0_test` alt klasörü açılıyor, yol seçilmeden test ekranı açılmıyor. Windows testleri 16/16 geçti. Doğrulanmadı: gerçek ağ klasörü (UNC yolu) ve Windows'taki klasör seçme penceresi (şirket denemesi, F0-26).
- F0-05 birleşti (PR #5, squash, 14.12.2026). Pencerenin alt satırında solda "Sürüm 0.0.1", sağda "Design by Barbaros ÇELİK" var; sürüm `testler/faz0/package.json` dosyasından okunuyor. Windows testleri 10/10 geçti. Windows'taki görünüm doğrulanmadı (F0-24).
- F0-04 birleşti (PR #4, squash, 14.12.2026). `build.yml` zip'e ek olarak portable EXE de üretiyor; PR'da Actions çıktısı. Release'e konması (F0-21) ve Windows'ta açılması (F0-25) doğrulanmadı.
- F0-03 birleşti (PR #3, squash, 14.12.2026). `build.yml` klasörü derleyip zip yapıyor (içinde exe ve `surum.json`); PR'da Actions çıktısı. Release kısmı doğrulanmadı (F0-21).
- F0-02 birleşti (PR #2, squash, 14.12.2026). Her PR'da `testler/faz0/` testleri Windows'ta (Actions) çalışıyor; ilk çalışma yeşil, 3/3.

## Sıradaki adım

- (Mimar, 07:24) Sohbet senkronu: Kodlama ajanının Denetleme'ye yazdığı mesaj artık başlatma mesajını içerir; Barbaros her PR için yalnızca onu yeni bir sohbete yapıştırır. PR #6 için Denetleme mesajı MIM-4 ile verildi; KP'ye kural MIM-5 ile bildirildi.

- (Mimar, 13:16) RAP-1 sapması çözüldü: yeni adım F0-18a (KP, `test.yml`'e `testler/faz0_milestone/` işi) eklendi; F0-19 ve F0-20 güncellendi; Barbaros onayladı (KARARLAR.md). Sıra: F0-18a (MIM-7 ile KP'ye verildi) → F0-19 (RAP; MIM-8 ile bekletiliyor, F0-18a birleşince Denetleme RAP'a verir) → F0-20.

- (Denetleme, 13:24) F0-18a birleşti (PR #19). Sıradaki adım F0-19 (RAP); DEN-21 ile Raporlama ajanına verildi.

- (Denetleme, 13:38) F0-19 birleşti (PR #20). Sıradaki adım F0-20 (KP); DEN-22 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 13:49) F0-20 birleşti (PR #21). Sıradaki adım F0-21 (DEN, sürüm 0.0.1); Denetleme bu oturumda yapıyor.

- (Denetleme, 13:54) F0-21 tamamlandı; v0.0.1 Release'i oluştu. Sıradaki adım F0-22 (KP, sürüm 0.0.2); DEN-23 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 14:18) F0-22 birleşti (PR #22). Sıradaki adım F0-23 (DEN, sürüm 0.0.2); Denetleme bu oturumda yapıyor.

- (Denetleme, 14:19) F0-23 tamamlandı; v0.0.2 Release'i oluştu. Barbaros'a indirme bağlantıları ve şirket denemeleri (F0-24 – F0-29) verildi; sonuçları Mimar oturumuna gönderecek. Mimar'a DEN-24 ile "Faz 0'ın kodlama ve sürüm adımları bitti" yazıldı. Sıradaki adımlar: F0-24 – F0-29 (Barbaros), ardından F0-30 (Mimar).

- (Mimar, 15:35) Şirket denemeleri F0-24 – F0-27 yapıldı, ara sonuçlar `YOL_HARITASI.md` dosyasında Faz 0 sorularının altında. F0-28 yapılamadı (ağ klasörüne .exe kopyalanamıyor), F0-29'da faz okları ve B3 bekleniyor. Ağ klasöründe "EIO" hataları var; konu sapma olarak Baş tasarımcıya iletildi (MIM-9). Barbaros'tan tanı için ek bilgiler istendi. F0-30 bu bilgiler gelene kadar `[~]`.

- (Mimar, 15:47) F0-29 ve F0-30 tamamlandı; yedi sorunun sonuçları `YOL_HARITASI.md` dosyasında. F0-28 yapılamadı. Faz 0'ın dört sorusu açık kaldı (ağ klasörü, eşzamanlı yazma, güncelleme, 100 özet). Yön kararı için Baş tasarımcıya MIM-10 gönderildi. F0-31 (hedef kontrolü) ve Faz 1, bu karar gelene kadar bekliyor.

- (Mimar, 17:30) BT-009: Tanı adımları F0-32 – F0-43 yol haritasına yazıldı; F0-28 iptal; F0-31 tanıdan sonra. Barbaros KODLA dedi (17:26). F0-32 MIM-11 ile Kullanıcı programı ajanına verildi; sonraki adımları Denetleme ajanı verir.

- (Denetleme, 17:36) F0-32 birleşti (PR #23). Sıradaki adım F0-33 (KP); DEN-25 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 17:44) F0-33 birleşti (PR #24). Sıradaki adım F0-34 (KP); DEN-26 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 17:53) F0-34 birleşti (PR #25). Sıradaki adım F0-35 (KP); DEN-27 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 18:21) F0-35 birleşti (PR #26). Sıradaki adım F0-36 (KP); DEN-28 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 18:31) F0-36 birleşti (PR #27). Sıradaki adım F0-37 (KP); DEN-29 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 19:37) F0-37 birleşti (PR #28). Sıradaki adım F0-38 (KP); DEN-30 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 19:45) F0-38 birleşti (PR #29). Sıradaki adım F0-39 (KP); DEN-31 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 19:58) F0-39 birleşti (PR #30). Sıradaki adım F0-40 (KP, sürüm 0.0.3); DEN-32 ile Kullanıcı programı ajanına verildi.

- (Denetleme, 21:20) F0-40 birleşti (PR #31). Sıradaki adım F0-41 (DEN, sürüm 0.0.3); Denetleme bu oturumda yapıyor.

- (Denetleme, 21:21) F0-41 tamamlandı; v0.0.3 Release'i oluştu (zip ve portable EXE). Barbaros'a indirme bağlantısı ve F0-42 talimatı verildi; sonuç listesini Mimar'a gönderecek. Mimar'a DEN-33 ile "Faz 0 tanı adımlarının kodlama ve sürüm adımları bitti" yazıldı. Sıradaki adımlar: F0-42 (Barbaros), ardından F0-43 ve F0-31 (Mimar).

- (Mimar, 15.12.2026 08:30) F0-42 ve F0-43 tamamlandı. Tanı sonucu: `.json` dışındaki uzantılarda bütün işlemler çalışıyor; durum dosyası Electron ağ işleviyle okunuyor; 100 dosya okuma 7–8 sn. Uzantı, kayıt yöntemi, eşzamanlı yazma testi ve okuma süresi için Baş tasarımcıya MIM-12 gönderildi. F0-31 (hedef kontrolü) Baş tasarımcının yanıtından sonra.

- Birleşen dallar silinmez (ajanların dal silme yetkisi yok); 14.12.2026 kararı.

### Devir notları (KP)

- (F0-01) Komutlar `testler/faz0/` içinde: `npm ci`, `npm test`, `npm run build`, `npm start`. Yazım denetimini kapatan kod `session-created` ile her yeni oturumda uygulanır. İmza yazısı F0-05'in işi. Sürüm `package.json` içinde 0.0.1. `npm audit` 9 uyarı, incelenmedi.
- (F0-02) `test.yml` yalnızca `testler/faz0/` testlerini çalıştırır; yeni test klasörü eklenince `test.yml`'e ayrı iş olarak eklenmeli. Araçlar: actions/checkout@v4, actions/setup-node@v4, Node 22, windows-latest.
- (F0-03) Paketleme aracı electron-builder 25 (`testler/faz0/electron-builder.yml`, `npm run paketle`), actions/upload-artifact@v4. Zip adı `arge-faz0-test-<sürüm>.zip`. F0-04 portable EXE'yi aynı iş akışına ekler: PR'da çıktıya, sürüm akışında `gh release create` komutuna ikinci dosya olarak.
- (F0-05) Sürüm tek yerden geliyor: `testler/faz0/package.json`. F0-22'de yalnızca bu dosyadaki sürüm 0.0.2 yapılacak. Arayüz öğelerinin kimlikleri `faz0-surum` ve `faz0-imza`.
- (F0-06) Seçilen yol hatırlanmıyor; her açılışta yeniden soruluyor. F0-07 ve sonraki testler `TestEkrani` bileşenine ve `testKlasoru` yoluna bağlanmalı. Ana süreç tarafı: `src/main/testKlasoru.ts`. Köprü türleri: `src/kopru.ts` (testler/faz0 içinde; repodaki `ortak/` klasörüyle ilgisi yok).
- (F0-07) F0-08 ve sonraki testler sonuçlarını `TestSonucu` biçiminde (ad, geçti, süre, hata; `src/kopru.ts`) döndürmeli; `Uygulama` içindeki `sonuclar` durumuna eklenecek (şimdilik değiştirici kullanılmıyor). Satır biçimi `src/renderer/src/sonucListesi.ts` dosyasında.
- (F0-08) Yeni testler aynı yolu izlemeli: `src/main/` altında `TestSonucu` döndüren bir işlev, `src/kopru.ts` dosyasında bir kanal, preload'da bir işlev ve `Uygulama` içindeki `klasorSecildi` işlevinde sırayla çağrı. Ana süreçteki `seciliTestKlasoru` değişkeni testlerin tek klasörüdür.
- (F0-09) Testler `Uygulama` içindeki `klasorSecildi` işlevinde bir dizi olarak sırayla çağrılıyor; yeni test bu diziye eklenir. Geçici dosya + ad değiştirme kalıbı `adDegistirmeTesti.ts` içindeki `geciciUzerindenYaz` işlevinde. Dosya adları `ad_degistirme_<kimlik>.tmp1/.tmp2/.json`.
- (F0-10) F0-11 süre aşımını `src/main/kilit.ts` içine eklemeli; kilit dosyasında alınma zamanı (`alinma`, ISO) zaten yazılı. F0-12 aynı `kilitAl`/`kilitBirak` işlevlerini kullanabilir. Kilit dosyası adı testte `kilit_<kimlik>.lock`.
- (F0-11) Süre aşımı tek bir sabit: `KILIT_SURE_ASIMI_MS` (`src/main/kilit.ts`). `kilitAl` ikinci parametre olarak farklı bir süre alabiliyor. F0-12 `kilitAl`/`kilitBirak` işlevlerini olduğu gibi kullanabilir. Düşürülen kilit geçici olarak `<kilit>.dusen_<kimlik>` adını alıyor.
- (F0-12) Sayaç `faz0_test/eszamanli/sayac.json` dosyasında; testten sonra silinmiyor, çünkü öteki bilgisayarlar onu kullanıyor olabilir. Yeni denemelerde toplam önceki denemelerin üstüne eklenir. Şirkette iki bilgisayarla denerken: ikisi de aynı klasörü seçer, düğmeye yaklaşık aynı anda basar; ikisi bitince son bitendeki toplam, iki bilgisayarın artışlarının toplamı (artı önceki denemelerden kalan toplam) olmalıdır. Temiz deneme için önce `eszamanli` klasörü silinebilir. Satır biçimine `bilgi` alanı eklendi (`src/renderer/src/sonucListesi.ts`).
- (F0-13) F0-14 `faz0_test/projeler/*/ozet.json` dosyalarını okuyacak; `PROJE_SAYISI` ve `PROJELER_KLASOR_ADI` sabitleri `src/main/ozetUretimi.ts` dosyasında. Klasör seçilince testlerin sırası: okuma/yazma, ad değiştirme, kilit, kilit süre aşımı, 100 özet üretimi. F0-14'ün okuması bu sıranın sonuna eklenirse dosyalar hazır olur.
- (F0-14) Klasör seçilince çalışan test sırası şimdi: okuma/yazma, ad değiştirme, kilit, kilit süre aşımı, 100 özet üretimi, 100 özet okuma. Eşzamanlı yazma düğmeyle ayrıca çalışıyor.
- (F0-15) Adres ve zaman aşımı sabitleri `src/main/durumDosyasi.ts` dosyasında (`DURUM_ADRESI`, `DURUM_ZAMAN_ASIMI_MS`). Test sırası şimdi: okuma/yazma, ad değiştirme, kilit, kilit süre aşımı, 100 özet üretimi, 100 özet okuma, durum dosyası.
- (F0-16) F0-17 için `surumKontroluYap(testKlasoru, app.getVersion())` işlevi `{ durum, agdaki, calisan }` döndürüyor; `durum === 'yeni'` ise kopyalama yapılır. Kaynak klasör: `faz0_test\surum\`. Şirket denemesinde bu testin geçmesi için ağ klasörüne `faz0_test\surum\` altında açılmış bir sürüm konmalı; yoksa test "ağda sürüm yok" ile kalır.
- (F0-17) F0-18 sürüm klasörlerini `C:\ARGE_Takip\v<sürüm>\` adlarıyla bulabilir. `.kopyalaniyor_` ile biten klasörler yarım kopyadır, başlatılmamalıdır. Exe adı derlemede `ARGE Faz 0 Test.exe` (electron-builder `productName`). Sürüm klasörü ve `.asar` notu `src/main/index.ts` dosyasında.
- (F0-18) F0-28 için akış: v0.0.2 zip'i ağdaki `faz0_test\surum\` klasörüne açılır, v0.0.1 başlatılır ve klasör seçilir. Kopyalama ve geçiş listede görünür, 3 saniye sonra v0.0.2 açılır. v0.0.1 yeniden açılınca pencere görünmeden v0.0.2 açılmalıdır. Geçiş beklemesi `GECIS_BEKLEMESI_MS` (3 sn, `src/main/surumeGecis.ts`), exe adı `src/main/index.ts` dosyasında.
- (F0-18a) F0-19 (RAP): `testler/faz0_milestone/` klasörüne `package.json`, `package-lock.json` ve bir `test` betiği konunca "Faz 0 milestone işlevi (Windows)" işi kendiliğinden çalışır; `package-lock.json` yoksa iş hata verir (npm önbelleği onu arıyor). İş, `faz0` işinden bağımsızdır.
- (F0-04) Portable EXE adı `arge-faz0-test-<sürüm>-portable.exe`. electron-builder portable hedefi için NSIS aracını derlemede indiriyor (geliştirme aracı, programa girmiyor). F0-21'de Release'te iki dosya beklenir.
- Taslak PR hazır yapma: ajan oturumu `POST /repos/<repo>/pulls/<n>/ccr/ready_for_review` kullanmalı (GraphQL kapalı, REST `draft:false` işe yaramıyor).
- Doğrulanmadı: Programın Windows'ta pencereyle açılması ve Windows'ta dış bağlantı olmaması (Actions yalnızca testleri çalıştırıyor; F0-24'te görülecek).
- (F0-20) F0-29 için: düğme test ekranında, "Eşzamanlı yazma" düğmesinin yanında; önce ağ klasörü seçilmeli. Çıktı `C:\ARGE_Takip\faz0_cikti\` klasöründe, adı seçilen dosyanın adıyla başlıyor. Yazılan hücreler `MILESTONE_YAZIMLARI` sabitinde (`src/main/milestoneTesti.ts`).

- (F0-32) F0-33 – F0-36 aynı çalıştırmada, `taniTesti` içinde `taniYeniDosyaYazma` çağrısından sonra eklenmeli. `calisma.dosyalar` 12 dosyanın konumunu, uzantısını ve yolunu, `taniIcerigi` yazılan içeriği veriyor. Satır adı `taniSatirAdi(konum, uzanti, işlem)` ile kuruluyor. Yazılamayan bir dosya sonraki işlemlerde de kalır; F0-33 bunu "dosya yok" olarak görür. Kod: `testler/faz0/src/main/taniTesti.ts`.
- Doğrulanmadı (F0-32): Tanı testinin WebDAV'daki sonucu; şirkette F0-42'de çalıştırılacak.
- (F0-33) F0-34 (üzerine yazma) `taniTesti` içinde okuma satırlarından sonra eklenmeli. Aynı dosyalara farklı içerik yazılırsa F0-35/F0-36 da o içerikle çalışır; içerik için `taniIcerigi` benzeri bir işlev eklenebilir. Sıra: yazma (12), okuyup karşılaştırma (12).
- Doğrulanmadı (F0-33): Okuyup karşılaştırmanın WebDAV'daki sonucu; F0-42'de.
- (F0-34) Üzerine yazmadan sonra dosyalarda `taniUzerineYazmaIcerigi` içeriği var. F0-35 (ad değiştirme) bu içerikle karşılaştırma yapacaksa bu işlevi kullanmalı. Sıra: yazma (12), okuyup karşılaştırma (12), üzerine yazma (12).
- Doğrulanmadı (F0-34): Üzerine yazmanın WebDAV'daki sonucu; F0-42'de. Faz 0'da `.json` yazma şirkette çalışmamıştı; yeni dosya yazma kalırsa üzerine yazma satırları da büyük olasılıkla kalır, ama ayrı ayrı görülecek.
- (F0-35) F0-35'ten sonra dosyalar şu adlarla duruyor: `yeniAdYol` (`tani_<kimlik>_yeniad<uzantı>`, içerik `taniUzerineYazmaIcerigi`) ve `hedefYol` (`tani_<kimlik>_hedef<uzantı>`, içerik `taniTmpIcerigi`). Ad değiştirme başarısız olduysa eski `yol` ya da `tmpYol` da kalmış olabilir. F0-36 (silme) bu dört yolu da hesaba katmalı. Sıra: yazma, okuyup karşılaştırma, üzerine yazma, ad değiştirme, .tmp'den ad değiştirme; her biri 12 satır.
- Doğrulanmadı (F0-35): Ad değiştirmenin WebDAV'daki sonucu; F0-42'de. Şirkette ad değiştirmenin çalışmadığı biliniyor; satırların orada hangi hata koduyla kaldığı ayrı ayrı görülecek.
- (F0-36) Tanı testinin sırası: yazma, okuyup karşılaştırma, üzerine yazma, ad değiştirme, .tmp'den ad değiştirme, silme; her biri 12 satır, toplam 72. Silme en sonda kalmalı. F0-37'de eklenecek satırlar silmeden önce gelecekse kendi dosyalarını kendileri temizlemeli ya da silme onları da kapsamalı. Boş `alt_<kimlik>` klasörleri silinmiyor; adım bunu istemiyor.
- Doğrulanmadı (F0-36): Silmenin WebDAV'daki sonucu (F0-42). Windows'ta klasör yolunu silmeye çalışınca dönen hata kodu; test yalnızca bir kod döndüğünü kontrol ediyor.
- Denetleme notu (F0-36, F0-42 için): Silmeden sonraki varlık kontrolü "dosya yok" dışındaki her hatayı (ör. EIO) "Silindikten sonra hâlâ duruyor" diye yazar; şirkette bu metin görülürse dosyanın gerçekten durduğu kesin değildir.
- (F0-37) Tanı testinin sırası: yazma, okuyup karşılaştırma, üzerine yazma, ad değiştirme, .tmp'den ad değiştirme (her biri 12), revizyon numaralı dosya (6, yalnızca yeni alt klasör), silme (12); toplam 78 satır. Revizyon dosyaları `tani_<kimlik>_rev_r<no><uzantı>`; r1 ve r2 revizyon satırında, r3 yeni alt klasörün silme satırında siliniyor. F0-38'deki 100 küçük dosyalık satırlar silmeden önce gelecekse kendi dosyalarını kendileri silmeli ya da silme kapsamı genişletilmeli. Boş `alt_<kimlik>` klasörleri yine kalıyor.
- Doğrulanmadı (F0-37): Revizyon yönteminin WebDAV'daki sonucu ve WebDAV'da klasör listesinin yeni yazılan dosyaları hemen gösterip göstermediği (F0-42).
- (F0-38) Tanı testinin sırası: yazma, okuyup karşılaştırma, üzerine yazma, ad değiştirme, .tmp'den ad değiştirme (her biri 12), revizyon (6), 100 küçük dosya okuma (3; .json, .dat, .txt, yeni alt klasör), silme (12); toplam 81 satır. Okuma süresi satırın bilgi alanında (`okuma N ms (100/100 dosya)`); süre sütunu yazma + okuma toplamı. 100 küçük dosya yeni alt klasörün aynı uzantılı silme satırında siliniyor. Silme en sonda. Yerel denemede okuma süresi .json 21 ms, .dat 21 ms, .txt 20 ms.
- Doğrulanmadı (F0-38): WebDAV'daki süreler ve sonuçlar (F0-42). Yerel süreler ağ klasörü için bir şey söylemez.
- (F0-39) Klasör seçildikten sonraki otomatik test sırası: …, Durum dosyası (Node.js), Durum dosyası · Electron ağ işlevi, Sürüm kontrolü, … Okuma işlevi ağ işlevini dışarıdan alıyor (`AgIslevi`, `src/main/durumDosyasi.ts`); zaman aşımı ayrıca sayılıyor. F0-40 yalnızca sürüm numarası.
- Doğrulanmadı (F0-39): Electron ağ işlevinin şirkette Windows ara sunucu ayarını gerçekten kullanıp kullanmadığı ve durum dosyasını okuyup okuyamadığı (F0-42); ara sunucunun kimlik doğrulama istemesi durumu.
- (F0-40) F0-41 (DEN): `docs/SURUM.md` → `surum: 0.0.3`. Bu sürüm F0-32 – F0-39'u içeriyor: tanı testi (81 satır, "Tanı testi" düğmesi) ve Electron ağ işleviyle durum dosyası satırı.

### Devir notları (RAP)

- (F0-19 → F0-20, KP) İşlev `testler/faz0_milestone/src/xlsxHucreYazma.ts` içinde: `xlsxHucreYaz(kaynakYolu, hedefYolu, sayfaAdi, yazimlar)` (Promise) ve bellekte çalışan `xlsxHucreYazVeri(buffer, sayfaAdi, yazimlar)`. Yalnızca `node:fs`, `node:path`, `node:zlib` kullanıyor; dış bağımlılığı yok, göreli yolla içe aktarılabilir (kopyalanmaz; DENETIM B3). Sayfa adı MILESTONE'da "PM Şablon". Hata durumunda işlev Error fırlatıyor, hedef dosya yazılmıyor. Formüllü bir hücreye deneme değeri yazılırsa `calcChain.xml` kaldırılır; bu beklenen davranıştır.

## Açık noktalar

- (Mimar, 15.12.2026) WebDAV tanı sonucu Baş tasarımcıya iletildi (MIM-12): uzantı ve kayıt yöntemi kararı, iki bilgisayardan eşzamanlı yazmanın hâlâ ölçülmemiş olması ve 100 özetin 7–8 sn'de okunması.





- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
