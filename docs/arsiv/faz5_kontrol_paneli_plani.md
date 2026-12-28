# İptal edilen Faz 5 planı (Kontrol Paneli)

Barbaros 28.12.2026 08:35'te Kontrol Paneli'ni kapsamdan çıkardı. F5-01 – F5-29 iptaldir; bu dosya kodlama dayanağı değildir.

## Faz 5 – Kontrol Paneli `[ ]`
Bu fazda şablon, ayarlar, sürüm, bakım, yedek, çöp kutusu, sağlık kontrolü, duyurular, hata kayıtları ve parola yapılır.

**Kapı açıldı (BT-059, 24.12.2026):** Barbaros ekranları onayladı. Tasarım: TASARIM.md "Kontrol Paneli" (aşağıda KPn) ve çizimleri. DEN-72 ve DEN-143 orada cevaplandı.

**Büyük dosya (Barbaros denedi, 25.12.2026):** 0.1.3, 119 MB'lık zip'i ortak klasöre yazabildi. Aynı dosya programdan tıklanınca ve Gezgin'le ağdan alınınca açılmıyor; tarayıcıyla indirme çalışıyor. Olası neden: Windows'un WebDAV istemcisi varsayılan olarak 50.000.000 bayttan büyük dosyayı ağdan indirmez (Microsoft belgesi). Hata penceresi yalnızca "… .zip açılamıyor" diyor, nedeni yazmıyor (Barbaros'un ekran görüntüsü, 25.12.2026); küçük bir zip aynı yerden açıldı, yani sorun büyüklükte (tam sınır ölçülmedi). Sonuç: F5-P9'da zip tek dosya olarak yazılabilir, indirme tarayıcıyla kalır; programın ağdan geri okuyacağı dosyalar (yedek parçaları) bu sınırın altında olur. Barbaros programı öteki bilgisayarlara kendisi kurabileceğini söyledi (25.12.2026 10:27); Faz 5 KODLA istenirken F5-P9 ve F5-25'in (sürüm yayımlama ve bildirimi) gerekip gerekmediği ona sorulur.

**Klasör sahipliği:** Yalnızca yönetim işi yapan veri işlevleri (yedek, geri yükleme, kalıcı silme, temizlik, numara onarma, şablon yayımlama, sürüm yayımlama) yeni `ortak/yonetim/` klasöründe durur; sahibi Yönetici programı ajanıdır. Bunlar yazmayı `ortak/veri`nin merkezi yazma işleviyle yapar. `ortak/veri`de eksik işlev varsa istek Kullanıcı programı ajanına yazılır.

### Faz 5 adımları (Mimar, 24.12.2026 21:59; Barbaros: Faz 3 ve 4 bitmeden başlamaz)

**Paket F5-P1** · YP · Basit · Ret 0 · Panelin iskeleti ve parola: F5-01, F5-02, F5-03

- [ ] **F5-01** · YP · PR — · `kontrol_paneli/` ve `ortak/yonetim/` iskeleti (Electron, React, TypeScript), kendi test işi; menü ve boş ekranlar. — *Bitti:* Windows testinde panel açılıyor.
- [ ] **F5-02** · YP · PR — · Parola belirleme, giriş, kurtarma anahtarı, yanlış deneme beklemesi (KPn Parola). — *Bitti:* Parolanın kendisi hiçbir dosyada yok; her kuralın testi var.
- [ ] **F5-03** · YP · PR — · "Paneli kilitle" ve kendiliğinden kilitlenme. — *Bitti:* Testte süre dolunca kilitleniyor.

**Paket F5-P2** · YP · Basit · Ret 0 · Ayarlar ve Kişiler: F5-04, F5-05, F5-06

- [ ] **F5-04** · YP · PR — · Ortak klasör, bakım modu, yenileme aralığı (KPn Ayarlar 1, 2, 4). — *Bitti:* Testte kayıtlar ağa yazılıyor.
- [ ] **F5-05** · YP · PR — · Duyurular ve güvenlik ayarları (3, 5). — *Bitti:* Testte sınırlar ve parola değiştirme çalışıyor.
- [ ] **F5-06** · YP · PR — · Kişiler ekranı. — *Bitti:* Testte aynı ad iki kişide olamıyor; ad değişince eski ad farklı yazılış oluyor.

**Paket F5-P3** · YP · Kritik · Ret 0 · Günlük yedek ve saklama: F5-07, F5-08

- [ ] **F5-07** · YP · PR — · Günlük yedeğin alınması ve doğrulanması (`ortak/yonetim`; KPn Yedekler 1). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F5-08** · YP · PR — · Eski yedeklerin silinmesi (2). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yedek yarıda kesildi | Geçerli sayılmaz; sonraki açılışta yenisi alınır |
  | İki bilgisayar aynı anda aldı | İkisi de geçerli; proje verisi etkilenmez |
  | Yedek alınırken proje değişti | Yedekteki proje kendi içinde tutarlı |
  | Bütün yedekler süresi geçmiş | Son geçerli yedek silinmez |
  | Ağa yazılamıyor | Kullanıcı beklemez, kapanış durmaz |

**Paket F5-P4** · YP · Kritik · Ret 0 · Tam yedek ve geri yükleme: F5-09, F5-10

- [ ] **F5-09** · YP · PR — · Tam yedek: ayrı klasöre, küçük parçalarla, durdurulabilir (3). Ağdan okunamayan doküman (50 MB'tan büyük olabilir) yedeği durdurmaz, sonuçta adıyla yazılır; ilk denemede bu da denenir (BT-071). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F5-10** · YP · PR — · Geri yükleme: seçili projeler, bütün projeler, yalnızca ayarlar (4). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Geri yüklendi | Bugünkü kayıtlar silinmez; yedekteki bilgi yeni kayıt olur; işlem geri alınabilir |
  | Yedek bozuk ya da yarım | Hiçbir şey yazılmadan durur |
  | Geri yükleme yarıda kesildi | Yazılan projeler tam, kalanlar değişmemiş; yeniden denenebilir |
  | O sırada kullanıcı çalışıyor | Bakım modu kuralı; bekleyen değişiklik kaybolmaz |
  | Kalıcı silinmiş proje | Kendi numarasıyla döner; numara kaydı küçülmez |

**Paket F5-P5** · YP · Kritik · Ret 0 · Kalıcı silme ve numara onarma: F5-11, F5-12

- [ ] **F5-11** · YP · PR — · Çöp kutusu ekranı ve kalıcı silme (KPn Çöp kutusu 1–4). — *Bitti:* Yedekte olmayan proje silinemiyor; `son_proje_no` yazılamazsa silinmiyor; yarıda kesilince yeniden denenebiliyor; bağlantılı asıl dosyalara dokunulmuyor.
- [ ] **F5-12** · YP · PR — · "Numarayı onar" (5). — *Bitti:* Testte yeni numara, okunabilen en büyük numara + 100.

**Paket F5-P6** · YP · Kritik · Ret 0 · Eski kayıtların temizliği: F5-13

- [ ] **F5-13** · YP · PR — · "Temizle" (KPn Genel durum 3; DEN-143). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Kayıt 10 revizyon geride ama 90 günden yeni (ya da tersi) | Silinmez |
  | Birleştirilmemiş dal, dayanağı, dönüşüm yedeği, geçmişin son kaydı | Silinmez |
  | Temizlikten önceki yedek alınamadı | Temizlik başlamaz |
  | Uzun süre kapalı bilgisayardaki değişikliğin dayanağı silinmiş | Değişiklik kaybolmaz; değer farklıysa sorulur |

**Paket F5-P7** · YP · Basit · Ret 0 · Genel durum ve Yedekler ekranları: F5-14, F5-15, F5-16

- [ ] **F5-14** · YP · PR — · Genel durum kartları ve denetim konuları (1, 2). — *Bitti:* Her konunun testi var.
- [ ] **F5-15** · YP · PR — · Hata kayıtları (4). — *Bitti:* Dosyada kişi adı, yol ve proje içeriği yok.
- [ ] **F5-16** · YP · PR — · Yedekler ekranı. — *Bitti:* Testte yedek alma, saklama ayarı ve geri yükleme ekrandan çalışıyor.

**Paket F5-P8** · YP · Basit · Ret 0 · Şablon düzenleme: F5-17, F5-18, F5-19, F5-20

- [ ] **F5-17** · YP · PR — · Taslak, yayımlama, önceki sürümler (KPn Şablon 1). — *Bitti:* Yayımlanmış şablon hiç değişmiyor, yenisi yazılıyor.
- [ ] **F5-18** · YP · PR — · Bilgiler bölümleri; kilitli alanlar (2). — *Bitti:* Kilitli alan silinemiyor.
- [ ] **F5-19** · YP · PR — · Görevler ve Milestone bağlantıları (3, 4). — *Bitti:* Silinen numara yeniden kullanılmıyor; görev en çok bir adıma bağlı.
- [ ] **F5-20** · YP · PR — · Seçenek listeleri (5). — *Bitti:* Kilitli seçenek değişmiyor.

**Paket F5-P8a** · YP · Kritik · Ret 0 · Şablonun var olan projelere eklenmesi: F5-21

- [ ] **F5-21** · YP · PR — · Yayımla penceresi ve seçilen projelere ekleme (6). — *Bitti:* Var olan hiçbir değer, ad ya da süre değişmiyor; aynı adlı alan ikinci kez eklenmiyor; yarıda kesilip yeniden denenince çift ekleme olmuyor.

**Paket F5-P9** · YP · Basit · Ret 0 · Sürüm yayımlama: F5-22, F5-23

- [ ] **F5-22** · YP · PR — · Zip'in denetlenmesi, ağ yolunun eklenmesi, ağa yazılması; sürüm kaydı en son (KPn Sürüm 1). — *Bitti:* Yarıda kesilen yayımlama kullanıcıya görünmüyor; ağ yolu repoda yok.
- [ ] **F5-23** · YP · PR — · Sürüm ekranı: son 3 sürüm, yeniden yayımlama, zorunlu güncelleme (3, 4). — *Bitti:* Veri biçimini yazamayan sürüm yayımlanamıyor.

**Paket F5-P10** · KP · Basit · Ret 0 · Kullanıcı programındaki karşılıklar: F5-24, F5-25, F5-26, F5-27, F5-28

- [ ] **F5-24** · KP · PR — · Günlük yedeği arkada alma (F5-07'nin işleviyle). — *Bitti:* Kapanış ve ekran beklemiyor.
- [ ] **F5-25** · KP · PR — · Yeni sürüm bildirimi ve zorunlu güncelleme. — *Bitti:* Bekleyen kayıt kaybolmuyor.
- [ ] **F5-26** · KP · PR — · Bakım yazısı, duyuru şeridi, yenileme aralığı. — *Bitti:* Her birinin testi var.
- [ ] **F5-27** · KP · PR — · Yolun bir kez sorulmasının kaldırılması (F2-04). — *Bitti:* Bağlantı ayarı zip'ten geliyor; yoksa uyarı çıkıyor.
- [ ] **F5-28** · KP · PR — · `build.yml`: Kontrol Paneli ayrı zip olarak derlenir. — *Bitti:* Release'te iki zip var.

**Paket F5-P11** · ARY · Basit · Ret 0 · Panelin ortak parçaları: F5-29 (F5-P1 ile paralel)

- [ ] **F5-29** · ARY · PR — · Panel menüsü ve logosu, parola ve kurtarma anahtarı ekranları, konu satırı, sürüm ve yedek listesi, "SİL" onayı; var olan bileşen yetiyorsa yenisi yapılmaz. — *Bitti:* Bileşen testleri var.

**Sıra (Denetleme ajanı için):** F5-P1 → F5-P2 → F5-P3 → F5-P4 → F5-P5 → F5-P6 → F5-P7 → F5-P8 → F5-P8a → F5-P9 (YP). F5-P5, F3-P9 birleşmeden verilmez. F5-P11 (ARY) paralel. F5-P10 (KP), F4-P5 ve F5-P3 birleşince. Sonra baştan sona deneme, sürüm ve hedef kontrolü.

