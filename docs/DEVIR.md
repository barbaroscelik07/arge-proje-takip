# Devir notu

**Son güncelleme:** 14.12.2026 · Denetleme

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

- F0-18 (KP): Sürüme geçiş. Denetleme, DEN-19 mesajıyla adımı KP'ye verdi. Barbaros mesajı KP'nin mevcut sohbetine yapıştırır (Faz 0 KODLA onayı var; ayrıca "KODLA" gerekmez).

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
- (F0-04) Portable EXE adı `arge-faz0-test-<sürüm>-portable.exe`. electron-builder portable hedefi için NSIS aracını derlemede indiriyor (geliştirme aracı, programa girmiyor). F0-21'de Release'te iki dosya beklenir.
- Taslak PR hazır yapma: ajan oturumu `POST /repos/<repo>/pulls/<n>/ccr/ready_for_review` kullanmalı (GraphQL kapalı, REST `draft:false` işe yaramıyor).
- Doğrulanmadı: Programın Windows'ta pencereyle açılması ve Windows'ta dış bağlantı olmaması (Actions yalnızca testleri çalıştırıyor; F0-24'te görülecek).

## Açık noktalar

- (F0-15, açık soru, DEN-17 ile Mimar'a iletildi) Şirket internete ara sunucuyla (proxy) çıkıyorsa Node.js `fetch` "erişilemedi" verebilir. Seçenekler: Electron'un `net.fetch` işlevi (işletim sisteminin ara sunucu ayarını kullanır; "ağ işlemleri Node.js ile" teknik sabitinden ayrılır, karar Baş tasarımcının) ya da ara sunucu adresinin ayardan verilmesi. Önce şirket denemesinin sonucu görülecek.




- (Mimar) Actions iş akışının etiket ve Release oluşturma yetkisi repo ayarına bağlı; bu repoda doğrulanmadı. İlk kez F0-21'de görülecek. Yetki yoksa çözüm Barbaros'un GitHub'da bir ayarı değiştirmesini gerektirebilir; bu durumda konu Baş tasarımcıya götürülür, çünkü "Barbaros GitHub'da işlem yapmaz" kuralına dokunur.

- Proje kartının Bilgiler ve Etkin Madde sekmeleri ile Kontrol Paneli ekranları henüz tasarlanmadı. Bu tasarımlar Faz 2'den önce tamamlanacak.
- Ortak ağ klasörünün yolu belli değil. Bu yolu Faz 0 test programı açılışta soracak.
- Şirketin örnek Excel dosyalarının (Timeline, durum, MILESTONE) repoya test verisi olarak konup konmayacağı Barbaros'un onayını bekliyor. Faz 0 bu onaya bağlı değil (MILESTONE dosyası çalışırken seçtiriliyor); Faz 3 ve Faz 4 bağlı.
- (Mimar) Klasör mü portable EXE mi kararı Faz 0 sonuçlarından sonra Baş tasarımcı tarafından verilecek (F0-30).
