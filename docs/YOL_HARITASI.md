# Yol haritası

Durum işaretleri şunlardır: `[ ]` bekliyor, `[~]` sürüyor, `[d]` denetimde, `[x]` tamamlandı, `[-]` iptal edildi.

Her adım satırında şu alanlar bulunur: durum işareti, adım kodu, sorumlu, `PR #<no>` (PR yoksa `PR —`), `Ret <sayı>`, adımın metni ve "Bitti" koşulu. Bu alanları şu roller değiştirir:

- Kodlama ajanı: adıma başlayınca `[~]`; PR'ı açınca `PR #<no>` ve `[d]`; RET alınca yeniden `[~]`.
- Denetleme ajanı: RET verince `Ret` sayısını bir artırır; birleştirince `[x]`. Sorumlusu kendisi olan adımları (sürüm isteği) kendisi işaretler.
- Mimar: sorumlusu Mimar ya da Barbaros olan adımları işaretler.

Adımın metnini ve "Bitti" koşulunu yalnızca Mimar değiştirir.

Mimar her fazı, başlamadan önce 2–5 dakikalık adımlara böler ve bu adımları ilgili fazın altına yazar. Her fazın son adımı, Mimar'ın hedef kontrolü raporudur (`docs/HEDEF.md`).

## Faz 0 – Altyapı testi `[~]`

Bu fazda küçük bir Electron test programı hazırlanır. Program açılışta ortak ağ klasörünün yolunu sorar ve aşağıdaki sorulara cevap arar:

- [x] Klasör olarak dağıtılan program ve portable EXE, `C:\ARGE_Takip\` klasöründen açılıyor mu? — **Evet.** Portable EXE yaklaşık 30 saniyede açılıyor ve tarayıcıdan indirilirken SmartScreen uyarısına takılıyor.
- [x] Ağ klasöründe okuma, yazma, kilit dosyası ve ad değiştirme çalışıyor mu? — **.json dışındaki uzantılarda evet** (tanı testi, 15.12.2026). .json dosyalarında programın her işlemi "EIO" veriyor.
- [ ] İki bilgisayardan aynı anda yazıldığında sorun çıkıyor mu? — **Ölçülemedi.** Eşzamanlı yazma testi .json sayaç dosyası kullandığı için çalışmadı; tanı testinde denenmedi.
- [-] Program, yan klasöre geçerek güncellenebiliyor mu? — **Yöntem değişti** (BT-009): yarı otomatik güncelleme. Zip dosyası ağa kopyalanabiliyor.
- [x] MILESTONE.xlsx şablonuna değer yazıldığında faz okları korunuyor mu? — **Evet.** B3 de doğru.
- [x] GitHub'daki durum dosyası okunabiliyor mu? — **Electron'un ağ işleviyle evet** (518 ms, "OK"). Node.js ile okuma 10 sn'de "erişilemedi".
- [x] 100 projenin özetini okumak ne kadar sürüyor? — **Yaklaşık 7–8 saniye** (100 küçük dosya, yeni alt klasör: .dat 8,3 sn, .txt 6,7 sn). Aynı 100 dosyayı yazmak yaklaşık 2,5–3 dakika sürdü (dosya başına 1,5 sn civarı).

**Şirket denemesi ara sonuçları (14.12.2026, Barbaros; Mimar işledi).** Seçilen ağ klasörünün yolu `\\passiflora\DavWWWRoot\firma\…` biçiminde. "DavWWWRoot", klasöre WebDAV üzerinden bağlanıldığını gösteriyor; klasörün SharePoint olup olmadığı doğrulanmadı.

- Açılış: Klasör sürümü açıldı; sürüm ve imza yazısı görünüyor. Portable EXE açıldı ama yaklaşık 30 saniyede. Portable EXE şirket tarayıcısında SmartScreen uyarısına takıldı.
- Ağ klasörü: Okuma/yazma, kilit ve kilit süre aşımı üç denemede de geçti. Ad değiştirme, yeni açılan alt klasöre dosya yazma (`projeler\P-0001\ozet.json`, `eszamanli\sayac.json`) ve olmayan bir dosyayı okuma (`surum\surum.json`) her seferinde "EIO: i/o error" verdi. Sebep doğrulanmadı.
- İki bilgisayardan aynı anda yazma: Yapılamadı; sayaç dosyası aynı "EIO" hatasıyla açılamadı (iki bilgisayarda da 0 artış).
- Güncelleme: Denenemedi. Barbaros v0.0.2 klasörünü Dosya Gezgini'yle ağa kopyalarken bazı dosyalar kopyalanmadı. `ARGE Faz 0 Test.exe` ve `elevate.exe` kopyalandı. Ağdaki listede hiçbir .dll ve .json dosyası yok, `surum.json` da yok. Kopyalanmayanların tam listesi doğrulanmadı.
- Klasöre Dosya Gezgini'nde "Ağ > passiflora > DavWWWRoot > …" yoluyla giriliyor; sürücü harfi yok. IT, `\\sunucu\paylaşım` biçiminde (WebDAV olmayan) bir yol vermiyor.
- `faz0_test\projeler\P-0001` klasörü oluştu, ama içine `ozet.json` yazılamadı. `ad_degistirme` ile başlayan dosya kalmamış.
- Kopyalanmayanlar kesinleşti: v0.0.2 zip'inin ana dizinindeki bütün .dll dosyaları, `vk_swiftshader_icd.json` ve `surum.json`. Alt klasörlerdeki her şey kopyalandı.
- Zip dosyasının kendisi (`arge-faz0-test-0.0.2.zip`) Dosya Gezgini'yle ağdaki `faz0_test` klasörüne kopyalandı (Barbaros, 14.12.2026 17:20).
- Elle deneme: Dosya Gezgini'nde `deneme.txt` oluşturulup kopyasının adı `deneme.json` yapıldı. Ad değişti, dosya Not Defteri'yle açıldı, hata çıkmadı.
- Mimar'ın gözlemi (doğrulanmadı): Doğrudan kopyalanan ya da programın yazdığı .json ve .dll dosyaları başarısız oluyor; başka uzantıyla oluşturulup adı .json yapılan dosya ise çalışıyor. Sebep sunucunun bir ayarı ya da WebDAV'ın davranışı olabilir. Kesin sebep ancak bir tanı denemesiyle bulunabilir.
- MILESTONE: Çıktı üretildi ve Excel'de hatasız açıldı; seçilen dosya değişmedi. Faz okları ve şekiller duruyor, B3'te "ÜRÜN ADI:" yazıyor.
- Durum dosyası: Üç denemede de "erişilemedi" (10 saniye içinde yanıt yok). Program çalışmaya devam etti. Aynı adres şirket tarayıcısında açılıyor ve "OK" görünüyor; yani internet var, program ulaşamıyor (ara sunucu ihtimali, F0-15 açık sorusu; doğrulanmadı).
- 100 özet: Ölçülemedi; özet dosyaları yazılamadı.

**Tanı testi sonuçları (15.12.2026, Barbaros; v0.0.3; Mimar işledi).** Tek bilgisayar, aynı ağ klasörü.

- `.json`: Programın her işlemi iki konumda da "EIO" veriyor: yeni dosya yazma, okuma, üzerine yazma, ad değiştirme, silme, revizyon yöntemi ve 100 dosya. `.tmp` dosyasının adı `.json`'a çevrilebiliyor (dosya ağda oluşuyor), ama sonra program onu açamıyor ve silemiyor. Ağda bu yüzden iki `…_hedef.json` dosyası kaldı.
- `.dat`, `.txt`, `.bin`, `.lock` ve uzantısız: Her iki konumda bütün işlemler geçti; yazma, okuyup karşılaştırma, üzerine yazma, ad değiştirme, `.tmp`'den ad değiştirme ve silme.
- Revizyon numaralı dosya yöntemi (r1, r2, r3; en yüksek okunur, eskiler silinir): `.json` dışında hepsinde geçti, her biri yaklaşık 3,5–5 sn.
- Süreler (bu klasör, bu deneme): Yazma ve üzerine yazma dosya başına yaklaşık 0,6–2,5 sn; okuma dosya başına yaklaşık 30–80 ms; 100 küçük dosya okuma 6,7–8,3 sn.
- Durum dosyası: Electron'un ağ işleviyle okundu ("OK", 518 ms); Node.js ile okunamadı.
- Mimar'ın gözlemi (doğrulanmadı): Sunucu, uzantısı `.json` olan dosyalara programın erişimini engelliyor ya da bozuyor; sebep sunucu ayarı olabilir. Diğer uzantılarda ad değiştirme de çalışıyor.

### Faz 0 adımları

Mimar 13.12.2026'da yazdı. Her satırda adım kodu, sorumlu, PR numarası, ret sayısı ve "Bitti" koşulu yer alır. Sorumlu kodları `CLAUDE.md` dosyasındadır; "Barbaros" yazan adımlar şirkette yapılacak denemelerdir.

Test programı sade bir arayüzle yapılır, A4 teması kullanılmaz; ama "Design by Barbaros ÇELİK" yazısı programda görünür (KARARLAR.md, 13.12.2026). Test programının kodu `testler/faz0/` (KP), MILESTONE testi `testler/faz0_milestone/` (RAP) klasöründedir. Test programı ağ klasöründe yalnızca kendi açtığı `faz0_test` alt klasörüne yazar.

**Sürüm akışı** (Mimar, 14.12.2026)

Ajan oturumları git etiketi ve Release oluşturamıyor, etiket ve dal silemiyor (KP-4). Bu yüzden etiketi ve Release'i bir GitHub Actions iş akışı kendi yetkisiyle oluşturur:

1. Denetleme ajanı `docs/SURUM.md` dosyasındaki `surum:` satırına sürüm numarasını yazar ve `main` dalına commit eder.
2. `main` dalına bu dosyada bir değişiklik gelince `build.yml` çalışır.
3. İş akışı şu durumlarda durur ve Release oluşturmaz: dosyadaki sürüm, programın paket ayarlarındaki sürümle aynı değilse; aynı adlı etiket zaten varsa. Var olan etiketin ya da Release'in üzerine yazmaz.
4. Derleme başarılıysa `v<sürüm>` etiketi ve Release aynı iş akışı çalışmasında oluşturulur; zip ve (F0-04'ten sonra) portable EXE Release'e konur. GitHub belgelerine göre iş akışının kendi yetkisiyle attığı bir etiket başka bir iş akışını başlatmaz; derleme ve Release bu yüzden tek iş akışındadır (bu repoda doğrulanmadı).
5. İş akışı başarısız olursa Denetleme ajanı durur ve Actions sonucunu Mimar'a yazar (sapma işareti). Mimar düzeltme adımını yol haritasına ekler; düzeltme PR ile yapılır. Düzeltme birleşince Denetleme ajanı aynı sürümü yeniden dener, bunun için `docs/SURUM.md` dosyasındaki `not:` satırını değiştirir.

Deneme etiketi ve deneme Release'i kullanılmaz; derleme PR'da Actions çıktısıyla doğrulanır. Bu yüzden silinmesi gereken bir etiket ya da Release oluşmaz. Birleşen dallar silinemediği için kalır.

**Hazırlık**

- [x] **F0-01** · KP · PR #1 · Ret 1 · `testler/faz0/` altında Electron + React + TypeScript iskeleti; boş bir pencere açılır. — *Bitti:* Program yerelde açılıyor ve tek bir örnek test geçiyor.
- [x] **F0-02** · KP · PR #2 · Ret 0 · `test.yml`: her PR'da testler Windows ortamında çalışır. — *Bitti:* Bu adımın PR'ında Actions testi yeşil.
- [x] **F0-03** · KP · PR #3 · Ret 0 · `build.yml`: program klasör olarak derlenir ve zip yapılır; zip'in içinde sürüm numarasını taşıyan `surum.json` bulunur. PR'da zip, Actions çıktısı (artifact) olarak yüklenir; Release oluşturulmaz. `main` dalına `docs/SURUM.md` değişikliği gelince aynı iş akışı derler, `v<sürüm>` etiketini ve Release'i kendisi oluşturur (aşağıdaki "Sürüm akışı"). — *Bitti:* Bu adımın PR'ında build iş akışı yeşil ve Actions çıktısında, içinde doğru `surum.json` bulunan zip var. Release kısmı ilk kez F0-21'de çalışır; o zamana kadar doğrulanmadı.
- [x] **F0-04** · KP · PR #4 · Ret 0 · `build.yml` portable EXE de üretir: PR'da Actions çıktısına, sürüm akışında Release'e konur. — *Bitti:* Bu adımın PR'ında Actions çıktısında zip ve portable EXE birlikte var.
- [x] **F0-05** · KP · PR #5 · Ret 0 · Program penceresinde sürüm numarası ve "Design by Barbaros ÇELİK" yazısı görünür. — *Bitti:* Testte sürüm numarası paket ayarlarındaki sürümle aynı; imza yazısı tek satırda ve büyük harfe çevrilmeden görünüyor.
- [x] **F0-06** · KP · PR #6 · Ret 0 · Açılışta ağ klasörünün yolunu soran seçim ekranı; seçilen klasörde `faz0_test` alt klasörü açılır. — *Bitti:* Yol seçilmeden testler başlamıyor; seçilince alt klasör oluşuyor (yerel klasörle test edildi).
- [x] **F0-07** · KP · PR #7 · Ret 0 · Sonuç listesi: her test için ad, Geçti/Kaldı, süre (ms) ve hata metni ekranda tek bir seçilip kopyalanabilir metin olarak görünür. — *Bitti:* Testte uydurma iki sonuç listede doğru görünüyor.

**Ağ klasörü testleri**

- [x] **F0-08** · KP · PR #8 · Ret 0 · Okuma/yazma testi: dosya yazılır, geri okunur, içerik karşılaştırılır, silinir. — *Bitti:* Yerel klasörde test geçiyor; sonuç listede görünüyor.
- [x] **F0-09** · KP · PR #9 · Ret 0 · Ad değiştirme testi: önce geçici dosyaya yazılır, sonra asıl adına çevrilir; eski dosyanın üstüne yazma da denenir. — *Bitti:* Yerel klasörde test geçiyor.
- [x] **F0-10** · KP · PR #10 · Ret 0 · Kilit testi: kilit dosyası alınır; ikinci alma denemesi reddedilir; bırakılınca yeniden alınabilir. — *Bitti:* Üç durum da testte doğrulanıyor.
- [x] **F0-11** · KP · PR #11 · Ret 0 · Kilit süre aşımı: takılı kalan kilit, belirlenen süre geçince düşer. — *Bitti:* Testte eski tarihli kilit dosyası süre aşımıyla alınabiliyor.
- [x] **F0-12** · KP · PR #12 · Ret 0 · Eşzamanlı yazma testi: "Eşzamanlı yazma" düğmesi, 60 saniye boyunca ortak bir sayaç dosyasını kilit ve revizyon numarasıyla artırır; sonunda bu bilgisayarın yaptığı artış sayısı ile dosyadaki toplam gösterilir. — *Bitti:* Testte iki ayrı işlem aynı anda çalışınca toplam, iki işlemin artışlarının toplamına eşit.
- [x] **F0-13** · KP · PR #13 · Ret 0 · 100 özet üretimi: `faz0_test` içine uydurma verili 100 proje klasörü ve `ozet.json` yazılır. — *Bitti:* Testte 100 dosya oluşuyor.
- [x] **F0-14** · KP · PR #14 · Ret 0 · 100 özet okuma süresi: 100 `ozet.json` okunur, toplam süre ms olarak sonuç listesine yazılır. — *Bitti:* Testte süre ölçülüp listede görünüyor.

**İnternet ve güncelleme testleri**

- [x] **F0-15** · KP · PR #15 · Ret 0 · Durum dosyası testi: `barbaroscelik07/arge-durum` reposundaki `durum.txt` okunur; içerik (OK/OFF) ve süre listeye yazılır. İnternet yoksa "erişilemedi" yazılır ve program çalışmaya devam eder. — *Bitti:* Erişilebilir ve erişilemez iki durum testte doğrulanıyor.
- [x] **F0-16** · KP · PR #16 · Ret 0 · Sürüm kontrolü: ağ klasöründeki `faz0_test\surum\` klasörüne açılmış zip'in `surum.json` dosyası okunur, çalışan sürümle karşılaştırılır, sonuç listeye yazılır. — *Bitti:* Eski, aynı ve yeni sürüm durumları testte doğrulanıyor.
- [x] **F0-17** · KP · PR #17 · Ret 0 · Yeni sürüm kopyalama: yeni sürüm varsa `C:\ARGE_Takip\` altında sürüm numaralı ayrı bir klasöre kopyalanır. — *Bitti:* Testte kopya, kaynakla aynı dosyaları içeriyor.
- [x] **F0-18** · KP · PR #18 · Ret 0 · Sürüme geçiş: program yeni sürüm klasöründeki programı başlatır ve kendisi kapanır; eski sürüm sonradan açılırsa yeni sürümün klasörünü bulup onu başlatır. — *Bitti:* İki geçiş yolu testte doğrulanıyor.

**MILESTONE testi**

- [x] **F0-18a** · KP · PR #19 · Ret 0 · `test.yml`'e `testler/faz0_milestone/` için ayrı bir Windows işi eklenir: Node 22 ile `npm ci` ve `npm test`. Klasörde `package.json` yoksa iş atlanır. — *Bitti:* Bu adımın PR'ında Actions yeşil; yeni iş, klasörde `package.json` olmadığı için atlanmış görünüyor. (14.12.2026 eklendi, RAP-1 sapması; Barbaros onayı.)
- [x] **F0-19** · RAP · PR #20 · Ret 0 · xlsx dosyasında bir sayfanın belirli hücrelerine XML düzeyinde değer yazan ve sonucu yeni bir dosyaya kaydeden işlev. Dosya bir kütüphaneyle baştan kaydedilmez. İşlev, testi ve `package.json` dosyası `testler/faz0_milestone/` klasöründedir; `ortak/raporlar/` kullanılmaz. — *Bitti:* Testte, içinde çizim şekli bulunan uydurma bir xlsx ile hücre değerleri değişiyor, çizim dosyaları bayt bayt aynı kalıyor. Bu adımın PR'ında Actions'taki `testler/faz0_milestone/` işi çalışmış (atlanmamış) ve geçmiş.
- [x] **F0-20** · KP · PR #21 · Ret 0 · Test programına "MILESTONE testi" düğmesi: kullanıcı MILESTONE.xlsx dosyasını seçer; `testler/faz0_milestone/` klasöründeki F0-19 işlevi B3 hücresine "ÜRÜN ADI:" ve birkaç değer hücresine deneme değeri yazar; çıktı `C:\ARGE_Takip\faz0_cikti\` klasörüne kaydedilir, seçilen dosyaya dokunulmaz. — *Bitti:* Uydurma xlsx ile düğme çıktı dosyasını doğru yere üretiyor.

**Sürüm**

- [x] **F0-21** · DEN · PR — · Ret 0 · `docs/SURUM.md` dosyasına `surum: 0.0.1` yazılır ve `main` dalına commit edilir; iş akışı `v0.0.1` etiketini ve Release'i oluşturur. — *Bitti:* Release'te v0.0.1 zip ve portable EXE var.
- [x] **F0-22** · KP · PR #22 · Ret 0 · Sürüm numarası 0.0.2 yapılır. — *Bitti:* PR birleşti; testte sürüm 0.0.2.
- [x] **F0-23** · DEN · PR — · Ret 0 · `docs/SURUM.md` dosyasına `surum: 0.0.2` yazılır ve `main` dalına commit edilir; iş akışı `v0.0.2` etiketini ve Release'i oluşturur. Barbaros'a indirme bağlantıları ve şirketteki deneme adımları (F0-24 – F0-29) iletilir; denemelerin sonuçlarını Mimar oturumuna göndermesi istenir. Ardından Mimar'a "Faz 0'ın kodlama ve sürüm adımları bitti" mesajı yazılır. — *Bitti:* Release'te v0.0.2 var; mesaj Barbaros'a verildi.

**Şirkette deneme (Barbaros)**

- [x] **F0-24** · Barbaros · PR — · Ret 0 · v0.0.1 zip'ini `C:\ARGE_Takip\v0.0.1\` klasörüne açıp programı çalıştırır. — *Bitti:* Programın açılıp açılmadığı bildirildi.
- [x] **F0-25** · Barbaros · PR — · Ret 0 · v0.0.1 portable EXE'yi `C:\ARGE_Takip\` klasörüne koyup çalıştırır. — *Bitti:* Açılıp açılmadığı ve açılış süresinin kabaca hızlı mı yavaş mı olduğu bildirildi.
- [x] **F0-26** · Barbaros · PR — · Ret 0 · Klasör sürümünde ortak ağ klasörünü seçer, testleri çalıştırır, sonuç listesini gönderir. Durum dosyası sonucu da bu listededir. — *Bitti:* Sonuç listesi (kopya ya da ekran görüntüsü) iletildi.
- [x] **F0-27** · Barbaros · PR — · Ret 0 · İki bilgisayarda aynı ağ klasörünü seçip "Eşzamanlı yazma" testini aynı anda başlatır. — *Bitti:* İki bilgisayarın sonuçları iletildi.
- [-] **F0-28** · Barbaros · PR — · Ret 0 · v0.0.2 zip'ini ağdaki `faz0_test\surum\` klasörüne açar, v0.0.1'i başlatır; ardından v0.0.1'i yeniden açar. — *Bitti:* Programın v0.0.2'ye geçip geçmediği iki açılışta da bildirildi. İptal edildi (14.12.2026, BT-009): Ağa .dll ve .json kopyalanamadığı için denenemedi; güncelleme yöntemi yarı otomatik oldu.
- [x] **F0-29** · Barbaros · PR — · Ret 0 · "MILESTONE testi" ile kendi MILESTONE.xlsx dosyasını seçer; çıktı dosyasını Excel'de açar. — *Bitti:* Faz oklarının durup durmadığı ve B3 yazısı bildirildi.

**Kapanış**

- [x] **F0-30** · MIM · PR — · Ret 0 · Şirket sonuçları Faz 0'ın yedi sorusunun karşısına işlenir, `DEVIR.md` ve `KARARLAR.md` güncellenir. Klasör mü portable EXE mi kararı için sonuçlar Baş tasarımcıya iletilir. — *Bitti:* Yedi sorunun her birinin karşısında sonuç yazılı.

**Tanı testi** (Mimar, 14.12.2026; BT-009, TASARIM.md "WebDAV kararları")

Tanı testi yalnızca "Tanı testi" düğmesiyle çalışır ve ağ klasöründe `faz0_test\tani\` alt klasörüne yazar. Her deneme sonuç listesinde tek satırdır: `Tanı · <konum> · <uzantı> · <işlem> | Geçti/Kaldı | süre | hata`. Denenen uzantılar: `.json`, `.dat`, `.txt`, `.bin`, `.lock` (Faz 0'da çalıştığı görülen kıyas uzantısı) ve uzantısız dosya. Denenen konumlar: `tani` klasörünün kendisi ("kök") ve her çalıştırmada yeni açılan bir alt klasör ("yeni alt klasör"); Faz 0'da yeni alt klasöre yazma başarısız olduğu için ikisi ayrı denenir. Bir işlem başarısız olursa test durmaz, sonraki satıra geçer.

- [x] **F0-32** · KP · PR #23 · Ret 0 · "Tanı testi" düğmesi ve ilk işlem: her uzantı ve her konum için yeni dosya yazma. — *Bitti:* Yerel klasörde 12 satır (6 uzantı × 2 konum) listede görünüyor ve geçiyor.
- [x] **F0-33** · KP · PR #24 · Ret 0 · Okuyup karşılaştırma: F0-32'de yazılan her dosya geri okunur, içerik yazılanla karşılaştırılır. — *Bitti:* Yerel klasörde 12 satır geçiyor; içerik farklıysa satır "Kaldı" oluyor (testte doğrulandı).
- [x] **F0-34** · KP · PR #25 · Ret 0 · Üzerine yazma: aynı dosyaya farklı içerik yazılır, geri okunup karşılaştırılır. — *Bitti:* Yerel klasörde 12 satır geçiyor.
- [x] **F0-35** · KP · PR #26 · Ret 0 · Ad değiştirme: dosyanın adı aynı uzantıyla yeni bir ada çevrilir; ayrıca `.tmp` uzantılı bir dosyanın adı hedef uzantıya çevrilir. Her biri ayrı satırdır. — *Bitti:* Yerel klasörde 24 satır geçiyor.
- [x] **F0-36** · KP · PR #27 · Ret 0 · Silme: tanı dosyaları silinir ve silindiği kontrol edilir. — *Bitti:* Yerel klasörde 12 satır geçiyor; test sonunda `tani` klasöründe tanı dosyası kalmıyor.
- [x] **F0-37** · KP · PR #28 · Ret 0 · Revizyon numaralı dosya yöntemi: her uzantı için aynı kayıt art arda `r1`, `r2`, `r3` numaralı ayrı dosyalar olarak yazılır; en yüksek numaralı dosya bulunup okunur ve içeriği r3 ile karşılaştırılır; r1 ve r2 silinir. Konum: yeni alt klasör. — *Bitti:* Yerel klasörde her uzantı için bir satır (6 satır) geçiyor; sonunda yalnızca r3 kalıyor.
- [x] **F0-38** · KP · PR #29 · Ret 0 · 100 küçük dosya okuma süresi: `.json`, `.dat` ve `.txt` için ayrı ayrı 100 küçük dosya yazılır, sonra hepsi okunur; okuma süresi ms olarak yazılır. Yazma başarısız olursa satırda kaç dosyanın yazılabildiği görünür. — *Bitti:* Yerel klasörde 3 satır ve süreleri görünüyor.
- [x] **F0-39** · KP · PR #30 · Ret 0 · Durum dosyası, Electron'un ağ işleviyle (Windows ara sunucu ayarını kullanan) okunur; içerik ve süre ayrı bir satıra yazılır. Mevcut Node.js ile okuma satırı da kıyas için kalır. — *Bitti:* Erişilebilir ve erişilemez iki durum testte doğrulanıyor.
- [x] **F0-40** · KP · PR #31 · Ret 0 · Sürüm numarası 0.0.3 yapılır. — *Bitti:* PR birleşti; testte sürüm 0.0.3.
- [x] **F0-41** · DEN · PR — · Ret 0 · `docs/SURUM.md` dosyasına `surum: 0.0.3` yazılır ve `main` dalına commit edilir; iş akışı `v0.0.3` etiketini ve Release'i oluşturur. Barbaros'a indirme bağlantısı ve F0-42 talimatı verilir. — *Bitti:* Release'te v0.0.3 zip var; mesaj Barbaros'a verildi.
- [x] **F0-42** · Barbaros · PR — · Ret 0 · v0.0.3 zip'ini `C:\ARGE_Takip\v0.0.3\` klasörüne açar, programı çalıştırır, aynı ağ klasörünü seçer, ilk testler bitince "Tanı testi" düğmesine basar ve sonuç listesinin tamamını Mimar'a gönderir. — *Bitti:* Liste iletildi.
- [x] **F0-43** · MIM · PR — · Ret 0 · Tanı sonuçları işlenir: hangi uzantı, konum ve yöntemin çalıştığı yol haritasına yazılır ve uzantı ve kayıt yöntemi kararı için Baş tasarımcıya iletilir. — *Bitti:* Sonuçlar yazıldı; mesaj Baş tasarımcıya verildi.

**Eşzamanlı yazma ve klasör listesi testi (v0.0.4)** (Mimar, 15.12.2026; BT-010, TASARIM.md "Tanı sonucu kararları")

Barbaros, BT-010 ile bu adımları onayladı; onay KODLA yerine geçer. Testler ağ klasöründe yalnızca `.dat` dosyası kullanır. Kayıtta kesinleşen yöntem denenir: kilit dosyası ve revizyon numaralı dosya. Her çalıştırma rastgele bir "çalıştırma kimliği" üretir; bilgisayar adı ya da kullanıcı adı yazılmaz.

- [x] **F0-44** · KP · PR #32 · Ret 1 · Eşzamanlı yazma testi revizyon yöntemine geçer: sayaç `faz0_test\eszamanli_dat\` klasöründe `sayac_r<n>.dat` dosyalarıdır. Her artışta şu sırayla çalışır: kilidi al, en yüksek revizyonu oku, içeriğe (çalıştırma kimliği, sıra no) kaydını ekleyip bir sonraki revizyonu yaz, eski revizyonları sil, kilidi bırak. Her bilgisayar sabit N = 30 artış yapar (süreye bağlı değil). Kilit doluysa bekleyip yeniden dener. — *Bitti:* Testte aynı anda çalışan iki ayrı işlem bitince son revizyonda iki çalıştırma kimliğinin 30'ar kaydı birer kez var.
- [x] **F0-45** · KP · PR #33 · Ret 0 · Eşzamanlı yazma sonuç satırı. Bu bilgisayar için şunlar yazılır: başarılı artış, kilit bekleme sayısı, süre aşımıyla düşürülen kilit sayısı, hata sayısı, kilidin tutulduğu süre (ortalama ve en uzun, ms), kullanılan kilit süre aşımı değeri. Son revizyona göre bu çalıştırmanın kaybolan ve çift yazılan kayıt sayısı ve dosyadaki toplam kayıt da yazılır. — *Bitti:* Testte uydurma bir kayıp ve bir çift kayıt doğru sayılıyor; satır listede görünüyor.
- [x] **F0-46** · KP · PR #34 · Ret 0 · "Liste ölçümü" düğmesi: `faz0_test\liste\` klasöründe 100 küçük `.dat` dosyası yoksa yazılır, varsa yeniden kullanılır. Ardından klasör listesi dosyaların değişme tarihleriyle birlikte 3 kez alınır; her seferin süresi (ms) ve bulunan dosya sayısı ayrı satırdır. — *Bitti:* Yerel klasörde 3 satır, 100 dosya ve süreler görünüyor.
- [x] **F0-47** · KP · PR #35 · Ret 0 · Değişikliğin listede görünmesi: aynı ölçümde dosyalardan birinin üzerine yazılır. Ardından liste en fazla 10 saniye boyunca aralıklarla yeniden alınır. Değişme tarihinin listede yeni haliyle kaç ms sonra göründüğü (ya da 10 sn içinde görünmediği) ayrı bir satıra yazılır. — *Bitti:* Yerel klasörde satır görünüyor ve değişiklik algılanıyor.
- [x] **F0-48** · KP · PR #36 · Ret 0 · Sürüm numarası 0.0.4 yapılır. — *Bitti:* PR birleşti; testte sürüm 0.0.4.
- [x] **F0-49** · DEN · PR — · Ret 0 · `docs/SURUM.md` dosyasına `surum: 0.0.4` yazılır ve `main` dalına commit edilir; iş akışı `v0.0.4` etiketini ve Release'i oluşturur. Barbaros'a indirme bağlantısı ve aşağıdaki F0-50 talimatı verilir. — *Bitti:* Release'te v0.0.4 zip var; talimat Barbaros'a verildi.
- [x] **F0-50** · Barbaros · PR — · Ret 0 · İki bilgisayarda eşzamanlı yazma ve bir bilgisayarda liste ölçümü (talimat aşağıda); sonuçlar Mimar'a gönderilir. — *Bitti:* İki bilgisayarın eşzamanlı yazma satırları ve liste ölçümü satırları iletildi.
- [x] **F0-51** · MIM · PR — · Ret 0 · Sonuçlar işlenir. Kilit süre aşımı ve kilit yenileme aralığı için değer önerilir; değişen dosyaları bulma yöntemi önerilir. İkisi Baş tasarımcıya iletilir. — *Bitti:* Sonuçlar yol haritasında; mesaj Baş tasarımcıya verildi.

**v0.0.4 ara sonuçları (15.12.2026 10:33, Barbaros; Mimar işledi).** İki bilgisayar, aynı ağ klasörü.

- Bilgisayar 2: 30/30 artış. Kilit bekleme 0, düşürülen kilit 0, hata 0. Kilit tutma süresi ortalama 1514 ms, en uzun 5047 ms. Kayıp 0, çift 0, dosyada 30 kayıt. Toplam 81 sn.
- Bilgisayar 1: 0/30 artış. 94 sn'de 1174 kilit bekleme, 10 hata; test durdu. İlk hata: kilidi süre aşımıyla düşürmek için yapılan ad değiştirmede (`kilit.dat` → `kilit.dat.dusen_…`) "EIO". Kullanılan kilit süre aşımı 30 sn.
- Mimar'ın gözlemi (doğrulanmadı):
  - Veri kaybı ya da çift kayıt görülmedi.
  - Bilgisayar 2 kilidi bırakır bırakmaz yeniden aldığı için Bilgisayar 1 hiç sıra bulamamış olabilir (sıra alamama).
  - Bilgisayar 1'in kilidi neden "süresi dolmuş" saydığı bilinmiyor. En uzun tutma 5 sn, süre aşımı 30 sn; iki bilgisayarın saat farkı bir ihtimal.
  - Kilit düşürme, ad değiştirmeye dayandığı için başarısız oldu; Faz 1'de kayıt gibi kilit düşürme de ad değiştirmeye dayanmamalı.
- Liste ölçümü (10:36): 100 dosyalık klasörün değişme tarihleriyle listelenmesi 537, 302 ve 231 ms sürdü. Var olan bir dosyanın üzerine yazılınca yeni değişme tarihi 10 sn içinde, 34 listede de görünmedi. Mimar'ın gözlemi (doğrulanmadı): Windows'un WebDAV istemcisi klasör bilgisini önbellekte tutuyor olabilir. Adı yeni olan bir dosyanın listede ne kadar sürede göründüğü ölçülmedi.
- Barbaros iki bilgisayarda düğmeye aynı anda bastı. İki bilgisayarlı denemenin kendisi için çok zahmetli olduğunu ve bu konuda daha fazla test yapmak istemediğini bildirdi. Faz 0'da başka iki bilgisayarlı deneme yapılmayacak.

F0-50 talimatı (Denetleme ajanı F0-49'da Barbaros'a aynen iletir):

1. İki bilgisayarda v0.0.4 zip'ini `C:\ARGE_Takip\v0.0.4\` klasörüne açın ve programı çalıştırın. Pencerede "0.0.4" yazmalı.
2. İki bilgisayarda da önceki denemelerdeki aynı ağ klasörünü seçin. Eski testlerin satırlarını beklemeyin; liste dolmaya devam etse de olur.
3. İki bilgisayarda "Eşzamanlı yazma" düğmesine birkaç saniye arayla basın. Test her bilgisayarda 30 artış yapar ve birkaç dakika sürebilir (süre doğrulanmadı).
4. İki bilgisayarda da "Eşzamanlı yazma" satırı çıkınca o satırı kopyalayın.
5. Bilgisayarlardan yalnızca birinde "Liste ölçümü" düğmesine basın. İlk seferde 100 dosya yazılacağı için birkaç dakika sürebilir. Liste ölçümü satırlarını kopyalayın.
6. İki bilgisayarın eşzamanlı yazma satırlarını ve liste ölçümü satırlarını Mimar sohbetine gönderin.
- [ ] **F0-31** · MIM · PR — · Ret 0 · Faz 0 hedef kontrolü raporu (tanı sonuçlarından sonra; BT-009): `HEDEF.md`'deki beş soru cevaplanır, rapor Baş tasarımcıya ve Barbaros'a gönderilir. — *Bitti:* Rapor gönderildi; `DEVIR.md`'de "Faz 0 hedef kontrolü gönderildi" satırı var.

## Faz 1 – Veri katmanı `[ ]`
Bu fazda klasör yapısı, kayıt, kilit ve çakışma kuralları, değişiklik geçmişi ve varsayılan şablon v1 kurulur.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Şema sürümü ve sürüm dönüşümü (dönüşümden önce yedek; başarısızlıkta eski veri kalır; eski program yeni şemaya yazmaz).
- Hata yalıtımı (bozuk proje diğerlerini engellemez; bozuk verinin üzerine otomatik yazılmaz).
- Durum açıklaması geçmişi (önceki haller tarihleriyle saklanır).

## Faz 2 – Kullanıcı programının çekirdeği `[ ]`
Bu fazda proje oluşturma, tablo görünümü, proje kartı, görevler, ilerleme ve Milestone hesabı yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Milestone ara durumları: Başlamadı, Devam ediyor, Tamamlandı, Uygulanamaz, Eşleştirilmemiş (Excel çıktısı MILESTONE.xlsx ile aynı kalır).
- İlerlemede kenar durumlar: uygulanabilir görev yoksa "—"; Milestone'a bağlı görev silinirken uyarı; grup başlıkları sayılmaz.
- Geri alma kuralı: Ctrl+Z yalnızca kullanıcının kendi değişikliğini geri alır.
- Toplu işlem onayı: birden fazla projenin durumu ya da önceliği toplu değişirken önce onay.

## Faz 3 – Excel aktarımı `[ ]`
Bu fazda tek dosya, çift dosya ve toplu aktarım yapılır.

## Faz 4 – Raporlar `[ ]`
Bu fazda raporlar şu sırayla yapılır: Milestone (birebir), Proje Raporu ve Durum PDF'i.

## Faz 5 – Kontrol Paneli `[ ]`
Bu fazda şablon, ayarlar, sürüm, bakım, yedek, çöp kutusu, sağlık kontrolü, duyurular, hata kayıtları ve parola yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Ağ yolunun sürümle dağıtılması: yol Kontrol Paneli'nde belirlenir, sürümle bağlantı ayarı dosyası olarak dağıtılır; kullanıcı programı yolu sormaz, ağ taraması yapmaz, ulaşamazsa uyarır.
- Yarı otomatik güncelleme (TASARIM.md "WebDAV kararları", 14.12.2026): Kontrol Paneli yeni sürümü ağa bir zip dosyası ve bir sürüm dosyası olarak yükler. Kullanıcı programı açılışta sürüm dosyasını okur ve "Yeni sürüm var" bildirimi gösterir; "İndir" düğmesi zip'i tarayıcıda açar, kullanıcı zip'i `C:\ARGE_Takip\` klasörüne açar. Program kendini otomatik güncellemez; çalışan EXE'nin yerini değiştirme yöntemi kullanılmaz. Eski sürüm yeni şemalı veriye yazmaz ve güncelleme ister.
- Son geçerli yedek otomatik olarak hiçbir zaman silinmez.
- Yedek konumu ağ klasöründen ayrı bir yer olarak seçilebilir.

## Faz 6 – Görünümler `[ ]`
Bu fazda genel bakış, Kanban, Gantt, takvim, tedarik ekranı ile ana ve alt proje yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Görevler, Takvim, Dokümanlar ve Raporlar: bütün projeleri kapsayan ayrı menü modülleri. Kaynaklar, Patent ve DMF/CEP ayrı modül değildir, proje kartındadır.
- Ana ve alt proje arşivi: alt projeler tek tek arşivlenebilir; aktif alt projesi olan ana proje arşivlenirken uyarı çıkar; arşivlenen proje taşınmaz.

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- İsteğe bağlı projeler arası bilgi kopyalama: seçilen alanlar önizleme ve onayla kopyalanır; dolu alanlar onaysız ezilmez.
