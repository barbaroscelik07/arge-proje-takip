# Yol haritası

Durum işaretleri şunlardır: `[ ]` bekliyor, `[~]` sürüyor, `[d]` denetimde, `[x]` tamamlandı. Koordinatör adımı verince `[~]`, birleştirince `[x]` yapar. Kodlama ajanı PR'ı Denetleme ajanına gönderince `[d]`, RET alınca yeniden `[~]` yapar.
Mimar her fazı, başlamadan önce 2–5 dakikalık adımlara böler ve bu adımları ilgili fazın altına yazar. Her fazın son adımı, Koordinatör'ün hedef kontrolü raporudur (`docs/HEDEF.md`).

## Faz 0 – Altyapı testi `[~]`

Bu fazda küçük bir Electron test programı hazırlanır. Program açılışta ortak ağ klasörünün yolunu sorar ve aşağıdaki sorulara cevap arar:

- [ ] Klasör olarak dağıtılan program ve portable EXE, `C:\ARGE_Takip\` klasöründen açılıyor mu?
- [ ] Ağ klasöründe okuma, yazma, kilit dosyası ve ad değiştirme çalışıyor mu?
- [ ] İki bilgisayardan aynı anda yazıldığında sorun çıkıyor mu?
- [ ] Program, yan klasöre geçerek güncellenebiliyor mu?
- [ ] MILESTONE.xlsx şablonuna değer yazıldığında faz okları korunuyor mu?
- [ ] GitHub'daki durum dosyası okunabiliyor mu?
- [ ] 100 projenin özetini okumak ne kadar sürüyor?

### Faz 0 adımları

Mimar 13.12.2026'da yazdı. Her satırda adım kodu, sorumlu ve "Bitti" koşulu yer alır. Sorumlu kodları `CLAUDE.md` dosyasındadır; "Barbaros" yazan adımlar şirkette yapılacak denemelerdir.

Test programı sade bir arayüzle yapılır, A4 teması kullanılmaz; ama "Design by Barbaros ÇELİK" yazısı programda görünür (KARARLAR.md, 13.12.2026). Test programının kodu `testler/faz0/` (KP), MILESTONE testi `testler/faz0_milestone/` (RAP) klasöründedir. Test programı ağ klasöründe yalnızca kendi açtığı `faz0_test` alt klasörüne yazar.

**Hazırlık**

- [x] **F0-01** · KP · `testler/faz0/` altında Electron + React + TypeScript iskeleti; boş bir pencere açılır. — *Bitti:* Program yerelde açılıyor ve tek bir örnek test geçiyor.
- [~] **F0-02** · KP · `test.yml`: her PR'da testler Windows ortamında çalışır. — *Bitti:* Bu adımın PR'ında Actions testi yeşil.
- [ ] **F0-03** · KP · `build.yml`: `v*` etiketi atılınca program klasör olarak derlenir, zip yapılır ve Release'e konur. Zip'in içinde sürüm numarasını taşıyan `surum.json` bulunur. — *Bitti:* Deneme etiketiyle Release'te zip oluşuyor (deneme etiketi ve Release ardından silinir).
- [ ] **F0-04** · KP · `build.yml` aynı etiketle portable EXE de üretir ve Release'e koyar. — *Bitti:* Release'te zip ve portable EXE birlikte var.
- [ ] **F0-05** · KP · Program penceresinde sürüm numarası ve "Design by Barbaros ÇELİK" yazısı görünür. — *Bitti:* Testte sürüm numarası paket ayarlarındaki sürümle aynı; imza yazısı tek satırda ve büyük harfe çevrilmeden görünüyor.
- [ ] **F0-06** · KP · Açılışta ağ klasörünün yolunu soran seçim ekranı; seçilen klasörde `faz0_test` alt klasörü açılır. — *Bitti:* Yol seçilmeden testler başlamıyor; seçilince alt klasör oluşuyor (yerel klasörle test edildi).
- [ ] **F0-07** · KP · Sonuç listesi: her test için ad, Geçti/Kaldı, süre (ms) ve hata metni ekranda tek bir seçilip kopyalanabilir metin olarak görünür. — *Bitti:* Testte uydurma iki sonuç listede doğru görünüyor.

**Ağ klasörü testleri**

- [ ] **F0-08** · KP · Okuma/yazma testi: dosya yazılır, geri okunur, içerik karşılaştırılır, silinir. — *Bitti:* Yerel klasörde test geçiyor; sonuç listede görünüyor.
- [ ] **F0-09** · KP · Ad değiştirme testi: önce geçici dosyaya yazılır, sonra asıl adına çevrilir; eski dosyanın üstüne yazma da denenir. — *Bitti:* Yerel klasörde test geçiyor.
- [ ] **F0-10** · KP · Kilit testi: kilit dosyası alınır; ikinci alma denemesi reddedilir; bırakılınca yeniden alınabilir. — *Bitti:* Üç durum da testte doğrulanıyor.
- [ ] **F0-11** · KP · Kilit süre aşımı: takılı kalan kilit, belirlenen süre geçince düşer. — *Bitti:* Testte eski tarihli kilit dosyası süre aşımıyla alınabiliyor.
- [ ] **F0-12** · KP · Eşzamanlı yazma testi: "Eşzamanlı yazma" düğmesi, 60 saniye boyunca ortak bir sayaç dosyasını kilit ve revizyon numarasıyla artırır; sonunda bu bilgisayarın yaptığı artış sayısı ile dosyadaki toplam gösterilir. — *Bitti:* Testte iki ayrı işlem aynı anda çalışınca toplam, iki işlemin artışlarının toplamına eşit.
- [ ] **F0-13** · KP · 100 özet üretimi: `faz0_test` içine uydurma verili 100 proje klasörü ve `ozet.json` yazılır. — *Bitti:* Testte 100 dosya oluşuyor.
- [ ] **F0-14** · KP · 100 özet okuma süresi: 100 `ozet.json` okunur, toplam süre ms olarak sonuç listesine yazılır. — *Bitti:* Testte süre ölçülüp listede görünüyor.

**İnternet ve güncelleme testleri**

- [ ] **F0-15** · KP · Durum dosyası testi: `barbaroscelik07/arge-durum` reposundaki `durum.txt` okunur; içerik (OK/OFF) ve süre listeye yazılır. İnternet yoksa "erişilemedi" yazılır ve program çalışmaya devam eder. — *Bitti:* Erişilebilir ve erişilemez iki durum testte doğrulanıyor.
- [ ] **F0-16** · KP · Sürüm kontrolü: ağ klasöründeki `faz0_test\surum\` klasörüne açılmış zip'in `surum.json` dosyası okunur, çalışan sürümle karşılaştırılır, sonuç listeye yazılır. — *Bitti:* Eski, aynı ve yeni sürüm durumları testte doğrulanıyor.
- [ ] **F0-17** · KP · Yeni sürüm kopyalama: yeni sürüm varsa `C:\ARGE_Takip\` altında sürüm numaralı ayrı bir klasöre kopyalanır. — *Bitti:* Testte kopya, kaynakla aynı dosyaları içeriyor.
- [ ] **F0-18** · KP · Sürüme geçiş: program yeni sürüm klasöründeki programı başlatır ve kendisi kapanır; eski sürüm sonradan açılırsa yeni sürümün klasörünü bulup onu başlatır. — *Bitti:* İki geçiş yolu testte doğrulanıyor.

**MILESTONE testi**

- [ ] **F0-19** · RAP · xlsx dosyasında bir sayfanın belirli hücrelerine XML düzeyinde değer yazan ve sonucu yeni bir dosyaya kaydeden işlev. Dosya bir kütüphaneyle baştan kaydedilmez. — *Bitti:* Testte, içinde çizim şekli bulunan uydurma bir xlsx ile hücre değerleri değişiyor, çizim dosyaları bayt bayt aynı kalıyor.
- [ ] **F0-20** · KP · Test programına "MILESTONE testi" düğmesi: kullanıcı MILESTONE.xlsx dosyasını seçer; F0-19 işlevi B3 hücresine "ÜRÜN ADI:" ve birkaç değer hücresine deneme değeri yazar; çıktı `C:\ARGE_Takip\faz0_cikti\` klasörüne kaydedilir, seçilen dosyaya dokunulmaz. — *Bitti:* Uydurma xlsx ile düğme çıktı dosyasını doğru yere üretiyor.

**Sürüm**

- [ ] **F0-21** · KOR · `v0.0.1` etiketi atılır. — *Bitti:* Release'te v0.0.1 zip ve portable EXE var.
- [ ] **F0-22** · KP · Sürüm numarası 0.0.2 yapılır. — *Bitti:* PR birleşti; testte sürüm 0.0.2.
- [ ] **F0-23** · KOR · `v0.0.2` etiketi atılır. Barbaros'a indirme bağlantıları ve şirketteki deneme adımları (F0-24 – F0-29) iletilir. — *Bitti:* Release'te v0.0.2 var; mesaj Barbaros'a verildi.

**Şirkette deneme (Barbaros)**

- [ ] **F0-24** · Barbaros · v0.0.1 zip'ini `C:\ARGE_Takip\v0.0.1\` klasörüne açıp programı çalıştırır. — *Bitti:* Programın açılıp açılmadığı bildirildi.
- [ ] **F0-25** · Barbaros · v0.0.1 portable EXE'yi `C:\ARGE_Takip\` klasörüne koyup çalıştırır. — *Bitti:* Açılıp açılmadığı ve açılış süresinin kabaca hızlı mı yavaş mı olduğu bildirildi.
- [ ] **F0-26** · Barbaros · Klasör sürümünde ortak ağ klasörünü seçer, testleri çalıştırır, sonuç listesini gönderir. Durum dosyası sonucu da bu listededir. — *Bitti:* Sonuç listesi (kopya ya da ekran görüntüsü) iletildi.
- [ ] **F0-27** · Barbaros · İki bilgisayarda aynı ağ klasörünü seçip "Eşzamanlı yazma" testini aynı anda başlatır. — *Bitti:* İki bilgisayarın sonuçları iletildi.
- [ ] **F0-28** · Barbaros · v0.0.2 zip'ini ağdaki `faz0_test\surum\` klasörüne açar, v0.0.1'i başlatır; ardından v0.0.1'i yeniden açar. — *Bitti:* Programın v0.0.2'ye geçip geçmediği iki açılışta da bildirildi.
- [ ] **F0-29** · Barbaros · "MILESTONE testi" ile kendi MILESTONE.xlsx dosyasını seçer; çıktı dosyasını Excel'de açar. — *Bitti:* Faz oklarının durup durmadığı ve B3 yazısı bildirildi.

**Kapanış**

- [ ] **F0-30** · KOR · Şirket sonuçları Faz 0'ın yedi sorusunun karşısına işlenir, `DEVIR.md` ve `KARARLAR.md` güncellenir. Klasör mü portable EXE mi kararı için sonuçlar Baş tasarımcıya iletilir. — *Bitti:* Yedi sorunun her birinin karşısında sonuç yazılı.
- [ ] **F0-31** · KOR · Faz 0 hedef kontrolü raporu: `HEDEF.md`'deki beş soru cevaplanır, rapor Baş tasarımcıya ve Barbaros'a gönderilir. — *Bitti:* Rapor gönderildi; `DEVIR.md`'de "Faz 0 hedef kontrolü gönderildi" satırı var.

## Faz 1 – Veri katmanı `[ ]`
Bu fazda klasör yapısı, kayıt, kilit ve çakışma kuralları, değişiklik geçmişi ve varsayılan şablon v1 kurulur.

## Faz 2 – Kullanıcı programının çekirdeği `[ ]`
Bu fazda proje oluşturma, tablo görünümü, proje kartı, görevler, ilerleme ve Milestone hesabı yapılır.

## Faz 3 – Excel aktarımı `[ ]`
Bu fazda tek dosya, çift dosya ve toplu aktarım yapılır.

## Faz 4 – Raporlar `[ ]`
Bu fazda raporlar şu sırayla yapılır: Milestone (birebir), Proje Raporu ve Durum PDF'i.

## Faz 5 – Kontrol Paneli `[ ]`
Bu fazda şablon, ayarlar, sürüm, bakım, yedek, çöp kutusu, sağlık kontrolü, duyurular, hata kayıtları ve parola yapılır.

## Faz 6 – Görünümler `[ ]`
Bu fazda genel bakış, Kanban, Gantt, takvim, tedarik ekranı ile ana ve alt proje yapılır.

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.
