# Devir notu

**Son güncelleme:** 30.12.2026 16:40 · Denetleme

Biten fazların devir notları `docs/arsiv/` klasöründe (`faz0_devir.md`, `faz1_devir.md`, `faz2_devir.md`, `faz3_devir.md`, `faz4_devir.md`). Gerekirse arama yapılır, tamamı okunmaz.

## Durum

- Günlük yedek şirkette çalışıyor: zip 28.12 ve 30.12.2026'da oluştu (Barbaros; 29.12'de şirkette değildi). Zip Windows'ta açıldı, kayıtlar içinde (Barbaros, 30.12.2026 15:00).
- Sürüm 0.3.0 şirkette denendi, sorun yok (Barbaros, 30.12.2026 11:02): liste, tür, filtre, yeni kutular, üç rapor, kapatırken yarım yazı. İki bilgisayarda aynı anda kullanım denendi: aynı alana yazılınca program soruyor (Barbaros, 30.12.2026 15:00). Geniş kurulum 0.4.0 ile.
- Faz 0, 1, 2, 3 ve 4 (raporlar) tamamlandı. Hedef kontrolleri `docs/arsiv/` klasöründe. Faz 5 (0.4.0) sürüyor; Faz 6'nın kalanı 0.4.0'dan sonra. Excel aktarımının yazma kuralları (F5-P9'a gerekirse): `docs/arsiv/faz3_devir.md`, PR #115 ve #122 notları.
- Veri katmanı `ortak/veri/` klasöründe: kilitsiz kayıt (`.dat`, revizyon dosyaları, dayanak zinciri, birleştirme), geçmiş, şema, özetler, yerel kopya, bekleyen kayıtlar, bakım modu, şablon v1 ve Milestone tanımı (TASARIM.md "Kilitsiz kayıt yöntemi", "Faz 1 öncesi kararlar").
- Tasarım: TASARIM.md ve KARARLAR.md. Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Akış: Paket denetimi (21.12.2026). Kodlama ajanı paket başına tek PR açar, Denetleme mesajının içine başlatma mesajının tamamını koyar.
- Ajanlar: Mimar, Kullanıcı programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Yönetici programı ajanı kaldırıldı (28.12.2026).
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

PR #157 (F5-P5, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 631ec2a; Denetleme, 30.12.2026 16:40). F5-37, F5-38 `[x]`; 0.4.0'da çıkar. Günlük yedek ve dokümanlar, Yedek bölümünden seçilen ikinci yere de kopyalanır. İlk denetimdeki hata giderildi: ikinci yerden gelen "bulunamadı" hatası artık dokümanı silinmiş saydırmıyor, adı "alınamadı" listesinde görünüyor. Arada bir kalan `yarimKalanYazi` ve `otomatikTemizlik` testlerinin zamanlaması düzeltildi. Sıradaki KP paketi **F5-P11** (DEN-227).

Devir notu (PR #157; F5-P11, F5-P10, KP):
- **F5-P11:** Projedeki dosya adının ikinci yerdeki bütün kopyaları `DokumanYedegi.kopyalar(proje)` ile bulunur. Kopya silinince listeden de çıkarılmalıdır. Listeler uçlarının birleşimidir: çıkarma kaydını görmeden yazan bir bilgisayar adı geri getirebilir; silinmiş kopyayı var saymamak için bu durum ele alınmalıdır.
- **F5-P10:** İkinci yerin klasörünü `ikinciYerKlasoru(kok, yer)` verir; `excel\` onun altında açılır.
- **`docs/YEDEKTEN_DONUS.md` (Mimar, DEN-228):** "Dokümanlar yedekte yoktur" cümlesi, ikinci yer seçiliyse eksiktir.

Doğrulanmayanlar (PR #157): Gerçek Windows'ta harfli sürücünün adresinin bulunması ve klasör seçme penceresi; ikinci yerin şirketteki izinleri ve kopunca verdiği hata kodu; 50 MB'tan büyük dosyanın ikinci yere yazılması; ağın yeni dosyanın tarihini sonradan değiştirip değiştirmediği (değiştirirse küçük dosya bir kez daha kopyalanır); ilk günkü kopyalama süresi. 0.4.0 şirkette denenirken bakılır.

PR #156 (F5-P3, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 7f04410; Denetleme, 30.12.2026 13:59). F5-34 `[x]`; 0.4.0'da çıkar. Program, günlük yedek tamamlanınca eski kayıtları siler.

Devir notu (PR #156; F5-P5 ve F5-P11, KP):
- Silinecek kayıtları seçen kural `ortak/veri/src/temizlik.ts` › `silinecekKayitlar`; silme `otomatikTemizlik.ts`. "O günün yedeği tamam, saat güvenilir" koşulları `calis` içindedir (`YEDEK_YOK`, `SAAT`); F5-P11'deki doküman silme aynı koşullara bağlanır.
- Yeni bir proje bölümü eklenirse `temizlik.ts` › `PROJE_BOLUMU` listesine de yazılır; yazılmazsa o bölüm hiç temizlenmez.
- Windows'ta silinmekte olan dosya kısa süre "erişim yok" verir; okuma ve silme `agIslemi.ts` › `silinirkenBekle` ile en çok 3 kez denenir.
- Dayandığı kayıt silinmiş açık karttaki değişiklik artık kaydediliyor, değer farklıysa soruluyor (`kaydetIc`).

Doğrulanmayanlar (PR #156): Şirket ağında silme süresi, silinmiş dosyanın listede ne kadar göründüğü ve ağın verdiği hata kodu; gerçek Electron penceresi. 0.4.0 şirkette denenirken bakılır. 0.3.0'da kalan bir bilgisayar, 0.4.0'lı bilgisayar temizlerken kısa süre "bozuk dosya" uyarısı gösterebilir; bilgi kaybı yok.

PR #153 (F5-P8, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, eec886f; Denetleme, 30.12.2026 11:38). F5-43, F5-44, F4-46, F4-48, F4-49, F4-50 `[x]`; 0.4.0'da çıkar. İlk denetimdeki hata giderildi: son satırı boş yazılmış dosya artık bir saniyenin altında okunuyor. F5-P9 için F5-P8 ve F5-P7 hazır, F5-P5 bekleniyor. Sıradaki RAP işi **F4-P11** (MIM-152, MIM-158).

Devir notu (PR #153; F5-45, F5-46, KP):
- `projeRaporuOku(yol)` → `{ tur: 'degil' }`, `{ tur: 'bilgiYok' }` ("Bu dosyada program bilgisi yok, aktarılamıyor.") ya da `{ tur: 'rapor', rapor }`. Proje `rapor.klasorler` ve `rapor.proje` ile **birlikte** tanınır; `rapor.sonKayit` Excel'de son kayıttır.
- `raporuKarsilastir(rapor, veriler)`: `veriler` projenin bölümleridir (rapora verilenler gibi). Proje programda yoksa ya da rapor başka klasördense `null`: proje `rapor.veriler` ile açılır, üzerine sonuç yazılır, `silinenler` sorulmadan yazılmaz.
- `degisiklikler` sorulmadan, `cakismalar` sorularak yazılır. `yol` değerin programdaki yeridir. `deger` null ise alan boşaltılmıştır.
- **Öncül** kimlikledir: `{ gorev: kimlik }` ya da aynı dosyadaki yeni görev `{ yeni: kod }`. Döngü denetimi yazandadır.
- **Tedarik kategorisi** adıyladır. **Miktarın birimi** yeni satırda boş ('') olabilir.
- Yeni satırda `alan`, satırın içindeki yerdir (`dmf/belge_no`, `miktar/siparis`). `tablo: 'lot'` yeni etkin madde siparişidir: `etkinMadde`, `uretici` (null olabilir). Yeni görevde `grup.kimlik` null ise o adla grup açılır; `no` programda doluysa yeni numara verilir.
- `belkiAktarilmis`: "Var olanı güncelle" için `degisiklikler`, "Yeni satır olarak ekle" için `satir`.
- `bolumler`, `DegisecekBilgiler`e doğrudan verilebilir; sorulanlar içinde yoktur.
- Görevde durum ve gerçekleşen tarihler birlikte gelebilir; Excel'deki durum, tarihin kendiliğinden yaptığı durum değişikliğinden sonra yazılmalı.
- Var olan siparişin kategorisi "Etkin madde" yapılmışsa değişiklik olarak gelmez, uyarı olarak gelir (E 23).

Doğrulanmayanlar (PR #153): Tedarik'teki süzme düğmesinin ve uyarı penceresinin gerçek (Türkçe) Excel'deki görünüşü. Programda durum elle farklı yazılmışsa ("temin edildi") rapordaki sayı ile programdaki sayı ayrılabilir; program yalnızca tam yazılışı sayar.

PR #150 (F4-P5, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, bed914c; Denetleme, 29.12.2026 20:59). F4-11, F4-12, F4-13, F4-14, F4-40, F4-19 `[x]`. İlk denetimdeki hata giderildi: bir proje ağdan okunamayınca öteki projelerin raporu artık eski kopyadan yazılmıyor.

Devir notu (PR #150):
- **F6-20 (KP):** Arşiv işareti gelince `useRaporlar.tsx` arşivdekileri `arsivde` ile vermeli, `raporIsi.ts` "butun" kapsamında çıkarmalı. F4-14'ün arşiv kuralı (arşivdeki proje "Bütün projeler"e girmez, tek tek seçilebilir) orada denenir.
- **F4-45 (KP):** Hangi projenin bilgisayardaki kopyadan yazıldığı `raporIsi.ts` › `okuyucu` içinde bilinir.
- **F5-35 (KP, Yedek bölümü):** `KisiselAyarlar.tsx` ekranına eklenir. Kişisel tercih eklenirse `tercihler.ts` → `GECERLI`.
- Yeni rapor kaynağı eklenirse `RAPOR_KAYNAKLARI` listesine yazılır; derleme ve testler oradan alır.
- Menüden ekran değişimi `Uygulama.tsx` → `ekranaGec` ile yapılır; yeni ekran `Menu.tsx` → `Ekran` türüne eklenir.
- **RAP:** Durum Raporu'nda adlar harf sırasıyla dizilir ("Uydurma 1, 10, 11, 2"); programın listesi sayıları sayı olarak sıralar.
- Testte ana sürecin yanıtı sabit süreyle değil `otursun` ve `yazildi` ile beklenir.

Doğrulanmayanlar (PR #150): Windows'ta ortak klasör değişince programın yeniden açılması (Linux'ta denendi); Windows'un klasör seçme penceresi; raporların gerçek Excel'de açılışı; şirket ağı. 0.3.0 denenirken bakılır.

PR #142 (F6-P2, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 0e384e1; Denetleme, 29.12.2026 08:30). F6-04, F6-05, F6-06 `[x]`. Yeni paket verilmedi (paket kuralı): Faz 6'da Arayüz ajanının başka paketi yok; F6-P3'ten sonrasını 0.4.0'dan sonra Mimar başlatır.

Devir notu (PR #142; F6-P8, F6-P11, F6-P12, KP):
- Kullanım örnekleri `testler/arayuz/test/yardimci/` içinde: `projeKartlariOrnegi.tsx`, `zamanCizelgesiOrnegi.tsx`, `dozOrnegi.tsx`.
- Kartlar: sütunlara ayırmayı ve sıralamayı bileşen yapar. Çöpteki ve salt okunur projede `kilitli` verilir.
- Zaman Çizelgesi: Proje ve grubun en erken ve en geç tarihlerini program verir; içinde süren iş varsa `gercekBitis` null olur, çubuk bugüne kadar çizilir. Görevleri okunmamış projede `altlar: null` ("Okunuyor…" yazar). Açılış görünümü `bugununGorunumu(bugun, 12)`. `gecikme` yalnızca geciken görevde verilir (0 verilmez).
- "Doz ekle": `onOnay` gelince program karşılaştırır; farklı değer varsa `farklar` verir, aynı pencerede ikinci adım açılır. Boş dizi verilmez, `onGeri` gelince kaldırılır.
- Tablo: açık ana proje için `vurguluSatir`, ana projenin düzenlenmeyen hücreleri için `saltOkunurSatir`.

Doğrulanmayanlar (PR #142): Gerçek programda ve Windows'ta görünüm; parçalar henüz programa bağlı değil. Kullanıcı programının testleri bu PR'da Actions'ta çalışmadı.

PR #140 (F6-P1, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 4bf4c15; Denetleme, 29.12.2026). F6-01, F6-02, F6-03 `[x]`.

Devir notu (PR #140; F6-P4, F6-P6, F6-P7, KP):
- Kullanım örnekleri `testler/arayuz/test/yardimci/` içinde: `genelBakisOrnegi.tsx`, `genelListeOrnegi.tsx`, `takvimOrnegi.tsx`.
- Genel Bakış bölümlerine listenin tamamı, sıralı verilir. Başlıktaki sayıları bileşen yazar, ekranda ilk 5 ya da 8 satırı gösterir. Gecikme ve kalan günü program hesaplar.
- `kimlik` listede tek olmalı: iki projede aynı görev kimliği varsa proje kimliğiyle birleştirilir.
- `Tablo` "hucre" işlevinin üçüncü değeri `etkin`, `IkiSatir`'a `sekmeDisi={!etkin}` olarak verilir. Etkin madde siparişi için `saltOkunurSatir`.
- Takvim'de `ay` ve açık `turler` programdadır; hedef satırının adı "Hedef bitiş" olarak verilir.
- Raporlar ve Kişisel Ayarlar ikonları hazır (F4-11, F4-40). Bildirimler ikonu Faz 7'ye bırakıldı.

Doğrulanmayanlar (PR #140): Gerçek programda ve Windows'ta görünüm; parçalar henüz programa bağlı değil.

PR #136 (F5-P7, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 1f6f663; Denetleme, 28.12.2026 15:43). F3-47, F3-49, F5-42 `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-201 ile bildirildi.

Devir notu (PR #136; F3-43, F3-48 ve F5-P9, KP):
- **F3-43:** `<KapaliNedeni.Provider value={neden}>` ekranın en dışında verilir. Zorunlu girişi boş olduğu için kapalı düğmede de neden verilmişse yazar; bu yüzden neden yalnızca ekran salt okunurken verilir, ötekinde `null`. Yazının öğesi pencere açıkken hep durur (`role="status"`, yokken boş).
- **F3-48:** `<DosyaBaglantiPenceresi not={{ kopya: …, bağlantı: … }}>`; not çıkmayacak saklama verilmez. Not `uyari`dan ayrıdır.
- **F5-P9:** `RaporTablosu`: aynı projenin raporlarından biri seçilince ötekileri "Atla" yapmak programın işidir; çöp kutusundaki projede `islemler` boş verilir.
- **F5-P9:** `DegisecekBilgiler`e yalnızca değişikliği olan bölümler verilir, sorulan hücreler verilmez. Değerler ekranda göründüğü biçimde, boş değer `''` verilir. Hiç değişiklik yoksa kart görünmez.
- **F5-P9:** "N projeyi aktar" sayısından değişikliği olmayan projeyi çıkarmak programın işidir. Üçüncü kutu `DosyaBirakmaKutusu`, hesaplanan hücre uyarısı `UyariListesi`, "Yeni bilgi yoktu." `BosHal` ile yapılır.

Doğrulanmayanlar (PR #136): Gerçek Electron penceresinde görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P10'un PR'ında çalışacak).

PR #132 (F5-P2, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a72ed39; Denetleme, 28.12.2026 12:45). F5-32, F5-33 `[x]`. `docs/YEDEKTEN_DONUS.md` hazır; açıklığına Barbaros okuyunca karar verir. Bütün klasör geri konunca eski yedeklerin eski klasörde kaldığını söyleyen cümleyi Denetleme ajanı ekledi.

Devir notu (PR #132; F5-P3 ve F5-P5, KP):
- Temizlenen kayıtların içeriği iki yerde okunur: `bolumuOku` ve `yerelKopya.ts` içindeki `esitle`. Okunamayan dosyada liste yenilenir, en çok 3 kez denenir. Yeni bir okuma yolu bunlardan geçmelidir.
- Silinmiş dosya bozuk sayılmaz; listede duran ama başka bir hatayla okunamayan dosya yine bozuktur. Yeni liste alınamazsa hata verilir, bilgisayardaki kopyaya dokunulmaz.
- Ağ listesi silineni göstermeyi sürdürürse günlük yedek o saat alınmaz, liste düzelince alınır.
- Gerçekten bozuk bir dosya varsa o bölüm her okunduğunda bir liste daha alınır.

Doğrulanmayanlar (PR #132): Şirket ağında klasör taşıma ve ad değiştirme; Windows'un "Tümünü ayıkla" komutu; silinmiş dosya için şirket ağının verdiği hata kodu; gerçek Electron penceresi. 0.3.0 şirkette denenirken, temizlik (F5-P3) açılmadan önce bakılır.

PR #131 (F5-P1, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, cad2cb6; Denetleme, 28.12.2026 11:58). F5-30, F5-31 `[x]`.

Devir notu (PR #131; F5-P2, KP; sonra F5-P3 ve F5-P5):
- Yedek `yedekler\` altında `yedek_<gün>_<ek>_<no>.zip` parçaları ve en son yazılan "tamamlandı" kaydıdır (`yedek_<gün>_r1_<ek>.dat`). Geri dönüşte bütün parçalar aynı klasöre açılır.
- Zip'te her bölümün yalnızca geçerli son kaydı vardır; birleştirilmemiş dal varsa dallar ve dayanakları da girer. Dokümanlar girmez.
- Proje özeti, klasördeki kayıtlardan daha yeni bir kaydı gösteriyorsa liste eksik sayılır ve yedek o an alınmaz; özet yenilenince alınır. Tek proje geri konunca da böyle olur.
- Dalları koruyan kural `dalKorumasi` işlevindedir; temizlik ve yedek aynı kuralı kullanır.

Doğrulanmayanlar (PR #131): Şirket ağında yedeğin süresi ve zip'in yazılması; Windows'un geri okurken sunucudaki dosya yerine bilgisayardaki geçici kopyayı verip vermediği; büyük zip yazılırken kapanışın gecikip gecikmediği. 0.3.0 şirkette denenirken bakılır.

PR #130 (F5-P4, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, b71eb09; Denetleme, 28.12.2026 11:10). F3-31c, F5-35 `[x]`; F5-36 iptal. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-194 ile bildirildi. F3-P8c artık yalnızca F5-P2'yi bekliyor.

Devir notu (PR #130; F3-31 ve F5-37, KP):
- `DosyaBaglantiPenceresi`: Bağlı doküman listeden kaldırılmışsa `mevcut` verilmez, `degistir` verilir; düğmede "Değiştir" yazar.
- `YedekBolumu`: Klasör penceresini program açar, yeri program dener ve kaydeder. Değiştirme onayını bölüm kendisi, klasör penceresinden önce sorar. `onSec` verilmezse (salt okunur) düğme görünmez.

Doğrulanmayanlar (PR #130): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı.

## Açık noktalar

- (Baş tasarımcı, 28.12.2026 08:37) Kontrol Paneli kapsamdan çıktı; yerine TASARIM.md "Günlük yedek ve otomatik temizlik" (BT-077). Bekleyen tasarım: genel Tedarik ekranı ve öteki Faz 6 ekranları (Faz 6 öncesi).
- (Baş tasarımcı, 28.12.2026 13:25) Barbaros'un ilk izlenimlerinin tasarımı onaylandı ve TASARIM.md'ye yazıldı (BT-083, BT-084, BT-085).

- (Mimar, 25.12.2026 09:48) Barbaros 0.1.3'ü şirkette denedi: "bir sorun gözükmüyor". Tek tek hangi maddelere baktığını yazmadı.
- Büyük dosya: 0.2.1 şirkette denendi (Barbaros, 28.12.2026 15:40): 119 MB'lık dosya "Projeye kopyala" ile eklendi, adına tıklayınca tarayıcıdan indi ve indirilen dosya çalıştı. PR #133'ün bu konudaki doğrulanmayanı kapandı. Yedek için: F5-09 yerine F5-38.
- (Denetleme; DEN-161) Şirket ağında yeni dosyalar listede geç görünürse geçmiş klasöründe fazladan dosya birikebilir; veri kaybı yok. 0.1.3 denemesinden sonra bakılır.
- (Raporlama; PR #111) Şablonun sayfa parolası bilgisi taşıyan ilk hali `adim/f4-01-milestone-raporu` dalının eski commit'lerinde; ajanlar dal silemez, Barbaros'a soruldu.
- GitHub Actions kotası 1 Ocak'ta yenilenir. Repo herkese açıkken testler ücretsizdir; repo gizlenirse Mimar kotayı izler.
- Ortak ağ klasörüne yalnızca WebDAV ile erişiliyor. Yeni yazılan dosya listede 2–4 sn geç görünebiliyor (KP-132).

- (Mimar; ARY-51) Program testlerinin iki parçasından biri ajanın ortamında 9,7 dakika sürdü; komut sınırı 10 dakika. Sınır aşılırsa Mimar üç parçaya bölme adımı açar.

## Eklenecek testler

Denetleme ajanı yazar (DENETIM.md C2). Her satır: adım, eksik test, hangi ajan. Test eklenince satır silinir.

- Bekleyen yok.

## Zamanlama bulguları

İhmal sınırı içinde kalan ama veri kaybı ihtimali olan bulgular (DENETIM.md D14). Faz sonunda Mimar bir kez bakar.

- (Faz 3 bulgusuna bakıldı, 29.12.2026: `docs/arsiv/faz3_hedef_kontrolu.md`)
- (F4-29 bulgusuna bakıldı, 30.12.2026: `docs/arsiv/faz4_hedef_kontrolu.md`)
