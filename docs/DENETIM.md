# Denetim listesi

## Denetleme ajanının başlaması

Başlatma metni ve PR'ın nereden bulunacağı `docs/posta/README.md` dosyasındadır (KARARLAR.md 23.12.2026 13:54). Okuma listesi ve işlerin sırası `ajanlar/denetleme.md` dosyasındadır. Bir PR için ikinci bir Denetleme sohbeti ancak ilki silindiyse açılır; RET sonrası yeniden denetim aynı sohbette yapılır.

## Kapsam dışı ve değişmez kararlar

`docs/HEDEF.md` dosyasından kısaltılarak alındı; Denetleme ajanı HEDEF.md'yi ayrıca okumaz. HEDEF.md değişirse bu bölümü Mimar günceller.

Kapsam dışı (Barbaros açıkça istemedikçe yapılmaz; bunlara giren iş RET sebebidir):

- **K1** Sunucu, veritabanı sunucusu ya da bulut servisi.
- **K2** Kullanıcı girişi, kullanıcı hesabı, yetki sistemi ya da kimlik kaydı.
- **K3** Yapay zekâ kullanan ya da internete veri gönderen özellik (durum kontrolü hariç; o yalnızca okur).
- **K4** Web, mobil ya da macOS sürümü.
- **K5** E-posta, SMS ya da program dışı bildirim.
- **K6** Görev terminleri ve gecikmeler için bildirim (bunlar yalnızca ekranda görünür).
- **K7** Ar-Ge dışındaki departmanlar için özellik.

Değişmez kararlar (hiçbir ajan değiştiremez; zorlayan iş RET sebebidir):

- **S1** Milestone Excel raporu MILESTONE.xlsx ile birebir aynı düzende üretilir.
- **S2** Sunucu yok; veriler ortak ağ klasöründe, bölüm başına JSON. Hiçbir veri sessizce ezilmez.
- **S3** Teknoloji Electron, React, TypeScript ve Node.js; kurulum yok.
- **S4** Proje ilerlemesi = tamamlanan görev / uygulanabilir görev. Milestone, bağlı görevlerin tamamı bitince ✔ alır.
- **S5** Değişiklik geçmişinde kişi ya da bilgisayar kimliği yok.
- **S6** Sarı ve kırmızı yan yana gelmez. "Design by Barbaros ÇELİK" görünür, büyük harfe çevrilmez.
- **S7** Gerçek şirket verisi Barbaros'un onayı olmadan repoya konmaz.

## Liste

Bu listeyi Mimar yazar. Denetleme ajanı her PR'ı bu listeye, `docs/TASARIM.md` dosyasına ve GitHub Actions test sonucuna göre inceler. Kodlama ajanları da PR açmadan önce bu listeye bakar.

Her maddenin bir kodu vardır; Denetleme raporunda bulgular bu kodla yazılır. Bir madde PR'ın konusuyla ilgili değilse atlanır.

## A · Kapsam

- **A1** PR tek bir paketi kapsar ve paket ile adımları `docs/YOL_HARITASI.md` dosyasında yazılıdır. Paketteki bütün adımlar yapılmıştır. İşin commit'lere bölünüşü ve öteki biçim kusurları RET sebebi değildir (KARARLAR.md 23.12.2026 13:43).
- **A2** Paketteki her adımın "Bitti" koşulu ayrı ayrı sağlanmıştır.
- **A3** Tasarımda olmayan özellik, ekran, alan ya da ayar eklenmemiştir. Tasarım, `docs/TASARIM.md` ile birlikte orada bağlantısı verilen çizimlerdir. "Tasarımda yok" demeden önce ilgili çizim açılıp içindeki yazılara bakılır; çizim açılamıyorsa karar RET değil BEKLET'tir (KARARLAR.md 24.12.2026 16:45).
- **A4** Dal adı `adim/<faz>-<ilk adım no>-<kisa-ad>`, PR başlığı `F<faz>-P<no> · <paket adı>`, commit başlıkları `F<faz>-<no> · <adım adı>` biçimindedir. (Paket akışından önceki tek adımlı PR'lar `F<faz>-<no>` başlığını taşır.)
- **A5** PR açıklaması şablona göre, paketteki her adım için ayrı blokla doldurulmuştur. Doğrulanmamış bir bilgi "doğrulanmadı" diye işaretlenmiştir.
- **A6** İş, yukarıdaki kapsam dışı maddelerine (K1–K7) girmez ve değişmez kararlardan (S1–S7) hiçbirini zorlamaz.
- **A7** Programın içine giren her kütüphane tasarımda ya da `docs/KARARLAR.md` dosyasında yazılıdır. Yalnızca geliştirme sırasında kullanılan araçlar (derleme, test, paketleme) teknolojiyle uyumluysa bu maddeye girmez.
- **A8** Paketteki hiçbir adım, `docs/TASARIM.md` dosyasında ya da tasarım sayfasında yazılı olmayan şu kararlara kodlama ajanının kendi tahminiyle dayanmaz: yeni ekran ya da çizilmemiş ekran hali, yeni değer listesi, yeni alan, ekranlar arası çelişki, renk kuralları dışı renk. Böyle bir durum varsa karar BEKLET'tir. PR'da "Tasarımda yazılı olmayan küçük ayrıntılar" altında listelenen küçük etkileşim ve görünüm ayrıntıları (klavye, odak, hizalama, açılıp kapanma, onaylı renklerden çerçeve/zemin) onaylı A4 ekranlarına ve bileşenlere uymalıdır; uymayan bulgu olur (BT-024).

## B · Klasör sahipliği

- **B1** Değişen bütün dosyalar, PR'ı açan ajanın sahip olduğu klasörlerdedir (`ajanlar/` altındaki talimat dosyaları).
- **B2** `docs/` ve `ajanlar/` klasörlerinde değişiklik yoktur. İstisna (24.12.2026): Kodlama ajanı `docs/YOL_HARITASI.md`'de kendi paketinin satırlarını, `docs/DEVIR.md`'de kendi devir notunu, `docs/MESAJLAR.md`'de kendi numarasını ve `docs/posta/` dosyalarını değiştirebilir; bunlar PR'ın içinde ya da doğrudan `main`'de olabilir.
- **B3** Başka bir ajanın kodu kopyalanıp kendi klasörüne konmamıştır; ortak işlevler sahibinin klasöründen kullanılır.

## C · Testler

- **C1** Paketin son commit'inde çalışan GitHub Actions işlerinin hepsi geçmiştir. Yalnızca değişen klasörün testleri çalışır; atlanan iş (derleme dahil) C1'i bozmaz. Kayıt, bekleyen kayıt, birleştirme ya da kapanış kodu değiştiyse kodlama ajanı ağır taramaları kendi ortamında çalıştırmış ve sonucunu PR'a yazmıştır; Windows'ta bunlar sürümden önce çalışır (F2-34a; KARARLAR.md 23.12.2026 10:55). Denetleme ajanı testleri yeniden çalıştırmaz, ara commit'leri ayrı ayrı denemez.
- **C2** Yeni ya da değişen davranış için test eklenmiştir. Kod doğruysa ve yalnızca test eksikse bu RET sebebi değildir: paket birleşir, eksik test `docs/DEVIR.md` "Eklenecek testler" listesine yazılır ve o ajanın sonraki paketinde eklenir (KARARLAR.md 23.12.2026 10:47).
- **C3** Testler şirketin gerçek verisini kullanmaz; uydurma veriyle çalışır.
- **C4** Eşzamanlı kayıt, ağ olmadan iki yazarın aynı klasöre aynı anda yazdığı ve birinin diğerinin dosyalarını geç gördüğü senaryolarla test edilmiştir. Testlerin taklit edemediği WebDAV davranışları (yeni dosyanın listede görünme süresi, iki bilgisayardan gerçek eşzamanlı yazma, yazma süresi) PR açıklamasında "doğrulanmadı" diye belirtilmiştir.

## D · Veri ve kayıt

- **D1** Veriler bölüm başına tutulur; içerik JSON, uzantı `.dat`'tır. `.json` uzantılı veri dosyası yazılmaz. SQLite ya da başka bir veritabanı kullanılmaz.
- **D2** Kayıt dosya adı değiştirmeye dayanmaz. Yarım ya da okunamayan bir kayıt dosyası bozuk sayılır ve atlanır; program bir önceki geçerli kaydı kullanır (D11).
- **D3** Kilit dosyası kullanılmaz (TASARIM.md "Kilitsiz kayıt yöntemi"). Her kayıt `<bölüm>_r<n>_<rastgele>.dat` adlı yeni bir dosya yazar. Var olan hiçbir dosyanın üzerine yazılmaz ve hiçbir dosyanın adı değiştirilmez. Her kayıt, dayanağını (üzerine yapıldığı kaydın adını) içinde taşır; birleştirme kaydı iki dayanak taşır.
- **D4** En son kayda dayanak zinciriyle bağlanmayan her dosya çakışmadır; yalnızca aynı n'ye bakmak yetmez (ör. A r6 ve r7'yi yazarken B kendi r6'sını yazdıysa B'nin r6'sı çakışmadır). Çakışmada iki kayıt ortak dayanaklarıyla karşılaştırılır: farklı alanlar değiştiyse program kendisi birleştirip yeni kayıt yazar; aynı alan değiştiyse kullanıcıya iki sürüm gösterilip sorulur. Birleştirilmemiş bir dal ve onun dayanağı silinmez. Hiçbir veri sessizce ezilmez.
- **D5** Değişiklik geçmişine önceki değer, yeni değer ve tarih yazılır. Kişi ya da bilgisayar kimliği yazılmaz.
- **D6** Ağ koptuğunda kaydedilmemiş değişiklikler `C:\ARGE_Takip\bekleyen\` klasörüne de yazılır.
- **D7** Kişisel tercihler yalnızca `C:\ARGE_Takip\` içinde saklanır, ağ klasörüne yazılmaz.
- **D8** Bakım modu açıkken program salt okunur çalışır.
- **D9** Şablon değişiklikleri mevcut projelere yalnızca ekleme olarak aktarılır; silme ve yeniden adlandırma aktarılmaz.
- **D10** Her veri dosyası bir şema sürümü taşır. Şema dönüştürülmeden önce yedek alınır; dönüşüm başarısız olursa eski veri olduğu gibi kalır. Eski sürüm bir program kendisinden yeni şemalı veriye yazmaz, kullanıcıya güncelleme gerektiğini söyler.
- **D11** Bir projenin bozuk dosyası diğer projelerin açılmasını ve çalışmasını engellemez. Bozuk verinin üzerine otomatik yazılmaz.
- **D12** Geri alma (Ctrl+Z) yalnızca kullanıcının kendi değişikliğini geri alır; başkasının değişikliğini ezmez.
- **D13** Kritik veri adımlarında PR açıklaması, kodlama ajanı talimatındaki altı durumun (yanıt gelmeden kapanma, kapanışta süren iş, eski değere dönüş, dolu/yazılamayan disk, bakım açılması, iki yazar ve geç görülen dosyalar) her biri için test sonucunu ya da "ilgisiz" gerekçesini içerir. Denetleme ajanı bu testleri yeterlilik açısından inceler ve gerekirse süre sınırı içinde ek deneme yapar (ajanlar/denetleme.md "Oturumun başında" 5). Ağa ya da yerel bekleyen klasörüne yazan bütün yollar PR'da listelenir; yazma kuralları tek bir merkezi işlevde uygulanır ve altı durum her yol için ayrı denenir.
- **D14** İhmal sınırı (KARARLAR.md 23.12.2026 09:37): İki ya da daha fazla nadir durumun birlikte olmasını gerektiren sorunlar RET ya da BEKLET sebebi değildir ve Mimar'a sorulmaz. Veri sessizce kaybolabiliyorsa "Zamanlama bulguları" listesine bir satır yazılır, paket yine birleşir. Olağan kullanımda ya da tek bir nadir durumla olabilecek hata ve veri kaybı RET sebebidir (ayrıntı: ajanlar/denetleme.md "İhmal sınırı").

## E · Hesaplar

- **E1** Planlanan bitiş = başlangıç + süre − 1 gün.
- **E2** Proje ilerlemesi = tamamlanan görev / uygulanabilir görev. "Uygulanamaz" görevler hesaba girmez.
- **E3** Milestone ilerlemesi = tamamlanan Milestone / uygulanabilir Milestone. Bağlı görevlerin hepsi "Uygulanamaz" ise adım "U.Y." olur ve hesaba girmez.
- **E4** Milestone ✔, bağlı uygulanabilir görevlerin hepsi tamamlanınca konur; gösterilen tarih en geç gerçekleşen bitiştir.
- **E5** Görev–Milestone bağlantıları merkezi dosyadan okunur; 16 adım ve 5 faz sabittir.
- **E6** Hesaplar yalnızca `ortak/veri/` katmanında yapılır; başka klasörde aynı hesabın ikinci bir kopyası yoktur.
- **E7** Uygulanabilir görevi olmayan bir projede ilerleme %100 gösterilmez, "—" gösterilir. Grup başlıkları ilerlemede görev sayılmaz.

## F · Güvenlik ve ağ

- **F1** Kodda GitHub erişim anahtarı, parola ya da başka bir gizli bilgi yoktur.
- **F2** Parola düz metin olarak saklanmaz; yalnızca özeti saklanır.
- **F3** İnternete yalnızca `arge-durum` reposundaki durum dosyasını okumak için çıkılır. Dışarıya hiçbir veri gönderilmez.
- **F4** İnternet erişimi yoksa program çalışmaya devam eder.
- **F5** Yazı tipleri, ikonlar ve diğer bütün kaynaklar programın içine gömülüdür; program bunları internetten yüklemez.
- **F6** Hata kayıtlarında kullanıcı adı, cihaz kimliği, proje içeriği ve dosya yolu bulunmaz.

## G · Arayüz

Faz 0 test programı sade arayüzle yapılır (Barbaros ve Baş tasarımcı kararı, 13.12.2026). Bu program için yalnızca G2 ve G4 uygulanır.

- **G1** Renkler A4 tasarımına uyar: grafit (#1F2933), camgöbeği (#22B8CF). Yazı tipi IBM Plex Sans'tır.
- **G2** Sarı ve kırmızı hiçbir yerde yan yana gelmez (durum etiketi ile öncelik işareti dahil).
- **G3** Sarı kullanılan yerde mümkünse yanında lacivert bulunur.
- **G4** "Design by Barbaros ÇELİK" yazısı görünür, tek satırdadır ve büyük harfe çevrilmemiştir.
- **G5** Logo `ortak/arayuz/logo/` klasöründeki onaylı dosyalardan kullanılır.
- **G6** Görsel bileşenler `ortak/arayuz/` klasöründen kullanılır; programlarda ayrı bir tema ya da bileşen kopyası yoktur.
- **G7** Ekranlar tasarım sayfasındaki ilgili A4 ekranına uyar (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB). Tasarımı çizilmemiş bir ekran uydurulmaz; adım böyle bir ekran gerektiriyorsa durulur ve Mimar'a yazılır.
- **G8** Sonraki fazların öğeleri (rapor düğmeleri, Kanban/Gantt/Takvim, genel Tedarik ekranı, Bildirimler, Kişisel Ayarlar ve bunların menü girişleri) gösterilmez; yol haritasının giriş notunda izin verilenler hariç.
- **G9** Tasarım sayfasındaki temsilî proje, kişi, üretici ve tarih bilgileri programa gömülmez. Programa gömülü tek kişi bilgisi TASARIM.md'deki başlangıç kişi listesidir.
- **G10** Ekranlar ağdaki dosyalara doğrudan yazmaz; her değişiklik `ortak/veri/` işlevleriyle kaydedilir. Kaydet düğmesi yoktur. Arayüz tarafında Node.js erişimi kapalıdır (preload köprüsü).

## H · Raporlar ve Excel

- **H1** Excel dosyaları exceljs ile üretilir.
- **H2** Milestone raporunda şablon bir kütüphaneyle baştan kaydedilmez; hücreler XML düzeyinde doldurulur, çizimler ve biçimler korunur.
- **H3** Milestone raporuna formül değil sabit değer yazılır. B3 hücresi "ÜRÜN ADI:" olur.
- **H4** PDF, Electron'un printToPDF özelliğiyle üretilir.
- **H5** Raporlar internet ya da yapay zekâ kullanmaz; Durum Raporu metni hazır cümle kalıplarından oluşur.
- **H6** Kaynak Excel dosyalarına yazılmaz.
- **H7** Raporların içeriği ve görünümü TASARIM.md "Raporlar" bölümüyle aynıdır (Barbaros onaylı, 24.12.2026). Raporlarda ve ekranlarda "PM" yazmaz, "Milestone" yazar (ekranlar F2-64a ile).
- **H8** Var olan bir dosyanın üzerine yazılmaz; dosya adı kuralı "Raporlar › Ortak kurallar" 4. maddedir.
- **H9** Excel aktarımında programda yeri olmayan dolu hücre "Excel'den aktarılan notlar"a yazılır, sessizce atlanmaz.
- **H10** Proje Raporu'nu değiştiren PR'da Denetleme ajanı, programın ürettiği Excel'i kendisi açar ve formülleri yeniden hesaplayan bir programla kontrol eder (TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması" 19). Testlerin geçmesi tek başına yetmez. Örnek dosyalar PR'da yoksa BEKLET. Hangi programla kontrol edildiği ve bakılamayan noktalar rapora yazılır.

## I · Dağıtım

- **I1** Program `C:\ARGE_Takip\` altında klasör olarak çalışır, kurulum gerektirmez ve ağ klasöründen çalıştırılmaz.
- **I2** Derleme ve sürüm işleri GitHub Actions ile yapılır; Barbaros'tan GitHub'da işlem beklenmez.
- **I3** Etiket ve Release yalnızca `docs/SURUM.md` değişikliğiyle başlayan iş akışında oluşur. İş akışı, sürüm paket ayarlarındaki sürümle aynı değilse ya da etiket zaten varsa durur; var olan etiketin ya da Release'in üzerine yazmaz. PR'da Release oluşturulmaz.
- **I4** Program kendini otomatik güncellemez. Güncelleme yarı otomatiktir: bildirim, "İndir" düğmesi, kullanıcı zip'i `C:\ARGE_Takip\` klasörüne açar. Portable EXE dağıtılmaz.
- **I5** Sürüm paketinde (KARARLAR.md 24.12.2026 09:20): En az bir test, tamamen boş bir ortak klasör ve boş bir yerel klasörle başlar; klasörleri test kurmaz, programın kendi başlangıç yolunu kullanır. Bağlantı kurma, ilk projeyi oluşturma, bir alanı değiştirme, kapatıp açma ve değişikliği görme sırasıyla geçer. Bu test yoksa sürüm istenmez.
