# ARGE Proje Takip Programı — Tasarım

> Kaynak: Claude Docs'taki "ARGE Proje Takip Programı — Tasarım" dokümanı (https://claude.ai/artifact/753Kej48hu7DKH8aB1w4ii). Bu dosya 13.12.2026 tarihli kopyasıdır; değişiklikler artık bu dosyada ve KARARLAR.md'de tutulur.


Dec 13, 2026 · @Barbaros Çelik

## Genel mimari

Sistem iki Windows programı ile şirketin ortak ağ klasöründen oluşur. Sunucu, veritabanı sunucusu ya da kurulum gerekmez. "Önerim" diye işaretli maddeler benim kararlarımdır; itiraz edilen her madde değiştirilebilir.

- **ARGE Proje Takip Programı** (kullanıcı programı): Her bilgisayarda `C:\ARGE_Takip\` klasöründen çalışır.
- (Ayrı yönetici programı, Kontrol Paneli, 28.12.2026'da kapsamdan çıkarıldı.)
- **Ortak ağ klasörü**: Projeler, şablonlar, ayarlar, duyurular, yedekler ve yayımlanan program sürümü burada tutulur.
- **GitHub**: Kaynak kod ve EXE derlemesi (Actions) burada yapılır. Ayrıca yalnızca OK/OFF bilgisi içeren ayrı bir status reposu bulunur.

Programlar birbirleriyle doğrudan haberleşmez. Her program ağ klasöründeki dosyaları okur ve yazar; bir kullanıcının yaptığı değişiklik dosya üzerinden diğerlerine ulaşır.

![Sistem mimarisi](gorseller/mimari.png)

Programlar yalnızca ağ klasörünü okuyup yazar. GitHub'dan sadece haftalık durum dosyası okunur; yeni sürümü Barbaros dağıtır.

**Önerim:** Program, AeroSize'da olduğu gibi Electron ile yazılır. Arayüz HTML/CSS ile React + TypeScript kullanılarak hazırlanır; dosya ve ağ işlemlerini Node.js yapar. Her program kurulum gerektirmeden `C:\ARGE_Takip\` altında bir klasör olarak dağıtılır. Tek dosyalık portable EXE yerine klasör seçildi, çünkü portable EXE her açılışta kendini geçici bir klasöre açar. Bu hem açılışı yavaşlatır hem de İndirilenler'deki engele benzer bir engele takılabilir. Bu bilgi doğrulanmadı; iki seçenek de Faz 0'da denenecek.

**Önerim:** Tek bir SQLite veritabanı yerine bölüm başına JSON dosyaları. SQLite'ın kendi dokümanı, ağ dosya sistemlerinde kilitlerin hatalı çalışabildiğini ve bunun veritabanı bozulmasına yol açtığını belirtiyor ([SQLite Over a Network](https://sqlite.org/useovernet.html), Introduction bölümü).

## Veri ve senkronizasyon

Her proje ağ klasöründe kendi klasöründe durur. Projenin her bilgi bölümü ayrı bir dosyadır; böylece iki kişi aynı projenin farklı bölümlerinde aynı anda çalışabilir.

### Klasör yapısı (Önerim)

```
\\AĞ\ARGE_Takip_Veri\
  sistem\
    ayarlar.json          merkezi ayarlar
    sablonlar\            sablon_v1.json, sablon_v2.json …
    milestone.json        16 adım, 5 faz, görev bağlantıları
    duyurular.json
    bakim.json            bakım modu açık/kapalı
    yonetici.json         parola ve kurtarma anahtarının özeti
    son_proje_no          kalıcı silmeden önce yazılan en büyük proje numarası
    surum\                surum.json, yayımlanan EXE, onceki\
  projeler\
    P-0001\
      genel.json          genel bilgiler, sorumlular, durum, öncelik, açıklamalar
      etkin_madde.json    etkin madde → menşei → lot → PSD
      referans.json  patent.json  dmf_cep.json  grls.json
      formulasyon.json
      tedarik.json
      gorevler.json
      gecmis_<yıl>        değişiklik geçmişi (yıl başına bir bölüm)
      dokumanlar\
  ozetler\               bütün projelerin kısa özetleri (proje başına bir bölüm)
  cop_kutusu\
  yedekler\
```

Not (15.12.2026): Yukarıdaki adlar bölüm adlarıdır. Her bölüm `.dat` uzantılı revizyon dosyaları olarak yazılır; ayrıntı "Kilitsiz kayıt yöntemi" bölümündedir. Kilit klasörü yoktur.

Projede kullanıcının eklediği başlık, alan ve tablolar, ait oldukları bölüm dosyasının içinde tutulur. Bu yüzden özelleştirme diğer projeleri etkilemez.

### Kayıt kuralları (Önerim)

1. Değişiklik yapıldıktan yaklaşık 2 saniye sonra otomatik kaydedilir; kaydet düğmesi yoktur.
2. Program bölümün kilit dosyasını alır. Kilit en fazla birkaç saniye tutulur ve takılı kalan kilit süre aşımıyla düşer.
3. Dosyanın revizyon numarasına bakılır. Dosya okunduğundan beri değişmemişse yazılır. Yazma önce geçici dosyaya yapılır, sonra adı değiştirilir; bu sayede yarım dosya kalmaz.
4. Dosya bu arada değişmişse alan alan karşılaştırılır. Farklı alanlar değişmişse ikisi birleştirilir. Aynı alan değişmişse kullanıcıya "Sizin değeriniz / Diğer değer" seçimi sorulur; hiçbir veri sessizce ezilmez.
5. Her kayıtta önceki değer, yeni değer ve tarih geçmişe yazılır. Kişi ya da bilgisayar kimliği yazılmaz.
6. **Satır ve alan listeleri (22.12.2026, MIM-36):** Tablo satırları, bölümler ve alanlar kalıcı bir kimlikle tutulur; liste sırası "tek alan" sayılmaz.
   - İki tarafın eklediği satır ya da alanların hepsi kendiliğinden korunur ve eklendikleri yerde kalır. Aynı yere ekleme olduysa ikisi de oraya, ekleme zamanına göre sıralanır. Soru sorulmaz. Satır çoğaltma da ekleme sayılır.
   - Bir taraf satırı taşırken diğeri satır eklediyse ya da satırın içeriğini değiştirdiyse ikisi birleşir; soru sorulmaz.
   - Bir taraf satırı sildi, diğeri aynı satırın içeriğini değiştirdiyse kullanıcıya sorulur. Bir taraf sildi, diğeri yalnızca yerini değiştirdiyse silme geçerli olur; soru sorulmaz (içerik kaybı yoktur, silinen satır geçmişte durur).
   - İki taraf aynı satırları farklı biçimde yeniden sıraladıysa kullanıcıya "Satır sırası iki yerde değiştirildi" metniyle iki sıra yan yana gösterilerek sorulur. Hiçbir satır kaybolmaz.
   - Bu kural Bilgiler tabloları ve özelleştirme (bölüm/alan), Etkin Madde lotları, Tedarik, görevler, satır çoğaltma ve sürükle-bırak için geçerlidir.

Not: 2. ve 3. maddelerdeki kilit ve ad değiştirme yöntemi geçersizdir; yerine "Kilitsiz kayıt yöntemi (15.12.2026)" geçerlidir.

![Kayıt ve çakışma akışı](gorseller/kayit_akisi.png)

Kullanıcıya ancak iki kişi aynı alanı aynı anda değiştirdiğinde soru sorulur; diğer bütün durumlarda kayıt kendiliğinden tamamlanır.

### Yenileme ve bağlantı kopması (Önerim)

- Program yaklaşık 15 saniyede bir projelerin özet dosyalarına ve açık projenin bölüm revizyonlarına bakar. Değişen dosyalar yeniden okunur. Süre ayarlardan değiştirilebilir.
- Genel bakış ekranı yalnızca özet dosyalarını okur; yüzlerce projede açılış süresi Faz 0'da ölçülecek (doğrulanmadı).
- Ağ koparsa kaydedilmemiş değişiklikler bellekte ve ayrıca `C:\ARGE_Takip\bekleyen\` klasöründe tutulur. Diske de yazılması, program kapansa bile verinin kaybolmamasını sağlar. Bağlantı geri gelince aynı çakışma kontrolüyle kaydedilir.
- Bakım modu açıksa programlar salt okunur çalışır.

### Güvenlik notu

Ağ klasörüne herkes yazabildiği için "şablonu sadece yönetici değiştirir" kuralını dosya sistemi değil program uygular. Klasöre Windows Gezgini ile girip dosyayı elle değiştiren birini program engelleyemez. **Önerim:** IT'den `sistem\` klasörünü kullanıcılara salt okunur, yalnızca size yazılabilir yapmasını isteyin.

Program, IT'nin bu izni vermeyeceği varsayılarak tasarlanır: kuralı yalnızca program uygular. Bu risk kabul edildi.

## Kullanıcı programı (ARGE Proje Takip)

Ana pencerenin solunda bir menü bulunur: Genel Bakış, Projeler, Görevler, Takvim, Dokümanlar, Tedarik, Arşiv ve Bildirimler; en altta Ayarlar ve ağ durumu (30.12.2026: Raporlar menüden kalktı, "Menü, ağ durumu ve proje numarası"). Görevler, Takvim, Dokümanlar ve Tedarik bütün projeleri kapsar. Menü açılıp kapanabilir. Bir proje açıldığında proje kartı sekmeler halinde gösterilir. Her iki programda "Design by Barbaros ÇELİK" ibaresi yer alır.

### Arayüz

Görsel tasarım Barbaros'un verdiği örneğe göre yapılır. Örneğin öğeleri:

![Barbaros'un arayüz örneği](gorseller/arayuz_referans.png)

- Koyu lacivert sol menü
- Üstte arama kutusu ve filtre
- Durum özet kartları: Toplam, Devam eden, Tamamlanan, Beklemede
- Görünüm sekmeleri ve rapor düğmeleri
- Renkli durum etiketleri ve ilerleme çubuklarıyla proje tablosu
- Seçilen projenin özetinin, tıklanan satırın hemen altında açılması (28.12.2026)

Örnekteki proje adları, kişiler ve tarihler temsilidir.

**Önerim:** Bu örnek yalnızca bir başlangıç noktasıdır; daha iyi tasarımlara açığız. Kod yazılmadan önce baş tasarımcı ana ekranlar için birkaç tasarım seçeneği hazırlar. Barbaros bunlardan birini seçer, Arayüz ajanı da seçilen tasarımı uygular.

**Tasarım kuralları (Barbaros):**

- Sarı ve kırmızı hiçbir yerde yan yana gelmez.
- Sarı kullanılan yerlerde, mümkün olduğunca yanında lacivert bulunur. Bu kural programın sarı-lacivert ağırlıklı olacağı anlamına gelmez.
- "Design by Barbaros ÇELİK" yazısı iki programda da güzel ve uygun bir yerde görünür.

Bu kuralların sonucu olarak bir satırda yan yana duran durum etiketi ile öncelik işareti de bu kurala uyar. Örneğin sarı "Beklemede" etiketinin yanında kırmızı "Yüksek öncelik" oku kullanılmaz.

**Seçilen tasarım:** A4 · Grafit ve camgöbeği. Grafit renkli kenar menü, camgöbeği vurgu ve IBM Plex Sans yazı tipi kullanılır. Tasarım seçenekleri [ARGE Proje Takip — Arayüz seçenekleri](https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB) sayfasındadır.

**Logo:** Barbaros'un logosunun vektör olarak yeniden çizilmiş hali onaylandı. Logoda kapsül, DNA sarmalı, "ARGE" ve "Proje Takip Programı" yazıları ile mavi kavis yer alır; arka planı şeffaftır. Logonun iki dosyası (arge\_logo.svg ve arge\_logo\_1200.png) repoda `ortak/arayuz` klasörüne konacak. İmza alanında "Design by Barbaros ÇELİK" tek satırda yazılır; bu yazı büyük harfe çevrilmez.

Açık sorular:

- Sağ üstte kullanıcı adı yer alıyor. Programda giriş yok ve kimlik kaydedilmiyor. Bu ad, kişisel ayarlardan girilen ve yalnızca o bilgisayarda görünen bir etiket olabilir.
- Örnekteki menüde Görevler, Raporlar, Kaynaklar, Patent / Fikri Mülkiyet, DMF / CEP, Analiz ve Stabilite ekranları var. Bunlar bütün projeleri kapsayan ayrı ekranlar olarak mı yapılacak?

### Genel Bakış ekranı (28.12.2026 16:30, Barbaros onaylı; çizim "Genel Bakış (seçilen, 28.12.2026)"; Faz 6)

Amaç: Program açılınca "bugün neye bakmalıyım?" sorusunu yanıtlamak. Kenar menünün ilk ekranıdır.

1. **Üst alan:** Ekranın adı, altında günün tarihi, sağda "PDF al". Sorumlu süzgeci **yoktur** (Barbaros).
2. **Durum kartları:** Toplam, Başlamadı, Devam ediyor, Beklemede, Tamamlandı, Yarım kaldı / İptal. Karta tıklayınca Projeler ekranı o durumla süzülmüş açılır.
3. **Bölümler:**

   | Bölüm | İçerik | Ekranda en çok | Alt bağlantı |
   | --- | --- | --- | --- |
   | Geciken görevler | Görev (altında proje), Sorumlu, Planlanan bitiş (kırmızı), Gecikme. En uzun gecikme üstte | 5 | "Tümünü göster (11)": Görevler ekranı, gecikenler |
   | Yaklaşan görevler | Planlanan bitişi bugün ile 14 gün sonrası arasında olan, tamamlanmamış, uygulanabilir görevler: Görev, Sorumlu, Bitiş (altında "bugün", "yarın", "3 gün") | 5 | "Görevler ekranını aç" |
   | Öncelikli projeler | Önceliği 1 ve 2 olanlar: Öncelik, Proje (altında tür), Durum, Genel ilerleme, Milestone, Sıradaki görev (altında planlanan bitişi), Hedef bitiş | 8 | "Bütün projeleri göster (28)" |
   | Bekleyen siparişler | Malzeme (altında proje), Sipariş tarihi, Tahmini geliş (günü geçtiyse kırmızı). Tahmini gelişi erken olan üstte, tarihsiz sonda | 5 | "Tedarik ekranını aç" |
   | Son açıklamalar | Proje, kutunun adı, tarih, açıklamanın ilk iki satırı. En yeni üstte | 5 | Yok |

4. **Sayılmayanlar:** Çöpteki ve arşivlenmiş projeler hiçbir bölümde yoktur. Durumu Tamamlandı ya da İptal edildi olan proje geciken, yaklaşan, öncelikli ve sipariş bölümlerine girmez. Gecikme hesabı Durum Raporu 4. maddedeki gibidir.
5. **Tıklama:** Görev, projenin Görevler sekmesinde o görevi; sipariş, Tedarik sekmesinde o satırı; açıklama, Proje durumu ve açıklamalar bölümünü; proje, kartını açar. Bu ekranda düzenleme yapılmaz.
6. **Boş bölüm** gizlenmez: "Geciken görev yok.", "14 gün içinde biten görev yok.", "Önceliği 1 ya da 2 olan proje yok.", "Bekleyen sipariş yok.", "Henüz açıklama yok."
7. **Okuma:** "Genel bakış ekranının okuma yöntemi" geçerlidir; ekran yalnızca özet dosyalarını okur. Bu bölümlerin bilgileri özette yoksa özete eklenir (özetin şema sürümü artar), proje dosyaları tek tek açılmaz.
8. **Dar pencerede** yan yana bölümler alt alta gelir. Sarı etiket ile kırmızı tarih yan yana hücrede durmaz.

**PDF çıktısı** (Barbaros istedi ve örneği onayladı, 28.12.2026 16:34)
9. "PDF al" kayıt yerini sorar (Rapor al penceresindeki "Kayıt yeri", son klasör hatırlanır); kapsam ve içerik sorulmaz. Dosya adı `Genel Bakış - YYYY-AA-GG.pdf`. Hazırlanırken ve sonucunda raporlardaki davranış geçerlidir.
10. A4 dikey; üst bant ve alt bilgi Durum Raporu ile aynıdır. Bölümler ekrandaki sıradadır, ama listeler **kısaltılmaz**: bütün geciken ve yaklaşan görevler, öncelikli projeler ve bekleyen siparişler yazılır; son açıklamalar en çok 10. Sorumlu ve proje ayrı sütundur. Bölüm başlığı ve ilk iki satır aynı sayfada kalır, sonraki sayfada tablo başlığı yinelenir.
11. Durum Raporu'nun yerine geçmez: Durum Raporu bütün projelerin tablosunu ve proje sayfalarını, bu çıktı yapılacak işleri verir.

### Projeler: Kartlar ve Zaman Çizelgesi (28.12.2026 16:42, Barbaros onaylı; çizimler "Projeler · Kartlar", "Projeler · Zaman Çizelgesi"; Faz 6)

**Adlar:** Ekranda "Kanban" ve "Gantt" yazmaz; **Kartlar** ve **Zaman Çizelgesi** yazar. Projeler'de Takvim sekmesi yoktur, takvim yalnızca sol menüdedir. Görevler sekmesindeki düğme "Zaman çizelgesinde göster" olur. Sekmeler: Tablo, Kartlar, Zaman Çizelgesi; son açılan sekme bu bilgisayarda hatırlanır. Süzgeç satırı ve arama üç görünümde ortaktır. Durum kartları yalnızca Tablo'da görünür.

**Kartlar**
1. **Sütunlar** sağ üstten seçilir: Durum (ilk hal) ya da Öncelik. Durum'da Başlamadı, Devam ediyor, Beklemede, Tamamlandı geniş; Yarım kaldı ve İptal edildi dar durur, tıklayınca açılır. Öncelik'te 1–5 ve Belirlenmedi; boş sütun dar durur. Durumu girilmemiş proje varsa en solda "Durum girilmemiş" sütunu çıkar.
2. **Kart:** Ürün adı, öncelik rozeti, Genel ve Milestone çubukları, sıradaki görev ile planlanan bitişi, varsa kırmızı "2 geciken görev". Tamamlandı ve İptal edildi projede sıradaki görev ve gecikme yazmaz. Sütunda sıra önceliğe, sonra ada göredir; elle sıralanmaz.
3. **Sürükleme:** Kart başka sütuna bırakılınca durum ya da öncelik değişir (tek proje, onay sorulmaz); Ctrl+Z geri alır. Dar sütunun üzerinde beklenince sütun açılır. Klavyeyle: kartın "⋯" menüsünden "Durumu değiştir" ya da "Önceliği değiştir". Çöpteki ve salt okunur projenin kartı sürüklenmez.
4. **Tıklama:** Karta bir kez tıklayınca proje kartı açılır. Sarı yalnızca sütun başlığındaki noktadadır; kartların içinde sarı yoktur.

**Zaman Çizelgesi**
5. **Satırlar:** Proje → 9 görev grubu → görev; ok ile açılıp kapanır. Sağda projede genel ilerleme, grupta tamamlanan / uygulanabilir, görevde sorumlu yazar. Uygulanamaz görev gösterilmez; görevi kalmayan grup gösterilmez.
6. **Çubuklar:** Planlanan #BFE7EE, gerçekleşen #0E7490 (süren görevde bugüne kadar). Proje ve grup çubuğu, altındaki görevlerin en erken başlangıcından en geç bitişine kadardır. Hedef bitiş grafit baklava, bugün grafit dikey çizgi. Geciken görevin yanında kırmızı "20 gün gecikti". Tarihi olmayan satırda "Tarih girilmemiş". Yalnızca bitişi olan görev, bitiş gününde bir günlük kısa çubuktur; başlangıç uydurulmaz (30.12.2026 13:56).
7. **Aralık:** 6, 12 (ilk hal) ya da 24 ay; geri, Bugün, ileri. Açılışta bugün, aralığın ilk dörtte biri dolayındadır. 24 ayda ay adı yerine üç ayda bir yazılır.
8. **Çubuk sürüklenmez, bu ekranda tarih değiştirilmez:** bir görevin kayması öncül bağıyla ötekileri de kaydırır. Çubuğa tıklayınca küçük pencere açılır (Durum, Sorumlu, Planlanan, Gerçekleşen, "Görevi aç"); "Görevi aç" kartın Görevler sekmesinde o görevi gösterir.
9. **Okuma:** Kapalı satırlar yalnızca özetten çizilir; projenin ilk ve son planlanan / gerçekleşen tarihleri özette yoksa eklenir. Görevler, proje açılınca okunur.
10. **Karttan gelince** ("Zaman çizelgesinde göster") yalnızca o proje açık ve bütün grupları görünür gelir; üstte "Bütün projeleri göster" bulunur.

### Genel Tedarik ve Takvim ekranları (28.12.2026 16:47, Barbaros onaylı; çizimler "Tedarik · bütün projeler", "Takvim"; Faz 6)

**Tedarik**
1. **Görünümler:** Bekleyen (ilk hal), Gelen, Tümü; yanlarında sayı. Bekleyen: durumu Temin edildi ya da İptal olmayan ve geliş tarihi boş satırlar. Gelen: geliş tarihi dolu ya da durumu Temin edildi. İptal yalnızca Tümü'ndedir. Durumu Tamamlandı ya da İptal edildi olan projenin siparişleri yalnızca Gelen ve Tümü'nde görünür; çöpteki ve arşivlenmiş projeler hiç görünmez.
2. **Süzgeç:** Proje, Kategori, Durum ve arama (malzeme, proje, lot). Sağda "9 sipariş · 1 tanesinin günü geçti".
3. **Sütunlar:** Malzeme / madde (altında kategori), Proje, Durum, Sipariş miktarı, Sipariş tarihi, Tahmini geliş, Geliş tarihi, Gelen miktar, Lot, SKT, Açıklama. Bekleyen'de sıra Tahmini geliş'e göredir, tarihsizler sonda; günü geçen Tahmini geliş kırmızıdır. Başlığa basınca sıralama değişir.
4. **Düzenleme** projenin Tedarik sekmesindeki kurallarla aynıdır (Proje sütunu dışında bütün hücreler; durumun kendiliğinden değişmesi, Ctrl+Z, çakışma). Geliş tarihi yazılıp Gelen'e geçmesi gereken satır, görünüm değişene ya da ekrandan çıkılana kadar yerinde kalır.
5. **Etkin madde siparişleri** burada salt okunurdur; **kilit işareti konmaz, satır ötekilerle aynı görünür** (Barbaros). Hücresine tıklanınca küçük pencere: "Bu sipariş projenin Etkin Madde sekmesinde düzenlenir." ve "Etkin Madde sekmesini aç".
6. **"Sipariş ekle"** önce projeyi sorar (aranabilir liste), sonra o projenin sipariş penceresi açılır. Kategori "Etkin madde" seçilirse Etkin Madde sekmesine götürür.
7. Projenin adına tıklayınca proje kartının Tedarik sekmesi açılır. Boşken "Bekleyen sipariş yok."

**Takvim**
8. **Ay görünümü,** pazartesiden başlar; Cumartesi ve Pazar dar. Geri, Bugün, ileri. Bugün grafit dairede. Öteki ayın günleri soluk ve boştur.
9. **Üç tür tarih,** üstteki onay kutularıyla açılıp kapanır (bu bilgisayarda hatırlanır): Görev bitişi (planlanan), Sipariş gelişi (tahmini), Hedef bitiş (proje). Türler renk ve biçimle ayrılır (kare, halka, baklava). Yanında Proje süzgeci.
10. **Satır:** Ad, altında proje. Tamamlanan görev, gelen sipariş ve tamamlanan projenin hedefi gri ve işaretlidir; tamamlanan iş planlanan gününde durur. Geciken satırda kırmızı "20 gün gecikti". Uygulanamaz görev ve iptal edilen sipariş görünmez. Durumu İptal edildi olan proje görünmez.
11. Bir günde en çok 4 satır; fazlası "+3 daha", basınca o günün tamamı küçük pencerede açılır. Geciken üstte, bitmiş altta.
12. Satıra tıklayınca projede o görev, sipariş ya da Bilgiler sekmesi açılır. Takvimde sürükleme ve düzenleme yoktur.

**Okuma (iki ekran):** Bütün projelerin görev ve tedarik kayıtları gerekir. Önce bilgisayardaki yerel kopyadan gösterilir, değişen projeler arkada sırayla yenilenir; ekran beklemez. Yalnızca ekran açıkken çalışır.

### Genel Görevler ve Dokümanlar ekranları (28.12.2026 16:52, Barbaros onaylı; çizimler "Görevler · bütün projeler", "Dokümanlar · bütün projeler"; Faz 6)

**Görevler**
1. **Görünümler:** Bitmemiş (ilk hal), Geciken, Yaklaşan (14 gün), Tamamlanan; yanlarında sayı. Uygulanamaz görevler yalnızca Durum süzgecinde "Uygulanamaz" seçilince, Bitmemiş'te gri görünür. Durumu Tamamlandı ya da İptal edildi olan projenin bitmemiş görevleri gösterilmez; çöpteki ve arşivlenmiş projeler hiç görünmez. Geciken ve Yaklaşan tanımı Genel Bakış'taki gibidir.
2. **Süzgeç:** Proje, Sorumlu, Durum, Görev grubu ve arama (görev, proje, sorumlu).
3. **Sütunlar:** Görev (altında grup), Proje, Sorumlu, Durum, Planlanan başlangıç, Planlanan bitiş (gecikmişse kırmızı, altında gri "41 gün gecikti"), Gerçekleşen başlangıç, Gerçekleşen bitiş. İlk sıra Planlanan bitiş'e göre, tarihsizler sonda; başlığa basınca değişir. Tamamlanan'da en son biten üstte.
4. **Düzenleme:** Sorumlu, Durum ve tarihler projenin Görevler sekmesindeki kurallarla değişir (süre ve öncül hesabı, Ctrl+Z, çakışma aynı). Değişiklik başka görevleri kaydırırsa onlar da listede yenilenir. Görünüme artık uymayan satır, görünüm değişene ya da ekrandan çıkılana kadar yerinde kalır.
5. Görev ekleme, silme, taşıma ve ad değiştirme burada yoktur; projenin Görevler sekmesindedir. Görev adına tıklayınca projede o görev, proje adına tıklayınca kartın Görevler sekmesi açılır.

**Dokümanlar**
6. **Sütunlar:** Doküman (tür rozeti, ad, varsa "Dosya bulunamadı"), Proje, Görev, Saklama, Eklenme tarihi, Açıklama, "⋯". En yeni üstte. Süzgeç: Proje, Dosya türü ve arama (ad, proje, açıklama).
7. Ada tıklama, "⋯" menüsü, Görev ve Açıklama düzenleme projenin Dokümanlar sekmesiyle aynıdır. "Doküman ekle" önce projeyi sorar (aranabilir liste), sonra aynı pencere açılır.
8. "Dosya bulunamadı" kontrolü yalnızca ekranda görünen satırlar için arkada, sırayla yapılır.
9. Okuma, "Genel Tedarik ve Takvim ekranları"ndaki gibidir.

### Projeler tablosunda düzenleme (22.12.2026, MIM-60)

1. **Sütunlar:** Proje (altında Tür; "Projeler listesinde tür ve filtre"), Durum, Öncelik, Genel ilerleme, Milestone ilerleme, Formülasyon, Analitik, Hedef bitiş. A4 çizimindeki tek "Sorumlular" sütununun yerine iki ayrı sütun gelir. Proje, Genel ilerleme ve Milestone ilerleme salt okunurdur; diğerleri tabloda düzenlenir. Formülasyon ve Analitik hücreleri kişi listesinden öneren, Tür hücresi dört seçeneği gösteren, serbest yazılabilen açılır listedir.
2. **Toplu değiştirme:** En az iki proje seçilince tablonun üstünde "N proje seçili" yazısı, Durum ve Öncelik alanlarıyla bir satır açılır. Değer seçilince onay penceresi çıkar. Seçim tek projeye inince Durum ve Öncelik alanları gizlenir, yalnızca "Çöp kutusuna taşı" kalır (24.12.2026, MIM-96); seçim boşalınca satır kapanır.
3. **Yapıştırma:** Birden fazla projenin durumunu ya da önceliğini değiştirecek yapıştırma aynı onayı ister; onaylanmazsa hiçbir hücre yazılmaz. Yalnızca başka sütunlar yapıştırılıyorsa onay istenmez. Uygun olmayan değerler yazılmaz ve tablonun üstündeki uyarı şeridinde listelenir (proje, sütun, değer).
4. **Onaydaki sayı:** Onay penceresinde yalnızca değeri gerçekten değişecek projeler sayılır.
5. **Geri alma:** Toplu değişiklik ve yapıştırma tek işlemdir; bir Ctrl+Z hepsini geri alır. Birden fazla projenin durumu ya da önceliği geri dönecekse onay istenir. Alanı bu arada başkası değiştirmişse çakışma penceresi açılır; başkasının değeri sessizce ezilmez.
6. **Dar pencere (23.12.2026, MIM-62):** Genel ilerleme ve Milestone ilerleme çubukları en az 40 px genişlikte çizilebiliyorsa görünür. İkisinden biri sığmıyorsa bütün satırlarda iki çubuk birlikte gizlenir, yalnızca yüzde ve sayı kalır; açılan yer Proje, Formülasyon ve Analitik sütunlarına verilir. Kenar menünün davranışı değişmez.

### Projeler listesinde tür ve filtre (28.12.2026 13:25, Barbaros onaylı; MIM-133; çizim "Filtre · seçenek B")

**Tür**
1. Proje adının altında farmasötik form yerine **tür** yazar; ayrı "Tür" sütunu kalkar. Farmasötik form kartta ve özetteki "Doz / form" satırında kalır.
2. Tür yazısına tıklayınca liste açılır: Jenerik, Lansman, Yeni Ürün, İyileştirme, Pasif, projelerde kullanılan öteki türler ve altta "Başka tür yazın" kutusu. Kalem simgesi yoktur; fare üstündeyken yazının zemini hafifçe değişir. Klavyeyle de ulaşılır.
3. Tür boşsa soluk "Tür seçin" yazar. Listede seçili türe yeniden basmak türü boşaltır.
4. Tür yazısına tıklamak özeti açmaz ve kapatmaz. Çöpteki ve salt okunur projede tıklanmaz.
5. Tür artık sütun olmadığı için kopyala–yapıştır alanına girmez.

**Filtre**
6. "Filtrele" düğmesi ve açılan filtre satırı kalkar. Tablonun hemen üstünde her zaman tek satır durur: **Tür, Durum, Öncelik, Formülasyon, Analitik** açılır düğmeleri, "Temizle", sağda "14 proje" ve "Çöp kutusu (2)". Dar pencerede satır alta kayar.
7. **Menüler:** Onay kutulu, birden çok seçilebilir; her seçimde liste hemen süzülür, menü dışına tıklanınca ya da Esc ile kapanır. Bir menüdeki seçimlerden biri yeter, menüler arasında hepsi aranır; arama kutusuyla birlikte çalışır.
   - Satırlarda sayı yazar; sayı, öteki menülerdeki seçimlere göredir. Sayısı 0 olan soluk durur. Bilgisi boş projeler için "Türü yok", "Belirlenmemiş" gibi satır vardır. 10'dan çok seçenekte menünün üstünde arama kutusu çıkar.
   - Seçim yapılan düğme camgöbeği çerçevelidir: "Tür: Jenerik"; birden çoksa "Tür: 2 seçili". "Temizle" yalnızca bir seçim varken görünür ve hepsini kaldırır.
   - Seçimler bu bilgisayarda saklanır (kişisel tercih kuralı). Uyan proje yoksa "Bu seçime uyan proje yok." ve "Temizle".
8. **Çöp kutusu düğmesi** her zaman görünür; boşken sayısız "Çöp kutusu". Basınca liste çöptekileri gösterir, düğme dolu görünür ve tablonun üstünde "Çöp kutusu · 2 proje" ile "Projelere dön" yazar. Seçilen proje için "Geri yükle" seçim satırında ve "⋯" menüsündedir.

### Proje özetinin satırın altında açılması (28.12.2026, Barbaros onaylı; MIM-131; çizim "Projeler · özet satırın altında")

1. **Açma:** Satırın düzenlenmeyen bir yerine (Proje, Genel ilerleme, Milestone ilerleme) bir kez tıklayınca özet o satırın hemen altında açılır. Ürün adına çift tıklayınca proje kartı açılır. Düzenlenen hücreye (Durum, Tarih gibi) ve seçim kutusuna tıklamak özeti açmaz, kapatmaz.
2. **İçerik** eskisiyle aynıdır (Genel bilgiler, Milestone fazları, Sıradaki adımlar). Sağ üstte dolgulu "Proje kartını aç" düğmesi ve kapatma oku; solda ince camgöbeği çizgi.
3. **Kapatma:** Aynı satıra yeniden tıklamak, ok ya da Esc. Başka satıra tıklayınca önceki kapanır, yenisi açılır; aynı anda tek özet açıktır. Tıklanan satır farenin altından kaymaz. Özetin altı ekrana sığmıyorsa liste yalnızca "Proje kartını aç" ve özet görünecek kadar kayar.
4. **Sıralama** değişince özet kendi projesiyle birlikte gider. **Filtre ya da arama** projeyi gizlerse ve proje çöpe taşınırsa özet kapanır. Başkasının değişikliği gelince içerik yenilenir, özet kapanmaz. Karttan listeye dönünce aynı özet açıktır.
5. Özet satırı kopyalama, yapıştırma, seçim ve sayılara girmez.

### Projeyi çöp kutusuna taşıma (24.12.2026 16:04, MIM-96)

1. **Nereden:** Projeler listesinde bir ya da daha çok proje seçilince çıkan satırda "Çöp kutusuna taşı" düğmesi; tek proje için satırın ve kartın işlem menüsünde de vardır. Tek proje seçiliyken satırda yalnızca bu düğme görünür. Her kullanıcı yapabilir.
2. **Onay penceresi:** "3 proje çöp kutusuna taşınsın mı?", altında proje adları (en çok 10, sonra "ve 5 proje daha") ve "Projeler silinmez, çöp kutusundan geri yüklenebilir." Düğmeler: "Vazgeç" (seçili gelir) ve "Çöp kutusuna taşı" (grafit). Kırmızı kullanılmaz.
3. **Ağda ne olur:** Klasör taşınmaz, hiçbir dosya silinmez. Projeye normal kayıt kurallarıyla ayrı bir bölüm kaydı yazılır: çöpte ya da değil ve tarih, saat (kişi yazılmaz, MIM-97). Aynı bilgi özet kaydına da yazılır, böylece liste proje klasörünü açmadan ayıklanır. İkisi uyuşmazsa proje klasöründeki kayıt geçerlidir.
4. **Toplu taşıma:** Projeler sırayla yazılır. Yazılamayan proje listede kalır ve uyarı şeridinde adıyla yazılır; ötekiler etkilenmez.
5. **Geri getirme:** İşlemden sonra "3 proje çöp kutusuna taşındı · Geri al" görünür; Ctrl+Z de çalışır. Projeler listesindeki "Çöp kutusu" filtresi bu projeleri salt okunur gösterir (tarih ve saatiyle); "Geri yükle" tek ya da toplu çalışır, onay istemez.
6. **Çöpteki proje** listelerde, sayılarda, genel ekranlarda, raporlarda, ana proje seçiminde ve Excel aktarımının "Programda var" denetiminde yer almaz. Dozu olan ana proje çöpe taşınamaz ("Ana ve alt proje" 8).
7. **Başka bilgisayarda açıksa:** Sonraki yenilemede kart salt okunur olur ve üstünde "Bu proje çöp kutusuna taşındı (24.12.2026 16:10)", "Geri yükle" ve "Projelere dön" görünür. O ana kadar girilen, henüz ağa yazılmamış değişiklikler yine yazılır; proje çöpte kalır.
8. **Aynı anda taşıma ve geri yükleme:** Soru sorulmaz, geri yükleme geçerli olur. Birlikte iki kez taşıma tek işlem sayılır.
9. **Geçmiş:** İki işlem de projenin Geçmiş sekmesine yazılır.
10. Kalıcı silme yoktur; proje çöp kutusunda durur (28.12.2026).
11. **Ekran ayrıntıları (25.12.2026 09:48, KP-149):**
    - **Görünüm:** "Çöp kutusu" düğmesiyle açılır ("Projeler listesinde tür ve filtre" 8). Yalnızca çöpteki projeler görünür, filtreler ve arama onlarda çalışır; üstteki sayı kartları değişmez. Sonda "Çöpe taşındı" sütunu gelir ("24.12.2026 16:10"), en yeni üsttedir. Boşsa "Çöp kutusunda proje yok."
    - **"⋯" menüsü:** Projeler satırının sonunda ve kartta ürün adının sağında; içinde yalnızca "Çöp kutusuna taşı", çöpteki projede yalnızca "Geri yükle". Karttan taşınınca Projeler listesine dönülür.
    - **"Geri al" şeridi** kapatılana, "Geri al"a basılana ya da yeni taşıma yapılana kadar durur. Ctrl+Z listede yapılan son işlemi geri alır.
    - **Çöpteki projenin kartı** nereden açılırsa açılsın 7. maddedeki şeridi gösterir, bütün sekmeleri salt okunurdur.
    - **Excel aktarımı:** Seçilen proje bu arada çöpe taşındıysa "Aktarılamadı", nedeni "Proje çöp kutusunda."; ötekiler sürer. Aktarımı yazılmakta olan proje taşınmaz, şeritte "proje Excel'den aktarılıyor" nedeniyle yazar.

### Proje durumları, öncelik ve menü (21.12.2026, MIM-29)

**Proje durumları (kesin liste):** Başlamadı, Devam ediyor, Beklemede, Yarım kaldı, Tamamlandı, İptal edildi. Durum elle değiştirilir; ilerleme yüzdesinden bağımsızdır.

| Durum | Etiket görünümü |
| --- | --- |
| Başlamadı | Beyaz zemin, gri çerçeve, koyu gri yazı |
| Devam ediyor | Açık mavi zemin, mavi yazı |
| Beklemede | Sarı zemin, lacivert yazı (G3) |
| Yarım kaldı | Açık arduvaz zemin (#E2E8F0), grafit yazı, gri iç çerçeve |
| Tamamlandı | Açık yeşil zemin, yeşil yazı |
| İptal edildi | Açık gri zemin, gri yazı; satırdaki proje adı da gri |

Durum etiketlerinde kırmızı kullanılmaz. Kırmızı yalnızca geciken tarih yazısında kullanılır ve sarı etiketle aynı hücrede durmaz.

**Durum özet kartları (Ana Sayfa):** Toplam proje, Başlamadı, Devam ediyor, Beklemede, Tamamlandı, Yarım kaldı / İptal (iki durum tek kartta toplanır). Arşivlenmiş projeler sayılmaz.

**Öncelik:** Sayısal öncelik grupları: 1, 2, 3, 4, 5 (1 en yüksek) ya da "Belirlenmedi". Birden fazla proje aynı önceliğe sahip olabilir. Öncelik renk taşımaz: numaralı grafit çerçeveli rozet olarak gösterilir; yalnızca öncelik 1 dolu grafit zemin ve beyaz yazıyla gösterilir. İptal edilmiş projede rozet gri olur. Böylece öncelik işareti hiçbir durum etiketiyle sarı-kırmızı kuralını bozmaz.

**Kenar menü:** Bütün ekranlarda grafit (#1F2933). Tasarım sayfasındaki Milestone ekranında görülen lacivert menü hatadır. Kenar menünün kapalı (dar) hali tasarımda yoktur ve yapılmaz; dar pencerede menü A4 tasarımındaki gibi içeriğin üstüne geçer.

### Ekranlar

| Ekran | Gösterdiği |
| --- | --- |
| Genel Bakış | Durumlara göre proje sayıları, öncelik grupları, genel ve Milestone ilerleme yüzdeleri, sorumlular, son açıklamalar, görev ve tedarik durumu |
| Projeler | Tablo (Excel gibi hücre içi düzenleme), Kartlar (duruma ya da önceliğe göre) ve Zaman Çizelgesi görünümleri |
| Proje kartı | Sekmeler: Bilgiler, Etkin Madde, Görevler, Milestone, Tedarik, Dokümanlar, Geçmiş |
| Tedarik | Bütün projelerin malzeme ve sipariş satırları tek listede |
| Arşiv | Arşivlenmiş projeler; rapor alınabilir, proje yeniden aktif edilebilir |
| Bildirimler | Öncelik değişiklikleri, duyurular, yeni sürüm, ağ sorunları |

### Proje kartı

- **Bilgiler:** Şablondan gelen bölümler (ayrıntı ve 21.12.2026 kararları: "Proje kartı sekmeleri" bölümü). Kullanıcı başlık, alan, tablo, satır ve sütun ekleyebilir, silebilir, sıralayabilir. Alan türleri: kısa/uzun metin, sayı, sayı+birim, tarih, açılır liste, çoklu seçim, onay kutusu, tablo, dosya/bağlantı. Yalnızca proje adı zorunludur.
- **Etkin Madde:** Ağaç yapısı: etkin madde → menşei → lot. Ayrıntı: "Proje kartı sekmeleri" bölümü.
- **Görevler:** 32 varsayılan görev, 9 grup altında. Her görevin sorumlusu, planlanan başlangıç/süre/bitiş, gerçekleşen başlangıç/bitiş, durumu, açıklaması ve dokümanı vardır.
- **Milestone:** 16 adım, MILESTONE.xlsx'teki gibi 5 faz şeridinde gösterilir.

### Proje kartı sekmeleri (21.12.2026, Barbaros onaylı)

Görünüm: tasarım sayfasındaki "Proje kartı · Bilgiler / Etkin Madde / Tedarik (A4)" ekranları (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Örnek verideki üretici, belge ve formül bilgileri temsilîdir.

**Bilgiler sekmesi**
- Solda bölüm listesi, sağda bölüm kartları vardır. Listeden bir bölüm seçilince sayfa kayar ve o bölüm ekranın **ortasına** gelir (en alttaki bölümler sayfa sonu yüzünden tam ortaya gelmeyebilir). Seçili bölüm listede vurgulanır.
- Bir değere tıklanınca yerinde düzenlenir. Yalnızca ürün adı zorunludur.
- Her bölümün başlığında "+" (alan ya da satır ekle) ve "⋯" (Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil) düğmeleri vardır. Sıra sürükleyerek de değiştirilebilir; "Yukarı/Aşağı taşı" klavyeyle kullanım içindir (21.12.2026, MIM-33). Kullanıcının eklediği alanlarda "Bu projeye özel" etiketi görünür. "+ Bölüm ekle" ile yeni bölüm açılır.
- Bu sekmedeki bölümler: Genel Proje Bilgileri; Proje Sorumluları; Referans Ürün Bilgileri; Patent Bilgileri; DMF / CEP Bilgileri; GRLS ve Alternatif Kaynaklar; Formülasyon ve Üretim; Proje Durumu ve Açıklamalar. Etkin madde ve API menşei/lot bilgileri Etkin Madde sekmesinde, malzeme siparişleri Tedarik sekmesinde, dosyalar Dokümanlar sekmesindedir.
- **Proje türü (Barbaros, 22.12.2026; değişti 28.12.2026):** Genel Proje Bilgileri bölümünde bir alan. Serbest yazılabilen açılır liste: Jenerik, Lansman, Yeni Ürün, İyileştirme, Pasif ya da kullanıcının yazdığı başka bir tür. Yalnızca Projeler listesinden değiştirilir. Listedeki yeri ve filtresi "Projeler listesinde tür ve filtre" bölümündedir.
- **Proje Sorumluları:** Formülasyon sorumlusu, Analitik sorumlusu, Analist. "Proje sorumlusu" alanı yoktur.
- **Referans Ürün:** Bu bölüm yalnızca görünür; ürün ve sipariş bilgileri Tedarik sekmesinde girilir. Ayrıntı: "Başka sekmede girilen bilgiler" (24.12.2026, MIM-90). Tedarik'te kategori "Referans ürün" seçilince bu bölümdeki ürünlerden biri seçilir (bağ); listede yoksa aynı yerden "+ Yeni referans ürün" ile bu bölüme eklenir (22.12.2026, MIM-37).
- **GRLS ve Alternatif Kaynaklar:** Henüz çalışılmayan alternatif API üreticileri. Sütunlar: API üreticisi, Menşei, İlgili ürün, Kaynak (ör. GRLS, üretici teklifi, literatür), Durum / açıklama.
- **DMF / CEP:** Bu bölüm yalnızca görünür; bilgi Etkin Madde sekmesinde girilir (24.12.2026, MIM-90). Üretici başına bir satır. Sütunlar: Üretici, DMF (Var/Yok, belge/versiyon no), CEP (Var/Yok, belge no), Geliş tarihi, Değerlendirme.
- **Proje Durumu ve Açıklamalar (28.12.2026 12:57, MIM-131; çizim "Açıklama kutuları ve API etiketi"):** Dört ayrı serbest metin kutusu: **Formülasyon**, **Analitik**, **Etkin madde siparişi**, **Patent**. Her kutunun kendi son güncelleme tarihi ve "Önceki açıklamalar" geçmişi vardır. Boş kutu yer kaplamaz: altta "+ Patent" gibi küçük düğme olur, basınca kutu açılır; boş bırakılırsa yeniden düğmeye döner. Dördü de programın kullandığı alandır (silinmez, adı değişmez).
  - **Raporlar:** Proje Raporu'nda dolu kutuların güncel yazısı ve tarihi yer alır. Durum Raporu'nda "Son açıklamalar" aynı sırayla yalnızca dolu kutuları yazar; sığmayanın sonuna "…" konur.

**Etkin Madde sekmesi**
- Her etkin madde için bir kart: API adı, API formu (tuz/hidrat/polimorf), BCS sınıfı, hedef PSD (D10/D50/D90, µm).
- Altında her üretici (menşei) için bir kart. Kart başlığında üretici, ülke, toplam gelen miktar ve iki etiket görünür: "DMF: Var/Yok · versiyon · değerlendirme" ve "CEP: Var/Yok · belge no". Etiketler Bilgiler › DMF / CEP tablosundaki satırı gösterir ve yalnızca karttan düzenlenir, ayrıntı: "Başka sekmede girilen bilgiler" (24.12.2026, MIM-90). Menşei kartı o satıra bir bağla bağlanır; bağlı satır yoksa etiket "DMF/CEP: girilmedi" olarak görünür (22.12.2026, MIM-37). Kart başlığındaki "Toplam gelen" birimler dönüştürülmeden birim birim toplanır (ör. "15 kg + 500 g").
- **Etkin madde siparişleri ve lotları yalnızca bu sekmede girilir.** Sipariş verilince satır açılır; malzeme gelince aynı satıra lot, geliş tarihi, SKT ve PSD yazılır. Sütunlar: Lot, Durum, Sipariş / gelen miktar, Sipariş tarihi, Tahmini geliş, Geliş tarihi, SKT, D10, D50, D90, Kalite değerlendirmesi.

**Tedarik sekmesi**
- Etkin madde dışındaki bütün siparişler: yardımcı madde, referans ürün, referans standart (working standart dahil), kolon, reaktif, impürite, diğer. Yeni kategori eklenebilir. Kullanıcı istediği kadar satır açar.
- Sütunlar: Kategori, Malzeme / madde (Barbaros, 24.12.2026), Sipariş miktarı, Gelen miktar, Sipariş tarihi, Tahmini geliş, Geliş tarihi, Lot, SKT, Durum, Açıklama.
- Ekranda üç tarihin anlamı yazılıdır: **Sipariş tarihi** (siparişin verildiği gün), **Tahmini geliş** (tedarikçinin bildirdiği beklenen gün), **Geliş tarihi** (malzemenin geldiği gün).

**Sipariş durumu (Etkin Madde ve Tedarik için aynı kural)**
- Durum listeden seçilir: Sipariş edilecek, Sipariş edildi, Temin edildi, İptal. Kullanıcı listede olmayan bir durumu serbest yazabilir. Hücre, serbest yazılabilen bir açılır listedir (21.12.2026, MIM-31). Tedarik A4 ekranında satırın altında açılan düğmeli panel yalnızca seçenekleri göstermek için çizilmiştir; programda bu panel yapılmaz.
- Sipariş tarihi girilince durum kendiliğinden "Sipariş edildi", geliş tarihi girilince "Temin edildi" olur. Kullanıcı durumu elle değiştirebilir; elle seçilen ya da yazılan durum kendiliğinden ezilmez.

**Genel Tedarik ekranı:** Bütün projelerin siparişlerini tek listede gösterir. Etkin madde siparişleri bu listede salt okunur görünür ve Etkin Madde sekmesinde düzenlenir. Görünümü: "Genel Tedarik ve Takvim ekranları".

### Proje kartında ekleme, silme ve menüler (23.12.2026, MIM-64)

Pencereler "Yeni Proje" penceresinin görünüşündedir. Satır, alan, bölüm ve kart silmeden önce onay sorulur.

1. **Alan ekleme:** Bölümün "+" düğmesi pencere açar: Alan adı (zorunlu), Alan türü (Kısa metin, Uzun metin, Sayı, Sayı + birim, Tarih, Açılır liste, Çoklu seçim, Onay kutusu); liste türlerinde Seçenekler, Sayı + birim'de Birimler (her satıra bir tane, en az bir). Alan bölümün sonuna eklenir ve "Bu projeye özel" etiketi alır.
2. **Bölüm ekleme:** Pencere yalnızca bölüm adını sorar. Bölüm en sona boş gelir.
3. **Alan menüsü:** Her alan adının sağında "⋯" menüsü vardır (Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil). Ekran kalabalık olmasın diye yalnızca fare alanın üstündeyken ya da alan klavyeyle seçiliyken görünür.
4. **Programın kullandığı alanlar:** Ürün adı, Proje kodu, Durum, Öncelik, Proje türü, Doz, Farmasötik form, başlangıç ve hedef bitiş tarihi, Ana proje, üç sorumlu, Referans Ürün ve DMF / CEP tabloları, dört açıklama kutusu silinemez ve yeniden adlandırılamaz ("Sil" ve "Yeniden adlandır" soluk); yerleri değiştirilebilir. Bunları taşıyan bölümler silinemez, ama yeniden adlandırılabilir. Diğer şablon alanları ve bölümleri yeniden adlandırılabilir ve silinebilir.
5. **Dolu alan ya da bölüm silme:** Onay metni, kaç dolu alan ya da satırın silineceğini yazar. Silinen bilgi geçmişte durur.
6. **Kullanıcının kendi tablosu ve sütunu, dosya/bağlantı alan türü:** Faz 3'ün son paketidir (F3-P8). Kurallar: "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı".
7. **Önceki açıklamalar:** Basınca kutunun altında tarih ve metin listesi salt okunur açılır, yeniden basınca kapanır.
8. **Satır ekleme:** Pencere açılmaz; sona boş satır gelir ve ilk hücresi düzenlemeye açılır. Satır, ilk değer girilince kaydedilir; hiçbir değer girilmeden çıkılırsa boş satır kalmaz.
9. **Satır menüsü:** Satırın sağında "⋯" menüsü vardır: Çoğalt, Yukarı taşı, Aşağı taşı, Sil. Ayrı çoğaltma düğmesi yoktur.
10. **Etkin madde ve menşei ekleme:** "+ Etkin madde ekle" yalnızca API adını sorar (zorunlu). "+ Menşei ekle" Üretici ve Ülke sorar. Üretici DMF / CEP tablosundan seçilirse bağ kurulur ve kartta tablodaki ad görünür; serbest yazılırsa bağ kurulmaz. Bağ, karttaki DMF/CEP etiketine basılarak sonradan kurulabilir ya da değiştirilebilir. Üretici adı ve ülke kartta yerinde düzenlenir; bağ varsa ad DMF / CEP tablosunda da değişir (24.12.2026, MIM-83).
11. **Etkin madde ve menşei kartının menüsü:** Yukarı taşı, Aşağı taşı, Sil. Lotu olan kart silinirken onay metni lot sayısını yazar.
12. **Kategori ekleme:** Pencere yalnızca kategori adını sorar; kategori yalnızca o projede geçerlidir.
13. **Görev durumları (kesin liste):** Başlamadı, Devam ediyor, Beklemede, Tamamlandı, Uygulanamaz (Barbaros'un özellik listesindeki beş durum). İlk dördünün etiketi proje durumlarındaki karşılığıyla aynıdır; Uygulanamaz açık gri zemin, gri yazı, çerçevesizdir. Beklemede görev ilerleme hesabında tamamlanmamış uygulanabilir görev sayılır. Milestone adımına "Beklemede" durumu eklenmez: Beklemedeki görev, gerçekleşen başlangıcı doluysa Devam ediyor, boşsa Başlamadı gibi hesaba girer.
14. **Görev ekleme (MIM-65):** "+ Görev ekle" pencere açar: Görev adı (zorunlu) ve Grup (9 gruptan biri). Görev, grubun sonuna eklenir. Bu yüzden 8. maddedeki boş satır yöntemi görevlerde kullanılmaz.
15. **Görev adı:** Satır ayrıntısında düzenlenir; yalnızca o projeyi etkiler. Görev numarası ve Milestone bağlantısı değişmez.
16. **Görev dokümanı:** "Dokümanlar ve Geçmiş sekmeleri" bölümündedir (F2-42; F2-39'a girmez).
17. **Seçenekleri düzenleme (23.12.2026, MIM-76, Barbaros onaylı):** Kullanıcının eklediği Açılır liste ve Çoklu seçim alanlarının "⋯" menüsünde "Seçenekleri düzenle", Sayı + birim alanlarında "Birimleri düzenle" bulunur; şablon alanlarında bulunmaz. Alan ekleme penceresindeki kutu (her satıra bir tane, en az bir) dolu açılır. Değişiklik yalnızca o projeyi etkiler. Kullanılan bir seçenek ya da birim listeden çıkarılırsa ya da yazılışı değiştirilirse alandaki değer silinmez ve değişmez, olduğu gibi görünür.

### Etkin madde kartı: API etiketi ve iki uzun alan (28.12.2026 12:57, MIM-131)

1. Etkin madde adının yanındaki dolgulu etikette "EM" yerine **"API"** yazar.
2. Karta iki uzun metin alanı eklenir: **Açıklama** (hedef PSD'nin kaynağı ve gerekçesi, seçilen hammadde kaynağı, güvenlik bilgisi) ve **Farmakope ve analitik metot**. Boşken yalnızca "+ Açıklama" ve "+ Farmakope ve analitik metot" düğmeleri görünür. İkisi de Proje Raporu'nda etkin madde bölümünün sonuna yazılır, Durum Raporu'na girmez.
3. Gerekçe: Farmakope ve metot bilgisi kalıcıdır; durum kutusuna yazılsaydı ilk yeni durum yazısında "Önceki açıklamalar"a inip gözden kaybolurdu.

### "Excel'den aktarılan notlar"ın yerlerine taşınması (28.12.2026 12:57, RAP-30)

| Tür | Yeri |
| --- | --- |
| Etkin madde siparişinin durumu | "Etkin madde siparişi" kutusu |
| Patentin durumu | "Patent" kutusu |
| Hedef PSD'nin kaynağı ve gerekçesi; seçilen hammadde kaynağı; MSDS özeti | Etkin madde kartı › Açıklama. Sınır değeri varsa ve D10 / D50 / D90 alanı boşsa oraya da yazılır |
| Farmakope ve analitik metot notu | Etkin madde kartı › Farmakope ve analitik metot |
| Analitik ilerleme, dissolüsyon sonucu, yazışma | "Analitik" kutusu |
| Üretici satırının açıklaması, belge sürümü, teklif numunesi gelmedi | DMF / CEP, o üreticinin Değerlendirme'si |
| Tuz ya da baz adı | API formu, var olan yazının yanına |
| GRLS'de bulunamadı | GRLS tablosunda satır, "Durum / açıklama" |
| Programda aynısı kayıtlı olan (gelen numune, BCS, lot ve tarihleri, "Gecikti") | Taşınmaz, silinir |

1. **Tarih:** Kutuya taşınan yazı "Excel'den: " ile başlar, tarihi taşındığı gündür.
2. **Barbaros hedefi bu arada doldurduysa** onunki korunur; metin alanında ve kutuda taşınan yazı altına eklenir. Tek değerli alanda taşınmaz, Barbaros'a sorulur.
3. **Notu değiştirdiyse** güncel hali taşınır; **sildiği satır** geri getirilmez.
4. Bütün satırları taşınan ya da silinen projede not alanı kalkar. Kalkan alanın son hali Geçmiş'te durur.
5. **Nasıl:** Hazır klasör yeniden kopyalanmaz. Barbaros ortak klasörün güncel kopyasını verir, Raporlama ajanı yalnızca **yeni revizyon dosyaları** üretir (her biri güncel kaydı dayanak gösterir, özet ve geçmişiyle), Barbaros bunları ortak klasöre ekler. Hiçbir dosyanın üzerine yazılmaz; arada değişiklik yapılmışsa olağan birleştirme ve çakışma kuralı işler. Yeni alanları tanıyan sürüm (0.3.0) kurulmadan yapılmaz. Gerçek veri repoya konmaz.
6. **"Excel'den aktar" ekranı** da bundan sonra aynı yerlere yazar; yerini belirleyemediği satır notlarda kalır.
7. **"GENEL NOTLAR / AÇIKLAMALAR" kutusu (28.12.2026 15:57, RAP-36):** Program satır satır bakar; yalnızca açık işaret varsa taşır, kuşkuda satır notlarda kalır.
   - "farmakope", "monograf", "analitik metot" ya da ayrı sözcük olarak büyük harfle EP, USP, BP, JP, Ph. Eur. → Farmakope ve analitik metot. Kısaltmadan sonra patent numarası geliyorsa ("EP 1234567", "USP 6,123,456") sayılmaz.
   - "MSDS", "SDS" ya da "güvenlik bilgi formu" → Etkin madde kartı › Açıklama. "Hammadde" sözcüğü tek başına yeterli değildir (yardımcı madde ya da sipariş notu olabilir).
   - İkisi birden geçen ve hiçbiri geçmeyen satır notlarda kalır.
   - Türkçe büyük / küçük harf farkı gözetilmez (kısaltmalar dışında). Satır değiştirilmeden, bölünmeden taşınır; önizlemede gideceği yer yazar.
8. **Birden çok etkin madde:** Not, içinde yalnızca bir etkin maddenin adı geçiyorsa ona yazılır. Hiçbirinin ya da birden çoğunun adı geçiyorsa notlarda kalır; ilk etkin maddeye yazılmaz. Projede tek etkin madde varsa ada bakılmaz.
9. **"Excel'den aktar" için ayrıntılar (29.12.2026 17:29, RAP-38):**
   - **Hedef PSD:** Yalnızca metin Açıklama'ya yazılır, sayı ayıklanmaz. "Sınır değeri de yazılır" yalnızca elle yapılan taşımada geçerlidir.
   - **Yinelenen bilgi yalnızca kesin aynıysa alınmaz:** "Gecikti" (görevin planlanan bitişi varsa); yalnızca BCS sınıfını söyleyen ve alandakiyle aynı olan satır; bütün lot numaraları, miktarları ve tarihleri o üreticinin kaydında bulunan yazı. "Teklif numunesi geldi" atılmaz, üreticinin Değerlendirme'sine yazılır: gelen lot başka bir numune olabilir. Tam uymayan üretici satırı Değerlendirme'ye, ötekiler notlara gider.
   - Alınmayan satırlar önizlemede kapalı bir satırda gösterilir: "Programda zaten olduğu için alınmayacak (3)", açınca metinleri.
   - **"Analitik" kutusuna** aktarım kendiliğinden yazmaz; bu satırlar notlarda kalır.
   - **Var olan projede hedef doluysa** altına eklenir, soru çıkmaz, önizlemede görünür. Aynı yazı hedefte (kutuda önceki açıklamalarda da) varsa yeniden eklenmez.
   - **Excel'in tek hücresinde iki etkin madde ("A + B"):** Program tek kart açtığı için ad ayrılmaz ve ada bakılmaz; notlar o karta yazılır. 8. madde yalnızca projede birden çok etkin madde **kartı** varken uygulanır.
   - **API formu'na yalnızca tuz ya da baz adı yazılır (29.12.2026 22:09, MIM-145).** Yazıda ikinci bir etkin madde olabilecek ad varsa ("+", "/" ya da " ve " ile ayrılan ve iki yanında da en az 4 harfli sözcük bulunan yazı) API formu'na yazılmaz, notlarda kalır: "Excel'deki etkin madde adı: Etken A + Etken B". İki dosyada ad farklıysa da aynıdır.

### Milestone tablolarındaki tarihlerin bir kez taşınması (30.12.2026 13:56, MIM-157; Barbaros: 30.12.2026 11:34 ve 11:37)

Programa özellik eklenmez; Raporlama ajanı bir kez yapar (F4-51). Milestone'daki tarih programdakinden farklıysa Milestone'daki geçerlidir. Boş tarih programdakini silmez. **Bilinmeyen başlangıç ve süre uydurulmaz.** Barbaros'un projelere özel yanıtları Claude projesindeki kararlar dosyasındadır (repoya yazılmaz); bu kuralla çelişirse o dosya geçerlidir.

| Milestone'daki adım | Yazılan |
| --- | --- |
| ✔ yok, tarih var | Bağlı görevlerden **tamamlanmamış ve uygulanabilir olanların sonuncusunun** planlanan bitişi (tablodaki sıra; ör. adım 9'da görev 9). Adımın öteki görevlerine dokunulmaz |
| ✔ ve tarih var, tek uygulanabilir görev | Durum "Tamamlandı", gerçekleşen bitiş = tarih. Planlanan tarihler değişmez |
| ✔ ve tarih var, birden çok uygulanabilir görev | Hepsi "Tamamlandı", hepsine aynı tarih (Barbaros, 30.12.2026 13:55). Programda daha erken bir gerçekleşen bitişi olan görevin tarihi korunur |
| ✔ var, tarih yok | Bağlı uygulanabilir görevler "Tamamlandı"; tarih boş kalır, programda tarih varsa durur |

1. **Planlanan bitiş yazılırken başlangıç ve süre:**
   - Başlangıç boşsa boş kalır. Süre de boşsa boş kalır; doluysa değişmez.
   - Başlangıç doluysa (elle ya da öncülden) süre, programda bitişin elle değişmesindeki kuralla hesaplanır. Başlangıç öncülden geliyorsa ve süre boşsa süre yazılmaz.
   - Başlangıç Milestone'daki tarihten sonraysa yazılmaz, sorulur.
2. **Sıra:** Önce öncül olan görevler yazılır, sonra onlara bağlı olanlar; kaymadan sonra her adım yeniden karşılaştırılır.
3. **Kararlar dosyasında karşılığı yoksa Barbaros'a sorulanlar,** hepsi tek listede ve öneriyle:
   - Tarih yazısı gün içermiyor ya da okunamıyor ("Mart 2027").
   - Milestone'da ✔ yok, programda görev "Tamamlandı". Öneri: Tamamlandı kalsın.
   - Milestone'da "U.Y.", programda görev uygulanabilir (ya da tersi). Öneri: Milestone'daki.
   - Adımın öteki görevinin programdaki planlanan bitişi Milestone'daki tarihten sonra; gerçekleşen başlangıç, gerçekleşen bitişten sonra.
   - Dosyanın hangi projeye (doza) ait olduğu addan kesin anlaşılmıyor.
4. **Son denetim:** Kopyada tarihi taşınan her projenin Milestone sekmesi, Barbaros'un tablosuyla 16 adımda tek tek karşılaştırılır. Kalan farklar nedeniyle birlikte Barbaros'a listelenir.
5. Yazma "Excel'den aktarılan notlar"ın taşınması 5'teki gibidir: yalnızca yeni revizyon dosyaları, özet ve Geçmiş ile.

### Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı (24.12.2026 16:48, Barbaros onaylı)

Görünüm: tasarım sayfasındaki "Bilgiler · kendi tablonuz ve sütununuz", "Tablo ekle penceresi", "Sütun ekle penceresi" ve "Dosya / bağlantı alanı" ekranları (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Çizimde iki menü yalnızca göstermek için birlikte açıktır. Bu özellik yalnızca Bilgiler sekmesindedir.

**Bölümdeki "+" düğmesi:** Küçük menü açar: "Alan ekle", "Tablo ekle". Satır ve sütun, tablonun altındaki "+ Satır ekle" ve "+ Sütun ekle" düğmeleriyle eklenir (tablolu bölümlerde "+" artık doğrudan satır eklemez). Referans Ürün ve DMF / CEP bölümlerinde bilgi başka sekmede girildiği için satır ve sütun düğmesi yoktur.

**Tablo**
1. **Ekleme penceresi:** Tablo adı (zorunlu) ve en az bir sütun (ad ve tür). Pencere bir boş sütun satırıyla açılır; varsayılan tür Kısa metindir. Aynı tabloda aynı sütun adı iki kez kullanılamaz.
2. Tablo, bölümün alanlarından sonra gelir ve "Bu projeye özel" etiketi taşır. Bir bölümde birden çok tablo olabilir. Boş tabloda "Henüz satır yok" yazar.
3. **Tablo menüsü ("⋯"):** Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil. Tablo başka bölüme taşınmaz.
4. Satırlar öteki Bilgiler tablolarındaki kurallara uyar (ekleme, çoğaltma, sürükleme, yapıştırma, Ctrl+Z).

**Sütun**
5. **Türler:** Kısa metin, Uzun metin, Sayı, Sayı + birim, Tarih, Açılır liste, Çoklu seçim, Onay kutusu, Dosya / bağlantı. Liste türlerinde Seçenekler, Sayı + birim'de Birimler alan ekleme penceresindeki gibi yazılır.
6. **Hangi tablolara eklenir:** Kullanıcının tabloları ile Patent, GRLS ve Birim formül. Bir tabloda hazır sütunlar dahil en çok 10 sütun olur (Proje Raporu'na sığması için); 10'da "+ Sütun ekle" soluktur, ipucu: "Bir tabloda en çok 10 sütun olabilir."
7. **Sütun menüsü ("⋯"):** Yeniden adlandır, Sola taşı, Sağa taşı, Sil; liste türlerinde ayrıca "Seçenekleri düzenle" ya da "Birimleri düzenle". Kullanıcının sütunları hazır sütunların sağında kalır. Hazır sütunların menüsü yoktur; silinmez, adı ve yeri değişmez.
8. Sütunun türü sonradan değiştirilmez; yeni sütun eklenir. Tablodaki son sütun silinemez, tablo silinir.
9. **Silme:** Onay metni dolu hücre sayısını yazar ("Bu sütunda 3 dolu hücre var."); tabloda satır sayısı yazar. Silinen bilgi Geçmiş'te durur, Ctrl+Z geri getirir.
10. Tablo, sütun ve satır kalıcı kimlikle birleşir: iki kişi aynı anda sütun eklerse ikisi de kalır; ad değişse de değerler sütunda kalır.

**Dosya / bağlantı alanı** (alan türü ve sütun türü; bir alanda tek kayıt)
11. **Pencere:** Yeni dosya (Projeye kopyala ya da Ağdaki dosyaya bağlantı; kurallar ve yasak dosya türleri "Doküman ekle" ile aynı), Projedeki bir doküman (aranabilir liste), İnternet adresi (Adres zorunlu, Görünen ad isteğe bağlı; boşsa adresin kendisi görünür).
12. **Dokümanlar sekmesiyle ilişki:** Dosya, Dokümanlar listesinde tek kayıttır; alan o kayda bağlanır. Listede adın altında küçük gri "Bilgiler › Stabilite sonuçları" yazar, Görev "Proje geneli" gelir. İnternet adresi Dokümanlar'a eklenmez.
13. **İnternet adresi:** Yalnızca `http://` ve `https://` kabul edilir. Program sayfayı açmaz, okumaz, denetlemez; adres kullanıcının varsayılan tarayıcısında açılır. Programın internete bağlanmama kuralı değişmez.
14. **Alan menüsü ("⋯"):** Aç, Değiştir, Kaldır. "Kaldır" yalnızca alanı boşaltır, doküman listede kalır. Doküman listeden kaldırılırken alana bağlıysa onay metni "Bu doküman 1 alanda kullanılıyor." der; kaldırılınca alan boşalır, Ctrl+Z ikisini birlikte geri getirir.
15. Bulunamayan dosyada "Dosya bulunamadı" etiketi Dokümanlar'daki gibidir.
    - **Pencere ayrıntıları (24.12.2026 16:55, ARY-23):**
      - "Projedeki bir doküman": altında "Doküman ara" kutusu ve kaydırılan liste (tür rozeti, ad). "Aramaya uyan doküman yok." / "Bu projede doküman yok." Seçilmeden "Ekle" soluktur.
      - "İnternet adresi": "Adres *" ve "Görünen ad" (İsteğe bağlı). Adres `http://` ya da `https://` ile başlamıyorsa "Adres http:// ya da https:// ile başlamalıdır." yazar (kutudan çıkınca), "Ekle" soluktur; program başına kendisi eklemez.
      - **Menünün yeri:** "Aç, Değiştir, Kaldır" menüsü dosya adının sağındaki ikinci küçük "⋯"dir; fare üstündeyken ya da klavyeyle gelince görünür, tablo hücresinde de aynıdır. Boş alanda ve salt okunur kartta yoktur; salt okunur kartta ada basınca dosya açılır.
      - **Değiştir:** Aynı pencere "Değiştir" düğmesiyle açılır, var olan kayıt seçili gelir. Boş alanda "Yeni dosya" seçilidir.
      - **Başlık:** Tabloda "sütun adı · satırın ilk hücresi", ilk hücre boşsa yalnızca sütun adı; alanda alanın adı.

**Öteki yerler**
16. **Proje Raporu:** Kullanıcının tablosu kendi bölümünün sonunda, adı ve sütun başlıklarıyla yazılır; eklenen sütunlar hazır tabloların sağına gelir. Onay kutusu "Evet" ya da "—", dosya alanı dosya adı, internet adresi tıklanabilir bağlantı olur. Ağ yolu yazılmaz. Uzun metin hücrede kaydırılır.
17. **Proje kopyalama:** Tablo ve sütunlar geçer; içerik, öteki Bilgiler alanlarıyla aynı kurala uyar, dosya bağları geçmez.
18. Bütün projelerde görünecek tablo ve sütunlar şablona yeni program sürümüyle eklenir (28.12.2026).
19. **Veri halleri (28.12.2026 08:15, KP-159):**
    - İki kişi aynı anda sütun ekleyip 10 sınırını aşarsa ikisi de kalır; "+ Sütun ekle" sayı 10'un altına inene kadar soluktur. Proje Raporu bütün sütunları yazar.
    - İki kişi aynı anda aynı adla tablo ya da sütun eklerse ikisi de kalır, kullanıcı yeniden adlandırır.
    - "Yeni dosya" tek işlemdir: Ctrl+Z doküman kaydını ve bağı birlikte geri alır. "Değiştir" yalnızca bağı değiştirir, önceki doküman listede kalır.
    - Alan, satır, sütun ya da tablo silinirse bağlı doküman listede kalır; adın altındaki gri yer yazısı kalkar.
    - Satır çoğaltılınca bağ da kopyalanır ("Bu doküman 2 alanda kullanılıyor.").
    - Biri dokümanı listeden kaldırırken öteki onu bir alana bağladıysa soru sorulmaz, doküman kaldırılmış olur. Alan boş görünmez: gri "Doküman listeden kaldırılmış" yazar, menüsünde "Değiştir" ve "Kaldır" vardır. "Değiştir" ile açılan pencerede hiçbir kayıt seçili gelmez, düğmesinde yine "Değiştir" yazar (DEN-191). Doküman Ctrl+Z ile gelirse bağ da görünür. Raporda "—".
20. **Ekran ayrıntıları (28.12.2026 09:30, KP-162):**
    - **Dokümanın yer yazısı:** Alanda alanın adı, tabloda tablonun adı; birden çoksa virgülle, aynı ad bir kez: "Bilgiler › Talimat, Stabilite sonuçları".
    - **Yapıştırma:** Onay kutusu "Evet" / "Hayır", Çoklu seçim virgülle ayrılmış seçenekler, Sayı + birim "5 mg", Dosya / bağlantı yalnızca `http://` ya da `https://` adresi kabul eder. Uymayan değer yazılmaz, öteki tablolardaki gibi bildirilir.
    - Kullanıcının tablosu bölümün hazır tablosunun üstüne taşınamaz.
    - Boş satır ilk değer girilince kaydedilir; kutunun işaretlenmesi ve dosyanın bağlanması da ilk değerdir.

### Dokümanlar ve Geçmiş sekmeleri (23.12.2026, Barbaros onaylı)

Görünüm: tasarım sayfasındaki "Proje kartı · Dokümanlar (A4)", "Doküman ekle penceresi", "Görev ayrıntısında dokümanlar" ve "Proje kartı · Geçmiş (A4)" ekranları (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Ekranlardaki "yokken / sonuç vermeyince" kutuları ve menü açıklamaları yalnızca halleri göstermek içindir; programda hepsi aynı anda görünmez.

**Dokümanlar sekmesi**
1. **Liste:** Sütunlar: Doküman (tür rozeti ve ad), Görev, Saklama, Eklenme tarihi, Açıklama, "⋯". En yeni eklenen üstte. Görev (açılır liste: Proje geneli ve projenin görevleri) ve Açıklama tabloda düzenlenir. Ada tıklanınca dosya, Windows'taki varsayılan programıyla açılır.
2. **Ekleme penceresi:** Dosya (zorunlu, "Dosya seç"), Saklama, Görev (varsayılan Proje geneli), Açıklama (isteğe bağlı).
   - **Projeye kopyala (varsayılan):** Kopya projenin `dokumanlar\` klasörüne konur. Aynı adda dosya varsa yeni kopyanın adına numara eklenir ("Rapor (2).docx"); var olan dosyanın üzerine yazılmaz.
   - **Ağdaki dosyaya bağlantı:** Yalnızca ortak ağdaki dosyalar için; bilgisayardaki dosyada bu seçenek kapalıdır. Harfli ağ sürücüsünden (ör. Z:) seçilen dosyanın tam ağ adresi saklanır, çünkü sürücü harfi her bilgisayarda aynı olmayabilir; tam adres bulunamazsa bağlantı kurulmaz.
   - Kopyalama başarısız olursa doküman listeye eklenmez ve uyarı şeridi çıkar. WebDAV bazı dosya türlerini kabul etmiyor (`.json` ve `.dll` görüldü); 119 MB'lık dosya kopyalandı (Barbaros, 0.1.3); açılması için 9. madde.
3. **Kopyayı değiştirme (Barbaros, 23.12.2026):** Projedeki kopya açılıp değiştirilir ve kaydedilirse projedeki dosya değişir, herkes yeni halini görür. Eski hali saklanmaz. "Üzerine yazılmaz" kuralı programın veri dosyaları içindir; dokümanı Word ya da Excel kaydeder. Ağ klasörüne Word/Excel ile doğrudan kaydetme doğrulanmadı; F2-46 denemesinde normal kullanımda görülür.
4. **Menü ("⋯"):** Aç, Bağlantıyı değiştir (yalnızca bağlantılarda), Listeden kaldır.
5. **Listeden kaldır (28.12.2026 16:55, Barbaros; önceki "kopya klasörde kalır" kuralının yerine geçer):**
   - **Bağlantı:** Yalnızca bağlantı kalkar. **Asıl dosya hiçbir zaman silinmez.** Onay: "Bağlantı listeden kaldırılsın mı? Asıl dosya silinmez."
   - **Projeye kopyalanmış doküman:** Listeden hemen çıkar; projedeki kopya ve ikinci yedek yerindeki kopyaları **30 gün sonra** silinir. Onay: ""Rapor.docx" listeden kaldırılsın mı? Projedeki kopyası 30 gün sonra silinir. Bu süre içinde geri alabilirsiniz."
   - **Geri alma:** Ctrl+Z ya da listenin altındaki "Kaldırılan dokümanlar (2)" bağlantısı: ad, kaldırılma tarihi, "12 gün sonra silinecek" ve "Geri al". Kaldırılmış doküman yoksa bağlantı görünmez. Görev ve alan bağı da geri gelir.
   - **Silme,** otomatik temizlikle birlikte ve onun koşullarıyla yapılır (o günün yedeği tamamlanmış, saat güvenilir). Şunların **hepsi** aranır: kaldırma kaydı en az 30 günlük; dosya projenin kendi `dokumanlar\` klasörünün içinde; aynı dosyayı kullanan başka doküman kaydı yok; dosya kaldırıldıktan sonra değiştirilmemiş; projenin doküman kaydı tam okunabildi ve birleştirilmemiş dalı yok; proje çöpte değil. Biri sağlanmıyorsa dosya silinmez.
   - Doküman kaydında hiç yer almayan dosyalara ve bu kuraldan önce kaldırılmış dokümanların kopyalarına dokunulmaz.
   - Dosya başka nedenle kaybolursa (klasörden elle silinmesi gibi) ikinci yedek yerindeki kopya kalır. İkinci yere o gün ulaşılamıyorsa oradaki kopya sonraki günlerde silinir.
6. **Dosya bulunamadı:** Sekme açılınca dosyalar arkada bir kez kontrol edilir; bulunamayanda sarı zemin, lacivert yazılı "Dosya bulunamadı" etiketi görünür, satır kaybolmaz. Ağa ulaşılamıyorsa bu etiket gösterilmez.
7. **Boş hal:** "Henüz doküman yok", "Doküman eklemek zorunlu değildir." ve "+ Doküman ekle".
8. **Görev dokümanı:** Görev ayrıntısının altında o görevin dokümanları ve "+ Doküman ekle" bulunur; pencere görev seçili açılır. Kayıt tektir, iki yerde gösterilir. Görev silinirse dokümanları silinmez, "Proje geneli" olur.
9. **50 MB'den büyük dosya (25.12.2026 10:20, MIM-121):** Windows, WebDAV klasöründeki 50.000.000 bayttan büyük dosyayı varsayılan ayarla açmaz (Microsoft belgesi; Barbaros'un gördüğü hatayla eşleştiği doğrulanmadı).
   - **Eklerken** engellenmez; pencerede saklama seçeneğinin altında gri yazı: "Bu dosya 50 MB'den büyük. Tıklayınca tarayıcıyla indirilir; indirilen dosyada yaptığınız değişiklik projeye yansımaz."
   - **Tıklayınca** WebDAV klasöründeki 50.000.000 bayttan büyük dosya doğrudan tarayıcıda açılır (indirilir). Adres ağ yolundan hesaplanır; hesaplanamazsa dosya normal yolla açılmaya çalışılır, açılamazsa "Dosya açılamadı. 50 MB'den büyük dosyalar bu klasörden doğrudan açılamıyor." yazar.
   - Öteki ağ klasörlerindeki bağlantılar her boyutta normal yolla açılır.

**Geçmiş sekmesi**
1. **Liste:** Değişiklikler gün başlıkları altında, en yeni üstte. Sütunlar: Saat, Yer (ör. Bilgiler › Genel), Alan, Önceki değer, Yeni değer. Salt okunur, metin seçilip kopyalanabilir. Kişi ve bilgisayar bilgisi yoktur (S5).
2. **Uzun metin:** Kısaltılır; "Tamamını göster" satırı genişletir.
3. **Ekleme ve silme:** Alan sütununda "Eklendi" ya da "Silindi" etiketi görünür. Eklemede yeni değer, silmede önceki değer satırın dolu alanlarının kısa özetidir; öteki sütun "—".
4. **Çakışma:** "Çakışma çözüldü" etiketi; önceki değer sütununda seçilmeyen değer, yeni değer sütununda seçilen değer yazar.
5. **Arama ve filtre:** Arama kutusu (alan ya da değer) ve "Sekme" filtresi (Hepsi, Bilgiler, Etkin Madde, Görevler, Tedarik, Dokümanlar). Yalnızca açılmış yıllarda arar.
6. **Yıllar:** Önce içinde bulunulan yıl okunur; daha eski yıl varsa altta "2025 yılını da göster" düğmesi bir önceki yılı ekler.
7. **Boş haller:** "Henüz değişiklik yok" ve "Aramaya uyan değişiklik yok".

### Milestone sekmesi ve DMF / CEP etiketlerinin halleri (23.12.2026, ARY-13)

**Milestone adım kartı**
- Tamamlandı: A4 çizimindeki gibi ✔, düz çerçeve, gerçekleşen tarih.
- Başlamadı: çizimdeki "bekliyor" kartı (saat işareti, kesik çerçeve, "Plan: GG.AA.YYYY"); planlanan tarih yoksa "Plan: —".
- Devam ediyor: "bekliyor" kartıyla aynı; en alt satırda durum da yazar ("Görev 17 · Devam ediyor").
- Geciken adım (Başlamadı ya da Devam ediyor, planlanan tarihi bugünden önce): yalnızca tarih yazısı kırmızı (#B42318).
- Uygulanamaz: açık gri zemin, düz çerçeve, gri ad; işaret yerinde "U.Y.", tarih satırı yok.
- Eşleştirilmemiş: "bekliyor" kartının çerçevesi; işaret yerinde "—", tarih yerinde gri "Eşleştirilmemiş". Sarı kullanılmaz.

**Faz şeridi:** Renk yalnızca tamamlanan adıma bakar. Uygulanabilir adımların hepsi tamamlandıysa grafit (✔ Tamamlandı), bir kısmı tamamlandıysa camgöbeği (%67 · 2 / 3), hiçbiri tamamlanmadıysa gri (%0 · 0 / 2). Sayıya Uygulanamaz adımlar girmez, Eşleştirilmemiş adımlar girer. Fazdaki adımların hepsi Uygulanamaz ise şerit gri, alt yazısı "U.Y.".

**Menşei kartındaki DMF ve CEP etiketleri:** "Değerlendirme" serbest yazılabilir ve üreticinin satırına aittir; bu yüzden DMF ve CEP etiketleri "Var" ise aynı rengi alır: değerlendirme "Uygun" ise yeşil, "İnceleniyor" ise mavi, başka bir metinse ya da boşsa gri. Büyük/küçük harf ve baştaki/sondaki boşluk fark etmez; "Uygun değil" yeşil olmaz. Değerlendirme metni DMF etiketinde yazar; DMF yok, CEP varsa CEP etiketinde yazar. Yok: gri. Var/Yok seçilmemişse "DMF: —" ya da "CEP: —", gri. Bağ yoksa tek etiket "DMF/CEP: girilmedi": beyaz zemin, kesik gri çerçeve.

### Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları (23.12.2026, KP-111)

1. **DMF ve CEP hücreleri:** DMF hücresinde Var/Yok, Belge no ve Versiyon; CEP hücresinde Var/Yok ve Belge no (revizyon dahil) vardır, hücrede düzenlenir. "Yok" seçilince öteki bilgiler silinmez, yalnızca gösterilmez; yeniden "Var" seçilince geri gelir. Hiç girilmemiş hücre "—" görünür, karttaki etiketi "DMF: —" ya da "CEP: —" olur.
2. **Ülke:** DMF / CEP tablosunda yalnızca üretici adı yazılır. Ülke yalnızca menşei kartındadır (A4 çizimindeki "Üretici A · Hindistan" yerine).
3. **Değer listeleri** (hepsi serbest yazılabilen açılır liste):
   - DMF / CEP › Değerlendirme: Uygun (yeşil), İnceleniyor (mavi), Uygun değil (gri).
   - Patent › İnceleme durumu: İncelendi (yeşil), Cevap bekleniyor (gri).
   - Patent › Patent türü: Hammadde, Bitmiş ürün (düz yazı).
   - GRLS › Kaynak: GRLS, Üretici teklifi, Literatür (düz yazı).
   - Etkin madde › BCS sınıfı: Sınıf I, Sınıf II, Sınıf III, Sınıf IV (düz yazı).
   - Renkli listelerde olmayan değer tabloda gri ve eğik yazılı etikettir. Menşei kartındaki etiketlerin rengi "Milestone sekmesi ve DMF / CEP etiketlerinin halleri" bölümündeki kurala uyar.
4. **Miktar birimleri:** kg, g, mg, L, mL, adet, kutu, şişe, flakon; listede olmayan birim serbest yazılabilir. Yazılan birim listedekiyle büyük/küçük harf farkı dışında aynıysa listedeki yazılışı kullanılır ("KG" → "kg"), böylece birim birim toplam bölünmez.
5. **Referans Ürün › Sipariş durumu:** Ürünün bütün siparişleri alt alta, sipariş tarihi en yeni olan üstte. Her satırda durum etiketi ve geldiyse "geliş tarihi · SKT", gelmediyse "tahmini geliş …". Sipariş yoksa "—".
6. **DMF / CEP bağı:** Yerine "Başka sekmede girilen bilgiler" 2. madde geçti.
7. **Bağlı satırın silinmesi:** Silinebilir. Onay metni bağlı kayıt sayısını yazar ("Bu üreticiye bağlı 2 menşei kartı var" / "Bu ürüne bağlı 1 sipariş var"). Kart ve sipariş silinmez, son bilinen adı korur; kartın etiketi "DMF/CEP: girilmedi" olur. Ctrl+Z satırla birlikte bağları da geri getirir.
8. **Tedarik'te referans ürün seçimi:** Kategori "Referans ürün" olunca Malzeme / madde hücresi açılır listeye döner: Referans Ürün bölümündeki ürünler ve en sonda "+ Yeni referans ürün" (yalnızca ürün adını soran pencere; ürün bölüme eklenir, satır ona bağlanır). Bağlı satırda ad bölümden okunur. Kategori sonradan "Referans ürün" yapılırsa yazılmış malzeme adı seçim yapılana kadar durur. Başka kategoriye geçilirse bağ kalkar, ad kalır.
9. **Yeni tedarik satırı:** Kategori ilk hücredir; satır eklenince kategori listesi açık gelir, seçilince Malzeme / madde hücresine geçilir. Kategori zorunlu değildir, boş bırakılıp geçilebilir (24.12.2026, MIM-83). "+ Kategori ekle" penceresine var olan bir ad yazılırsa uyarı: "Bu kategori zaten var. Satır ekleyip Kategori hücresinden seçin."
10. **Üst satırdaki sayılar:** "Bekleyen", durumu yazılmış ama Temin edildi ya da İptal olmayan bütün satırlardır; elle yazılan durumlar ("Tedarikçide stok yok" gibi) dahildir. Elle yazılmış durumda Geliş tarihi doluysa satır bekleyen sayılmaz. Durumu boş satır bekleyen sayılmaz. Aynı kural programda ve bütün raporlarda geçerlidir (24.12.2026 21:40, DEN-163).

### Görevler, sürükleme, doküman ekleme ve geri alma ayrıntıları (23.12.2026, KP-116)

1. **Tabloda düzenleme:** Durum, Sorumlu ve Gerçekleşen bitiş hücreleri çift tıklanarak tabloda da düzenlenir. Bu üç hücreye tek tıklamak yalnızca hücreyi seçer; ayrıntı satırın öteki hücrelerine tıklanınca açılır. Öteki bilgiler yalnızca ayrıntıda düzenlenir.
2. **Durum ve gerçekleşen tarihler:** Gerçekleşen bitiş girilince durum "Tamamlandı", gerçekleşen başlangıç girilince yalnızca "Başlamadı" olan görev "Devam ediyor" olur. "Uygulanamaz" tarihle değişmez. Tarih silinince durum değişmez. Durumu "Tamamlandı" yapmak tarih yazmaz.
3. **Görevi yeniden açma:** "Tamamlandı" görevin durumu Başlamadı, Devam ediyor ya da Beklemede yapılırsa gerçekleşen bitiş de aynı işlemde boşaltılır. Önceki tarih geçmişte durur; tek Ctrl+Z durumu ve tarihi birlikte geri getirir.
4. **Tarihi olmayan tamamlanmış görev:** Görev tablosunda Gerçekleşen bitiş yerinde gri "Tarih girilmedi" yazar. Milestone adımına bağlı görevlerden biri bile tarihsizse adım ✔ alır, ama tarih yerinde "Tarih girilmedi" yazar; eksik bilgiyle tarih gösterilmez.
5. **Öncül görev:** Projenin bütün görevleri "17 · Pivotal BE çalışması" biçiminde listelenir; seçilince zinciri kendine döndürecek görevler listede çıkmaz. Eşzamanlı değişiklik yine de döngü oluşturursa döngüdeki görevlerin hesaplanan tarihi "—" olur, program takılmaz. Hesaplanan tarihin yanında ayrıntıda küçük gri "hesaplandı" yazar; elle tarih girilince kalkar, tarih silinince hesap geri gelir.
6. **Öncülün silinmesi:** Onay metni "Bu görev 2 görevin öncülü" der. O görevlerin son hesaplanan planlanan başlangıcı elle girilmiş tarih gibi kalır, plan bozulmaz. Ctrl+Z öncül bağını ve hesabı geri getirir.
7. **Geciken görev ve sapma:** Tamamlanmamış uygulanabilir görevde bugünden önceki planlanan bitiş kırmızı yazılır. Sapma renksizdir: "+5 g", "0 g", "−3 g". **Sapma = gerçekleşen süre − planlanan süre** (şirketin Timeline dosyasındaki formül); bitiş tarihleri farkı değildir. Ekranda ve Proje Raporu'nda aynıdır (24.12.2026 21:48, RAP-17).
8. **Uygulanamaz görev:** Girilmiş sorumlu ve tarihler silinmez; tabloda "—" görünür, ayrıntıda durur, durum değişince geri gelir.
9. **Görev çoğaltma:** Kopyaya ad, sorumlu, süre ve açıklama geçer. Durum "Başlamadı" olur; tarihler, öncül, dokümanlar ve Milestone bağlantısı geçmez.
10. **Grup:** Görev sonradan başka gruba taşınmaz; sıralama kendi grubunun içindedir.
11. **Sürükleme yeri:** Bölümler soldaki bölüm listesinden sürüklenir. Alanın tutamacı, fare alanın üstündeyken adın solunda görünür; alan yalnızca kendi bölümünde taşınır.
12. **Kopyalama sürerken:** Pencere açık kalır, "Ekle" düğmesinde "Kopyalanıyor…" yazar ve basılamaz. "Vazgeç" kopyalamayı durdurur; yarım kalan dosya silinmeye çalışılır, silinemese de listeye girmez. Dosya boyutu sınırı yoktur.
13. **Çalıştırılabilir dosyalar:** `.exe`, `.bat`, `.cmd`, `.com`, `.scr`, `.ps1`, `.vbs`, `.vbe`, `.js`, `.jse`, `.wsf`, `.hta`, `.msi`, `.reg`, `.lnk`, `.url` ve `.jar` ne kopya ne bağlantı olarak eklenir ("Bu dosya türü eklenemez."). Aynı denetim dosya açılırken de yapılır.
14. **Geri alma başka sekmedeyse:** Program o sekmeye geçer ve değişen yeri görünür hale getirir. Doküman ekleme geri alınırsa yalnızca kayıt listeden çıkar, kopya klasörde kalır.

### İlk kurulum ve yarım kalan proje (24.12.2026, KP-124)

1. **Milestone tanımı:** Ortak klasörde tanım kaydı yoksa program içindeki varsayılan tanımı (16 adım, 5 faz) kullanır ve ağa bir şey yazmaz; şablon ve kişi listesiyle aynı yöntem. Tanım yeni program sürümüyle değişir (28.12.2026). "Kayıt yok" yalnızca klasör listesi başarıyla alındığında kabul edilir; kayıt var ama okunamıyorsa ya da liste alınamıyorsa "Milestone tanımı okunamadı." uyarısı kalır, varsayılan kullanılmaz.
2. **Yarım kalan proje:** Zorunlu bölümlerinden biri bile yazılamamış proje listede görünmez, numarası yeniden kullanılmaz. Kullanıcı uyarıyı görür ve yeniden dener. Yarım klasör silinmez.
3. **Tamamlanmış ama özeti eksik proje:** Zorunlu bölümlerin hepsi yazılmış, yalnızca özet yazılamamışsa proje oluşturulmuş sayılır; hata uyarısı verilmez, özet arkada yeniden yazılır ve proje listede görünür. Hiçbir tam proje gizli kalmaz.
4. **Hata verdiği halde yazılmış olabilir:** Ağ hata bildirdiğinde dosya yine de yazılmış olabilir (doğrulanmadı). Uyarı gösterilmeden önce eksik bölümler bir kez okunarak kontrol edilir; hepsi varsa 3. madde geçerlidir. Böylece kullanıcı yeniden deneyip aynı projeyi iki kez açmaz.

### Başka sekmede girilen bilgiler (24.12.2026, Barbaros; MIM-83, MIM-90)

İlke: Bilginin giriş yeri tektir. Bilgiler sekmesindeki Referans Ürün ve DMF / CEP bölümleri yalnızca görünür. Bu bölüm, bu iki konuda önceki bütün "Bilgiler'de girilir / düzenlenir" cümlelerinin ve A4 çizimindeki "+" düğmelerinin yerine geçer.

1. **Bilgiler'deki iki bölüm:** "+" düğmesi, satır menüsü ve hücre düzenleme yoktur. Tablonun altında "Bu bilgiler Tedarik sekmesinde girilir." ya da "Bu bilgiler Etkin Madde sekmesinde girilir." yazar; sekmenin adı o sekmeyi açan bağlantıdır. Bölümün kendisi "⋯" menüsünden yeniden adlandırılabilir ve taşınabilir. Referans Ürün sütun başlığı "Sipariş durumu" olarak kalır.
2. **DMF / CEP bilgisi (giriş: Etkin Madde › menşei kartı)**
   - DMF ya da CEP etiketine basınca "DMF / CEP bilgisi" penceresi açılır. Alanlar sırayla: Üretici; DMF: Var/Yok, Belge no, Versiyon; CEP: Var/Yok, Belge no; Geliş tarihi; Değerlendirme. Düğmeler: Vazgeç, Kaydet.
   - **Üretici** listesinde kayıtlı üreticiler (ad ve varsa DMF belge no), "Yeni kayıt" ve "Bağ yok" bulunur; seçilen üreticinin bilgileri alanlara gelir. Kart bağlı değilse aynı adlı tek üretici seçili ve dolu gelir; aynı adlı birden çok kayıt varsa kullanıcı seçer; hiç yoksa "Yeni kayıt" gelir. Ad karşılaştırmasında büyük/küçük harf ve baştaki/sondaki boşluk fark etmez.
   - "Bağ yok" kaydedilirse yalnızca bağ kalkar, kayıt silinmez. Aynı kayda birden çok kart bağlıysa "Bu bilgi 2 menşei kartında ortaktır." yazar.
   - Kaydet yalnızca değişen alanları yazar ve tek işlem sayılır; bir Ctrl+Z açılan kaydı ve bağı birlikte geri alır.
   - Henüz lotu olmayan üreticinin DMF / CEP bilgisi için de önce menşei kartı açılır. Lotu ve siparişi olmayan kartlar sekme açılınca kapalı (tek satır) gelir; böylece çok sayıda üretici ekranı uzatmaz.
3. **Referans ürün (giriş: Tedarik)**
   - Kategorisi "Referans ürün" olan satırda Malzeme / madde hücresi ürün listesidir. "+ Yeni referans ürün" penceresi Ürün adı (zorunlu), Doz / form ve Açıklama sorar.
   - Bağlı satırda ürün adının yanında küçük bir kalem düğmesi vardır; aynı pencereyi dolu açar. Ürün birden çok siparişe bağlıysa "Bu bilgi 2 siparişte ortaktır." yazar.
   - Siparişi henüz verilmemiş ürün de Tedarik'te satır olarak eklenir. Yeni ürün eklenince satırın durumu boşsa "Sipariş edilecek" olur; kullanıcı değiştirebilir.
4. **Bağsız kayıtlar:** Siparişi olmayan referans ürün ve menşei kartı olmayan üretici (0.1.2'de eklenenler, ya da siparişi / kartı sonradan silinenler) Bilgiler'de görünmeye devam eder. Yalnızca bu satırlarda "Sil" düğmesi vardır, onay sorulur. Düzenlemek için Tedarik'teki ürün listesinden ya da menşei kartının Üretici listesinden seçilip bağlanır. Sipariş ya da kart silinince ürün ve DMF / CEP kaydı silinmez.
5. **Ürün adı** iki yerden düzenlenir (Bilgiler › Genel Proje Bilgileri ve kartın üst bandı). Kartın üstündeki adın yanında her zaman görünen küçük bir kalem düğmesi vardır. Ada ya da kaleme basınca ad yerinde düzenlenir; Enter kaydeder, Esc vazgeçer. Boş ad kabul edilmez. Projeler tablosunda Proje sütunu salt okunur kalır.
6. **Projeler listesinden girilen altı bilgi (Barbaros, 24.12.2026 15:46; MIM-92):** Durum, Öncelik, Tür, Formülasyon, Analitik ve Hedef bitiş yalnızca Projeler listesinden değişir. Kartın üst bandında ve Bilgiler sekmesinde salt okunur görünür; Bilgiler'de bu alana tıklanınca "Projeler listesinden değiştirilir." yazar. Analist ve öteki alanlar kartta düzenlenir. Bu altı bilgiyi kartta düzenlenir gösteren önceki cümlelerin ve çizimlerin yerine geçer.
7. **Anında görünme (Barbaros, 24.12.2026 15:46; MIM-92):** Bir bilgi değişince programın bütün ekranlarında hemen değişir; ağa kayıt arkada sürer ve kapanışta beklenir.

### Kişi listesi (21.12.2026, Barbaros onaylı)

- Ortak klasörde bir kişi listesi tutulur: kişinin adı, farklı yazılışları ve rolü (Formülasyon sorumlusu, Analitik sorumlusu, Analist). Sorumlu adı önerme ve Excel aktarımı bu listeyi kullanır. Programda düzenleme ekranı yoktur; listede olmayan ad alana serbestçe yazılır (Barbaros, 28.12.2026 09:20).
- Başlangıç listesi repoda tutulmaz; ortak klasördeki `kisi_listesi` kaydındadır (24.12.2026, MIM-86). Kayıt yoksa ad önerisi çıkmaz, bütün alanlara serbest ad yazılabilir. Listede olmayan isimler analist sayılır.

### Hesaplar

- Planlanan bitiş = başlangıç + süre − 1 gün. Gerçekleşen süre ve sapma da otomatik hesaplanır (Timeline'daki formüllerle aynı mantık).
- **Planlanan başlangıç, süre ve bitiş birbirine bağlıdır (24.12.2026 21:57, DEN-164):**
  - Süre değişince bitiş yeniden hesaplanır.
  - Bitiş elle değişince süre yeniden hesaplanır (bitiş − başlangıç + 1). Süre boşsa da böyle dolar.
  - Başlangıç değişince (elle ya da öncül kaydığı için) süre aynı kalır, bitiş kayar.
  - Bitiş silinince süre de boşalır; süre silinince bitiş de boşalır. Başlangıç boşsa hiçbiri hesaplanmaz, yazılanlar olduğu gibi durur.
  - Başlangıçtan önceki bitiş kabul edilmez: "Planlanan bitiş, başlangıçtan önce olamaz."
  - **Süre boş, yalnızca bitiş yazılıysa (25.12.2026 07:14, KP-143):** Başlangıç elle girilince bitiş kaymaz, süre iki tarihten hesaplanıp aynı işlemde yazılır. Girilen başlangıç bitişten sonraysa aynı yazıyla kabul edilmez. Başlangıç öncül görevden geliyorsa süre yalnızca gösterilir, kaydedilmez; öncül kayınca bitiş yerinde kalır, başlangıç bitişi geçerse tarihler olduğu gibi görünür, süre ve sapma "—" olur.
  - Bağlı değişiklik tek işlemdir: tek Ctrl+Z ikisini birlikte geri alır.
  - Eski kayıtta süre ile tarihler tutmuyorsa tarihler esas alınır; süre ve sapma tarihlerden hesaplanarak gösterilir, kayıt kendiliğinden değiştirilmez.
- **Önerim:** Her görevin isteğe bağlı bir "öncül görevi" olur ve planlanan başlangıç, öncülün bitişinden bir gün sonraya kendiliğinden ayarlanır. Timeline bugün görevleri bu şekilde zincirliyor. Elle girilen tarih bu hesabın önüne geçer.
- Varsayılan görev süreleri boş gelir; isteyen kullanıcı girer. Yönetici şablonda varsayılan süre tanımlayabilir.
- Proje ilerlemesi = tamamlanan görev / uygulanabilir görev. "Uygulanamaz" görevler hesaba girmez.
- Milestone ilerlemesi = tamamlanan Milestone / uygulanabilir Milestone.
- Proje durumu ile ilerleme yüzdesi birbirinden bağımsızdır.

### Ana ve alt proje: aynı ürünün dozları (28.12.2026 17:04, Barbaros onaylı; çizimler "Projeler · ana ve alt proje", "Doz ekle ve ortak bilgiler"; Faz 6, kritik)

Barbaros farklı dozları ayrı ayrı takip ediyor. Ekranda alt proje için "doz" yazar.

1. **Bilgilerin yeri:**

   | Ana projede (bütün dozlarda ortak) | Her dozda ayrı |
   | --- | --- |
   | Etkin madde, menşei, etkin madde siparişi ve lotları, PSD; DMF / CEP; Patent; GRLS ve alternatif kaynaklar; Referans ürün tablosu | Durum, Öncelik, Tür, Doz, Farmasötik form, tarihler, sorumlular; Formülasyon ve üretim; görevler; Milestone; öteki siparişler; dokümanlar; Proje durumu ve açıklamalar; kullanıcının eklediği alan ve tablolar |

2. **Ana projenin** kendi görevi, durumu, önceliği ve sorumlusu yoktur. Kartında yalnızca ortak bilgiler ve dozların listesi bulunur. Genel ilerlemesi dozların ortalamasıdır (İptal edildi ve "—" olanlar girmez).
3. **Doz kartında** ortak bölümler salt okunur görünür; üstünde "Bu bilgiler bütün dozlarda ortaktır." ve "Ana projede düzenle" (ana projenin aynı bölümünü açar). Ana projede değişen bilgi bütün dozlarda hemen görünür.
4. **Doz ekleme:** Projenin "⋯" menüsünde "Doz ekle". Pencere: Ana projenin adı; "Yeni doz" ya da "Programdaki bir proje"; doz adı ya da aranabilir proje listesi. Proje daha önce ana projeye bağlıysa ad sorulmaz, yeni doz aynı ana projeye eklenir.
   - Yeni ana projeye ilk projenin ortak bilgileri kopyalanır. Dozun kendi eski kaydı silinmez, yalnızca gösterilmez.
   - **Programdaki proje bağlanırken** ortak bilgiler karşılaştırılır: tablolarda satırlar birleştirilir (aynı üretici, aynı lot, aynı patent tek satır olur); aynı alanda iki farklı değer varsa pencerede sorulur. Sorular bitmeden hiçbir şey yazılmaz.
   - **"Programdaki bir proje" seçiliyken (29.12.2026 07:10, ARY-46):** Ad kutusunun yerine "Proje" adlı aranabilir liste gelir. Projenin kendisi, ana projeler, bir ana projeye bağlı, arşivdeki ve çöpteki projeler listede yoktur. Altında gri: "Görevleri, tarihleri ve öteki siparişleri olduğu gibi kalır. Etkin madde ve siparişleri, patent, DMF / CEP ve referans ürün bilgileri ortak olur."
   - **"Farklı bilgiler" adımı:** Aynı pencerenin ikinci adımı; farklı değer yoksa açılmaz. Altında "Bu bilgiler iki projede farklı. Ortak bilgide hangisi kalsın?". Her soru için yer adı (tabloda "Menşei · Üretici A · Ülke") ve alt alta iki seçenek. Seçenekler ana proje zaten varsa "Ana projede: …" ve "Rosuvastatin 20 mg: …"; ana proje yeni açılıyorsa iki projenin adıyla yazılır. İlki seçili gelir. Uzun metin üç satırda kesilir, "Tamamını göster" açar. Düğmeler: "Geri", "Dozu ekle".
   - Bir yanda boş, öteki yanda dolu değer sorulmaz, dolu olan alınır.
   - Seçilmeyen değer, ait olduğu projenin Geçmiş sekmesine yazılır (önceki değer: seçilmeyen, yeni değer: seçilen). Pencerede gri: "Seçmediğiniz değeri projenin Geçmiş sekmesinde görebilirsiniz."
5. **Ayırma:** Dozun "⋯" menüsünde "Ana projeden ayır": doz bağımsız proje olur, ortak bilgilerin o andaki hali kendisine kopyalanır. Onay sorulur. Son iki dozdan biri ayrılırsa ana proje kalır; hiç dozu kalmayan ana proje çöp kutusuna taşınır. Ekleme ve ayırma Ctrl+Z ile geri alınır.
6. **Liste (Tablo):** Ana proje tek satır, ok ile açılır (açık / kapalı hali bu bilgisayarda hatırlanır); altında "Ana proje · 3 doz", Durum sütununda dozların sayısı ("2 devam ediyor, 1 başlamadı"). Dozlar girintilidir. Sayılara (Toplam proje, "28 proje", Genel Bakış) yalnızca dozlar girer, ana proje girmez. Sıralamada ana proje, sıralanan sütunda en önde gelen dozunun yerinde durur. Süzgeç ve aramada uyan doz ana projesiyle birlikte açık görünür.
7. **Öteki ekranlar:** Kartlar, Genel Bakış, Görevler, Takvim ve Tedarik'te dozlar ayrı projeler gibidir. Etkin madde siparişi genel Tedarik'te bir kez, ana projenin adıyla görünür. Zaman Çizelgesi'nde ana proje dozların üstünde açılır satırdır.
8. **Çöp kutusu:** Dozu olan ana proje çöpe taşınamaz: "Önce dozlarını taşıyın ya da ayırın." ("Çöpteki ana projenin yanında (çöp kutusunda) yazar" kuralının yerine geçer.) Son dozu da çöpe taşınan ana proje onunla birlikte taşınır, doz geri yüklenince geri gelir.
9. **Raporlar:** Ana proje seçilince bütün dozları seçilmiş olur. Proje Raporu her doz için ayrı dosyadır, ortak bilgiler de yazılır. Milestone Raporu'nda dozlar aynı dosyada ayrı sayfadır. Proje Raporu geri aktarılırken ortak bir bilgi değişmişse önizlemede "Bütün dozlarda değişir" yazar ve ana projeye yazılır; Excel'den aktarma da aynıdır.
10. **Bilgiler sekmesindeki "Ana proje" alanı** elle yazılmaz; bağlı ana projenin adını gösterir ve ona götürür. Bağlı değilse "—" ve "Doz ekle" bağlantısı.

### Arşiv ekranı (28.12.2026 17:04, Barbaros onaylı; çizim "Arşiv"; Faz 6)

1. **Amaç:** Biten ama saklanan projeler. Çöp kutusu yanlış açılanlar içindir.
2. **Arşivleme:** Projeler'de satırın ve kartın "⋯" menüsünde "Arşivle", seçim satırında "Arşivle". Durumu Devam ediyor ya da Başlamadı ise onay: "Bu proje henüz bitmedi. Yine de arşivlensin mi?"; öteki durumlarda sorulmaz. Şerit: ""Rupatadin 10 mg Tablet" arşivlendi." (Geri al). Dosyalar yerinde kalır, projede yalnızca arşiv işareti ve tarihi değişir.
3. **Liste:** Proje (altında tür), Durum, Genel ilerleme, Milestone, Formülasyon, Analitik, Hedef bitiş, Arşivlenme tarihi (en yeni üstte), "⋯" (Arşivden çıkar, Rapor al). Süzgeç: Tür, Durum, Formülasyon, Analitik ve arama. Seçim satırında "Arşivden çıkar" ve "Rapor al". Bu listede düzenleme yoktur.
4. **Arşivdeki projenin kartı** açılır, bütün sekmeleri salt okunurdur; üstte "Bu proje arşivde." ve "Arşivden çıkar".
5. Projeler, Genel Bakış, Görevler, Takvim, Dokümanlar ve Tedarik ekranlarında görünmez, sayılara girmez; günlük yedeğe ve haftalık Excel kopyasına girer.
6. **Dozlar** tek tek arşivlenebilir. Ana projede "Arşivle" denirse "3 dozun hepsi arşivlensin mi?" sorulur. Bütün dozları arşivde olan ana proje de Arşiv'de görünür.
7. Boşken "Arşivde proje yok."

### Tedarik

Tedarik satırları proje dosyasında tutulur. Etkin madde (API) siparişleri Tedarik sekmesinde değil, Etkin Madde sekmesinde girilir (21.12.2026). Ayrıntı: "Proje kartı sekmeleri" bölümü.

### Ortak klasörün kimliği ve yerel bilgiler (25.12.2026 09:48, KP-150)

Sorun: Bilgisayardaki yerel kopya ve bekleyen kayıtlar yalnızca proje numarasını biliyordu; program başka bir ortak klasöre bağlanınca eski klasörün P-0001'i yenisinin P-0001'i sanılıyor, üzerine yazılabiliyordu.

1. **Kimlik:** Her ortak klasörün `sistem\` altında rastgele üretilmiş, hiç değişmeyen bir kimlik kaydı olur. Yoksa klasöre ilk bağlanan program yazar; aynı anda iki kayıt oluşursa bütün programlar adı alfabetik olarak önce gelen kaydı kullanır. Yolun yazılışı (sürücü harfi, ağ yolu) kimliği değiştirmez. Klasör bütünüyle başka yere kopyalanırsa kimliği de gelir; yerel bilgiler geçerli kalır.
2. **Yerel bilgiler kimliğe göre ayrılır:** Yerel kopya, bekleyen kayıtlar, yazılan kayıtların listesi ve geri alma bilgisi her ortak klasör için ayrı tutulur. Bir klasörün bilgisi başka klasöre hiçbir zaman yazılmaz, ekranda da gösterilmez.
3. **Kimlik okunamadan** (ağ yok) program, aynı bağlantı yoluyla en son çalıştığı klasörün yerel kopyasını açar. Bağlantı yolu değişmişse ve kimlik okunamıyorsa yerel kopya açılmaz: "Ortak klasöre ulaşılamıyor." Bekleyen kayıtlar kimlik okunup eşleşmeden gönderilmez.
4. **Eski sürümden geçiş (28.12.2026 00:13, KP-153):** Eski sürüm bağlandığı yolu saklamadığı için kayıt adlarına bakılır. Yerel kopyadaki proje kayıtlarından ya da bekleyen kayıtların dayandığı kayıtlardan en az biri aynı adla ortak klasörde varsa yerel bilgiler o klasörün sayılır. Yalnızca proje kayıtları sayılır, `sistem\` kayıtları sayılmaz (kişi listesi yeni klasöre kopyalanabilir). Ortak klasörün listesi tam okunamadan karar verilmez. Hiçbiri yoksa bilgiler ayrı saklanır, gönderilmez, 5. maddedeki şeritte görünür.
5. **Kullanıcıya bilgi:** Önceki klasöre yazılamamış kayıt varsa şerit: "Program başka bir ortak klasöre bağlandı. Önceki klasöre yazılamamış 3 değişiklik bu bilgisayarda saklanıyor." Düğmeler: "Göster" ve "Tamam". "Göster" salt okunur liste açar (Proje, Alan, Değer, Tarih) ve "Kopyala" ile metin olarak alınır; kullanıcı gerekiyorsa elle girer. Bekleyen kayıt yoksa hiçbir şey yazılmaz. Program eski klasöre yeniden bağlanırsa kayıtlar oraya gönderilir.
6. **Ayrıntılar (28.12.2026 00:13, KP-153):**
   - **Şerit:** "Tamam" program kapanana kadar gizler, sonraki açılışta yeniden görünür. "Göster" penceresinde "Bir daha gösterme" vardır; altında gri "Kayıtlar silinmez, bu bilgisayarda kalır." yazar. Basılınca bu kayıtlar için şerit bir daha çıkmaz; sonradan yeni kayıt ayrılırsa yeniden çıkar.
   - **Birden çok önceki klasör:** Tek şerit, tek liste; sayı hepsinin toplamıdır. Klasörün yolu ya da adı yazılmaz.
   - **Sayı** listedeki satır sayısıdır; değişen her alan bir satırdır. Proje adı bilinmiyorsa numarası yazılır ("P-0012").
   - **Kimlik yokken yazılamıyorsa** (bakım açık ya da yazma hatası) program salt okunur çalışır, bekleyenler bekler; yazılabilince kimlik yazılır. Neden bakım değilse sarı şeritte yazar: "Ortak klasördeki sistem klasörüne yazılamıyor. Program salt okunur; yazılabilince kendiliğinden düzelir." (KP-156)
   - **"Göster" penceresi:** Başlık "Önceki klasöre yazılamamış değişiklikler". Alan sütununda yer birlikte yazar ("Tedarik › Laktoz › Geliş tarihi"). Silinen değer "(boş)", silinen satır "(silindi)". "Kopyala"ya basılınca düğme "Kopyalandı" olur (KP-156).
   - **Kimlik okunmadan yapılan değişiklikler** yerel kopyası açılan klasörün sayılır. Kimlik başka çıkarsa yeni klasöre gönderilmez, şeritte görünür ve ekran yeni klasörün projelerine geçer.

### Ortak klasörün hatırlanması ve seçimin denetlenmesi (28.12.2026 15:27, MIM-138)

Sorun: Yeni sürüm ayrı klasöre açılınca program ortak klasörü yeniden sordu; yanlış klasör seçilince liste uyarısız boş geldi ve seçilen yere boş klasörler açıldı.

1. **Hatırlama:** Bağlanılan yol, program klasöründeki `baglanti.json`'dan başka bilgisayardaki yerel klasörde de saklanır. Sıra: program klasöründeki ayar, yoksa yerel klasördeki, o da yoksa soru. Yerelden alınan yol program klasörüne de yazılır. Hatırlanan yola ulaşılamıyorsa yeniden sorulmaz; var olan "Ortak klasöre ulaşılamıyor" davranışı geçerlidir.
2. **Denetim:** Seçilen klasöre, karar verilene kadar **hiçbir şey yazılmaz** (klasör, kimlik kaydı, ayar). Bakarken "Klasöre bakılıyor…" yazar.

   | Bulunan | Yapılan |
   | --- | --- |
   | Seçilen klasörde proje var (çöptekiler sayılır) | Sorulmadan kullanılır |
   | Seçilende yok; en çok iki üstünde ya da hemen altında var | "Projeleriniz şu klasörde bulundu:" yol ve proje sayısı. Düğmeler: "Bu klasörü kullan" (önerilen), "Başka klasör seç". Birden çoksa liste, biri seçilir |
   | Yakınında da yok, ama klasörde kimlik kaydı var | Sorulmadan kullanılır (hazırlanmış boş klasör) |
   | Hiçbiri yok | "Bu klasörde proje bulunamadı. Yeni ve boş bir ortak klasör olarak kullanılsın mı?" Düğmeler: "Başka klasör seç" (önerilen), "Boş klasör olarak kullan" |
   | Ulaşılamıyor ya da içi tam okunamadı | "Klasör okunamadı. Yolu ve ağ bağlantısını kontrol edin." Boş sayılmaz, ayar kaydedilmez |

3. Kimlik kaydının bulunması tek başına doğru klasör demek değildir: yanlış seçimden kalan boş klasörde de kimlik olabilir. Bu yüzden önce projelere, sonra kimliğe bakılır.
4. **Kayıtlı yolda hiç proje yoksa** aynı arama açılışta da yapılır; yalnızca yakında proje bulunursa sorulur. Böylece önceden yanlış kaydedilmiş yol da düzelir.
   - **Kalmak isteyen için (29.12.2026 10:18, KP-176):** Açılıştaki soruda üçüncü düğme "Bu klasörde kal". Basılınca bu yol için bu bilgisayarda bir daha sorulmaz; başka yol seçilirse denetim yeniden çalışır.
   - **Klasör seçilirken** yakında proje bulunduysa pencerenin altında bağlantı: "Seçtiğim boş klasörü kullan". Basılınca 2. maddenin son sorusu gelir ("Yeni ve boş bir ortak klasör olarak kullanılsın mı?").
   - **"Klasör okunamadı" halinde** düğmeler: "Yeniden dene" (önerilen), "Başka klasör seç". Pencere kapatılırsa hiçbir şey kaydedilmez; ilk kurulumda sonraki açılışta yeniden sorulur, Ayarlar'dan değiştirirken eski klasör kalır.
5. Yanlış seçimden kalan boş klasörler program tarafından silinmez.
6. **Klasörü değiştirme (Barbaros onayladı, 28.12.2026 15:31):** Ayarlar'da "Ortak klasör" bölümü: kullanılan yol, altında gri "Yalnızca bu bilgisayar için geçerlidir." ve "Değiştir" düğmesi. Ortak klasöre ulaşılamazken de çalışır.
   - Yeni klasör 2. maddedeki denetimden geçer. "Vazgeç" denirse ya da klasör okunamazsa eski klasör kalır.
   - Geçmeden önce onay: "Program bundan sonra bu klasörü kullanacak:" yol ve proje sayısı. Düğmeler "Değiştir" ve "Vazgeç". Gönderilmemiş değişiklik varsa altında "Eski klasöre yazılamamış 3 değişiklik bu bilgisayarda saklanır." yazar; sonrası "Ortak klasörün kimliği ve yerel bilgiler" 5. maddedeki gibidir.
   - Onaylanınca yol iki yere de yazılır, program yeni klasörün projeleriyle yeniden açılır. Aynı klasör seçilirse bir şey değişmez.
   - Klasörün içindekiler taşınmaz ve kopyalanmaz; program yalnızca gösterilen yere bağlanır.
   - **Kimlik karşılaştırılır (30.12.2026 15:45, MIM-163; Barbaros onayladı):** Seçilen klasörün kimliği bugünkünden farklıysa ya da klasör boşsa onay penceresinde: "Bu başka bir ortak klasör. Öteki bilgisayarlarda yapılan değişiklikleri görmezsiniz." Düğmeler "Vazgeç" (önerilen) ve "Yine de değiştir". Kimlik aynıysa aşağıdaki "Ortak klasörün başka yere taşınması" geçerlidir. **Parola konmaz.**

### Ortak klasörün başka yere taşınması (30.12.2026 15:45, Barbaros onaylı; MIM-163; **kritik**, tek başına paket)

Kullanıcı klasörü Dosya Gezgini'yle kopyalar, bir kişi Ayarlar › Ortak klasör › "Değiştir"den kopyayı seçer. Kimlik aynı olduğu için program bunun kopya olduğunu anlar.

1. **Aynı klasörün başka yazılışı mı?** Program önce bakar (bugünkü klasöre yazılan geçici bir dosya seçilen yerde de görünüyorsa aynı klasördür). Öyleyse sorusuz yalnızca yol değişir.
2. **Kopya denetimi,** geçmeden önce; "Kopya denetleniyor…" yazar:
   - Eski klasördeki her kayıt dosyası (`.dat`) yenide aynı ad ve boyutla aranır. **Eksik olanları program kendisi kopyalar.** Boyutu farklı kayıt varsa geçilmez: "Kopya tamamlanmamış. Klasörü yeniden kopyalayın."
   - Eksik ya da boyutu farklı **doküman** varsa adları listelenir: "2 doküman kopyalanmamış." Düğmeler "Vazgeç" (önerilen), "Yine de geç".
3. **Soru:** "Bu klasör, kullandığınız klasörün kopyası. Bütün bilgisayarlar buraya geçsin mi?" Altında: "Eski klasör silinmez, ama artık kullanılmaz. Öteki bilgisayarlar kendiliğinden geçer." Düğmeler "Vazgeç" (önerilen), "Geçsin". **"Yalnızca bu bilgisayar geçsin" seçeneği yoktur:** aynı kimlikli iki klasörün ayrı ayrı kullanılması kayıtları karıştırır.
4. **Taşındı kaydı:** "Geçsin" denince eski ve yeni klasörün `sistem\` bölümüne yeni yerin tam ağ adresini ve bir **sıra numarasını** taşıyan kayıt yazılır. Bir klasörde en büyük sıra numaralı kayıt geçerlidir; böylece klasör sonradan eski yerine de taşınabilir. Eski klasöre, eski sürümlerin yazmasını durduran bakım kaydı da yazılır (0.3.0'ın buna uyduğu denenecek).
5. **İki kişi aynı anda iki ayrı yere taşırsa:** Aynı sıra numaralı kayıtlardan adı alfabetik olarak önce gelen geçerlidir. Program kendi kaydını yazdıktan sonra listeyi yeniden okur ve **kendi kaydının geçerli olduğunu görmeden yeni klasöre hiçbir şey yazmaz.** Kaybeden bilgisayar geçerli yere geçer ve söyler: "Ortak klasör aynı anda başka bir yere taşındı. Program orayı kullanıyor."
6. **Öteki bilgisayarlar** taşındı kaydını görünce eski klasöre yazmayı hemen bırakır. Yeni yerde kimlik aynı ve kayıt oradaki sırayla uyuşuyorsa oraya geçer; şerit: "Ortak klasör taşındı. Program yeni klasörü kullanıyor." (Tamam). Bekleyen değişiklikler yeni klasöre gönderilir. Uzun süre kapalı kalan bilgisayar da açılınca aynı yolu izler; art arda taşımalarda sondaki yere kadar gider.
7. **Yeni yere ulaşamayan bilgisayar** salt okunur çalışır, değişikliklerini kaybetmez: "Ortak klasör taşındı, yeni yere ulaşılamıyor. Program salt okunur." Düğme: "Klasörü göster" (aynı kimlikli klasör seçilmelidir).
8. **Geç kalan kayıtlar:** Taşındı kaydı görülmeden önce eski klasöre yazılmış olabilir. Taşımadan sonraki **30 gün** boyunca, eski klasöre ulaşabilen bilgisayarlar günde bir kez yalnızca eskide bulunan kayıtları aynı adla yeni klasöre kopyalar; çakışma varsa var olan birleştirme kuralı işler. Bu 30 gün **otomatik temizlik çalışmaz**, çünkü silinmiş kayıt ile geç kalmış kayıt ayırt edilemez.
9. **Eski klasöre ulaşılamıyorsa** (sunucu bozuldu) kopya denetlenemez: "Eski klasöre ulaşılamıyor, eksik kayıt olup olmadığı denetlenemedi." Düğmeler "Vazgeç" (önerilen), "Yeni klasörü kullan". Kendiliğinden geçiş olmaz, her bilgisayarda bir kez seçilir. Eski klasör 30 gün içinde geri gelirse taşındı kaydı yazılır ve 8. madde işler.
10. Eski klasördeki hiçbir şey silinmez ve değiştirilmez; yalnızca `sistem\` bölümüne kayıt eklenir. Günlük yedek ve haftalık Excel kopyası yeni klasörde sürer; ikinci yedek yeri kaydı onunla gelir.
11. **Denemelerde bulunmalı:** kopyalama sürerken kayıt yazılması; ağsız bilgisayarda bekleyen değişiklik; iki kişinin iki yere taşıması; yarım kopya; geri taşıma; 0.3.0 kullanan bilgisayar; aynı klasörün sürücü harfi ve ağ adresiyle gösterilmesi.

### Menü, ağ durumu ve proje numarası (30.12.2026 15:45; Barbaros onaylı, MIM-161, MIM-162)

1. **Raporlar menüden kalkar.** Yerine Projeler ekranının başlığında, "Excel'den aktar"ın yanında "Rapor al" düğmesi: kartta ve seçim satırındaki üç satırlık menünün aynısı. Kapsam: "Raporlar › Ortak kurallar" 3. Başlıktaki onay kutusu listede görünenlerin hepsini seçer.
2. **Ayarlar:** "Kişisel Ayarlar"ın yeni adı; menünün en altında, ağ durumunun üstünde. Bölümler: Ortak klasör, Yedek (0.4.0), sonra kişiselleştirme (Faz 7). İçeriği olmayan bölüm gösterilmez.
3. **Ağ durumu,** menünün en altında:

   | Hal | Görünen |
   | --- | --- |
   | Bağlı, bekleyen yok | Yeşil nokta, "Ağa bağlı". Süre yazmaz, yazı kımıldamaz |
   | Bağlı, 30 saniyeden uzun bekleyen değişiklik var | Sarı nokta, "3 değişiklik bekliyor" |
   | Ağ yok | Kırmızı nokta, "Ağ yok"; bekleyen varsa "Ağ yok · 3 değişiklik bekliyor" |

   Tıklayınca (ya da Enter) üstünde küçük pencere: "Son yenileme: 12 sn önce" (açıkken ilerler), "Bekleyen değişiklik: Yok", "Son yedek: 30.12.2026 08:12", "Şimdi yenile" (sürerken "Yenileniyor…"). Dışına basınca ya da Esc ile kapanır. Menü daraltılmışsa yalnızca nokta görünür, ipucunda yazısı çıkar.
4. **Proje numarası** (ortak klasördeki klasör adı; "Proje kodu" alanıyla ilgisi yoktur):
   - Projeler, Arşiv ve çöp kutusu listelerinde adın altında, türün yanında: "Yeni ürün · P-0001"; tür boşsa yalnızca "P-0001".
   - Proje kartının başlığında ürün adının yanında küçük gri "P-0001"; tıklayınca kopyalanır, kısa süre "Kopyalandı" yazar. İpucu: "Ortak klasördeki klasör adı".
   - Arama "P-0001", "p0001" ve "0001" yazılınca projeyi bulur; dört haneden kısa sayı numarada aranmaz.

### Ekran salt okunur olurken yarım kalan yazı (28.12.2026 04:49, MIM-124)

Proje çöpe taşınınca, bakım ya da zorunlu güncelleme açılınca, ortak klasör değişince veya projeye Excel'den aktarım başlayınca kullanıcı bir kutuya yazıyor olabilir. Yazdığı hiçbir şey sessizce kaybolmaz.

1. **Geçerli yazı** kutudan çıkılmış gibi girilmiş sayılır ve öteki bekleyen değişikliklerle aynı kurala uyar (bakımda bakım bitince yazılır; başkası aynı alanı değiştirdiyse çakışma sorulur). Üst şeritte yazar: "Yazmakta olduğunuz "Açıklama" alanı kaydedildi." Bakımda: "… bakım bitince kaydedilecek." Yazı değişmemişse hiçbir şey olmaz.
2. **Geçersiz yazı** (yarım tarih gibi) kaydedilmez, şeritte metniyle görünür: ""Planlanan bitiş" alanına yazdığınız "12.1" kaydedilmedi." Düğmeler: "Kopyala" ve "Tamam". Kullanıcı kapatana kadar durur.
3. **Açık pencere** (Sipariş ekle, Alan ekle, Tablo ekle gibi) kendiliğinden kapanmaz ve kaydedilmez. Kaydetme düğmesi soluk olur, nedeni pencerede yazar; yazılanlar seçilip kopyalanabilir. Salt okunurluk kalkınca düğme yeniden açılır.
4. **Program kapatılırken (28.12.2026 16:31, MIM-139):**
   - **Geçerli yazı** kutudan çıkılmış gibi kaydedilir, soru çıkmaz.
   - **Geçersiz yazı** kapanışı durdurmaz. Bilgisayarda saklanır ve sonraki açılışta şeritte bir kez görünür: "Rupatadin 10 mg Tablet · "Planlanan bitiş" alanına yazdığınız "12.1" kaydedilmedi." (Kopyala, Tamam). "Tamam"a basılana kadar durur, sonra silinir. Birden çoksa alt alta.
   - **İçine bir şey yazılmış ya da seçim yapılmış açık pencere** (Sipariş ekle gibi) varsa sorulur, çünkü birçok bilgi birlikte kaybolur: ""Sipariş ekle" penceresindeki bilgiler kaydedilmedi. Program kapatılsın mı?" Düğmeler: "Geri dön" (önerilen, Enter ve Esc) ve "Kapat". Hiçbir şey yazılmamış pencere için sorulmaz. "Kapat" denirse pencerenin içeriği saklanmaz.
   - **Bilgisayar kapatılıyor ya da oturum kapanıyorsa** soru sorulmaz, kapanış geciktirilmez; geçerli yazı kaydedilir. Penceredeki yazılar geçersiz yazı gibi saklanır ve sonraki açılışta şeritte kopyalanabilir durumda görünür.
   - Aktarım sürüyorsa önce aktarım sorusu gelir; ikisi aynı anda çıkmaz.

### Excel aktarımı

- Timeline.xlsx ve durum.xlsx tek tek ya da çift olarak aktarılır. Aktarımdan önce önizleme gösterilir; çelişkiler kullanıcıya sorulur, mükerrer kayıt ve eksik bilgi bildirilir. Orijinal dosyalara dokunulmaz.
- Ekranlar, eşleştirme ve alan kuralları: aşağıdaki "Excel'den aktarma ekranları" ve "Excel alanlarının yeri". Birden çok proje birlikte aktarılabilir.
- **İlk yükleme (Barbaros, 25.12.2026 09:10):** Bütün projelerin ilk yüklemesi bu ekrandan yapılmaz; Raporlama ajanı hazır klasör verir (F4-15). Ekran sonradan proje eklemek için kalır; okuyucuya her farklı yazım tanıtılmaz, yalnızca yanlış bilgi yazan hatalar düzeltilir.
- 31 ve 32 numaralı görevler Başlamadı durumunda oluşturulur.

#### Excel'den aktarma ekranları (24.12.2026, RAP-3)

Görünüm: tasarım sayfasındaki "Excel'den aktar · 1 Dosyalar / 2 Önizleme / 3 Aktarım" (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Projeler ekranının başlığında "Yeni Proje"nin yanındaki "Excel'den aktar" düğmesiyle açılır. Tek proje de aynı üç ekrandan geçer.

1. **Dosyalar**
   - İki kutu vardır: "Timeline dosyaları" ve "Durum dosyaları" (Barbaros). Dosyalar ya da klasör kutuya sürüklenir; "Dosya seç" ve "Klasör seç" de vardır. Sürüklenirken kutunun çerçevesi camgöbeği olur.
   - Dosyanın türü yine de içindeki düzenden denetlenir. Yanlış kutuya bırakılan dosya doğru tarafa alınır ve uyarı şeridinde yazılır. İki düzene de uymayan dosya "Tanınmayan dosya" listesine girer, aktarılmaz. Aynı dosya iki kez eklenmez.
   - **Proje adı** sırayla aranır: Timeline › Ürün Adı hücresi; Timeline başlığındaki ad (yer tutucu değilse); durum dosyasının ilk hücresi; dosya adı. Dosya adından bütün dosyalarda ortak olan sözcükler ve "yeni, ürün, detay, takip, timeline, durum, proje" sözcükleri çıkarılır ("Yeni Urun Detay Takip Rupatadin" → "Rupatadin"). Ad her zaman düzeltilebilir.
   - **Eşleştirme:** Adlar aynıysa (büyük/küçük harf, Türkçe harf ve boşluk farkı sayılmaz) iki dosya eşleşir. Biri ötekinin içinde geçiyorsa ve tek adaysa eşleşir ama "Adı kontrol edin" yazar. Ötekiler ayrı satır olur; kullanıcı satırdaki listeden dosyayı seçer.
   - **Yapılacak işlem:** Yeni proje oluştur; Var olan projeye ekle; Atla. Aynı adlı proje programda varsa "Programda var" yazar ve "Atla" seçili gelir.
   - **Var olan projeye ekle:** Yalnızca boş alanlar dolar, tabloda bulunmayan satırlar eklenir. Dolu alan farklıysa önizlemede sorulur ve programdaki değer seçili gelir.
   - **Hiç değiştirilmemiş görev** (durumu "Başlamadı", gerçekleşen tarihleri ve açıklaması boş) boş sayılır: dosyadaki durum, gerçekleşen tarihler ve açıklama sorusuz yazılır, önizlemede görünür. Bunlardan biri doluysa sorulur. Görevin sorumlusu, süresi ve planlanan tarihleri programda doluysa ve dosyadakinden farklıysa her durumda sorulur (DEN-156, MIM-106).
2. **Önizleme:** Bu ekranda hiçbir şey yazılmaz. Solda projeler ve soru sayıları; sağda Sorular, Uyarılar, Aktarılacak bilgiler (bölüm bölüm açılır; Tedarik'te kategori burada seçilebilir) ve Programda yeri olmayan bilgiler. Sorularda önerilen seçenek işaretli gelir. Kullanıcının açıp bakmadığı sorular varsa "Aktar"a basınca onay sorulur: "9 soruda önerilen seçenek kullanılacak."
3. **Aktarım:** Projeler sırayla yazılır, ilerleme görünür. Bir projedeki sorun ötekileri durdurmaz; "Aktarılamadı" ve "Yeniden dene" görünür. "Durdur" yazılmakta olan projeyi bitirir, kalanları bırakır. Yeniden denemede aktarılmış projeler ikinci kez yazılmaz.
4. **Hiçbir bilgi sessizce kaybolmaz:** Programda yeri olmayan dolu hücreler, ayrıştırılamayan metinler ve sorularda seçilmeyen değerler, önce "Excel'den aktarılan notlar"ın yerlerine taşınması bölümündeki yerlere, orada yeri yoksa Genel Proje Bilgileri'ne eklenen "Excel'den aktarılan notlar" alanına (uzun metin, "Bu projeye özel") başlığıyla yazılır. Yazılacak not yoksa alan eklenmez.
5. **Ayrıntılar (24.12.2026 16:04, ARY-21):**
   - **Renkler:** Yeni renk eklenmez. Aşama çizgisi #B8C2D0, biten aşamanın dairesi #E6F6F9, sürüklenirken kutunun zemini #ECF7F9.
   - **Okuma sürerken** "5 dosya eklendi" satırının yerinde "Dosyalar okunuyor…" yazar, kutunun düğmeleri kapalıdır. Dosya eklenmemişken satır görünmez.
   - **Satırdaki dosya listesi:** En üstte "Dosya yok", altında o türün eşleşmemiş dosyaları. "Dosya yok" seçilince eşleşme ayrılır, dosya kendi satırına geçer.
   - **Bakılmış sorular:** Proje açılınca soruları bakılmış sayılır, sarı "3 soru" etiketi gri olur. ✔ ve yeşil kullanılmaz.
   - **Yazı isteyen soru (boş üretici):** "Üretici belirtilmemiş (önerilen)" ve "Üretici adını yazın". İkincisinde giriş kutusu açılır, dosyadaki öteki üreticiler önerilir; boş bırakılırsa ilk seçenek geçerlidir.
   - **Boş bölümler** görünmez. Genel proje bilgileri, Proje sorumluları ve Durum açıklaması salt okunur alanlardır; ötekiler salt okunur tablo, ilk 3 satır ve "25 satır daha göster".
   - **Durdur:** Yazılan proje bitene kadar düğme kapalıdır, "Durduruluyor…" yazar. Kalanlar "Aktarılmadı" olur; bitişte "2 proje aktarıldı, 3 proje aktarılmadı", "Projelere dön" ve "Kalanları aktar".
   - **Yeniden dene:** Aktarım sürerken basılırsa proje "Bekliyor" olur ve sıranın sonuna geçer. Bitişte birden çok aktarılamayan varsa "Aktarılamayanları yeniden dene"; durdurulan da varsa yalnızca "Kalanları aktar" (ikisini kapsar); hepsi aktarıldıysa yalnızca "Projelere dön".

6. **Ayrıntılar (24.12.2026 22:36, KP-137):**
   - **Hangi projeye eklenecek:** "Var olan projeye ekle" seçilince satırda, işlemin altında aranabilir proje listesi açılır ("Rupatadin 10 mg Tablet · P-0012"). Adı aynı tek proje varsa seçili gelir; ad farklıysa ya da aynı adla birden çok proje varsa "Proje seçin" yazar, kullanıcı seçer. Arşivdeki ve çöpteki projeler listede yoktur. Seçilmeden önizlemeye geçilmez. Bir proje iki satırda seçilemez: "Bu proje başka satırda seçili." Programda proje yoksa seçenek çıkmaz. Var olan projenin adı dosyadaki adla değişmez.
   - **Açılamayan dosya** (bozuk, parolalı, eski .xls): "Tanınmayan dosya" kutusunda "Dosya açılamadı, aktarılmaz. Parolası varsa kaldırın, eski biçimdeyse Excel'de .xlsx olarak kaydedin."
   - **Çıkış:** "Geri" ile Dosyalar'a dönülünce yanıtlar durur; dosyası, adı, işlemi ya da projesi değişen satırınkiler silinir. Bir soru yanıtlandıysa ya da kategori seçildiyse ekrandan çıkarken sorulur: "Aktarımdan çıkılsın mı? Verdiğiniz yanıtlar silinir. Projelere hiçbir şey yazılmadı." (Vazgeç, Çık). Öteki durumlarda sorulmaz.
   - **Var olan proje okunamadı:** Sol listede kalır, "Okunamadı" yazar. Sağda "Programdaki proje okunamadı; aktarılmayacak." ve "Yeniden dene". "N projeyi aktar" onu saymaz.

7. **Ayrıntılar (25.12.2026 04:36, KP-140):**
   - **Klasör seçilince** alt klasörler de taranır, yalnızca Excel dosyaları alınır; başka türler ve Excel'in açık dosyalar için oluşturduğu "~$" ile başlayan geçici dosyalar sessizce atlanır. Hiç yoksa sarı şeritte "Klasörde Excel dosyası yok." ve "Tamam".
   - **Yanlış kutuya bırakılan dosyalar:** 3 dosyaya kadar tek tek, daha çoksa tek cümle: "12 dosya Timeline kutusuna bırakıldı, ama durum düzeninde. Durum dosyalarına alındı."
   - **Önizleme hazırlanırken** "Önizleme hazırlanıyor…" yazar, düğmeler kapalıdır. Şablon ya da kişi listesi okunamazsa Dosyalar ekranında kalınır: "Ortak klasördeki bazı bilgiler okunamadı; önizleme hazırlanamadı." ve "Yeniden dene".
   - **Aktar onayı:** "5 proje aktarılsın mı?", "9 soruda önerilen seçenek kullanılacak.", "Vazgeç" ve "Aktar". Sayı yalnızca bakılmamış projelerin sorularıdır.
   - **Çok sayfalı durum dosyası:** Her sayfa ayrı satırdır ("Durumlar.xlsx · Sayfa adı"). Başka düzendeki dolu sayfa "Tanınmayan dosya"da aynı biçimde görünür, boş sayfa görünmez.
   - **Ürün adı hiçbir yerde yoksa** dosyanın adı yazılır ve "Adı kontrol edin" çıkar; ad değişince kalkar.
   - **Önizleme açılınca** ilk proje seçilidir ve soruları bakılmış sayılır (gri etiket).
   - **Yazılırken** kartın üstünde bilgi şeridi: "Excel'den aktarılıyor…". Projeler tablosunda yazılamayan değerin sebebi: "proje Excel'den aktarılıyor".

8. **Aktarım ekranı (25.12.2026 09:00, KP-146):**
   - **"Aktarılamadı" nedeni:** "Ortak klasöre ulaşılamıyor.", "Bakım çalışması var.", "Programdaki proje okunamadı.", ötekiler "Yazılamadı."
   - **Çakışan proje:** Sonuç "Aktarıldı", Ayrıntı "42 görev, 28 tedarik satırı · Projeyi açınca bir çakışma sorusu çıkacak."
   - **Sayılar** bu aktarımda dosyadan gelenlerdir. Var olan projede yazılacak bilgi yoksa "Yeni bilgi yoktu."
   - **Başka ekrana geçmek** serbesttir, aktarım arkada sürer; "Excel'den aktar" aktarım ekranını kaldığı yerden açar. Sonuç "Projelere dön"e basılana kadar durur.
   - **Bağlantı koparsa ya da bakım açılırsa** aktarım o projede kendiliğinden durur, kalanlar "Aktarılmadı" olur; "Kalanları aktar" ile sürer.
   - **Program kapatılırken:** "Aktarım sürüyor. Program kapatılsın mı? Yazılmakta olan proje tamamlanır, kalan 3 proje aktarılmaz." (Vazgeç, Kapat). Kalan proje yoksa son cümlenin ikinci yarısı yazılmaz.
   - **Şablon** önizlemeden sonra değişse de aktarım önizlemede gösterilen şablonla yazılır.

#### Excel alanlarının yeri (24.12.2026, RAP-3)

- **Boş sayılanlar:** 0 ya da 00:00 gösteren tarih hücreleri, köşeli parantezli yer tutucular ve hatalı (#REF!) formüller.
- **Genel (Timeline):** Ürün Adı, Proje Kodu, Proje Başlangıç Tarihi ve Hedef Bitiş Tarihi aynı adlı alanlara. "Doz / Farmasötik Form": rakam içeren bölüm Doz'a, kalanı Farmasötik form'a. Etkin Madde: Etkin Madde sekmesinde API adı.
- **Patent:** Hammadde ve Bitmiş ürün tabloları Patent türü olur; Talep tarihi, Cevaplanma tarihi, İnceleme durumu aynı adlı sütunlara. durum.xlsx'teki Patent Bilgileri metni notlara.
- **Hammadde Kaynak Araştırması ve GRLS Menşeileri:** GRLS ve Alternatif Kaynaklar. API Kaynak → API üreticisi, Ürün Adı → İlgili ürün; hammadde adı etkin maddeden farklıysa açıklamaya. Dosyada menşei yoksa Menşei boş kalır, uyarı yazılmaz (MIM-100).
- **DMF tablosu:** "Kaynağı" sütunu üreticidir. Her üretici için Etkin Madde'de menşei kartı ve ona bağlı DMF / CEP kaydı açılır. Versiyon No → DMF Var ve Belge no (metin bölünmez); "U.Y" ise DMF Yok. Açıklamada "CEP" ile başlayan metin → CEP Var ve belge no (metnin tamamı). Başlıksız sütun ve kalan açıklama notlara. Üretici boşsa önizlemede sorulur; boş bırakılırsa kart "Üretici belirtilmemiş" adıyla açılır.
- **Referans ürün:** Tedarik'te kategorisi "Referans ürün" olan satır ve bağlı ürün. durum.xlsx'teki "Referans Ürünlerin Durumu" ürünün açıklamasına.
- **Malzeme listeleri (Timeline'da iki kopya):** Satırlar sıra ve ada göre eşlenip birleştirilir; bir kopyada boş olan bilgi ötekinden dolar, farklıysa sorulur ve miktar/tarih sütunları olan kopya seçili gelir. Aynı kopyada yinelenen ad ayrı siparişler olabileceği için silinmez, uyarıda yazılır.
- **"Batch" ve "SKT" yazan satırlar** malzeme değil, etkin madde lotudur: ad üretici, Batch lot no, SKT son kullanma tarihidir; Etkin Madde'de o üreticinin kartına yazılır. Bu satırların üstündeki, yalnızca ad içeren üretici satırı başlık sayılır, malzeme olarak aktarılmaz. Altında Batch ya da SKT satırı olmayan ad ise malzemedir (MIM-100).
- **Tedarik kategorisi** addan önerilir: impurity/impürite → İmpürite; WS, CRS, RS, standart → Referans standart; C18, kolon, column ya da "mm … µm" ölçüsü → Kolon. Anlaşılamayan satırda boş kalır; önizlemede seçilebilir, zorunlu değildir.
- **Sipariş durumu:** Geliş tarihi varsa Temin edildi, yalnızca sipariş tarihi varsa Sipariş edildi, ikisi de yoksa boş.
- **Lotlar (durum.xlsx):** "Lot No / Geliş Bilgisi" içindeki tarih Geliş tarihi'ne, kalanı Lot'a; tarih ayrılamazsa metnin tamamı Lot'a yazılır ve uyarılır. Miktarda birim yazmıyorsa birim boş kalır, uyarılır. Aynı üretici ve lot no iki dosyada da varsa tek satır olur.
- **durum.xlsx öteki alanlar:** Etken Adı → API adı; Etken Formu → API formu; BCS → BCS sınıfı; PSD Hedefi → hedef PSD (ayrışmazsa notlara); Üretim Yöntemi → Üretim yöntemi, Format Bilgileri → Üretim formatı (Formülasyon ve Üretim); Etken Sipariş Durumu → notlar; Proje Durumu metni → Formülasyon kutusu.
- **Görevler:** Önce ada, sonra numaraya göre eşlenir. Dosyada olmayan şablon görevi Başlamadı olarak kalır ve uyarılır; şablonda olmayan satır, üstündeki görevin grubuna yeni görev olarak eklenir. Planlanan süre boşsa boş kalır; proje başına tek uyarı yazar.
- **Görev durumu:** %100 → Tamamlandı. Bitiş yoksa açıklamaya bir şey yazılmaz; program Gerçekleşen bitiş yerinde "Tarih girilmedi" gösterir (MIM-106). %1–99 → Devam ediyor, yüzde açıklamaya yazılır. %0 ve gerçekleşen başlangıç dolu → Devam ediyor. Ötekiler Başlamadı.
- **Bitiş tarihi dolu ama %100 değilse (Barbaros):** Devam ediyor; bitiş tarihi ve yüzde görevin açıklamasına yazılır. Önizlemede soru olarak görünür, "Tamamlandı" da seçilebilir.

**Gerçek dosya denemesinden sonra eklenenler (25.12.2026 09:00, RAP-19, RAP-20).** Yukarıdaki maddelerle çelişirse bunlar geçerlidir.

- **Boş sayılanlar:** "-" ve "U.Y." de boştur (DMF Versiyon No'daki "U.Y" kuralı ile aşağıdaki görev kuralı ayrıdır). 2000'den önceki tarih boştur. Formül sonucu "gg.aa.yyyy" ya da "gg,aa,yyyy" yazısıysa tarihtir; tarih sütunundaki Excel gün sayısı da tarihe çevrilir. Tarih olmayan formül sonucu boştur.
- **Uygulanamaz görev:** Görevin tarih, süre, yüzde ya da durum hücresine **elle** "U.Y." yazılmışsa (formül sonucu değilse) önizlemede proje başına tek soru çıkar: "4 görevde U.Y. yazıyor. Uygulanamaz olarak aktarılsın mı?" "Evet" önerilir, görev adları altında yazar. "Hayır"da görevler yüzde ve tarihe göre aktarılır.
- **Sipariş listesindeki ara başlıklar:** Numune, İlgili Bileşikler, Miktar Tayini, Dissolüsyon, Kalıntı Çözücü Tayini, Tanıma, Yardımcı Madde ve Diğer Formülasyon Siparişleri. Satırda yalnızca ad varsa sipariş açılmaz; başlık, bir sonraki başlığa kadar altındaki siparişlerin açıklamasına eklenir. Miktarı ya da tarihi olan satır her zaman sipariştir.
- **Batch / SKT satırı:** Miktar lotun Gelen miktarına, geliş tarihi lotun Geliş tarihine yazılır.
- **Farklı SKT:** Durum dosyasındaki SKT ile Timeline'daki geliş tarihinin ay ve yılı aynıysa Timeline'daki SKT önerilir; soru yine çıkar.
- **Aynı üretici mi:** Bir ad ötekinin içinde tam kelime olarak geçiyorsa ya da iki kartta aynı lot no varsa üretici çifti başına bir soru: "Aynı üretici mi?" Adı içeren çiftte "Evet" önerilir. Yalnızca lot no aynıysa "Hayır" önerilir. "Evet"te tek kart açılır, uzun ad kullanılır, aynı lot no tek satır olur; farklı bilgiler sorulur, lotlar kaybolmaz.
- **Geliş tarihi hücresindeki yazılar (25.12.2026 10:20, RAP-25):** Yalnızca "+", "GELDİ" ya da "Geldi" yazıyorsa durum Temin edildi, Geliş tarihi boş olur; tarih uydurulmaz. "gg.aa.yyyy (…)" ise tarih yazılır, yanındaki yazı o siparişin açıklamasına eklenir. Başka bir yazı varsa durum sipariş tarihine göre belirlenir, yazı siparişin açıklamasına eklenir. Açıklamada gelmeyeceği yazan satır olduğu gibi aktarılır, program yorumlamaz.
- **Temin edildiği ülke** referans ürünün açıklamasına "Temin edildiği ülke: …" olarak yazılır.
- **Versiyon No'da "CEP" ile başlayan metin** CEP Var ve belge no olur, DMF boş kalır. "CEP YOK" CEP Yok'tur.
- **Hedef PSD:** Metnin tamamı ayrışmıyorsa hiçbir değer yazılmaz, metin notlara gider.
- **Sorumlu adları:** " - " (iki yanı boşluklu) ile ayrılmış adlar ayrı kişilerdir. Boşluksuz "-" yalnızca iki yanı da kişi listesindeyse ayrılır.
- **Atlananlar:** "Süre Referansı" sayfası ve 29–30 numaralı görevlerdeki "Önerilen ek adım - isteğe bağlı, silebilirsiniz" yazısı; not da üretmez.
- **İki etkin madde:** Tek kart açılır, ikincisinin adı soruda ve notlarda görünür; kullanıcı kartı programda ekler.

### Diğer

- Kişisel tercihler (tema, yazı boyutu, sütunlar, filtreler, varsayılan görünüm) yalnızca `C:\ARGE_Takip\` içinde saklanır.
- Excel benzeri kullanım: çoklu hücre kopyala/yapıştır, satır çoğaltma, sürükle-bırak, Ctrl+Z, toplu öncelik/durum değiştirme, sorumlu adı önerme.
  - **Satır çoğaltma (21.12.2026):** Proje kartındaki tablolarda (görevler, Tedarik, Etkin Madde lotları, Bilgiler tabloları) bir satırın kopyası hemen altına eklenir. Projeler tablosunda karşılığı, proje kartındaki "kopyala" işlemidir; ayrıca satır çoğaltma yoktur.
  - **Sürükle-bırak (21.12.2026):** Aynı tablolarda satırların ve Bilgiler sekmesindeki bölüm ve alanların sırası sürüklenerek değiştirilir. Projeler tablosunda proje satırları sürüklenmez; sıralama sütun başlığıyla yapılır.
- Doküman projeye kopyalanabilir ya da ağdaki dosyaya bağlantı olarak eklenebilir.

## Görevler, gruplar ve Milestone eşleşmesi (Önerim)

32 görevden 20'si Milestone'lara bağlıdır, 12'si yalnızca genel ilerlemeyi etkiler. Bir Milestone'a bağlı uygulanabilir görevlerin hepsi tamamlandığında o adıma ✔ konur ve en geç gerçekleşen bitiş tarihi yazılır. Bağlı görevlerden en az biri tamamlanmamışsa planlanan bitiş tarihi gösterilir: Excel'deki Milestone raporunda her zaman kırmızı (şablondaki gibi), program ekranında yalnızca tarihi geçmişse kırmızı, değilse gri (23.12.2026, ARY-13). Bağlı görevlerin hepsi "Uygulanamaz" ise adım "U.Y." olarak gösterilir ve Milestone ilerlemesine dahil edilmez.

### 16 Milestone ve bağlı görevler

| Faz | No | Milestone | Bağlı görevler |
| --- | --- | --- | --- |
| 1 · Hazırlık / Tedarik | 1 | Patent incelemesi / literatür taraması | 1 |
| 1 · Hazırlık / Tedarik | 2 | DMF incelemesi ve etkin madde siparişi | 2 |
| 1 · Hazırlık / Tedarik | 3 | Kolon-reaktif-standart-impürite siparişi | 3 |
| 1 · Hazırlık / Tedarik | 4 | Referans ürün siparişi | 4 |
| 2 · Geliştirme | 5 | Hammadde analizleri | 5 |
| 2 · Geliştirme | 6 | Deneme üretimleri ve analizleri | 6 |
| 2 · Geliştirme | 7 | Analitik metot geliştirme | 7 |
| 3 · Scale-up ve validasyonlar | 8 | Analitik metot validasyonu | 10 |
| 3 · Scale-up ve validasyonlar | 9 | Scale-up üretimi ve analizleri | 8, 9 |
| 3 · Scale-up ve validasyonlar | 10 | PV üretimleri ve analizleri | 31 |
| 3 · Scale-up ve validasyonlar | 11 | Stabilite takibi | 16, 20 |
| 4 · Klinik çalışmalar | 12 | BE numunesi üretimi ve analizleri | 13, 14 |
| 4 · Klinik çalışmalar | 13 | Test/referans ürün in vitro çalışmaları | 32 |
| 4 · Klinik çalışmalar | 14 | BE/BY klinik çalışma süreci | 15, 17 |
| 5 · Ruhsat | 15 | CTD hazırlanması ve ruhsata iletilmesi | 21 |
| 5 · Ruhsat | 16 | Bakanlık başvurusu | 24 |

Bağlanmayan görevler: 11, 12, 18, 19, 22, 23, 25, 26, 27, 28, 29, 30.

Bağlantı kararlarının gerekçeleri:

- **Milestone 11 (Stabilite):** Bu adımı "stabilite başlatıldı ve 6. ay analizleri bitti" olarak tanımladım (görev 16 ve 20). Görev 11 (3–12 ay takip) başvurudan sonra da sürebileceği için bağlamadım. Bu tanım sizin onayınıza bağlı.
- **Görev 12 (Patent değerlendirmesi):** Timeline'da süreç zincirinin ortasında yer alıyor; erken yapılan patent incelemesinden (görev 1) ayrı bir değerlendirme gibi görünüyor. Bu yüzden Milestone 1'e bağlamadım.
- **Görev 18–19 (Optimizasyon):** Her projede yapılmayabilir. Milestone 6'ya bağlansaydı, gerek olmadığı durumda da adımın tamamlanmasını engellerdi.
- **Pilot BE (görev 15):** Milestone 14'e bağlı. Yapılmayacaksa "Uygulanamaz" işaretlenir ve adımı engellemez.

### 32 varsayılan görev (şablon v1)

1–30 numaralı görevlerin adları Timeline.xlsx "Süreç Takibi" sayfasından alınmıştır. 31 ve 32 sonradan eklenmiştir.

| No | Görev | No | Görev |
| --- | --- | --- | --- |
| 1 | Etkin madde patent incelemesi | 17 | Pivotal BE çalışması |
| 2 | DMF incelemesi ve Etkin madde siparişi | 18 | Optimizasyon deneme üretimleri |
| 3 | Kolon-reaktif-standart-impürite siparişi | 19 | Optimizasyon deneme analizleri |
| 4 | Referans ürün siparişi | 20 | Stabilite 6. ay analizleri |
| 5 | Hammadde analizleri | 21 | İlgili dokümanlarının hazırlanması ve Ruhsat departmanına iletilmesi |
| 6 | Deneme üretimleri ve analizleri | 22 | Analitik metot transfer çalışmaları (KKL'ye) |
| 7 | Analitik metot geliştirme çalışmaları | 23 | İlgili dosyaların üretim, KG ve KKL'ye iletilmesi |
| 8 | Scale-up üretimi | 24 | Bakanlık başvurusu |
| 9 | Scale-up üretimi analizleri | 25 | Zımba/Blister/Dolum kalıp mevcut durumu ve sipariş durumunun takibi |
| 10 | Analitik metot validasyon çalışmaları | 26 | Hammadde mevcut stok durumu ve sipariş durumunun takibi |
| 11 | Stabilite takibi (3-12 ay) | 27 | Ambalaj malzemesi mevcut durumu ve sipariş durumunun takibi |
| 12 | Patent değerlendirmesi | 28 | Lansman üretimlerine eşlik edilmesi |
| 13 | Pilot BE numunesi üretimi | 29 | Yönetim onayı / Go-No Go değerlendirmesi |
| 14 | Pilot BE numunesi analizleri & MB analizi | 30 | Proje kapanışı ve son değerlendirme raporu |
| 15 | Pilot BE çalışması | 31 | PV üretimleri ve analizleri |
| 16 | Stabilite takibi başlatılması | 32 | Test/referans ürün in vitro çalışmaları |

Görevlerin şablondaki sırası grup sırasını izler (aşağıdaki tablo); numaralar sabittir. 31 ve 32 numaralı görevlerin adları Milestone 10 ve 13'ün adlarından alınmıştır.

### 9 görev grubu

| Grup | Görevler |
| --- | --- |
| 1 · Patent ve kaynak araştırmaları | 1, 12 |
| 2 · Hammadde ve malzeme tedariki | 2, 3, 4 |
| 3 · Formülasyon geliştirme | 6, 18, 19 |
| 4 · Analitik geliştirme | 5, 7, 10, 22 |
| 5 · Scale-up ve validasyon | 8, 9, 31 |
| 6 · Stabilite çalışmaları | 16, 20, 11 |
| 7 · BE/BY ve klinik çalışmalar | 13, 14, 15, 17, 32 |
| 8 · Ruhsatlandırma | 21, 24 |
| 9 · Lansman hazırlıkları ve proje kapanışı | 23, 25, 26, 27, 28, 29, 30 |

Görev numaraları sizin onayladığınız 32 görevlik listedekiyle aynıdır. Görev–Milestone bağlantıları yeni program sürümüyle değişir (28.12.2026); 16 adım ve 5 faz ise sabit kalır.

### Program simgesi (28.12.2026 12:57, MIM-131)

Logodaki kapsül, grafit köşeleri yuvarlak kare üzerinde. EXE, pencere ve görev çubuğu simgesidir. Dosyalar `docs/tasarim/simge/`: `arge_simge.ico` (16, 20, 24, 32, 40, 48, 64, 128, 256), `arge_simge.svg` (büyük), `arge_simge_kucuk.svg` (64 ve altı; ayrıntısız, kalın çizgili). 64 piksel ve altında büyük çizim küçültülmez, sade çizim kullanılır.

## Raporlar

24.12.2026 16:27: Barbaros örnek dosyalar üzerinden onayladı. Bu bölüm önceki rapor tanımlarının yerine geçer. Görünüm: tasarım sayfasındaki "Raporlar" satırları (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Barbaros sonradan değişiklik isteyebilir.

| Rapor | Biçim | Birden çok proje seçilirse |
| --- | --- | --- |
| Proje Raporu | Excel, 3 sayfa | Her proje için ayrı dosya |
| Milestone Raporu | Excel, MILESTONE.xlsx ile birebir | Her proje için ayrı dosya |
| Durum Raporu | PDF | Tek dosya |

### Ortak kurallar

1. Her rapor tek başına alınır. Hiçbiri internet ya da yapay zekâ kullanmaz.
2. **Nereden alınır:** Proje kartında (o proje), Projeler listesinin seçim satırında (seçili projeler) ve Projeler ekranının başlığında (bütün projeler) "Rapor al". Ayrı Raporlar ekranı yoktur (Barbaros, 30.12.2026).
   - **Karttan ve seçim satırından (29.12.2026 15:38, KP-180; eski çizimlerdeki üç ayrı düğmenin yerine geçer):** Tek "Rapor al" düğmesi; basılınca menü açılır: "Proje Raporu", "Milestone Raporu", "Durum Raporu", her birinin sağında gri biçimi (Excel, Excel, PDF). Seçilen raporun penceresi, kapsam o proje ya da seçili projeler olarak açılır. Kartta düğme "⋯"nin solundadır. "⋯" menüsündeki "Rapor al" satırı da aynı üç seçeneği gösterir. Çöpteki projede yoktur, arşivdekinde vardır.
3. **Rapor al penceresi:** Kapsam (Seçili projeler / Bütün projeler), yalnızca Durum Raporu'nda İçerik, Kayıt yeri. Projeler'in başlığından açılınca kapsam: seçim varsa "Seçili projeler", yoksa ve süzgeç ya da arama açıksa "Listede görünenler (14)", o da yoksa "Bütün projeler (28)" seçili gelir; öteki seçenekler de görünür. Son kullanılan klasör hatırlanır; ilk seferde Belgeler klasörü gelir.
4. **Dosya adı:** `<Rapor adı> - <proje adı> - YYYY-AA-GG`. Durum Raporu'nda birden çok proje varsa ad yerine "3 proje", yalnızca genel özet alınırsa "Genel özet - 28 proje" yazılır. Windows'un kabul etmediği karakterler "-" olur. Aynı ad varsa sona "(2)" eklenir, üzerine yazılmaz.
5. Bitince "Rapor hazır." yazısı, "Dosyayı aç" ve "Klasörü aç" görünür; çok dosyada "3 rapor hazır." ve "Klasörü aç". Alınamayan proje adıyla yazılır, ötekiler etkilenmez.
6. Arşivdeki projeler "Bütün projeler"e girmez, tek tek seçilebilir. Çöpteki projeler hiç girmez.
7. Raporlar programdaki en son bilgiyi yazar. Ağa ulaşılamıyorsa yerel kopyadan alınır ve pencerede "Ağa ulaşılamıyor, rapor bu bilgisayardaki son bilgilerle hazırlanacak." yazar.
   - **Sonuç satırında (29.12.2026 19:09, DEN-217):** Raporda bir proje bile yerel kopyadan yazıldıysa sonuç yazısının altında gri: "Ağa ulaşılamadı. Ürün B ve Ürün C bu bilgisayardaki son bilgilerle hazırlandı." En çok 5 ad, sonra "ve 4 proje daha"; bütün projelerse "Bütün projeler bu bilgisayardaki son bilgilerle hazırlandı." Rapor alınmış sayılır, dosya açma düğmeleri durur. Rapordan önceki uyarı görünmüş olsa da yazılır.
8. **Raporlarda "PM" yazılmaz, "Milestone" yazılır (Barbaros):** "Milestone ilerleme"; dar tablo sütununda "Milestone". Aynı yazı programın ekranlarında da kullanılır (Barbaros, 24.12.2026 16:40). Çizimlerde görülen "PM ilerleme" yazısının yerine geçer.
9. Boş bilgi "—" yazılır. Geciken tarih kırmızı (#B42318). Sarı kullanılmaz.
10. Milestone Raporu'nda hücrelere formül değil, raporun alındığı andaki değer yazılır. **Proje Raporu'nda hesaplanan hücreler formüldür** (28.12.2026; "Proje Raporu'nun Excel'de çalışması ve geri aktarılması"). Tarih gerçek tarih (GG.AA.YYYY), sayı gerçek sayıdır.

11. **Ekran ayrıntıları (24.12.2026 19:05, ARY-26):**
    - **Raporlar ekranı** 30.12.2026'da kaldırıldı.
    - **Proje listesi:** "Proje ara" kutusu ve kaydırılan, onay kutulu liste; hiçbiri seçili gelmez. Başlıkta sayı: "Seçili projeler (3)". Arşivdekiler sonda, gri "Arşiv" etiketiyle. Arama seçimi bozmaz. "Aramaya uyan proje yok." / "Programda proje yok." Seçim yokken "Raporu al" soluktur.
    - **Seçili projelerin adları:** En çok 3 ad, sonra "ve 12 proje daha"; liste açıkken "Listeden seçin."
    - **Çok dosyada** Kayıt yeri altında: "3 dosya, her proje için ayrı: Proje Raporu - <proje adı> - 2026-12-24.xlsx".
    - **Hazırlanırken:** Pencere kapanır, "Rapor hazırlanıyor…" ya da "Raporlar hazırlanıyor… 2 / 5" yazar. Durdurma yoktur, kullanıcı çalışmaya devam eder; bitene kadar "Rapor al" düğmeleri soluktur. Program bu sırada kapatılırsa yarım dosya bırakılmaz.
    - **Sonuç satırı:** Açık olan ekranın en üstünde durur; kullanıcı ekran değiştirirse onunla gelir. "×" ile ya da yeni rapor alınınca kalkar, kendiliğinden kaybolmaz.
    - **Alınamayan rapor:** Aynı beyaz satır, sarı ve kırmızı yok. Tek rapor: "Rapor alınamadı. Ürün A: <neden>". Bir kısmı: "3 rapor hazır, 1 rapor alınamadı.", altında ad ve neden satırları, "Klasörü aç" (yalnızca biri hazırsa "Dosyayı aç" da). Hiçbiri: "Raporlar alınamadı." ve adlar, düğme yok. En çok 5 ad yazılır, sonra "ve 4 proje daha". "Yeniden dene" yoktur.

### Proje Raporu (Excel)

- **Görünüm:** Yazı tipi Arial 10 (IBM Plex Sans şirket bilgisayarlarında bulunmayabilir). Üstte grafit bant: logo, proje adı, sayfa adı ve rapor tarihi; altında ince camgöbeği çizgi. Bölüm başlığı #1F2933, tablo başlığı #334155, etiket hücresi #E8F6F9, çizgiler #D3DBE5. Excel kılavuz çizgileri kapalı, başlıklar dondurulmuş.
- **Yazdırma:** Proje Kartı dikey A4; Görevler ve Tedarik yatay A4, bir sayfa genişliğinde. 32 görev tek sayfaya sığar; kullanıcı görev eklediyse ikinci sayfaya geçer, tablo başlığı yinelenir. Sağ altta "Sayfa 1 / 3".

1. **Proje Kartı**, sırayla: Genel proje bilgileri (Durum, Öncelik, Tür, Proje kodu, Doz, Farmasötik form, Başlangıç, Hedef bitiş, Ana proje, Formülasyon, Analitik, Analist, iki ilerleme, Geciken görev); Proje durumu ve açıklamalar (yalnızca güncel açıklama ve tarihi); Etkin madde (API adı, API formu, BCS sınıfı, Hedef PSD, menşei ve lot tablosu); DMF / CEP; Referans ürün; Patent; GRLS ve alternatif kaynaklar; Formülasyon ve üretim (Birim formül tablosuyla).
   - Kullanıcının eklediği alan ve tablolar kendi bölümünün sonuna, kendi eklediği bölümler en sona yazılır. Sildiği alanlar yazılmaz. Kayıt girilmemiş tabloda başlığın altında "Kayıt yok" yazar.
   - Uzun metin satırı kaydırılır, satır yüksekliği metne göre ayarlanır.
2. **Görevler:** 9 grup; grup satırında "3 / 3 tamamlandı · 1 uygulanamaz". Sütunlar: No, Görev, Durum, Sorumlu, Planlanan başlangıç, Süre (gün), Planlanan bitiş, Gerçekleşen başlangıç, Gerçekleşen bitiş, Sapma (gün).
   - **Sapma** = gerçekleşen süre − planlanan süre (Timeline'daki gibi); +7, −2, 0. Tamamlanmamış ya da tarihi eksik görevde "—".
   - **Takvim:** Her ay iki sütun (1–15, 16–ay sonu). Aralık, projedeki en erken ve en geç tarihin ayıdır. Planlanan #BFE7EE, gerçekleşen #0E7490 (üstte); süren görevde gerçekleşen bugüne kadar boyanır. Bugünün sütununda solda koyu dik çizgi, ay başlığı camgöbeği.
   - Uygulanamaz görev gri yazılır, tarihleri "—". Tarihsiz tamamlanmış görevde Gerçekleşen bitiş "Tarih girilmedi".
3. **Tedarik:** Etkin madde siparişleri dahil bütün siparişler tek tabloda. Üstte "10 kayıt · 5 temin edildi · 5 bekliyor"; iptal edilen ve durumu boş satırlar yalnızca kayıt sayısına girer. Sütunlar: Kategori, Malzeme / madde, Sipariş miktarı, Gelen miktar, Sipariş tarihi, Tahmini geliş, Geliş tarihi, Lot, SKT, Durum, Açıklama. Excel süzgeci açıktır.

### Proje Raporu'nun Excel'de çalışması ve geri aktarılması (28.12.2026 14:38, Barbaros)

Amaç: Program çalışmazsa ya da bırakılırsa Barbaros işine Proje Raporu'yla sürdürebilmeli, sonra dosyayı programa geri aktarabilmeli. **Yalnızca Proje Raporu içindir; Milestone Raporu ve Durum Raporu değişmez.** Çelişirse bu bölüm "Proje Raporu (Excel)" bölümünün yerine geçer.

**Çalışan dosya**
1. **Makro yoktur** (.xlsx). Formüller Excel 2010 ve sonrasında bulunan işlevlerle yazılır; her formülün o andaki sonucu da dosyaya konur, böylece önizlemede boş görünmez.
2. **Hesaplanan hücreler** açık gri (#F1F4F8): Planlanan bitiş, Sapma, öncülü olan görevin Planlanan başlangıcı, grup sayıları, Genel ilerleme, Milestone ilerleme, Geciken görev, Tedarik sayıları. Kartın altında: "Bu dosya Excel'de düzenlenip programa geri aktarılabilir. Gri hücreler kendiliğinden hesaplanır, üzerine yazmayın." Sayfa koruması ve parola yoktur.
3. **Görevler:** "Sorumlu"dan sonra **Öncül görev no** sütunu gelir. Hesaplar programdakiyle aynıdır: bitiş = başlangıç + süre − 1; öncülü olanın başlangıcı = öncülün planlanan bitişi + 1, elle tarih yazılırsa o geçerlidir. Excel'de bitiş elle yazılmaz, süre değiştirilir.
4. **Takvim** koşullu biçimlendirmeyle boyanır, tarih değişince kendiliğinden yenilenir; aralık son aydan 6 ay sonrasına kadar uzar. Bugün çizgisi ve geciken tarihin kırmızısı da açıldığı güne göre değişir.
5. **Durum** ve tarih hücrelerinde açılır liste ve tarih denetimi vardır. **Listeden seçme (30.12.2026 11:13; Barbaros'un isteği, MIM-154):**
   - **Tedarik › Durum:** Listede Sipariş edilecek, Sipariş edildi, Temin edildi, İptal ve projede kullanılan öteki durumlar. Liste dışı yazıda Excel uyarır, istenirse yazılır: "Bu durum listede yok, sipariş bekleyen sayılır. Malzeme geldiyse "Temin edildi" seçin."
   - **Tedarik › Kategori:** Listede programın kategorileri, projede kullanılanlar ve "Etkin madde" (yeni etkin madde siparişi için). Liste dışı yazıda uyarı: "Bu kategori listede yok, yeni kategori olarak yazılır."
   - **Seçenekleri değişmeyen hücreler** (görevin durumu, projenin durumu, öncelik): Excel liste dışı yazıyı kabul etmez: "Lütfen listeden seçin."
   - Hücre seçilince açılan ipucu kutusu konmaz, komşu hücreleri kapatır. Tedarik tablosunun üstünde gri yazı durur: "Durum ve Kategori listeden seçilir: hücreye tıklayın, sağındaki oka basın."
   - Tablonun altına yazılan yeni satırlarda da listeler çalışır.
   - Büyük / küçük harf ve baştaki, sondaki boşluk fark etmez: "temin edildi" yazılırsa sayılara Temin edildi olarak girer, geri aktarılırken listedeki yazılışıyla yazılır.
6. **Yeni görev:** Listenin sonunda "Excel'de eklenen görevler" başlığı altında formülleri hazır 8 boş satır bulunur; yazdırma alanı dışındadır. **Yeni sipariş** Tedarik tablosunun hemen altına yazılır, tablo kendiliğinden uzar.
7. **Milestone ilerleme** gizli "Hesap" sayfasındaki 16 adımın bağlantılarıyla hesaplanır.
8. **Her alan ayrı hücrededir;** iki bilgi tek hücrede birleştirilmez (menşei, DMF no, versiyon, açıklama tarihi ayrı). Başka sayfadan gelen bilgi (referans ürünün sipariş durumu gibi) gridir. Boş bilgi, düzenlenen hücrede "—" değil boş bırakılır; tarihsiz tamamlanmış görevin bitişi de boştur.

**Geri aktarma**
9. Dosyada gizli bir sayfa ve her satırda gizli bir kimlik sütunu bulunur: dosya biçimi sürümü, ortak klasör kimliği, proje ve satır kimlikleri, raporun alındığı andaki değerler. Ağ yolu yazılmaz.
10. "Excel'den aktar" ekranına üçüncü kutu eklenir: **"Proje Raporu"** ("Programdan aldığınız Excel"). Dosya yanlış kutuya bırakılırsa yine tanınır.
11. **Yalnızca Excel'de değişen hücreler yazılır:** Hücre, raporun alındığı andaki değerle karşılaştırılır.
    - Excel'de değişmemişse programdaki değer kalır, soru yoktur.
    - Excel'de değişmiş, programda aynı kalmışsa Excel'deki yazılır.
    - İkisinde de değişmiş ve farklıysa önizlemede sorulur; Excel'deki değer seçili gelir.
12. **Satırlar:** Kimliği olmayan dolu satır yeni kayıttır. Aynı kimlik iki satırda varsa (kopyalanmış satır) ikincisi yeni kayıttır. Excel'den silinen satır için proje başına tek soru: "3 satır Excel'de yok. Programdan da silinsin mi?" Satır adları altında yazar, "Kalsın" seçili gelir.
13. Gri hücreye elle yazılmış değer aktarılmaz; önizlemede "Hesaplanan hücreye yazılan 2 değer alınmadı" diye adıyla yazar. Tek istisna: gri Planlanan başlangıca elle yazılan tarih alınır.
14. **Önizleme:** Yalnızca değişenler gösterilir: yer, programdaki değer, Excel'deki değer. Hiç değişiklik yoksa "Yeni bilgi yoktu."
15. **Proje programda yoksa** (yeni ya da boş ortak klasör, silinmiş veri) dosyadaki bütün bilgilerle yeni proje açılır. Proje çöp kutusundaysa "Proje çöp kutusunda." yazar, aktarılmaz.
16. Gizli bilgiler silinmişse ya da dosya başka programda bozulmuşsa: "Bu dosyada program bilgisi yok, aktarılamıyor." Dosyanın adını değiştirmek ve başka klasöre taşımak sorun olmaz.
17. Aktarma var olan kayıt kurallarıyla yazılır: yeni revizyon, Geçmiş kaydı, yarıda kalma ve çakışma kuralları aynıdır.
18. **Excel'e girmeyenler:** dokümanların kendisi (yalnızca adları), Geçmiş, önceki açıklamalar. Geri aktarma bunlara dokunmaz.
19. **Denetim (Barbaros, 28.12.2026 14:46):** Programın ürettiği Excel'i Denetleme ajanı da açıp kontrol eder; testlerin geçmesi tek başına yetmez. Kontrol, formülleri yeniden hesaplayan bir programla yapılır:
    - Hiçbir hücrede hata (#AD?, #BAŞV!, #DEĞER! gibi) yoktur; açılış değerleri programdaki değerlerle aynıdır (bitiş, sapma, iki ilerleme, geciken görev, sipariş sayıları).
    - Süre değişince bitiş ve öncülü olan görevler kayar; görev Tamamlandı olunca ilerlemeler değişir; boş satıra yazılan görev hesaplara girer; tabloya eklenen sipariş sayıya girer.
    - Boş proje, uygulanamaz görevli proje ve kullanıcının eklediği tablo ile görevi olan proje ayrı ayrı denenir. Sayfaların görünüşüne bakılır.
    - Geri aktarma kodlanınca: al → Excel'de değiştir → geri aktar → karşılaştır denemesi yapılır.
20. **Ekran (28.12.2026 14:55, ARY-40):**
    - **Dosyalar:** "Proje Raporu" kutusu ötekilerin aynısı ve yanındadır. Altta ayrı "Proje Raporları" tablosu: Proje (ad ve numara) · Dosya (adı, altında gri "son kayıt 28.12.2026 14:20") · Sonuç · Yapılacak işlem. Rapor yoksa bu tablo, yalnızca rapor varsa eşleştirme tablosu görünmez.

      | Hal | Sonuç | İşlem |
      | --- | --- | --- |
      | Proje programda var | "Programda var" (mavi) | Değişenleri aktar (seçili) / Atla |
      | Proje programda yok | "Programda yok" (gri) | Yeni proje oluştur (seçili) / Atla |
      | Rapor başka ortak klasörden alınmış | "Başka klasörden" (gri); aynı adlı proje varsa altında "Bu adda bir proje programda var." | Yeni proje oluştur (aynı ad yoksa seçili) / Atla (aynı ad varsa seçili). Var olan projeye yazılmaz |
      | Proje çöp kutusunda | "Çöp kutusunda" (gri) | "Aktarılmaz" |
      | Aynı projenin birden çok raporu | "Aynı proje" (sarı), "Bu projenin başka raporu da eklendi." | Excel'de en son kaydedilen "Değişenleri aktar", ötekiler "Atla" gelir; aynı anda yalnızca biri aktarılır |

      Proje, numarasıyla değil ortak klasör kimliği ve numarasıyla **birlikte** tanınır; başka klasörün P-0001'i bu klasörün P-0001'i sayılmaz.
    - **Önizleme, sorular:** Başlık yer ("Görev 5 · Hammadde analizleri · Süre"), açıklama "Rapor alındıktan sonra programda da değişmiş.", seçenekler "Excel'deki: 12" (seçili) ve "Programdaki: 10". Sorulan hücre alttaki tabloda yinelenmez. Silinen satırlar projede tek soru, en çok 10 ad, "Kalsın" seçili.
    - **"Değişecek bilgiler (12)":** Bölümler açık gelir ("Görevler · 5 değişiklik"), bütün satırlar görünür. Sütunlar Yer (satırın adı, altında gri sütun adı) · Programdaki (gri) · Excel'deki. Boş değer "—". Yeni satır tek satırda, gri "Yeni satır" etiketiyle, bilgileri alt alta. Yeşil, kırmızı, üstü çizili yazı kullanılmaz.
    - Hesaplanan hücreye yazılanlar "Uyarılar" kartında yerleriyle. Değişiklik yoksa "Yeni bilgi yoktu.", solda "Değişiklik yok"; proje "N projeyi aktar" sayısına girmez. Yeni açılacak projede "Aktarılacak bilgiler" kartı kullanılır.
21. **Dosyanın içi, ayrıntılar (28.12.2026 14:55, RAP-31):**
    - **Her bilgi tek yerde düzenlenir, öteki yerde gri formüldür.** Sipariş ve lot bilgisi Tedarik'te; Kart'taki lot tablosunda yalnızca ülke, D10, D50, D90 ve kalite değerlendirmesi düzenlenir. Formül satırı gizli kimliğiyle bulur, sıralama bozmaz. API adı etkin madde bölümünde, üretici adı DMF / CEP'te, referans ürün adı Referans ürün'de düzenlenir. Yeni etkin madde siparişi Tedarik'in altına yazılır (Kategori "Etkin madde", Malzeme API adı, Açıklama üretici); Kart'ta geri aktarıldıktan sonra görünür.
    - **Görevler'e "Açıklama" sütunu** eklenir: Sapma'dan sonra, takvimden önce.
    - **Yalnızca planlanan bitişi olan görevde** (başlangıç ya da süre yok) bitiş beyaz hücrede tarihtir. Excel'de başlangıç ve süre girilirse aktarırken süreden hesaplanan bitiş geçerlidir.
    - **Uygulanamaz görevin** tarihleri hücrede durur, koşullu biçimle "—" görünür; durum değişince geri gelir.
    - **Dokümanlar:** Kart'ın sonunda gri tablo (ad, görev, açıklama, eklenme tarihi). Ağ adresi yazılmaz. Dosya / bağlantı alanında doküman adı gri, internet adresi düzenlenir.
    - **İlerleme kutuları** örnekteki gibi kalır: "%73 · 22 / 30 görev", "%81 · 13 / 16", "1 (en uzun 14 gün)". Bunlar hesaplanan yazıdır, geri aktarılmaz; "her alan ayrı hücrede" kuralı düzenlenen bilgiler içindir.
    - **Programdaki bütün sütunlar yazılır** (Patent no, GRLS İlgili ürün, DMF belge no ve versiyonu, CEP belge no, Ülke). Sayfa genişliğine sığmayan tablo yazı küçültülerek değil, sütunları iki tabloya bölünerek sığdırılır.
    - **Kart tablosuna yeni satır:** Excel'de araya satır eklenir; "Kayıt yok" satırının üzerine yazılabilir. Yeni etkin madde, alan, sütun ve tablo Excel'de eklenmez.
    - Gizli sayfada görünen hücrelerin ilk değerleriyle birlikte projenin alan yapısı (tür, seçenek, kategori) da bulunur.
22. **Görevler sayfası, ayrıntılar (28.12.2026 15:27, RAP-34):**
    - **Eklenen görevin grubu:** Bir grubun arasına eklenen satır o gruba, "Excel'de eklenen görevler" satırlarındaki görev son gruba girer. Önizlemede yeni satırın bilgileri arasında "Grup: …" yazar. Projede hiç grup yoksa "Excel'de eklenen görevler" adında grup açılır.
    - **Numara:** 8 boş satırda sıradaki numaralar gri ve hazır durur. Görev adı yazılmayan satır hiçbir hesaba girmez, aktarılmaz. Aktarırken numara programda doluysa yeni numara verilir; Excel'de o numarayı öncül gösteren görevler de yeni numaraya bağlanır. Excel'de aynı numara iki satırdaysa öncül, programdan gelen satıra bağlanır ve "Uyarılar"da yazar.
    - **Hiç tarihi olmayan proje:** Takvim proje başlangıcının ayından, o yoksa raporun alındığı aydan başlar ve 12 ay sürer.
    - **Grup satırı:** Solda grup adı kalın, sağında ayrı gri hücrede sayılar.
23. **Geri okuma, ayrıntılar (29.12.2026 22:13, RAP-43).** İlke: Excel'e yazılan hiçbir şey sessizce kaybolmaz; alınamayan, "Uyarılar"da yeri **ve yazılan değerle** görünür ("Görev 5 · Planlanan başlangıç: "Mart sonu" okunamadı, programdaki değer kaldı.").
    - **Okunamayan hücre** (tarihte "Mart sonu", sayıda "yaklaşık 5") alınmaz. Miktarda birim silinmişse eski birim geçerlidir; yeni satırda birim yoksa boş kalır.
    - **Excel'de değişen satır ya da alan programda bu arada silinmişse** yeniden açılmaz, uyarı yazar.
    - **Kopyalanmış satır** (12. maddeye ek): İlk değerlerine daha yakın olan asıl satırdır, öteki yeni kayıttır; eşitse üstteki asıldır.
    - **Aynı dosyanın yeniden aktarılması:** Kimliksiz satır, rapordan sonra programa eklenmiş ve dolu bilgileri aynı olan satırla eşleşirse eklenmez. Bilgileri farklı ama adı aynıysa (görev adı; siparişte malzeme ve üretici) önizlemede sorulur: "Bu satır daha önce aktarılmış olabilir." Seçenekler "Var olanı güncelle" (seçili) ve "Yeni satır olarak ekle". Aktarma bitince sonuç kartında: "Excel'de çalışmaya devam edecekseniz yeni rapor alın."
    - **Silinen satır:** Sipariş ve lot yalnızca Tedarik'ten silinirse sayılır; Kart'taki lot tablosundan silinmişse uyarı: "Lot silmek için Tedarik sayfasından silin." Siparişi olmayan menşei Kart'tan silinirse sayılır. Alan satırı silinirse alan değişmemiş sayılır. Sayfanın tamamı silinmişse soru çıkmaz, "Tedarik sayfası dosyada yok, okunmadı." yazar.
    - **Yeni etkin madde siparişi:** Malzeme bir etkin maddenin adıyla aynıysa ona; Malzeme boşsa ve projede tek etkin madde varsa ona yazılır. Üreticisi aynı olan menşeiye, yoksa yeni menşeiye. Etkin madde bulunamazsa satır Tedarik'e **kategorisi boş** olarak yazılır, uyarı çıkar (Kategori "Etkin madde" yalnızca Etkin Madde sekmesinde bulunur).
    - **Var olan siparişin kategorisi "Etkin madde" yapılmışsa (30.12.2026 11:13, MIM-148)** alınmaz, programdaki kategori kalır, uyarı yazar: "Etkin madde siparişi programda Etkin Madde sekmesinden eklenir." Satırın öteki değişiklikleri alınır.
    - **Sütunlar:** Görevler ve Tedarik'te başlığıyla bulunur; tanınmayan sütun alınmaz, uyarı yazar. Proje Kartı'nda sütun eklenmiş ya da silinmişse yalnızca o sayfa okunmaz, öteki ikisi aktarılır.
    - **Programda yeri olmayan yazı** (boş yere yazılan not, Kart'taki lot ya da doküman tablosuna eklenen satır, adı yazılmamış yeni görev) alınmaz, uyarı yazar.
    - **İkiye bölünmüş tabloda yeni satır:** İki parça ilk sütundaki adla eşleşir; ad yoksa sırayla. Ad yok ve satır sayıları tutmuyorsa eşleştirilmez, uyarı yazar.
    - Gri hücrelerin ilk değeri de gizli sayfada durur. 0.3.0'dan alınmış raporlar da okunur.

### Milestone Raporu (Excel)

Şablon birebir kalır (Barbaros). MILESTONE.xlsx programın içinde şablon olarak taşınır; dosya bir kütüphaneyle yeniden kaydedilmez, yalnızca değer hücreleri XML düzeyinde değiştirilir. Böylece faz okları ve biçimler korunur. B3 "ÜRÜN ADI:" olarak düzeltilir.

1. ✔, faz başlıkları ("✔ TAMAMLANDI" ya da "%67 · 2 / 3") ve "GENEL İLERLEME" satırı hesaplanıp sabit değer olarak yazılır; şablonun bugünün tarihine bakan formülleri kullanılmaz. Buradaki "GENEL İLERLEME" Milestone ilerlemesidir, yazısı şablondaki gibi kalır.
2. Tamamlanan adım: ✔ ve gerçekleşen tarih (siyah). Tamamlanmayan adım: işaret boş, planlanan tarih kırmızı; planlanan tarih yoksa "—".
3. Tamamlanmış ama tarihi eksik adım: ✔ ve tarih yerinde "Tarih yok" (hücre dar olduğu için kısa).
4. Uygulanamaz adım: işaret boş, tarih yerinde "U.Y."; sayılara girmez.
5. Eşleştirilmemiş adım: işaret boş, tarih yerinde "—"; sayılara girer.
6. Bütün adımları uygulanamaz olan fazın başlığında "U.Y." yazar.
7. Şablona yeni sütun, logo ya da imza eklenmez.
8. Ana projede her doz (alt proje) aynı dosyada ayrı sayfadır, sayfa adı doz adıdır. Alt proje tek başına seçilirse kendi dosyası çıkar.

### Durum Raporu (PDF)

- **Yöntem:** A4 dikey, Electron printToPDF; grafikler SVG ya da HTML. IBM Plex Sans dosyaya gömülür.
- **İçerik:** "Genel özet ve proje sayfaları" (seçili gelir) ya da "Yalnızca genel özet". Tek proje seçiliyse genel özet çıkmaz, yalnızca o projenin sayfası çıkar ve İçerik sorulmaz.
- **Alt bilgi:** Solda küçük ve soluk gri "ARGE Proje Takip Programı · Design by Barbaros ÇELİK" (7 pt, kalın ya da renkli değil), sağda "Sayfa 1 / 30".

1. **Genel özet:** Özet cümlesi; dört kutu (Toplam proje, Ortalama genel ilerleme, Geciken görevi olan proje, Bekleyen sipariş); Duruma göre projeler (tek renk çubuk, sayılarıyla); En çok geciken 5 proje; bütün projelerin tablosu. Sütunlar: Proje, Tür, Öncelik, Durum, Genel ilerleme, Milestone (10/16), Geciken, Sıradaki adım, Hedef bitiş. Sıra önceliğe, sonra ada göre; önceliği belirlenmemiş olanlar sonda. Tablo sonraki sayfaya geçerse başlığı yinelenir.
   - Ortalamaya İptal edildi durumundaki ve ilerlemesi "—" olan projeler girmez.
2. **Proje sayfası:** Durum, Öncelik, Tür, Formülasyon, Analitik, Hedef bitiş; özet kutusu; iki ilerleme çubuğu; Milestone faz şeridi (programdaki renkler); Geciken görevler; Devam eden ve sıradaki görevler (en çok 5, önce devam edenler); Bekleyen siparişler (en çok 5, tahmini geliş tarihine göre); Son açıklamalar.
   - Bir proje bir sayfadır. Geciken görevler en çok 5 satırdır; fazlası "ve 3 görev daha" yazılır, siparişte de aynıdır. Uzun açıklama sayfaya sığmazsa sonuna "…" konur. Boş bölüm "Yok" yazar.
3. **Özet cümleleri** hazır kalıptır, yorum içermez ve ek uyumu gerektirmeyecek biçimde yazılır: "28 proje: 15 devam ediyor, 5 tamamlandı. Geciken görevi olan 6 proje var, en uzun gecikme 41 gün (…)." · "Genel ilerleme %73. Geciken 1 görev var, en uzun gecikme 10 gün. Sıradaki Milestone adımı: … (plan 01.01.2027)." Geciken yoksa "Geciken görev yok."
4. **Gecikme** = bugün − planlanan bitiş (tamamlanmamış, uygulanabilir görev). Durumu Tamamlandı ya da İptal edildi olan projede gecikme sayılmaz.
5. **Ayrıntılar (24.12.2026 21:10, RAP-13):**
   - Özet cümlesinde yalnızca "devam ediyor" ve "tamamlandı" sayıları yazar; 0 olan yazılmaz, ikisi de 0 ise "28 proje."
   - Durumu girilmemiş proje varsa "Duruma göre projeler"in en altına "Durum girilmemiş" satırı eklenir.
   - En çok geciken 5 proje: en uzun gecikmeye, eşitlikte geciken görev sayısına göre.
   - Geciken görevler en uzun gecikmeden başlar. İlk 5'e sığmayanlar yalnızca "ve 3 görev daha" sayısında yer alır, öteki tabloda yinelenmez.
   - Devam eden ve sıradaki görevler: Devam ediyor, Beklemede, Başlamadı sırasıyla; her birinde planlanan bitişi erken olan önce, tarihsiz sonda.
   - Bütün adımlar bittiyse "Bütün Milestone adımları tamamlandı."; uygulanabilir adım yoksa bu cümle yazılmaz. Tarih yoksa "(plan …)" yazılmaz. Yüzde "—" ise genel ilerleme cümlesi yazılmaz.
   - "Bekleyen sipariş" kutusuna İptal edildi durumundaki projelerin siparişleri girmez.
   - Geçmiş Hedef bitiş, Tamamlandı ya da İptal edildi olan projede kırmızı olmaz.
   - Çizimdeki "17 proje sonraki sayfada devam ediyor." yazısı kullanılmaz.
   - Proje sayfaları genel özetteki tabloyla aynı sıradadır.

## Günlük yedek ve otomatik temizlik (28.12.2026 08:36, Barbaros onaylı)

Ayrı yönetici programı (Kontrol Paneli) **yapılmayacak** (Barbaros, 28.12.2026 08:35). Eski tasarımı `docs/arsiv/kontrol_paneli_tasarimi.md` dosyasındadır, kodlama dayanağı değildir. Gerekli olan işler (yedek ve temizlik) kullanıcı programında yapılır. Bu belgenin başka yerinde Kontrol Paneli'ne bırakılmış bir iş görülürse aşağıdaki "Panelden kalan işler" geçerlidir.

### Günlük yedek

1. **Ne zaman:** Program ortak klasöre bağlandıktan sonra arkada bakar; `yedekler\` listesinde o günün tamamlanmış yedeği yoksa alır. Çakışmayı azaltmak için önce kısa rastgele bir süre bekler ve listeye yeniden bakar. İki bilgisayar aynı anda alırsa ikisi de geçerlidir. Kullanıcı beklemez, ekran ve kapanış gecikmez; kapanırsa yarım kalır, bir sonraki açılışta ya da başka bilgisayarda yeniden alınır.
2. **İçerik:** Tek zip dosyası; içindeki klasör düzeni ortak klasörle aynıdır. Bütün projelerin (çöptekiler dahil) geçerli son kayıtları, birleştirilmemiş dallar ve dayanakları, geçmiş, özetler ve `sistem\`. **Dokümanlar girmez;** onlar ikinci yedek yerine kopyalanır. Yalnızca `yedekler\` ve dokümanlar dışarıda kalır.
3. **Geçerlilik:** Zip yazıldıktan sonra geri okunup doğrulanır; "tamamlandı" kaydı en son yazılır. Zip 40 MB'ı geçecekse parçalara bölünür (WebDAV'da 50.000.000 bayttan büyük dosya okunamayabilir); bir projenin kayıtları aynı parçada kalır, sığmazsa bölünür. "Tamamlandı" kaydı bütün parçalar doğrulanınca yazılır ve parçaların adlarını taşır; bir parçası eksik yedek geçersizdir (28.12.2026 08:56, MIM-126). Bu kaydı olmayan yedek geçersizdir.
4. **Saklama:** 30 gün. Eskiler yeni yedek tamamlanınca silinir; en yeni 5 geçerli yedek yaşına bakılmadan kalır. Yarım kalan yedek 2 gün sonra silinir.
5. **Uyarı:** 3 gün ya da daha uzun süredir geçerli yedek yoksa sarı şerit, gerçek gün sayısıyla: "5 gündür yedek alınamadı. Son yedek: 23.12.2026." Hiç yedek yoksa gün, ortak klasörün kimlik kaydının tarihinden sayılır ve ikinci cümle yazılmaz; kimlik 3 günden yeniyse şerit çıkmaz. Yedek listesi okunamıyorsa (ağ yok) bu şerit çıkmaz. Program salt okunurken yedek denenmez. Program açık kalırsa saatte bir bakılır; gün değişmiş ve o günün yedeği yoksa alınır (28.12.2026 09:30, KP-162).
6. **Geri dönüş:** Programda düğmesi yoktur. Zip sıradan dosyalardan oluşur; gerektiğinde elle geri kopyalanır. Adımları `docs/YEDEKTEN_DONUS.md` dosyasında yazılır ve uydurma verili bir klasörde denenir. Bilgisayardaki yerel kopya daha yeniyse ekran ortak klasördekini gösterir, yerel kopya kendiliğinden ağa yazılmaz; gönderilmemiş değişiklik kaybolmaz, değer farklıysa sorulur (MIM-126). Yanlış girilen tek bir değer için yedek gerekmez, önceki değer Geçmiş sekmesindedir.

### İkinci yedek yeri: dokümanlar ve günlük yedeğin kopyası (28.12.2026 08:43, Barbaros onaylı)

1. **Yer:** Ortak klasörden ayrı bir ağ klasörü. Ayarlar ekranındaki "Yedek" bölümünden bir kez seçilir; altında gri "Bütün bilgisayarlar için geçerlidir." yazar. Yol `sistem\yedek_yeri` kaydında tutulur (repoya yazılmaz). Harfli sürücüden seçilirse tam ağ adresi saklanır. Ortak klasörün kendisi ya da içi ve bilgisayarın kendi diski seçilemez. Seçerken deneme dosyası yazılıp silinir; yazılamazsa "Bu klasöre yazılamıyor." Yer değiştirme onay ister; eski yerdeki dosyalara dokunulmaz. Seçilmemişse bu bölümdeki işler yapılmaz.
2. **Düzen:** Seçilen klasörde `ARGE_Takip_Yedek\<ortak klasör kimliği>\` altında `gunluk\` ve `dokumanlar\P-0012\`.
3. **Doküman eklenince:** "Projeye kopyala" bittikten sonra aynı kaynak dosyadan ikinci kopya arkada yazılır. Böylece ağdan okunamayan büyük dosya da yedeklenir (50 MB sınırına takılmadığı şirkette denenecek). İkinci kopyanın yazılamaması eklemeyi bozmaz; program açık kaldıkça ve sonraki açılışlarda, kaynak dosya aynı kaldıysa yeniden denenir.
4. **Günde bir kez:** Günlük yedeği alan bilgisayar, projelerin `dokumanlar\` klasörlerini yedekteki listeyle karşılaştırır; eksik ya da değişmiş (boyutu ya da tarihi farklı) dosyaları kopyalar. O bilgisayar ikinci yere yazamıyorsa atlar; o gün başka bir bilgisayar tamamlar. "Tamamlandı" kaydı en son yazılır.
5. **Hiçbir doküman kopyasının üzerine yazılmaz.** Kopya yalnızca, doküman programdan kaldırılıp 30 gün geçince silinir (Dokümanlar sekmesi 5). Değişmiş doküman tarihli yeni adla yazılır ("Rapor (2026-12-28).docx"). Çöpe taşınan projenin dokümanlarının kopyası kalır. Kopyadan sonra boyut karşılaştırılır; listeye geçmeyen dosya yarım sayılır, yeniden kopyalanır. "~$" ile başlayan geçici dosyalar alınmaz.
6. **Ağdaki dosyaya bağlantı** olan dokümanlar yedeklenmez; dosya kendi yerindedir.
7. **Günlük yedek** zip'i doğrulandıktan sonra `gunluk\` altına da kopyalanır; saklama kuralı aynıdır.
8. **Yedek bölümünde görünen:** yer, son günlük yedek, son doküman yedeği ve varsa "2 dokümanın yedeği alınamadı" ile adları.
9. **Uyarı:** Yer seçilmiş ve 7 gündür doküman yedeği tamamlanmamışsa sarı şerit: "7 gündür doküman yedeği alınamadı." Aynı anda günlük yedek uyarısı da varsa tek şeritte yazar.
10. Temizlik (aşağıda) yalnızca ortak klasördeki günlük yedeğe bağlıdır; ikinci yere ulaşılamaması temizliği durdurmaz.
11. **"Yedek" bölümünün görünümü (28.12.2026 08:58, ARY-35):**
    - Beyaz kart: "İkinci yedek yeri" kutusu ve "Klasör seç" (seçiliyse "Değiştir"), gri "Bütün bilgisayarlar için geçerlidir."; "Son günlük yedek: 28.12.2026 08:12", "Son doküman yedeği: 28.12.2026 08:15" (alınmadıysa "Henüz alınmadı"). Alınamayan dokümanların en çok 10 adı, sonra "ve 3 doküman daha".
    - **Seçilmemişken:** Kutuda gri "Seçilmedi", altında "Seçilmezse dokümanlar yedeklenmez, günlük yedek yalnızca ortak klasörde durur."; "Son doküman yedeği" satırı görünmez.
    - **Seçerken** düğmede "Deneniyor…". Olmazsa eski yer kalır ve nedeni yazar: "Bu klasöre yazılamıyor.", "Ortak klasörün kendisi ya da içi seçilemez.", "Bilgisayarın kendi diski seçilemez, ağdaki bir klasörü seçin."
    - **Değiştirme onayı** (ilk seçimde sorulmaz): "Yedek yeri değiştirilsin mi?" · "Bundan sonraki yedekler yeni yere alınır. Eski yerdeki dosyalara dokunulmaz." · "Değiştir".

### Haftalık Excel kopyası (28.12.2026 14:50, Barbaros onaylı)

Amaç: Program açılmazsa Barbaros'un elinde Excel'de çalışan güncel Proje Raporu bulunsun.

1. **Ne:** Projelerin Proje Raporu Excel'i (Excel'de çalışan ve geri aktarılabilen dosya). Arşivdekiler dahil, çöp kutusundakiler hariç. Milestone ve Durum Raporu kopyalanmaz.
2. **Ne zaman:** Son tamamlanmış kopyadan 7 gün geçtiyse, günlük yedeği alan bilgisayar yedekten sonra yapar. Yarıda kalırsa kalan projeler sonraki açılışta sürer.
3. **Yalnızca değişenler:** Son kopyasından beri kaydı değişmeyen projenin dosyası yeniden üretilmez.
4. **Yavaşlatmaz:** Projeler teker teker ve aralıklarla, ekrandan ayrı bir işlemde hazırlanır. Kullanıcı rapor alıyor ya da Excel aktarıyorsa bekler. Kapanışı geciktirmez. 0.3.0 ya da özelliğin geldiği sürümün denemesinde 14 projeyle toplam süre ve ekranın takılıp takılmadığı ölçülür.
5. **Yer:** Ortak klasörde `yedekler\excel\`, dosya adı `Proje Raporu - <proje adı> - <proje no> - YYYY-AA-GG.xlsx`. İkinci yedek yeri seçiliyse oraya da kopyalanır (`excel\`). İkinci yere ulaşılamaması ilk kopyayı bozmaz.
6. **Saklama:** Proje başına en yeni 4 dosya. En yeni dosya hiçbir zaman silinmez. Program yalnızca kendi yazdığı ve **o günden beri değişmemiş** (boyutu ve tarihi aynı) dosyayı siler; birinin içinde çalıştığı dosyaya dokunmaz.
7. **Görünen:** Ayarlar › Yedek bölümünde "Son Excel kopyası: 28.12.2026"; hiç alınmadıysa "Henüz alınmadı". Ayrı uyarı şeridi yoktur.

### Otomatik temizlik (kritik)

Gerekçe: Her kayıt yeni dosyadır. Şirket ağında 100 dosyanın listesi 0,2–0,5 sn sürdü; program özet klasörünü ve açık projeyi kısa aralıklarla listeler. Dosyalar birikirse yavaşlar (ne kadar yavaşlayacağı ölçülmedi).

1. **Ne zaman:** O günün yedeğini alan program, yedek **doğrulanıp tamamlandıktan sonra** yapar. Yedek yoksa ya da geçersizse o gün temizlik yoktur.
2. **Ne silinir:** İki koşul birlikte aranır.
   | Kayıt | Her zaman kalan |
   | --- | --- |
   | Özetler ve geçmiş bölümleri | Son 5 revizyon **ve** son 2 gün |
   | Projenin öteki bölümleri | Son 10 revizyon **ve** son 30 gün |
   Yaş, kaydın içindeki tarihe göredir.
3. **Hiç silinmeyenler:** her bölümün geçerli son kaydı; birleştirilmemiş dallar ve onların dayanakları; dönüşümden önceki yedek kayıt; bozuk ya da okunamayan kayıtlar; dokümanlar (programdan kaldırılmış kopyalar dışında; Dokümanlar sekmesi 5); `sistem\` kayıtları; tanınmayan adlı dosyalar.
4. **Emin olunmayan yerde silinmez:** Klasör listesi tam okunamadıysa ya da bölümün dayanak zinciri çözülemiyorsa o bölüm atlanır. Bilgisayarın saati, ortak klasördeki en yeni kaydın tarihinden 2 günden fazla ilerideyse o gün temizlik yapılmaz (yanlış saat bütün kayıtları eski gösterebilir).
5. **Miktar:** Bir günde en çok 2.000 dosya, arkada ve aralıklarla. Program kapanırsa durur, ertesi gün sürer. Dosya başka bilgisayarca silinmişse hata sayılmaz.
6. **Öteki bilgisayarlar:** Listede görünen dosya okunurken yoksa hata gösterilmez, liste yenilenir.
7. **Uzun süre bağlanmamış bilgisayar:** Bekleyen değişikliğin dayanağı silinmişse "Ortak değeri bilinmeyen alanlar" kuralı uygulanır: farklı alanlar kullanıcıya sorulur, bilgi kaybolmaz.
8. Kullanıcıya bir şey gösterilmez.
9. **Hız denemesi:** 0.3.0 şirkette denenirken özet klasörünün listelenme süresi, az ve çok dosyayla ölçülür. Sonuca göre 2. maddedeki sayılar yeniden ele alınır.

### Kişi listesi

"Kişileri düzenle" penceresi **yapılmayacak** (Barbaros, 28.12.2026 09:20; MIM-130). Ortak klasördeki `kisi_listesi` kaydı olduğu gibi kalır ve ad önerir. Listede olmayan ad alana serbestçe yazılır. Programda düzenleme ekranı yoktur.

### Panelden kalan işler

- **Şablon, Milestone bağlantıları, seçenek listeleri:** Değişiklik yeni program sürümüyle gelir. Bir projeye özel ekleme kullanıcı programında zaten yapılır.
- **Yeni sürüm:** Zip'i Barbaros dağıtır. Programda sürüm bildirimi, zorunlu güncelleme, bakım modu ve duyuru yoktur. Eski program, tanımadığı yeni biçimdeki kayda yazmaz (veri biçimi kuralı geçerlidir).
- **Ortak klasör yolu:** İlk açılışta bir kez sorulur (F2-04), öyle kalır. Yeni sürümde yeniden sorulmaz: "Ortak klasörün hatırlanması ve seçimin denetlenmesi" (28.12.2026).
- **Kalıcı silme:** Yoktur; projeler çöp kutusunda durur. Numara klasörden okunabildiği için `son_proje_no` kaydı yazılmaz.
- **Yarım kalan proje ve bozuk kayıt:** Program yarım projeyi göstermez, bozuk kaydın yerine son geçerli kaydı kullanır; bugünkü davranış sürer.
- **Dokümanların yedeği:** "İkinci yedek yeri" bölümünde.

## Uzaktan çalışma durumu kontrolü (Önerim)

- Public bir GitHub reposunda (örneğin `barbaroscelik07/arge-durum`) tek bir dosya bulunur ve içinde yalnızca `OK` ya da `OFF` yazar. Bu dosyayı sizin adınıza ajanlar değiştirir.
- Program haftada bir bu dosyayı okur. `OFF` görürse bekleyen kayıtları tamamlar ve kapanır. İnternet erişimi yoksa çalışmaya devam eder.
- Bu kontrol sırasında dışarıya hiçbir veri gönderilmez, yalnızca okuma yapılır.

## Ajan mimarisi ve GitHub (Önerim)

Ajanların ortak belleği GitHub reposudur. Commit, PR ve workflow işlerini ajanlar yapar. Sizin yapacaklarınız üç şeydir: "KODLA" demek, EXE'yi iş bilgisayarında denemek ve sonucu bildirmek.

### Repolar

- `barbaroscelik07/arge-proje-takip` (private): iki programın kodu ve dokümanları tek repoda.
- `barbaroscelik07/arge-durum` (public): yalnızca OK/OFF dosyası.

Repo adları önerimdir; siz oluşturup yetki verdiğinizde kesinleşir.

### Repo düzeni

```
arge-proje-takip/
  CLAUDE.md               tüm ajanların ortak kuralları
  ajanlar/                her ajanın talimat dosyası (Mimar yazar)
  docs/
    TASARIM.md            bu doküman
    KARARLAR.md           tarihli karar günlüğü
    YOL_HARITASI.md       fazlar ve 2–5 dakikalık adımlar
    DEVIR.md              son durum ve sıradaki adım
    DENETIM.md            denetim listesi
    arayuz_referans.png   Barbaros'un arayüz örneği
  ortak/
    veri/                 veri katmanı, hesaplar ve varsayılan şablon v1
    arayuz/               tema, ikonlar, ortak bileşenler
    raporlar/             raporlar, Excel aktarımı ve MILESTONE şablon dosyası
  kullanici_programi/
  kontrol_paneli/
  testler/
  .github/workflows/      test.yml, build.yml
```

### Roller

Baş tasarımcı ve Mimar kod yazmaz, kod da okumaz. Kod hakkında bilmeleri gereken her şeyi Denetleme ajanının sade Türkçe raporundan öğrenirler.

| Ajan | Görevi | Kod |
| --- | --- | --- |
| Baş tasarımcı (bu sohbet) | Barbaros ile birlikte tasarım ve kararlar; TASARIM.md ve KARARLAR.md | Yazmaz, okumaz |
| Mimar | Ajanları kurar: her ajanın talimat dosyası ve çalışma sınırları; yol haritasını 2–5 dakikalık adımlara böler | Yazmaz, okumaz |
| Koordinatör | Adımları ilgili geliştiriciye verir, ajanlar arası istekleri taşır, DEVIR.md'yi tutar, onaylanan PR'ı birleştirir | Yazmaz, okumaz |
| Kullanıcı programı ajanı | Kullanıcı programının ekran mantığı; ortak veri katmanı ve hesapların sahibi | Yazar |
| Arayüz ajanı | Tema, ikonlar ve iki programın ortak görsel bileşenleri: kenar menü, özet kartlar, tablo, durum etiketleri, ilerleme çubukları | Yazar |
| Raporlama ajanı | Üç rapor ve Excel aktarımı | Yazar |
| Denetleme ajanı | Her PR'ı tasarıma, denetim listesine ve test sonucuna göre inceler, sonucu sade Türkçe raporlar | Okur, yazmaz |
| GitHub Actions | Testleri çalıştırır; sürümde EXE derler ve Release yayımlar | — |

**Önerim — klasör sahipliği:** Her klasörün tek bir sahibi olur. `ortak/veri` kullanıcı programı ajanına, `ortak/arayuz` arayüz ajanına, `ortak/raporlar` raporlama ajanına aittir. Bir ajan başka bir ajanın klasörünü değiştirmez; değişiklik gerektiğinde isteğini Koordinatör üzerinden klasörün sahibine iletir. Gerekçe: Dört ajan aynı dosyaları değiştirirse çakışmalar ve birbirini bozan değişiklikler ortaya çıkar.

**Önerim — Excel aktarımı:** Bu işi raporlama ajanına verdim, çünkü Excel okuma ve yazma aynı kütüphanelerle yapılıyor.

**Önerim — tek denetleme rolü:** Her kodlama ajanı için ayrı bir denetleme ajanı kurulmaz; tek bir denetleme rolü olur. Ancak her PR için yeni bir oturum açılır ve bu oturum repodaki sabit `DENETIM.md` listesine göre çalışır. Gerekçeler:

- Bütün kod aynı ölçütlerle denetlenir. Ayrı denetçiler, aynı veri katmanını kullanan kodları farklı ölçütlerle değerlendirebilir.
- Hataların çoğu parçaların birleştiği yerlerde (veri katmanı, raporlar, arayüz) çıkar. Tek bir alana bakan denetçi bu noktaları göremez.
- Bağımsızlık, ajan sayısıyla değil, kodu yazmamış yeni bir oturumla sağlanır.
- Ajan sayısı az olursa Koordinatör'ün yükü de azalır.

![Ajan iş akışı](gorseller/ajan_akisi.png)

Akışta sizin olduğunuz yalnızca iki kutu var: işi başlatmak ve EXE'yi işte denemek. Geri kalan her adımı GitHub üzerinde ajanlar yürütür.

### Bellek kuralı

Her oturum başında `CLAUDE.md` ve `DEVIR.md` okunur, oturum sonunda `DEVIR.md` güncellenir. Alınan her karar `KARARLAR.md` dosyasına tarihle yazılır. Bu sayede yeni bir ajan önceki konuşmayı bilmeden kaldığı yerden devam edebilir.

### Sınır

GitHub Actions testleri şirketin gerçek ağ klasörünü taklit edemez. Ağ davranışı (kilit, ad değiştirme, iki bilgisayardan aynı anda yazma) yalnızca sizin şirkette yapacağınız denemelerle doğrulanabilir.

## Geliştirme fazları (Önerim)

İlk iş, şirket ağında işe yaramayabilecek her şeyi küçük bir test EXE'siyle denemek olacak. Bu adım geçilmeden asıl programa başlanmayacak. Excel aktarımı erken fazda yer alıyor, çünkü sonraki adımlar gerçek proje verinizle test edilecek.

1. **Faz 0 – Altyapı testi:** Küçük bir Electron test programı hazırlanır. Program açılışta ağ klasörünün yolunu sorar ve şunları ölçer:
   - Klasör olarak dağıtılan program ve portable EXE `C:\ARGE_Takip\` klasöründen açılıyor mu?
   - Ağ klasöründe okuma, yazma, kilit dosyası ve ad değiştirme çalışıyor mu?
   - İki bilgisayardan aynı anda yazma sorunsuz mu?
   - Yan klasöre geçerek güncelleme çalışıyor mu?
   - MILESTONE.xlsx şablonuna değer yazıldığında faz okları korunuyor mu?
   - GitHub'daki durum dosyası okunabiliyor mu?
   - 100 proje özetini okumak ne kadar sürüyor?
2. **Faz 1 – Veri katmanı:** Klasör yapısı, kayıt/kilit/çakışma kuralları, geçmiş kaydı, varsayılan şablon v1.
3. **Faz 2 – Kullanıcı programının çekirdeği:** Proje oluşturma, tablo görünümü, proje kartı, görevler, ilerleme ve Milestone hesabı.
4. **Faz 3 – Excel aktarımı:** Tek dosya, çift dosya ve toplu aktarım.
5. **Faz 4 – Raporlar:** Sırasıyla Milestone (birebir), Proje Raporu ve Durum PDF'i.
6. **Faz 5 – Yedek ve temizlik:** Kullanıcı programında (28.12.2026; Kontrol Paneli kapsamdan çıktı).
7. **Faz 6 – Görünümler:** Genel bakış, Kanban, Gantt, takvim, tedarik ekranı, ana ve alt proje.
8. **Faz 7 – Tamamlama:** Bildirimler, durum kontrolü, kişiselleştirme ve son testler.

Her faz 2–5 dakikalık adımlara bölünüp `YOL_HARITASI.md` dosyasına yazılacak.

## WebDAV kararları (14.12.2026, Faz 0 sonuçları)

Faz 0'da ortak klasöre yalnızca WebDAV ile erişilebildiği görüldü (`\\<sunucu>\DavWWWRoot\...`). Okuma, yazma, kilit dosyası ve MILESTONE şablonu çalışıyor. Programın `.json` dosyası yazması ve dosya adı değiştirme çalışmıyor; Gezgin ile kopyalamada `.dll` ve `.json` dosyaları gitmiyor. Sebebi doğrulanmadı. Bu bölüm, önceki bölümlerle çeliştiği yerde geçerlidir.

1. **Önce tanı testi:** Test programına bir tanı testi eklenir. Bu test farklı uzantıları (`.json`, `.dat`, `.txt` vb.) ve farklı yazma yollarını (üzerine yazma, yeni adla yazma, ad değiştirme, silme) dener. Revizyon numaralı dosya yöntemini dener. 100 dosyayı okuma süresini ölçer ve Electron'un ağ işleviyle durum dosyasının okunup okunamadığını dener. Bu test yeni bir test sürümüyle şirkette çalıştırılır.
2. **Veri dosyaları:** İçerik JSON kalır. Uzantı, tanı testinde çalışan uzantıya göre seçilir. Kayıt ad değiştirmeye dayanmaz. Önerilen yöntem şöyledir: Her kayıtta adında revizyon numarası olan yeni bir dosya yazılır, okuyan program en yüksek numaralıyı alır, eski revizyonlar düzenli olarak silinir. Kilit dosyası yöntemi aynen kalır. Kesin yöntem tanı sonucuna göre belirlenir.
3. **(28.12.2026'da kaldırıldı)** Yarı otomatik güncelleme: Kontrol Paneli yeni sürümü ağa bir zip dosyası ve bir sürüm dosyası olarak yükler. Kullanıcı programı açılışta sürüm dosyasını okur ve "Yeni sürüm var" bildirimi gösterir. Bildirimdeki "İndir" düğmesi zip dosyasını tarayıcıda açar; kullanıcı zip'i indirip `C:\ARGE_Takip\` klasörüne açar. Kısa talimat bildirimde yazar. Program kendini otomatik güncellemez. Eski sürüm, yeni şemalı veriye yazamaz ve güncelleme yapılmasını ister. Önceki bölümdeki "çalışan EXE'nin yerini değiştirme" yöntemi kullanılmaz.
4. **Durum dosyası:** Haftalık durum kontrolü Electron'un ağ işleviyle yapılır, böylece Windows ara sunucu ayarı kendiliğinden kullanılır (doğrulanmadı, tanı testinde denenir). Bu işe yaramazsa ikinci seçenek olarak ayarlardan bir ara sunucu adresi girilir.
5. **Dağıtım biçimi:** Klasör sürümü kesinleşti. Portable EXE kullanılmaz; açılışı yaklaşık 30 saniye sürüyor ve indirirken SmartScreen'e takılıyor.

Risk: Tanı testi WebDAV'da güvenilir bir kayıt yöntemi bulamazsa, IT'den normal ağ yolu (SMB) istenir.

### Tanı sonucu kararları (15.12.2026)

Tanı testinde yalnızca `.json` uzantısı çalışmadı (EIO hatası). `.dat`, `.txt`, `.bin`, `.lock` ve uzantısız dosyalarda okuma, yazma, ad değiştirme ve silme çalıştı. Revizyon yöntemi de çalıştı. Durum dosyası Electron'un ağ işleviyle okundu, Node.js ile okunamadı. Yazma dosya başına 0,6–2,5 sn, okuma 30–80 ms, 100 dosyayı okuma 6,7–8,3 sn sürdü. Bu bölüm yukarıdaki maddeleri kesinleştirir.

1. **Uzantı:** Veri dosyaları `.dat` uzantılıdır, içerik JSON'dur.
2. **Kayıt yöntemi:** Revizyon numaralı dosya yöntemi kesinleşti. Her kayıt adında revizyon numarası olan yeni bir dosya yazar, okuyan program en yüksek numaralı geçerli dosyayı alır, eski revizyonlar düzenli olarak silinir. Ad değiştirme `.dat` dosyalarında çalışsa da tasarım ona dayanmaz.
3. **Eşzamanlı yazma testi (v0.0.4):** İki bilgisayarın aynı anda kilit dosyası almaya ve aynı `.dat` dosyasına yazmaya çalıştığı bir test yapılır. Test, kaybolan ya da çift yazılan kayıt olup olmadığını gösterir. Aynı sürümde, dosyaların değişme tarihleriyle birlikte klasör listesinin ne kadar sürede alındığı da ölçülür. Barbaros testi iki bilgisayarda aynı anda çalıştırır.
4. **Açılış ve yenileme:** Proje özetleri tek bir dosyada toplanmaz; herkesin aynı dosyaya yazması kuyruk ve çakışma yaratır. Program özetlerin bir kopyasını kendi bilgisayarında tutar. Açılışta liste yerel kopyadan hemen gösterilir; ağdan yalnızca değişen dosyalar okunur ve liste arkadan güncellenir. Değişen dosyaların nasıl bulunacağı v0.0.4'teki klasör listesi ölçümüne göre belirlenir (doğrulanmadı). Yerel kopya yalnızca hız içindir; asıl veri her zaman ağdaki dosyalardır.
5. **Kilit süre aşımı:** Yazma birkaç saniye sürebildiği için kilit süre aşımı ve kilit yenileme aralığı bu süreye göre ayarlanır. Değerler v0.0.4 ölçümüne göre Mimar tarafından önerilir. Kayıt arkada yapılır, kullanıcı beklemez.

### Kilitsiz kayıt yöntemi (15.12.2026, v0.0.4 sonucu)

v0.0.4 testinde kilit dosyası WebDAV'da işe yaramadı: bir bilgisayar 94 saniyede hiç sıra bulamadı, takılan kilit de ad değiştirme hatası (EIO) yüzünden düşürülemedi. Veri kaybı görülmedi. 100 dosyalık klasörün listesi değişme tarihleriyle 0,2–0,5 sn'de alındı; ancak üzerine yazılan bir dosyanın yeni tarihi 10 sn içinde listede görünmedi (sebebi doğrulanmadı). Bu bölüm, tasarımdaki kilit dosyasıyla ilgili bütün maddelerin ve yukarıdaki 5. maddenin yerine geçer.

1. **Kilit yok:** Kilit dosyası kullanılmaz. Kilit süre aşımı ve yenileme ayarı da yoktur.
2. **Her kayıt yeni dosya:** Her kayıt yeni bir dosya yazar: `<bölüm>_r<n>_<rastgele>.dat`. Hiçbir dosyanın üzerine yazılmaz, hiçbir dosyanın adı değiştirilmez.
3. **Kaydın dayanağı:** Her kayıt dosyası, hangi kaydın üzerine yapıldığını (dayanak dosyanın adını) içinde taşır.
4. **Okuma:** Program en yüksek n'li dosyayı esas alır. En son kayda dayanak zinciriyle bağlanmayan bir dosya varsa (aynı n'li iki dosya ya da daha düşük n'li ama birleştirilmemiş bir kayıt) bu bir çakışmadır.
5. **Çakışmada birleştirme:** Program iki kaydı ortak dayanaklarıyla karşılaştırır. Farklı alanlar değiştiyse değişiklikleri kendisi birleştirip yeni bir kayıt yazar. Aynı alan iki kişi tarafından değiştiyse kullanıcıya iki sürümü gösterip sorar. Hiçbir kayıt sessizce kaybolmaz.
6. **Eski kayıtların silinmesi:** Eski kayıtlar, en son kayıttan belirli sayıda geride kalınca silinir. Birleştirilmemiş bir dal ve onun dayanağı, birleştirme yapılmadan silinmez.
7. **Değişiklikleri bulma:** Program değişme tarihine bakmaz; listede yeni bir dosya adı görülmesine bakar. Açılışta yerel kopya hemen gösterilir, klasör listesi alınır ve yalnızca yeni adlı dosyalar okunur. Liste belirli aralıklarla yenilenir. Yeni bir dosyanın listede ne kadar sürede göründüğü doğrulanmadı; Faz 1'de normal kullanımda görülecek, Barbaros'tan ayrı test istenmez.

### Çakışma sorusunun etiketleri (22.12.2026, MIM-45)

1. Program bu bilgisayarda yazdığı kayıtların adlarını yalnızca bilgisayarda, yerel özet kopyasıyla aynı yerde kalıcı tutar. Ortak klasöre kişi ya da bilgisayar bilgisi yazılmaz.
2. Dallardan birini bu bilgisayar yazdıysa soru "Sizin değeriniz / Diğer değer" etiketleriyle sorulur.
3. Dalları bu bilgisayar yazmadıysa (ya da yerel bilgi silindiyse) soru yine sorulur, etiketler tarafsızdır: "Değer 1 · kaydedildi GG.AA.YYYY SS:DD / Değer 2 · kaydedildi GG.AA.YYYY SS:DD". Bilgisayar saatleri farklı olabileceği için "önce / sonra" sözcükleri kullanılmaz.
4. Soru proje açılınca sorulur. Birden fazla alan varsa pencere alan alan sırayla açılır; birleşik kayıt hepsi seçilince yazılır. "Sonra karar ver" denirse hiçbir şey yazılmaz, soru sonra baştan sorulur. Geçmiş bölümleri ve içeriği aynı olan iki dal sorusuz birleşir.
5. **Alanın adı (23.12.2026, MIM-76):** Pencere, alanı kullanıcının ekranda gördüğü adla yazar: "<bölüm ya da sekme> · <alan>" (ör. "Genel Proje Bilgileri · Doz"). Tablo satırında satırın adı araya girer (ör. "Tedarik · C18 kolon · Durum", "Görevler · 17 Pivotal BE çalışması · Durum"); satırın adı boşsa "adsız satır" yazar. İç yol ve teknik kod hiçbir pencerede gösterilmez. Geçmiş sekmesi de aynı görünen adları kullanır.

### Faz 1 öncesi kararlar (15.12.2026, MIM-15)

1. **Değişiklik geçmişi:** Tek bir `gecmis.jsonl` dosyası kullanılmaz; ekleme de dosyanın tamamını yeniden yazdığı için "üzerine yazılmaz" kuralıyla çelişir. Geçmiş, diğer bölümlerle aynı yöntemle yazılan ayrı bir bölümdür. Dosya zamanla büyümesin diye her proje için yıl başına bir geçmiş bölümü tutulur (`gecmis_2026` gibi). Çakışmada iki listenin birleşimi alınır, kullanıcıya soru sorulmaz. Her kayıtta arkada iki dosya yazılır.
2. **Özetlerin yeri:** Bütün projelerin özetleri tek bir `ozetler\` klasöründe, proje başına bir bölüm olarak tutulur. Böylece değişiklikleri bulmak için tek klasör listesi yeter. Özet proje verisinden üretildiği için çakışmada soru sorulmaz; özet proje verisinden yeniden üretilir.
3. **Eski kayıt sayısı:** Kurallar "Otomatik temizlik" bölümündedir (28.12.2026).
4. **Dönüşüm yedeği:** Şema dönüşümünden önceki son kayıt yedek sayılır ve temizlikte silinmez. Ayrı bir yedek dosyası yazılmaz.
5. **Birleştirme kaydı:** Otomatik ya da kullanıcı kararıyla yapılan birleştirmenin kaydı iki dayanak taşır; zincir iki dalı böyle bağlar.
6. **Ortak değeri bilinmeyen alanlar (15.12.2026, MIM-17):** Birleştirmede her alanın ortak dayanaktaki değerine bakılır. Bu değer şu durumlarda bilinmez:
   - İki dalın ortak dayanağı yoktur. Örneğin iki bilgisayar bir bölümün ilk kaydını aynı anda yazmıştır ya da zincirde bozuk veya okunamayan bir kayıt vardır.
   - Birden fazla en yakın ortak dayanak vardır (çapraz birleştirme) ve bunlar o alanda farklı değer taşır. Hepsi aynı değeri taşıyorsa o değer ortak değer sayılır.

   Ortak değeri bilinmeyen bir alanda iki taraf aynıysa o değer alınır. Alan yalnızca bir tarafta doluysa dolu olan alınır. İki taraf farklıysa kullanıcıya sorulur. Geçmiş bölümünde birleşim, özetlerde yeniden üretme kuralı aynen geçerlidir. Bunun bilinen bir bedeli var: Bir tarafta silinmiş bir satır ya da alan geri gelebilir. Veri kaybından daha güvenli olduğu için bu kabul edilmiştir. Bozuk kayıt otomatik olarak silinmez ve üzerine yazılmaz.

### Proje numarası kuralı (21.12.2026, MIM-21)

1. **Numara yeniden kullanılmaz:** Bir projeye verilen numara, proje çöp kutusuna taşınsa ya da kalıcı olarak silinse bile başka bir projeye verilmez. Aradaki boş numaralar doldurulmaz.
2. **Yeni numara:** `projeler\`, `cop_kutusu\` ve `ozetler\` içindeki numaralar ile `sistem\` altındaki `son_proje_no` kaydının en büyüğü alınır, bir fazlası verilir. Klasör ya da kayıt henüz yoksa 0 sayılır. Var olduğu halde okunamıyorsa numara verilmez, proje oluşturulmaz ve kullanıcı uyarılır.
3. **(28.12.2026: Kalıcı silme olmadığı için bu kayıt yazılmaz; varsa okunur.)** Eski kural: Kayıt, kalıcı silmeden hemen önce o andaki en büyük numarayla yazılır (2. maddedeki dört kaynağın en büyüğü). Kayıt yazılamazsa kalıcı silme yapılmaz. Kullanıcı programı bu kaydı yalnızca okur; proje oluştururken yazmaz. Numara ancak kalıcı silmede klasörlerden kaybolduğu için bu yeterlidir.
4. **Kayıt küçülmez:** Kayıt, diğer bölümlerle aynı kilitsiz yöntemle yazılır; çakışmada soru sorulmaz, büyük olan alınır. Yedekten geri yüklemede de geri yüklemeden önceki en büyük numara korunur.
5. **Geri yükleme:** Çöp kutusundan geri yüklenen proje kendi numarasıyla döner. Çöpteki projenin klasörü yerinde ve kendi adıyla kaldığı için numarası okunabilir ("Projeyi çöp kutusuna taşıma").

### Genel bakış ekranının okuma yöntemi (21.12.2026, MIM-26)

1. **Açılış:** Ekran önce bilgisayardaki yerel özet kopyasını hemen gösterir, ağı beklemez.
2. **Hızlı güncelleme:** Sonra `ozetler\` klasörünün listesi alınır (tek liste), yalnızca yeni adlı özet dosyaları okunur ve ilgili satırlar yenilenir. Belirli aralıklarla yapılan yenileme de yalnızca bu tek listeyi kullanır.
3. **Özetin kendisi:** Bir projeye kayıt yapan program, o projenin özetini de yeniden üretip yazar. Bu yüzden özetler normalde günceldir.
4. **Güncellik kontrolü (F1-19a):** Proje başına klasör listesi gerektiren kontrol, her yenilemede yapılmaz. Program açıldığında bir kez, arkada ve projeler tek tek sırayla kontrol edilir. Ayrıca kullanıcının açtığı proje hemen kontrol edilir. Ekran bu kontrolü beklemez; düzeltilen özet geldiğinde ilgili satır yenilenir.
5. Proje başına klasör listesinin WebDAV'daki süresi doğrulanmadı; Faz 2 sürümünde normal kullanımda gözlenecek. Arkadaki kontrol uzun sürerse yalnızca yavaş tamamlanır, ekranı etkilemez.

## Ek kararlar (14.12.2026, eski karar kaydı incelemesi)

Eski projenin karar kaydı (K04–K73) incelendi. Bizim tasarımla örtüşmeyen ya da bizde eksik olan noktalar aşağıdaki gibi karara bağlandı. Çelişki olduğunda bu bölüm geçerlidir.

### Değişmeyen kararlarımız
- Görev–Milestone eşleştirmesi merkezidir; yalnızca yönetici değiştirir. Kullanıcı proje özelinde değiştiremez.
- Milestone 11 (Stabilite) görev 16 ve 20'ye bağlıdır; toplam 20 görev eşlidir.
- Arşivlenen projeler başka klasöre taşınmaz. Proje yerinde kalır, yalnızca durumu ve arşiv işareti değişir.

### Eklenenler
- **Program adı:** "ARGE Proje Takip Programı".
- **Menü modülleri:** Görevler, Takvim, Dokümanlar ve Raporlar, bütün projeleri kapsayan ayrı modüllerdir. Kaynaklar, Patent ve DMF/CEP ayrı modül değildir; bu bilgiler proje kartındadır.
- **Veri sürümü:** Her veri dosyası bir şema sürümü taşır. Program, şemayı dönüştürmeden önce yedek alır. Dönüşüm başarısız olursa eski veri olduğu gibi kalır. Eski sürüm bir program, kendisinden yeni şemalı veriye yazamaz; kullanıcıya güncelleme yapması gerektiğini söyler.
- **Ağ yolu:** İlk açılışta bir kez sorulur (28.12.2026).
- **Milestone ara durumları:** Programda her Milestone adımı şu durumlardan birinde gösterilir: Başlamadı, Devam ediyor, Tamamlandı, Uygulanamaz, Eşleştirilmemiş. Uygulanamaz adımlar Milestone ilerlemesinin paydasından çıkarılır. Excel çıktısı MILESTONE.xlsx ile birebir aynı kalır. Eşleştirilmemiş adımlar paydada kalır (22.12.2026, MIM-39): Böyle bir adım varken Milestone ilerlemesi %100 olmaz; Milestone ilerleme kartının alt yazısına ve Milestone sekmesinin üstüne "N adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar" yazılır. Kullanıcı programında yeni bir işlem yoktur; bağlantıyı yalnızca yönetici kurar (Şablon kuralları). Milestone adımına elle durum verilmez.
- **İlerlemede kenar durumlar:** Uygulanabilir görevi olmayan bir projede ilerleme %100 değil "—" gösterilir. Milestone'a bağlı bir görev silinirken uyarı çıkar. Grup başlıkları ilerlemede görev sayılmaz.
- **Durum açıklaması geçmişi:** Proje durum açıklamasının önceki halleri tarihleriyle saklanır. Raporda güncel açıklama yer alır.
- **Geri alma:** Ctrl+Z yalnızca kullanıcının kendi değişikliğini geri alır, başkasının değişikliğini ezmez.
- **Hata yalıtımı:** Tek bir projenin bozuk dosyası diğer projelerin açılmasını ve çalışmasını engellemez. Bozuk verinin üzerine otomatik yazılmaz.
- **Yedek güvenliği:** Son geçerli yedek otomatik olarak hiçbir zaman silinmez. Yedek konumu ağ klasöründen farklı bir yer olarak seçilebilir; aynı depodaki yedek, deponun tamamen kaybına karşı koruma sağlamaz.
- **Toplu işlem onayı:** Birden fazla projenin durumu ya da önceliği toplu değiştirilirken önce onay istenir.
- **Ana ve alt proje arşivi:** "Arşiv ekranı" 6.
- **Hata kayıtları:** Ortak klasöre hata kaydı yazılmaz; `hata_kayitlari\` klasörü tasarımdan çıkarıldı (28.12.2026, MIM-126). Var olan boş klasöre dokunulmaz.
- **Projeler arası bilgi kopyalama (isteğe bağlı, Faz 7):** Seçilen alanlar (örneğin API, patent, DMF, referans ürün) bir projeden diğerine önizleme ve onayla kopyalanabilir. Dolu alanlar onaysız ezilmez.

## Onaylanan noktalar

Kod yazımına geçmeden önce aşağıdaki maddelerin onaylanması ya da değiştirilmesi gerekiyor. Dokümandaki öteki "Önerim" maddeleri itiraz gelmezse kabul edilmiş sayılır.

- [x] Milestone 11 (Stabilite) tanımı: görev 16 ve 20'ye bağlı, görev 11 bağımsız.
- [x] Milestone bağlantıları merkezi olsun ve değişince bütün projelerde yeniden hesaplansın.
- [x] Milestone raporunda formül yerine sabit değer yazılsın.
- [x] MILESTONE.xlsx B3 hücresindeki yazım "ÜRÜN ADI:" olarak düzeltilecek.
- [x] Repo adları: `arge-proje-takip` (private) ve `arge-durum` (public).
- [x] IT `sistem\` klasörünü salt okunur yapamayabilir. Bu durumda kuralı yalnızca program uygular; risk kabul edildi.
- [x] Ağ klasörü yolu şimdilik gerekmiyor; Faz 0 test programı açılışta bu yolu soracak.
