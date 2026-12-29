# Devir notu

**Son güncelleme:** 29.12.2026 · Denetleme ajanı

Biten fazların devir notları `docs/arsiv/` klasöründe (`faz0_devir.md`, `faz1_devir.md`, `faz2_devir.md`). Gerekirse arama yapılır, tamamı okunmaz.

## Durum

- Günlük yedek (0.2.1) şirkette çalıştı: `yedekler` klasöründe ilk zip oluştu (Barbaros, 28.12.2026 15:47). F5-P3 (temizlik) verilmeden önce Barbaros'a her gün yeni zip oluşup oluşmadığı sorulur (MIM).
- Faz 0, Faz 1 ve Faz 2 (kullanıcı programının çekirdeği; son sürüm 0.1.3) tamamlandı. Hedef kontrolleri `docs/arsiv/` klasöründe. Faz 3 (Excel aktarımı) ve Faz 4 (raporlar) paralel sürüyor.
- Veri katmanı `ortak/veri/` klasöründe: kilitsiz kayıt (`.dat`, revizyon dosyaları, dayanak zinciri, birleştirme), geçmiş, şema, özetler, yerel kopya, bekleyen kayıtlar, bakım modu, şablon v1 ve Milestone tanımı (TASARIM.md "Kilitsiz kayıt yöntemi", "Faz 1 öncesi kararlar").
- Tasarım: TASARIM.md ve KARARLAR.md. Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Akış: Paket denetimi (21.12.2026). Kodlama ajanı paket başına tek PR açar, Denetleme mesajının içine başlatma mesajının tamamını koyar.
- Ajanlar: Mimar, Kullanıcı programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Yönetici programı ajanı kaldırıldı (28.12.2026).
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

Sıradaki KP paketi **F4-P12** (Kritik, Ret 0; F4-38, F4-39: ortak klasörün hatırlanması ve seçimin denetlenmesi), DEN-208 ile verildi. Dal: `adim/f4-38-ortak-klasor-hatirlama`. İki sorusu yanıtlandı (BT-101, TASARIM.md aynı adlı bölüm 4). Ondan sonra F4-P9; sonrası yol haritası "Güncel sıra". RAP'ta süren paket yok: sıradaki F4-P10 (F4-31, F4-32) F4-P9'u (KP) bekliyor, F4-P9'u birleştiren Denetleme ajanı verir. Sürüm 0.2.1 yayımlandı (28.12.2026; Denetleme): Release `v0.2.1`, zip var, ağır taramalar Windows'ta geçti. Günlük otomatik yedek bu sürümle gelir.

PR #144 (F3-P12, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3a41dc5; Denetleme, 29.12.2026 13:01). F3-53, F3-54 `[x]`. F3-53'te neden testin zamanlamasıydı, program değişmedi. F3-54 gerçek hataydı: çakışma sorusu artık kayıt ağa yazılınca hemen çıkıyor. Ayrıca başkasının sorusuz birleşen değeri, kullanıcı görmeden aynı alana yazınca ezilmiyor, soruluyor.

Devir notu (PR #144):
- `ProgramDurumu.yazilanSayisi`: proje → bu çalışmada ağa yazılan kayıt sayısı. Açık kart bununla yenilenir.
- Testte aktarımın ekrandaki sonucu `kendiCizerek` ile beklenir; uzun `act` ara halleri çizmez.

Doğrulanmayanlar (PR #144): gerçek Windows penceresi ve şirket ağı; ARY-48'deki kalışın kendisi yeniden yakalanamadı, nedeni zorlanmış üretimden çıkarıldı. 0.3.0 denenirken bakılır.

PR #143 (F4-P8, KP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3f04417; Denetleme, 29.12.2026 10:20). F4-25, F4-26, F4-27, F4-28, F3-48, F4-42 `[x]`. Tür ürün adının altında, filtre satırı her zaman görünür, özet satırın altında açılıyor, EXE yeni simgeyi taşıyor, sayfanın sonunda tıklayınca birden çok proje seçilmesi düzeldi.

Devir notu (PR #143):
- **F4-40, F4-P12:** Yerel klasörün kökünde `tercihler.json` da vardır; klasör değişince taşınmaz, silinmez. Yeni kişisel tercihler `Tercihler` türüne ve `TercihDeposu`'na eklenir.
- **Listede yeni bir düzenleme parçası:** `AcikHucre` ile sarılır ya da `TurHucresi` gibi `duzenleniyor` çağırır; düzenlenen satır filtreden çıksa da kalkmaz.
- **Testlerde** özet satırı da `tbody tr`'dir: `:not([data-ayrinti])` kullanılır. Yerleşime bağlı davranış `yardimci/tarayici.ts` ile gerçek tarayıcıda denenir.
- Sayfa kaydırılamayacak kadar kısaysa (çok az proje) "1 proje seçili" satırı tabloyu biraz aşağı iter; yanlış seçim yapmaz.

Doğrulanmayanlar (PR #143): simgenin gerçek pencerede ve görev çubuğunda görünüşü; tıklama davranışı gerçek Windows program penceresinde. 0.3.0 denenirken bakılır.

PR #141 (F3-P11, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 43c5f05; Denetleme, 29.12.2026 08:27). F3-50, F3-51 `[x]`. Kutuda yazarken başkasının aynı alana yazdığı değer artık sorusuz ezilmiyor (fareyle çıkış dahil, gerçek Electron penceresinde denendi); program kapatılırken yarım yazı kaydediliyor, saklanıyor ya da soruluyor.

Devir notu (PR #141; yeni Kullanıcı programı sohbeti, ayrıntısı PR açıklamasında):
- **Komutlar:** `testler/veri`, `testler/raporlar`, `testler/arayuz`, `testler/kullanici_programi` içinde `npm test`; son klasörde ayrıca `npm run test:agir`. Hepsi yaklaşık 20 dakika: arka planda çalıştırılır, o sırada dosya değiştirilmez. "Failed to load url" hatasında o klasörde `npm ci`. Tek dosya: `npx vitest run test/<ad>.test.tsx -t "<ad>"`. Tip denetimi: `kullanici_programi` içinde `npm run typecheck`, testlerde `npx tsc --noEmit -p .`.
- **Gerçek pencere:** `npx electron-vite build --outDir <klasör>`, sonra `xvfb-run -a electron . --no-sandbox --remote-debugging-port=9333` ve Playwright. Sayfadaki `window.close()` kapanış sorularını atlar; pencere ana süreçten kapatılır.
- **Yeni kutu:** `aria-label` taşır, çıkınca değerini verir, değişikliği `useProjeKarti`'nin `degistir`'inden geçirir; F3-42, F3-50, F3-51 o zaman kendiliğinden kapsar. Listede yeni hücre `AcikHucre` ile sarılır (F4-25'te tür satır içinde düzenlenecekse de).
- **Kutudan çıkış testi:** Fareyle ya da Tab ile çıkış `kullaniciCikti` (`yardimci/program.tsx`) ile denenir; `kutu.blur()` tarayıcının sırasını taklit etmez ve hatayı gizleyebilir (ilk RET'in nedeni).
- **Yeni pencere:** `OnayPenceresi` kullanır. Kapanış sorusunun tanımadığı türden giriş `yarimYazi.tsx` › `GIRISLER`'e eklenir.
- **Testlerde `act`** çizimi sona bırakır; ara halleri sınayan test bunu kapatır (örnek: `yarimKalanYazi.test.tsx`). `fireEvent.change` "input" olayı üretmez.
- Ana sürece yeni bir dosya yazma yolu eklenirse kapanış onu beklemelidir (`kurulum.ts` › `kapat`).
- **F4-P9:** Yeni uzun metin kutularının kapanışta ve yenilemede kapsandığı testle doğrulanır.
- **F4-P12:** Yerel klasörün kökünde artık `yarim_yazilar.json` da vardır; klasör değişince taşınmaz, silinmez.

Doğrulanmayanlar (PR #141): Windows'ta oturum kapanışı (Linux'ta olay elle verilerek denendi; Windows programı erken sonlandırırsa son 2 saniyenin değişikliği kaybolabilir, geçerli yazı "kaydedilmedi" şeridinde görünebilir), gerçek Windows penceresi, şirket ağı. 0.3.0 denenirken bakılır.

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

PR #139 (F3-P11a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 6164f31; Denetleme, 28.12.2026 17:04). F3-52 `[x]`. Yeni paket verilmedi (paket kuralı); F3-51'in beklediği düğme adı hazır, Kullanıcı programı ajanına DEN-203 ile bildirildi.

Devir notu (PR #139; F3-51, KP): `<OnayPenceresi vazgecAdi="Geri dön" onayAdi="Kapat" …>`. Ad verilmezse "Vazgeç" yazar; odak, Enter ve Esc değişmedi.

Doğrulanmayanlar (PR #139): Gerçek pencerede görünüm. Kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P11'in PR'ında çalışacak).

PR #138 (F3-P10, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 8020a24; Denetleme, 28.12.2026 16:32). F3-42, F3-43 `[x]`. Ekran salt okunur olurken kutudaki yazı kaydediliyor ya da metniyle şeritte kalıyor; açık pencere kapanmıyor.

Devir notu (PR #138):
- **F4-P8, F4-P9 (KP):** Yeni kutular (tür, metin kutuları) `aria-label` taşıyıp kutudan çıkınca değerini veriyorsa kendiliğinden kapsanır; yeni listeli hücre `AcikHucre` ile sarılmalıdır. Yeni pencereler `OnayPenceresi` kullanırsa neden yazısı kendiliğinden gelir.
- **F3-P11 (KP), denetimde görülen iki küçük nokta (veri kaybı yok):** (1) "Kutu açılırken görülen hal" ilk kutudan kalabiliyor: kutu açıkken kart yenilenir, kutu değişmeden kapanır, ikinci kutuya yazılırken aktarım başlarsa, kullanıcının zaten gördüğü değer için de çakışma sorulur. (2) Sayı ve birimli kutuda geçersiz sayı bırakılıp birim kutusuna dönülmüşse aynı şerit iki kez çıkar.
- Proje bu bilgisayarda hiç okunmadıysa ve listede yazarken ortak klasör değiştiyse bekleyen kayıt oluşmaz; yazı "kaydedilmedi" şeridinde durur.
- Klasör kimliği kaybolup klasöre de yazılamıyorsa açık pencerenin düğmesi klasör düzelince açılmaz; pencere kapanınca ekran yenilenir (iki nadir durum).

Doğrulanmayanlar (PR #138): Windows'ta gerçek pencere ve şirket ağı. 0.3.0 denenirken bakılır.

PR #137 (F4-P2b, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 2f5b4fe; Denetleme, 28.12.2026 16:07). F4-35, F4-36, F4-37 `[x]`. Birleşmiş F4-34'teki bir hata da düzeltildi: emoji gibi karakterler dosyada bozulabiliyordu. Üç örnek Excel LibreOffice'te yeniden hesaplatıldı (861 formül): hata ve fark yok; süre, durum, öncül, yeni görev ve yeni sipariş denemeleri doğru. Yeni paket verilmedi.

Devir notu (PR #137):
- **F5-P8 (RAP):** Öncül numarasıyla, kategori adıyla yazılır (`program.ts` başında). Öncülü olmayan ve başlangıcı boş görevin başlangıç hücresinde boş sonuç veren bir formül durur; elle yazılmış sayılmamalı.
- **F5-P8 (RAP):** Excel'de eklenen görev satırının kimliği yoktur, numarası doludur; görev adı boşsa satır yok sayılır.
- **F4-P10 (RAP), isteğe bağlı iki küçük nokta:** Uygulanamaz ve bitişi geçmiş görevde "—" Excel'de kalın görünebilir (gecikme kuralı "Uygulanamaz"ı dışlamıyor; doğrulanmadı). Boş "Gerçekleşen" tarih hücrelerine tarih biçimi önceden verilebilir.

Doğrulanmayanlar (PR #137): Dosya gerçek Excel'de açılmadı. Tedarik tablosunun altına yazınca kendiliğinden uzaması, açılır listeler, tarih uyarısı, takvim ve gecikme renkleri 0.3.0 denenirken bakılır.

PR #136 (F5-P7, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 1f6f663; Denetleme, 28.12.2026 15:43). F3-47, F3-49, F5-42 `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-201 ile bildirildi.

Devir notu (PR #136; F3-43, F3-48 ve F5-P9, KP):
- **F3-43:** `<KapaliNedeni.Provider value={neden}>` ekranın en dışında verilir. Zorunlu girişi boş olduğu için kapalı düğmede de neden verilmişse yazar; bu yüzden neden yalnızca ekran salt okunurken verilir, ötekinde `null`. Yazının öğesi pencere açıkken hep durur (`role="status"`, yokken boş).
- **F3-48:** `<DosyaBaglantiPenceresi not={{ kopya: …, bağlantı: … }}>`; not çıkmayacak saklama verilmez. Not `uyari`dan ayrıdır.
- **F5-P9:** `RaporTablosu`: aynı projenin raporlarından biri seçilince ötekileri "Atla" yapmak programın işidir; çöp kutusundaki projede `islemler` boş verilir.
- **F5-P9:** `DegisecekBilgiler`e yalnızca değişikliği olan bölümler verilir, sorulan hücreler verilmez. Değerler ekranda göründüğü biçimde, boş değer `''` verilir. Hiç değişiklik yoksa kart görünmez.
- **F5-P9:** "N projeyi aktar" sayısından değişikliği olmayan projeyi çıkarmak programın işidir. Üçüncü kutu `DosyaBirakmaKutusu`, hesaplanan hücre uyarısı `UyariListesi`, "Yeni bilgi yoktu." `BosHal` ile yapılır.

Doğrulanmayanlar (PR #136): Gerçek Electron penceresinde görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P10'un PR'ında çalışacak).

PR #135 (F4-P2a, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 59ccb55; Denetleme, 28.12.2026 15:29). F4-04, F4-34, F4-04a, F4-04b `[x]`. Üç örnek Excel LibreOffice'te açılıp yeniden hesaplatıldı (481 formül): hata ve fark yok.

Devir notu (PR #135):
- **F4-P5 (KP):** `projeRaporu` girdisine `kimlik: { proje, klasorler }` verilir (`klasorler`: `klasorKimlikleri` sonucu). `veriler` içinde `dokumanlar` bölümü de verilmeli; yoksa doküman alanları "Doküman listeden kaldırılmış" görünür.
- **F4-P2b (RAP):** "Açıklama" sütunu, Görevler ve Tedarik formülleri ve gri zeminleri bu pakette değildi. Sütun eklenince `gorevAraligi` ve `TEDARIK_SUTUNU` güncellenir.
- **F4-P2b (RAP):** Planlanan bitiş formül olunca boş sonuç (`""`) Hesap sayfasındaki "En uzun gecikme" formülünde hataya yol açabilir; boş bitişli görevle denenmeli.
- **F4-P2b (RAP):** Bölünen tablonun ikinci parçasındaki yinelenen ilk sütun formül olduğu hâlde "metin" biçiminde (örnek 3, Proje Kartı A57, A58); metin biçimi kaldırılmalı.
- **F4-P10 (RAP):** `durum` bölümüne eklenen her "aciklama" alanı ve etkin madde kartındaki "uzun_metin" alanı kendiliğinden yazılır.
- **F5-P8 (RAP):** Gizli "Program" sayfasının düzeni `ortak/raporlar/src/proje/program.ts` başında yazılı. "Kayıt yok" satırının kimliği `bos:` ile başlar; bu yazı veri sayılmaz.
- 23 / 40 gibi tam yarım yüzdelerde rapor %58, program %57 gösterir; F4-14'te düzelir.

Doğrulanmayanlar (PR #135): Dosya gerçek Excel'de açılmadı, kaydedilip geri okunmadı. 0.3.0 denenirken bakılır.

PR #133 (F3-P8c, KP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 76e25a0; Denetleme, 28.12.2026 14:46). F3-30, F3-31, F3-31a, F3-44, F3-45, F3-46 `[x]`.

Devir notu (PR #133; F3-P10, F4-P8, KP; F4-P2a, RAP):
- Tabloda birden çok hücreye yapıştırma tek işlemdir (`satirYapistir`); Patent, GRLS ve Birim formül tablolarında da çalışır. Etkin Madde ve Tedarik tablolarında yoktur.
- Kopyala / yapıştır iki yerde de `useHucrePanosu` ile yapılır. Açık özet satırını (`data-ayrinti`) saymaz; F4-27'deki satır kayması notunun bu kısmı yapıldı.
- Önceki çalışmada bekletilmiş kayıtlar açılışta `bekleyenleriTani` ile tanınır; yalnızca okur, kayıtları olağan gönderim yazar.
- Listede yeni değer, özet onu 60 saniye boyunca yansıtmadan bırakılmaz (`YANSIMA_SURESI_MS`). Ara sıra kalan `tekKaynak` testinin nedeni buydu (ARY-39).
- Yerel klasörün taşınması kısa süre yeniden denenir (`yerineGecir`). `gunlukYedek` testinin Actions'ta bir kez kalmasının asıl nedeninin bu olduğu doğrulanmadı.
- Zip'teki ağ adresi denetimi yalın `DavWWWRoot` ve `@SSL` sözcüklerini adres saymaz; yol ya da sunucu adıyla birlikte yazılanı yakalar.

Doğrulanmayanlar (PR #133): Şirket ağında büyük dosyanın tarayıcıda açılması ve hesaplanan adresin doğruluğu; tarayıcının oturum isteyip istemediği; Windows'ta gerçek dosya seçme penceresi ve varsayılan tarayıcı. 0.2.1 şirkette denenirken bakılır.

PR #134 (F4-P7, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 75d7c59; Denetleme, 28.12.2026 14:14). F4-20 – F4-24 `[x]`. Yeni paket verilmedi (Güncel sıra 4); Kullanıcı programı ajanına DEN-197 ile bildirildi. F4-P8 artık yalnızca kendi sırasını (F3-P8c, sürüm 0.2.1, F3-P10) bekliyor.

Devir notu (PR #134; F4-P8 ve F4-P9, KP):
- **F4-27:** `ProjelerTablosu.tsx` › `seciliHucreler` satırları `tbody tr` ile sayıyor; açık özet satırı sıraları kaydırır ve yanlış projenin değeri kopyalanır ya da yanlış projeye yapıştırılır. `tbody tr:not([data-ayrinti])` olmalı.
- **F4-27:** Özetin açık olması `Tablo`da tutulur; ekran gizlenip gösterilince korunur, `Tablo` yeniden kurulursa (ör. `key` değişince) kapanır.
- **F4-25:** Tür hücresi `hucre: (s, _, etkin) => … <TurSecimi sekmeDisi={!etkin} />`. `onDegis` verilmezse tür yalnızca yazıdır (çöpteki, salt okunur). Boşaltma `''` olarak gelir.
- **F4-26:** Sayıları, "Türü yok" gibi satırları ve seçimin saklanmasını program yapar. `onTemizle` yalnızca seçim varken verilir. Çöp düğmesi: `<Dugme ikon={<CopIkonu />} tur={acik ? 'ana' : undefined}>`; "Çöp kutusu · 2 proje" ve "Projelere dön" satırı için `SekmeSatiri` yeter.
- **F4-P9:** `MetinEkleme`ye yalnızca boş alanlar verilir. `onEkle` söz döndürürse metin kayıt bitene kadar yerinde görünür. Sonradan boşaltılan kutu düğmeye döner; "Önceki açıklamalar" o sırada görünmez, kutu yeniden dolunca görünür.
- **F4-28:** Simge dosyaları `ortak/arayuz/logo/` klasöründe (`arge_simge.ico`, `arge_simge.svg`, `arge_simge_kucuk.svg`, `arge_simge_256.png`).

Doğrulanmayanlar (PR #134): Gerçek Electron penceresinde görünüm; simgenin EXE'de ve görev çubuğunda görünüşü (F4-28); kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı.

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

PR #129 (F3-P8b, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, cf46e2f; Denetleme, 28.12.2026 11:10). F3-28, F3-29 `[x]`. İlk denetimdeki iki bulgu (DEN-192) giderildi: yeni sütuna girilen değer, satırı başkası silince artık soruya çıkıyor; rastgele denemenin üreteci düzeltildi.

Devir notu (PR #129; F3-P8c, KP; F4-04, RAP):
- Tablo ve sütun işlemleri `kartIslemiUygula` ile yapılır. Tabloya sütun eklenip eklenemeyeceği `sutunEklenir`, silme onayındaki dolu hücre sayısı `doluHucre`, 10 sınırı `EN_COK_BILGI_SUTUNU` ile bulunur.
- "Yeni dosya" doküman kaydını ve bağı birlikte yazar (`dokumanEkle` → `bag`). Alanın gösterimi `bagliDosya`, dokümanın bağlı olduğu yerler `yerler` ile bulunur; ikisi de `ortak/veri` içindedir.
- İnternet adresinin yazılışı veri katmanında denetleniyor (`internetAdresiGecerli`); adresi tarayıcıda açma F3-P8c'dedir.
- Bağın kaydı doküman kaydından önce okunursa alan kısa süre "Doküman listeden kaldırılmış" görünür, ikinci kayıt gelince düzelir.

Doğrulanmayanlar (PR #129): Şirket ağında davranış; gerçek 0.1.x sürümüyle oluşturulmuş proje dosyası; yeni tablo, sütun ve dosya alanı olan projenin 0.2.0 ile açılması.

PR #128 (F3-P8d, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, d2c48da; Denetleme, 28.12.2026 08:36). F3-31b `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-190 ile bildirildi. F3-31'in beklediği parça hazır.

Devir notu (PR #128; F3-31, KP): Bağlı doküman listeden kaldırılmışsa alana `{ tur: 'kaldirilmis' }` verilir. Bu halde pencere `mevcut` verilmeden açılır; düğmede "Ekle" yazar (aşağıda "Açık noktalar").

Doğrulanmayanlar (PR #128): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P8c'nin PR'ında çalışacak).

PR #127 (F4-P6, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, f238ad9; Denetleme, 28.12.2026 08:18). F4-16, F4-17, F4-17a, F4-18 `[x]`.

Devir notu (PR #127):
- Ortak klasörün kimliği `sistem\` altındaki `klasor_kimligi` kaydının adıdır. Bilgisayardaki bilgilerin hangi klasörün olduğu `C:\ARGE_Takip\klasor_kimligi.json` dosyasındadır; öteki klasörlerin bilgileri `onceki_klasorler\` altında durur.
- Ağa her yazmadan önce, bakım durumuyla birlikte kimliğe de bakılır. Yeni yazma yolları da bakım denetiminden geçmelidir (F3-P8b, F3-P8c, F3-P10, Faz 5).
- Ortak klasör program açıkken değişirse ekran baştan yüklenir; köprüdeki her istek sayfanın numarasını taşır.
- F4-15: Hazır klasör kendi kimliğiyle ya da kimliksiz verilebilir; kimlik yoksa ilk bağlanan program yazar.

Doğrulanmayanlar (PR #127): Windows'ta klasör taşıma (virüs programı dosyayı açık tutarsa sonraki denetimde yeniden denenir); şirket ağında kimlik denetiminin süresi. 0.1.3'ten sonraki ilk açılış ağ yokken yapılırsa liste, ağ gelene kadar boştur (tasarım böyle).

PR #126 (F4-P6a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 02aecd3; Denetleme, 28.12.2026 07:09). F4-17b `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-187 ile bildirildi. F4-17'nin beklediği parça hazır.

Devir notu (PR #126; F4-17, KP): `BilgiPenceresi` `genis` ile açılır. "Kopyala" → "Kopyalandı" için eylemin `ad` değeri değiştirilir; odak düğmede kalır. `BasitTablo` ortak bileşenlerden alınır; boş hücreyi "—" gösterir, bu yüzden "(boş)" ve "(silindi)" yazılarını program verir.

Doğrulanmayanlar (PR #126): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F4-P6'nın PR'ında çalışacak).

PR #125 (F3-P9, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 59a6884; Denetleme, 28.12.2026 05:00). F3-23, F3-24 `[x]`. İlk denetimdeki iki bulgu (DEN-184) giderildi: Ctrl+Z süren taşımayı da geri alıyor, geri alınan taşımanın "taşındı" şeridi kalmıyor.

Devir notu (PR #125; F4-P5, KP):
- Çöp bilgisi projenin `cop_kutusu` bölümündedir; özetteki karşılığı `copte` alanıdır (doluysa taşındığı zaman). Özet sürümü 4 oldu.
- Raporlar ve genel ekranlar çöpteki projeleri almaz; ayıklamayı Faz 4 ve sonrasının ekranları kendisi yapar. Kalıcı silme yapılmayacak (28.12.2026).
- Ana proje seçiminde çöptekilerin görünmemesi ve "(çöp kutusunda)" yazısı Faz 6'dadır (yol haritasında not var).

Doğrulanmayanlar (PR #125): Windows'un kendi penceresinde görünüm; şirket ağında toplu taşımanın süresi ve gerçek eşzamanlı yazma.

PR #124 (F3-P3d, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 16bd33e; Denetleme, 27.12.2026 23:54). F3-39, F3-39a `[x]`. İlk denetimdeki iki hata (DEN-181) giderildi. Yeni paket verilmedi (paket kuralı); RAP'ın süren işi F4-15.

Devir notu (PR #124; F4-17a, KP): Tarihi yazmayan "Temin edildi" yalnızca modelde ve önizlemede var; `ortak/veri/src/aktarim.ts` projeye yazmıyor. Var olan projede elle seçilmiş durum farklıysa artık soru çıkıyor; "Dosyadaki" yanıtı da F4-17a'ya kadar projeye yazılmaz.

Doğrulanmayanlar (PR #124): 14 gerçek dosyanın sayıları Raporlama ajanının ortamındandır; denetimde yeniden sayılmadı.

PR #123 (F3-P9a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 5e3db27; Denetleme, 25.12.2026 10:30). F3-24a `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-180 ile bildirildi.

Devir notu (PR #123; F3-24, KP): Çöpteki projenin "⋯" menüsü `islemler: ['geriYukle']` ile açılır; seçim `onSec` ile bildirilir.

Doğrulanmayanlar (PR #123): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P9'un PR'ında çalışacak).

PR #122 (F3-P7, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, d79e4ae; Denetleme, 25.12.2026 09:51). F3-21, F3-22, F3-22a `[x]`.

Devir notu (PR #122; F3-P9, KP; F3-33, RAP):
- Aktarımı `aktarimIsi.ts` ana süreçte sırayla yürütür; sonuç "Projelere dön"e basılana kadar durur. Aktarılamama nedenleri `NEDENLER` listesindedir; F3-24'ün "Proje çöp kutusunda." nedeni oraya eklenir.
- Yeni oluşan projenin ilk kayıtları yerel kopyaya da eklenir; proje, ağ listesi gecikse de dolu açılır.
- Program aktarım sürerken kapatılırsa önce sorulur, yazılmakta olan proje en fazla 2 dakika beklenir.
- `ortak/raporlar` değişince artık kullanıcı programının testleri de çalışır.

Doğrulanmayanlar (PR #122): Windows'un kendi penceresinde görünüm; şirket ağı ve aktarımın gerçek süresi; gerçek dosyalar (F3-33). Aktarımdan hemen sonra kapatılıp açılan programda yeni proje ilk 15 saniye listede görünmeyebilir; o arada aynı dosya yeniden aktarılırsa ikinci proje açılır (veri kaybı yok).

PR #121 (F3-P3c, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 275b542; Denetleme, 25.12.2026 10:07). F3-34, F3-35, F3-36, F3-37 `[x]`. İlk denetimdeki iki bilgi kaybı (DEN-177) giderildi. Sıradaki RAP paketi F3-P3d (Basit, Ret 0; F3-39), DEN-179 ile RAP'ta. Dal: `adim/f3-39-bos-sayilanlar`. RAP-25'teki yeni bulgular Mimar'ın kararını bekliyor; karar F3-39'un metnini değiştirebilir.

Doğrulanmayanlar (PR #121): Gerçek dosyaların sayıları (14 proje, kaybolan hücre 0) Raporlama ajanının ortamındandır; denetimde yeniden sayılmadı.

PR #120 (F3-P6a, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 477e71e; Denetleme, 25.12.2026 09:01). F3-20b, F3-20c, F3-20d `[x]`. İlk denetimdeki iki bulgu (DEN-175) giderildi: öncüllü görevde elle yazılan bitiş kayıtta duruyor.

Devir notu (PR #120; F4-P2a, RAP): Bekleyen sipariş `siparisBekliyor`, süre ve sapma `gorevTarihHesaplari` (`planlananSure`, `sapma`) ile bulunur; üçü de `ortak/veri` içindedir. Durum Raporu bekleyen siparişi, Proje Raporu süre ve sapmayı hâlâ kendi hesabıyla buluyor (F4-04a).

Doğrulanmayanlar (PR #120): "Planlanan bitiş, başlangıçtan önce olamaz." yazısının Windows penceresindeki görünüşü; şirketteki gerçek kayıtlar. Ağır taramalar son düzeltmeden sonra yeniden çalıştırılmadı (düzeltme kayıt kodunu değiştirmedi).

PR #119 (F3-P6, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, c047489; Denetleme, 25.12.2026 07:55). F3-19, F3-20, F3-20a `[x]`. İlk denetimdeki üç bulgu (DEN-172) giderildi.

Devir notu (PR #119; F3-P7, KP):
- "N projeyi aktar" düğmesi programda kapalıdır; `AktarimEkrani`'na `onAktar` verilince açılır ve okunabilen satırların kimliklerini alır. Onay penceresi hazırdır.
- Dosyalar, eşleştirme ve cevaplar ana süreçteki `AktarimOturumu`'ndadır. Önizlenen işlem ve proje, kullanıcı satırı değiştirene kadar sabit kalır; yeni yazılan proje satırı "Atla" yapmaz.
- Aktarım yazılırken kartta "Excel'den aktarılıyor…" çıkar ve kart salt okunurdur (hazır).

Doğrulanmayanlar (PR #119): Windows'un kendi penceresinde sürükleme ve klasör seçme; şirket ağı; gerçek dosyalar; çok sayıda var olan projede önizlemenin hazırlanma süresi.

PR #118 (F3-P4b, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a7c406e; Denetleme, 25.12.2026 06:37). F3-16e `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-171 ile bildirildi. F3-P6'nın PR'ı artık açılabilir.

Devir notu (PR #118; F3-P6, KP): `eslesmemis` listesinde satırın kendi dosyası da bulunabilir; o satırda bir kez görünür. Özelliklerin adı ve biçimi değişmedi.

Doğrulanmayanlar (PR #118): Electron penceresinde ve gerçek Windows'ta görünüm.

PR #115 (F3-P5, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 6c5d949; Denetleme, 25.12.2026 01:43). F3-17, F3-18 `[x]`. İlk denetimdeki veri kaybı giderildi: aktarım yazılırken proje o bilgisayarda salt okunurdur.

Devir notu (PR #115; F3-P6 ve F3-P7, KP):
- Önizleme: var olan projede `aktarimTabani(o, oto, kimlik, dosyadaki)` çağrılır (`dosyadaki`: dosyadan kurulan proje); `taban.hedef.mevcut`, `onizlemeHazirla`'nın üçüncü bağımsız değişkenidir. Taban, önizlemeden aktarıma kadar saklanır.
- Aktarım: proje başına bir `yeniDeneme()`; "Yeniden dene"de aynı nesne verilir. Yeni proje `aktarilanYeniProje`, var olan `aktarimiEkle`. `cakisma: true` dönerse proje açılınca soru çıkar.
- `aktarimiEkle` "yazılmadı" dönerse yazılmış bölümler durur, kalanlar yalnızca "Yeniden dene" ile yazılır (kendiliğinden denenmez). Kullanıcı yeniden denemezse proje yarım aktarılmış kalır; aynı dosya sonradan yeniden eklenerek tamamlanır. Kapanışta kalanlar bekleyen klasörüne yazılır.
- Aktarım sürerken o projede kart, tablo, geri alma ve çakışma yanıtı `AKTARILIYOR` ile geri çevrilir. "Excel'den aktarılıyor…" yazısı F3-P6'da eklenir.
- F3-20c (süre–bitiş bağı): dosyadaki bitiş hesaplanandan farklıysa elle girilmiş bitiş olarak yazılır; süresi boş görevde bitiş yine yazılır.
- (Denetleme; F3-P6) Dosyalar okunurken görevler ortak klasördeki en son şablonla eşlenmelidir; yeni proje de o şablonla yazılır, numaralar aynı görevleri göstermelidir.

Doğrulanmayanlar (PR #115): Şirket ağında denenmedi. İki bilgisayardan gerçek eşzamanlı yazma, yeni dosyanın listede görünme süresi ve aktarımın gerçek süresi bilinmiyor. Yeni proje aktarımı yarıda kalıp program kapatılırsa o proje tamamlanamaz: listede görünmeden kalır, sonraki aktarım yeni numara alır.

PR #117 (F3-P3b, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3ace294; Denetleme, 24.12.2026 23:07). F3-13b `[x]`; DEN-167 kapandı. Yeni paket verilmedi (paket kuralı). RAP'ın sıradaki işi F3-32 Barbaros'un dosyalarını bekliyor.

Devir notu (PR #117; F3-P5, KP): Karşılaştırma, "Referans ürün" seçilen malzemelerin dosyadaki referans ürünlerden önce yazıldığına dayanır (PR #115'te şu an böyle). PR #115 düzeltilirken bu sıra değişmemelidir.

Doğrulanmayanlar (PR #117): Uçtan uca durum F3-33'te görülecek. Programda "Referans ürün" kategorisi sonradan değiştirilirse ikinci eklemenin davranışı denenmedi.

PR #116 (F3-P4a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, b46ab2b; Denetleme, 24.12.2026 23:07). F3-16b, F3-16c, F3-16d `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-168 ile bildirildi. F3-P6, F3-P5 (PR #115) birleşince verilir.

Devir notu (PR #116; F3-P6, KP):
- `EslestirmeTablosu`: satırda `proje` ve `projeUyarisi`; tabloda zorunlu `projeler` ve `onProje(satir, proje)`. Projenin adı ve numarası tek yazıdır ("Ürün A · P-0012"). Arşiv ve çöp süzmesi, kendiliğinden seçme, çift seçim denetimi ve programda proje yokken "Var olan projeye ekle"nin çıkmaması programdadır.
- `TaninmayanDosyalar`: `adlar` yerine `dosyalar` (`ad`, `neden`: `duzen` ya da `acilamadi`).
- `AktarilacakProje.okunamadi`: soru etiketinin yerinde "Okunamadı". Sağdaki yazı ve "Yeniden dene" için `UyariSeridi` (`eylem`) yeterlidir.

Doğrulanmayanlar (PR #116): Electron penceresinde ve gerçek Windows'ta görünüm; bileşenler henüz bir ekrana bağlı değil.

PR #114 (F4-P2, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 028418c; Denetleme, 24.12.2026 21:50). F4-03, F4-05, F4-06 `[x]`. Yeni paket verilmedi: F4-P2a F3-P8c'yi, F4-P5 (KP) Faz 3'ün bütün KP paketlerini bekliyor. F4-P1 – F4-P4 birleşti.

Devir notu (PR #114; F4-P5, KP): `projeRaporu({ veriler, tanim, simdi }, { logoPng })` bir projenin `.xlsx` içeriğini `Uint8Array` olarak döner; diske yazmak ve dosya adı çağıranındır. `logoPng`: `ortak/arayuz/logo/arge_logo_1200.png`. `veriler`: bölüm adı → bölüm verisi. Kart sayfası F4-P2a'da eklenecek, işlevin girdisi değişmeyecek.

Doğrulanmayanlar (PR #114): Dosya gerçek Excel'de açılmadı (yalnızca LibreOffice, Raporlama ajanı). Satır yükseklikleri tahminle hesaplanır; Excel'deki görünüme şirketteki denemede bakılır.

PR #113 (F4-P3, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 640ef4a; Denetleme, 24.12.2026 21:36). F4-07, F4-08, F4-09 `[x]`. Sıradaki RAP paketi F4-P2 (MIM-111). F4-P5 (KP), Faz 3'ün bütün KP paketleri ile F4-P2'yi bekliyor.

Devir notu (PR #113; F4-P5, KP): `durumRaporu(...)` çıktısındaki `html` geçici bir dosyaya yazılır, `javascript: false` olan gizli bir pencerede `loadFile` ile açılır (belge veri adresi için büyük), `printToPDF(yazdirma)` çağrılır ve geçici dosya silinir. `yazdirma` alt bilgiyi de içerir; başka ayar eklenmez. `kaynaklar`: `ortak/arayuz/logo/arge_logo.svg` metni ve `ortak/arayuz/yazi_tipi/` içindeki 400, 600 ve 700 ağırlıklı `latin` ve `latin-ext` woff2 dosyaları; eksik dosyada hata verir. `projeler`: her proje için bölüm adı → bölüm verisi; arşiv ve çöp kuralı çağıranındır. F4-13'ün testinde sayfa sayısına Electron'da mutlaka bakılır: sayfa bölünmesi Chrome'da değil yalnızca Electron'da görülmüştü.

Doğrulanmayanlar (PR #113): Windows'taki Electron ile basılan PDF (F4-13). "✔" işareti IBM Plex Sans'ta yok, bilgisayarın yazı tipinden gelir.

PR #112 (F4-P4, ARY, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, a02c073; Denetleme, 24.12.2026 21:45). F4-10 `[x]`. Yeni paket verilmedi (Faz 4 "Sıra"). F4-P5 (KP), Faz 3'ün bütün KP paketlerini ve F4-P2'yi bekliyor.

Devir notu (PR #112; F4-P5, KP):
- `RaporAlPenceresi`: karttan ve seçim satırından açılırken `projeler` seçili projelerdir. Raporlar ekranından açılırken `secilir` verilir ve arşivdekiler dahil bütün projeler gönderilir (çöptekiler gönderilmez).
- `butunSayisi`, dosya sayısı ve dosya adı programdan gelir (`dosya(secim)`). "Bütün projeler" seçiliyken `projeler` boş döner; listeyi program bulur.
- `RaporSonucu` açık olan ekranın en üstüne program tarafından konur. Hazırlanırken `RaporKartlari`'na `hazirlaniyor` verilir; karttaki ve seçim satırındaki "Rapor al" düğmesini program kapatır.
- İçerik değerlerini program çevirir: `sayfalar` → `ozet-ve-projeler`, `ozet` → `yalnizca-ozet`. Tek projede İçerik sorulmaz, değer hep `sayfalar` gelir.

Doğrulanmayanlar (PR #112): Electron penceresinde ve gerçek Windows'ta görünüm; bileşenler henüz bir ekrana bağlı değil.

PR #111 (F4-P1, RAP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 52f9b49; Denetleme, 24.12.2026 21:15). F4-01, F4-02 `[x]`. İlk denetimdeki bulgu (şablonun sayfa korumasındaki parola bilgisi) giderildi; `main` geçmişinde yok. Sıradaki paket F4-P3 (RAP, Basit, Ret 0; F4-07, F4-08, F4-09) DEN-159 ile RAP'a verildi. Dal: `adim/f4-07-durum-raporu`.

Devir notu (PR #111; F4-P5, KP): Program `ortak/raporlar/sablon/MILESTONE.xlsx` dosyasını kendi içinde taşır ve içeriğini `milestoneRaporu`'na verir. İşlev dosya yazmaz; dosya adı ve kayıt programdadır.

Doğrulanmayanlar (PR #111): Raporun gerçek Excel'de açılışı.

Açık nokta (PR #111): Şablonun parola bilgisi taşıyan ilk hali `adim/f4-01-milestone-raporu` dalının eski commit'lerinde duruyor. Raporlama ajanı dalın silinmesini istedi; Denetleme ajanı dal silmez. Barbaros'a bildirildi.

PR #110 (F3-P3a, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, fc92751; Denetleme, 24.12.2026 19:05). F3-13a `[x]`. Var olan projeye eklerken görevin dolu sorumlusu, süresi ve planlanan tarihleri her durumda sorulur; sorumlu, kişinin rolüne bakılmadan tek alan olarak karşılaştırılır. Yeni paket verilmedi (paket "birleşince yeni paket verme" kuralıyla bitti). Devir notu ve doğrulanmayan: yok.

Devir notu (PR #108): Bilgiler'deki iki salt okunur bölüm `KaynakTablosu.tsx` dosyasındadır; hangi bölümün hangi sekmede girildiği `KAYNAK_SEKMELERI` listesindedir. Geçmişi aynı anda birleştiren iki iş artık birbirini kovalamaz (`gecmis.ts`); kalan dal sonraki yazmada ya da proje açılınca birleşir.

Doğrulanmayanlar (PR #108): Şirket ağında denenmedi. Denetleme denemesinde veri kaybı görülmedi; ancak yeni dosyalar ağ listesinde geç görünüyorsa her açılışta yalnızca bir geçmiş dalı birleşir, geçmiş klasöründe fazladan dosya birikebilir. Gerçek ağdaki gecikme bilinmiyor.

PR #109 (F3-P3, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 65747a7; Denetleme, 24.12.2026 18:57). F3-10, F3-11, F3-12, F3-13 `[x]`. Yeni paket verilmedi: F3-P5 (KP) için F2-P21 (PR #108) de birleşmeli; F3-P5'i PR #108'i birleştiren Denetleme sohbeti, Kullanıcı programı ajanının yeni sohbetine verir (KARARLAR.md 24.12.2026 18:26).

Devir notu (PR #109; F3-P5 ve F3-P6, KP):
- Sorular ortak bileşen `SoruListesi`'nin alanlarını taşır (`kod` → `kimlik`); cevap, seçeneğin `kimlik` değeridir. Ekran her cevapta `onizlemeHazirla(dosyadaki, cevaplar, mevcut)` çağırır; dönen `proje` yazılacak son haldir. `mevcut`, programdaki projenin aynı modele çevrilmiş halidir ve satırlarında `kimlik` taşır; kimliği olmayan satır yenidir.
- Tedarik kategorisi önizlemede seçilince dönen `proje.siparisler` satırına yazılır. `aktarimOnayi` yalnızca açılıp bakılmamış projelerin sorularını sayar. Notlar `proje.notlar` listesindedir.
- (Denetleme) Ad dosya adından geldiyse onaylı çizim "Adı kontrol edin · Dosyada ürün adı yok; dosya adından önerildi." gösterir; `projeAdiBul` bunu `kaynak: 'dosya-adi'` ile bildirir, `dosyalariEsle` sonucunda yoktur (F3-P6).
- (Denetleme) Bir durum dosyasında birden çok proje sayfası olabilir; `dosyalariEsle` yalnızca dosya adını taşır, sayfayı ekran ayırt etmelidir (F3-P6).

Doğrulanmayanlar (PR #109): Gerçek dosyalarla yalnızca Raporlama ajanının ortamında, bir Timeline ve bir durum örneğiyle denendi.

PR #106 (F3-P2, RAP, Ret 1) ONAY aldı ve birleşti (squash, 2c84942; Denetleme, 24.12.2026 17:16). F3-05, F3-06, F3-07, F3-08, F3-09 `[x]`. Sıradaki paket F3-P3 (RAP, Basit, Ret 0; F3-10, F3-11, F3-12, F3-13) DEN-154 ile RAP'a verildi. Dal: `adim/f3-10-eslestirme`.

Devir notu (PR #106): referans ürün satırları okunuyor, ama "Referans Ürünlerin Durumu" notu ve referans ürün testi yok. Eksik test "Eklenecek testler" listesinde; F3-P3 ile eklenecek.

PR #107 (F3-P8a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, aabc203; Denetleme, 24.12.2026 17:40). F3-25, F3-26, F3-27 `[x]`. Yeni paket verilmedi (paket "birleşince yeni paket verme" kuralıyla bitti). Sıradaki paketler değişmedi: F3-P3 (RAP) sürüyor.

Devir notu (PR #107): Bileşenler henüz bir ekrana bağlı değil; F3-P8b (F3-28, F3-29, KP) bunları kullanacak. Sütun menüsünde soluk olacakları program verir (ilk sütunda "Sola taşı", son sütunda "Sağa taşı", tek sütunda "Sil"). Dosya penceresi adresi açmaz; ana süreçte `http` / `https` kontrolü F3-29'da yapılacak.

Doğrulanmayanlar (PR #107): Electron penceresinde ve gerçek Windows'ta görünüm.

PR #104 (F3-P4, ARY) yeniden denetimde ONAY aldı ve birleşti (squash, 26055b1; Denetleme, 24.12.2026 16:55). İlk denetimdeki RET (DEN-150) Mimar'ın MIM-101 kararıyla geçersiz sayıldı; A3 çizime bakma kuralıyla güncellendi (KARARLAR.md 24.12.2026 16:45). F3-14, F3-15, F3-16, F3-16a `[x]`.

Devir notu (PR #104): Bırakılan klasör `File` olarak gelir; yolunu ve dosya mı klasör mü olduğunu program bulur (F3-P6, KP). Eşleşmemiş dosyaların listesi ve yüzde program tarafından verilir; "Dosya yok" seçilince `onDosya` null verir (F3-P6, KP). `TopluDegistirme` içindeki satır yerine `SecimSatiri` kullanılabilir (F3-P9, KP).

Doğrulanamayanlar (PR #104): Dokuman.tsx (SecenekKartlari) ve ParcaliGirisler.tsx değişikliklerinin mevcut ekranlardaki görünümü çizimle karşılaştırılmadı; kullanıcı programı testleri geçti.

## Açık noktalar

- (Baş tasarımcı, 28.12.2026 08:37) Kontrol Paneli kapsamdan çıktı; yerine TASARIM.md "Günlük yedek ve otomatik temizlik" (BT-077). Bekleyen tasarım: genel Tedarik ekranı ve öteki Faz 6 ekranları (Faz 6 öncesi).
- (Baş tasarımcı, 28.12.2026 13:25) Barbaros'un ilk izlenimlerinin tasarımı onaylandı ve TASARIM.md'ye yazıldı (BT-083, BT-084, BT-085).

- (Mimar, 25.12.2026 09:48) Barbaros 0.1.3'ü şirkette denedi: "bir sorun gözükmüyor". Tek tek hangi maddelere baktığını yazmadı.
- Büyük dosya: 0.2.1 şirkette denendi (Barbaros, 28.12.2026 15:40): 119 MB'lık dosya "Projeye kopyala" ile eklendi, adına tıklayınca tarayıcıdan indi ve indirilen dosya çalıştı. PR #133'ün bu konudaki doğrulanmayanı kapandı. Yedek için: F5-09 yerine F5-38.
- (Denetleme; DEN-161) Şirket ağında yeni dosyalar listede geç görünürse geçmiş klasöründe fazladan dosya birikebilir; veri kaybı yok. 0.1.3 denemesinden sonra bakılır.
- (Raporlama; PR #111) Şablonun sayfa parolası bilgisi taşıyan ilk hali `adim/f4-01-milestone-raporu` dalının eski commit'lerinde; ajanlar dal silemez, Barbaros'a soruldu.
- GitHub Actions kotası 1 Ocak'ta yenilenir. Repo herkese açıkken testler ücretsizdir; repo gizlenirse Mimar kotayı izler.
- Ortak ağ klasörüne yalnızca WebDAV ile erişiliyor. Yeni yazılan dosya listede 2–4 sn geç görünebiliyor (KP-132).
- Bekleyen tasarım: genel Tedarik ekranı ve Faz 6'nın öteki ekranları.

- (Denetleme; PR #131) Program ağ yokken açılırsa günlük yedek için bir sonraki bakış bir saat sonradır; ağ hemen gelse de beklenir. Veri kaybı yok, sonraki açılış ya da başka bilgisayar alır. Ağ gelince hemen bakılması istenirse adım gerekir (Mimar, faz sonunda).

- (Denetleme; PR #143) `FiltreDugmesi` (ortak/arayuz) artık hiçbir ekranda kullanılmıyor; kaldırılması için adım gerekir (Mimar, faz sonunda).

## Eklenecek testler

Denetleme ajanı yazar (DENETIM.md C2). Her satır: adım, eksik test, hangi ajan. Test eklenince satır silinir.

- (henüz yok)

## Zamanlama bulguları

İhmal sınırı içinde kalan ama veri kaybı ihtimali olan bulgular (DENETIM.md D14). Faz sonunda Mimar bir kez bakar.

- (Denetleme, 29.12.2026; PR #144) Kullanıcı A alanını doldurdu, kaydedildi; aynı sırada başkası B alanını değiştirdi. Kullanıcı bunu ekranda görmeden B'ye yazar ve aynı 2 saniyelik kayıt içinde A'yı eski haline döndürürse, B için soru çıkar ama A'nın geri dönüşü sessizce kaybolur: A'da az önce kaydedilen değer kalır. Kartın yenilenmesi denemede ağ hızına göre 0,1–3 sn sürdü. Başkasının verisi kaybolmaz. Yer: `veriIsleyicileri.ts` › `kaydetIc` (KP).
