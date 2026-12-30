# Karar günlüğü

Yeni kararlar en üste eklenir. Her satırda tarih, karar ve kimin karar verdiği yazılır.

## 30.12.2026 15:49 (Barbaros; Mimar)

- Raporlar ekranı kalkar; Projeler başlığına ayrı bir "Rapor al" düğmesi eklenmez, var olan düğmeler yeterlidir (Barbaros, 15:48).
- Menü, ağ durumu, proje numarası ve klasör uyarısı 0.4.0'da: F5-P12 (ARY), F5-P13 (KP). Ortak klasörün taşınması F5-P14, 0.4.0'dan sonra ve öteki bilgisayarlara kurulumdan önce (Mimar, BT-114).

## 30.12.2026 15:45 (Barbaros; MIM-161, MIM-162, MIM-163)

- Raporlar menüden kalkar, "Rapor al" Projeler ekranının başlığına gelir. "Kişisel Ayarlar"ın adı "Ayarlar" olur. Ağ durumu yalnızca nokta ve "Ağa bağlı" gösterir, ayrıntı tıklayınca açılır. Proje numarası listede ve kartta görünür.
- Ortak klasörü değiştirmek için parola konmaz; başka bir klasör seçilirse uyarılır. Klasör bilerek taşınınca bütün bilgisayarlar kendiliğinden yeni yere geçer. Ayrıntı: TASARIM.md "Ortak klasörün başka yere taşınması", "Menü, ağ durumu ve proje numarası".

## 30.12.2026 15:00 (Barbaros'un denemesi)

- Yedek zip'i açıldı ve iki bilgisayarda aynı anda kullanım denendi; ikisi de sorunsuz. Temizliğin (0.4.0) önünde engel kalmadı.

## 30.12.2026 14:29 (Mimar; Faz 4 kapandı)

- Faz 4 tamamlandı; belgeler `docs/arsiv/` klasöründe. Gerçek projelerin notları ve Milestone tarihleri taşındı (Barbaros, 14:26).

## 30.12.2026 11:34 (Barbaros)

- Milestone Excel'i programa aktarılmaz, programa bunun için özellik eklenmez. Güncel Milestone dosyalarındaki tarihleri Raporlama ajanı bir kez projelere taşır (F4-51, F4-P11).
- Programdaki tarih farklıysa Milestone'daki geçerlidir, sorulmaz (11:37).

## 30.12.2026 11:13 (Barbaros; ayrıntı Baş tasarımcı, MIM-154)

- Proje Raporu Excel'inde Tedarik'in Durum ve Kategori hücreleri listeden seçilir; liste dışı yazıda Excel uyarır. Ayrıntı: TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması" 5.

## 30.12.2026 11:03 (Mimar)

- 0.3.0 denemesi sorunsuz, yedek çalışıyor (Barbaros, 30.12.2026 11:02). 0.4.0 sırası başladı: F5-P3 → F5-P5 → F5-P11 → F5-P10 → F5-P9.
- F4-P11 (notların taşınması) verildi. Klasör kopyası olarak günün yedek zip'i kullanılır; yetmezse Raporlama ajanı Barbaros'tan ister.

## 30.12.2026 08:28 (Mimar; RAP-45, DEN-224)

- Barbaros 0.3.0'ı kurdu; projeler geldi (30.12.2026 08:27). Deneme sürüyor.
- F4-48 (RAP) F5-P8 paketine eklendi, PR #153'te düzeltilir; davranış değişmez.
- "Excel'den: " sözünün yinelenmesi F5-46'da düzeltilir.

## 29.12.2026 23:25 (Mimar, KP-186)

- F4-47 (ARY, F4-P16) eklendi: arada bir kalan arayüz testinin nedeni bulunur (H26). Programın davranışı değişmez.

## 29.12.2026 23:03 (Mimar, BT-110)

- F5-P9'a iki ekran eki ve "aynı dosya iki kez aktarılır" denemesi yazıldı (F5-46, tablo).

## 29.12.2026 22:12 (Mimar, BT-108)

- İki etkin maddeli ad notlarda kalır; F4-46 (RAP) olarak F5-P8 paketine eklendi, ayrı PR açılmaz.

## 29.12.2026 22:07 (Mimar; DEN-220, ARY-51)

- F5-P8 (RAP) şimdi başlar: yalnızca dosya okur, hiçbir şey yazmaz ve silmez. Temizlik (F5-P3) ve sonrası yine yedeğin şirkette çalıştığı görülünce başlar.
- Arada bir kalan test (ARY-51) F4-43'ün ilk işlerine eklendi; örneklerde veri kaybı yok, neden testin erken bakması.

## 29.12.2026 22:03 (Mimar, RAP-41)

- PR #151 birleşince `testler/veri`'deki bir test F4-43'e kadar `main`'de kırık durur. Programın davranışı doğrudur, eski olan testin verisidir; PR #151 için ret nedeni değildir. F4-43'ün ilk işi düzeltmesidir.
- `testler/veri`, `ortak/raporlar` değişince de çalışacak (F4-43).

## 29.12.2026 19:12 (Mimar, BT-107)

- Rapor yerel kopyadan yazıldıysa sonuç satırında söylenir: F4-44 (ARY, F4-P15) ve F4-45 (KP, F4-P13). 0.4.0'dadır, 0.3.0'ı bekletmez.
- PR #151 (F4-P14) 0.3.0 yayımlandıktan sonra denetlenir; birleştirilemeyen PR için ayrı oturum açılmaz.

## 29.12.2026 17:43 (Mimar; Baş tasarımcının önerisi, BT-105)

- 0.3.0, F4-32 ve F4-43'ü beklemez; ikisi 0.4.0'da birlikte çıkar. Yalnızca bundan sonra aktarılacak Excel'lerin notlarını ilgilendirir; o zamana kadar notlar bugünkü gibi "Excel'den aktarılan notlar"da durur. 29.12.2026 17:32 kararının sürüm maddesi geçersiz.

## 29.12.2026 17:32 (Mimar, RAP-37)

- F4-32 ikiye bölündü: notu okuyup yerini belirlemek Raporlama ajanında (F4-32), projeye yazmak Kullanıcı programı ajanında (F4-43, Paket F4-P13). Kapsam aynı; tasarım TASARIM.md taşıma maddesi 6.
- Sürüm 0.3.0, F4-P13 birleşince yayımlanır; yoksa önizlemede yazan yer ile yazılan yer tutmaz.

## 29.12.2026 13:40 (Mimar; Faz 3 kapandı)

- Faz 3 tamamlandı; yol haritası, devir notları ve hedef kontrolü `docs/arsiv/` klasöründe.
- "Güncel sıra" YOL_HARITASI.md dosyasının başına taşındı.
- PR #144'teki zamanlama bulgusu ihmal sınırı içinde (D14); adım açılmadı.

## 29.12.2026 10:20 (Denetleme; PR #143 birleşti)

- Yeni geliştirme araçları: `playwright-core` (kullanıcı programı testleri) ve `resedit` (EXE simgesinin denetimi). İkisi de programın içine girmez.

## 29.12.2026 10:19 (Mimar, KP-175)

- F3-P12 eklendi (F3-53, F3-54): arada kalan iki testin nedeni 0.3.0'dan önce bulunur. İkincisinde veri kaybolmuyor, çakışma sorusu yavaş bilgisayarda çıkmayabiliyor.

## 29.12.2026 08:44 (Mimar, ARY-48)

- Bir kez kalan "Geçersiz yazı (aktarım)" testi F3-53 olarak F4-P12'de incelenir; 0.3.0'dan önce biter.
- Kullanıcı programı işi yeni sohbete geçti (F4-P8'den başlayarak).

## 28.12.2026 17:11 (Barbaros)

- **Faz 6 KODLA** verildi (F6-01 – F6-30). Şimdilik yalnızca Arayüz ajanı başlar (F6-P1, F6-P2); öteki ajanların sırası değişmez.
- Arayüz ajanı Faz 6'ya yeni sohbetle başlar. Kullanıcı programı ajanı da yeni sohbete geçer; zamanı (Mimar): F3-P11 birleşince, F4-P8'den önce.

## 28.12.2026 17:06 (Mimar, BT-098)

- Faz 6 adımlara bölündü: F6-01 – F6-30, 13 paket. KODLA bekliyor. Genel ekranlar 0.5.0'da, arşiv ile ana ve alt proje 0.6.0'da.
- DEN-185'in "(çöp kutusunda)" notu kalktı: dozu olan ana proje çöpe taşınamaz.

## 28.12.2026 17:04 (Barbaros)

- Arşiv ekranı onaylandı. Ayrıntı: TASARIM.md "Arşiv ekranı".
- Farklı dozlar ayrı ayrı takip ediliyor; ana ve alt proje yapılacak. Ortak bilgiler ana projede, görev ve tarihler dozda. Programdaki iki proje sonradan birleştirilebilir (Baş tasarımcının eklemesi). Ayrıntı: TASARIM.md "Ana ve alt proje".

## 28.12.2026 17:04 (Mimar, BT-097)

- F5-P11 eklendi (F5-49, F5-50; 0.4.0): kaldırılan dokümanın kopyası 30 gün sonra silinir. 0.4.0'dan önce kaldırılmış, tarihi bilinmeyen doküman hiç silinmez.

## 28.12.2026 16:55 (Barbaros)

- Projeye kopyalanmış doküman listeden kaldırılınca projedeki ve ikinci yedek yerindeki kopyası 30 gün sonra silinir; bu süre içinde geri alınabilir. Bağlantıda asıl dosya hiçbir zaman silinmez. 23.12.2026 tarihli "dosyayı silmez" kararının yerine geçer. Ayrıntı: TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 5.

## 28.12.2026 16:52 (Barbaros)

- Bütün projelerin Görevler ve Dokümanlar ekranları onaylandı. Ayrıntı: TASARIM.md "Genel Görevler ve Dokümanlar ekranları".

## 28.12.2026 16:47 (Barbaros)

- Genel Tedarik ve Takvim ekranları onaylandı. Etkin madde siparişleri genel Tedarik'te salt okunur kalır, kilit işareti konmaz. Ayrıntı: TASARIM.md "Genel Tedarik ve Takvim ekranları".

## 28.12.2026 16:42 (Barbaros)

- Projeler'in kart ve zaman çizelgesi görünümleri onaylandı. Adları "Kartlar" ve "Zaman Çizelgesi"dir; ekranda "Kanban" ve "Gantt" yazmaz.
- Projeler'de Takvim sekmesi olmaz; takvim yalnızca sol menüdedir. Ayrıntı: TASARIM.md "Projeler: Kartlar ve Zaman Çizelgesi".

## 28.12.2026 16:30 (Barbaros)

- Genel Bakış ekranı "önce yapılacak işler" düzenindedir (seçenek A). Sorumlu süzgeci yoktur. Ekranın PDF çıktısı alınabilir. Faz 6'da yapılır. Ayrıntı: TASARIM.md "Genel Bakış ekranı".

## 28.12.2026 16:28 (Mimar, KP-170)

- F3-P11 eklendi (F3-50, F3-51): kutuda yazarken gelen başkasının değeri sorusuz ezilmez; kapanışta yarım yazı kaybolmaz. Onaylı davranışı bozan iki hatanın düzeltmesi.
- Program öteki bilgisayarlara 0.3.0 ile kurulur; o zamana kadar yalnızca Barbaros kullanır.

## 28.12.2026 16:07 (Denetleme; PR #137 birleşti)

- Proje Raporu'nda öncül görevin bitişi OFFSET ile aranır. INDEX ile bütün bitiş sütununa bakan formül kendi satırını da kapsadığı için Excel'de döngüsel başvuru sayılır.

## 28.12.2026 15:54 (Barbaros)

- Ara sürüm 0.2.2 yapılmaz; Projeler listesi istekleri 0.3.0'da çıkar. 15:50'deki Mimar kararının yerine geçer.

## 28.12.2026 15:50 (Mimar)

- Barbaros'un Projeler listesiyle ilgili istekleri (F4-P8) 0.3.0 beklenmeden **0.2.2** ile yayımlanır (F4-41).

## 28.12.2026 15:31 (Barbaros)

- Kişisel Ayarlar'a "Ortak klasör" bölümü ve "Değiştir" düğmesi eklenir. Ayrıntı: TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 6.

## 28.12.2026 15:30 (Mimar, BT-093)

- F4-P12 eklendi (F4-38, F4-39; 0.3.0): program ortak klasörü hatırlar, yanlış seçimi yakalar.
- Barbaros 0.2.1'de doğru klasöre bağlı, 14 projesini görüyor (15:30; önceki sürümün ayar dosyası kopyalandı).

## 28.12.2026 15:29 (Denetleme; PR #135 birleşti)

- Raporların testlerinde formülleri yeniden hesaplamak için HyperFormula 2.7.1 kullanılır (`testler/raporlar` geliştirme bağımlılığı, GPL-3.0). Yalnızca testtedir, programın içine girmez.

## 28.12.2026 15:27: Ortak klasörün hatırlanması (Baş tasarımcı, MIM-138)

- Program ortak klasörün yolunu bilgisayarda da saklar; yeni sürüm kurulunca yeniden sormaz.
- Seçilen klasörde proje yoksa yakınındaki klasörlere bakılır; karar verilmeden hiçbir yere bir şey yazılmaz. Ayrıntı: TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi".

## 28.12.2026 14:55 (Mimar, RAP-32)

- İlerleme yüzdesinde tam yarımların yuvarlanması ve rapora verilecek kimlikler F4-P5'in adımlarına eklendi (F4-12, F4-14).

## 28.12.2026 14:53 (Mimar, BT-088)

- Haftalık Excel kopyası F5-P10 oldu (F5-47, F5-48); 0.4.0'da çıkar, 0.3.0'ı geciktirmez.

## 28.12.2026 14:50 (Barbaros)

- Program haftada bir, değişen projelerin Proje Raporu Excel'ini yedek klasörüne kendiliğinden koyar; arkada, teker teker, tek bilgisayar. Ayrıntı: TASARIM.md "Haftalık Excel kopyası".

## 28.12.2026 14:47 (Mimar, BT-086, DEN-198)

- Proje Raporu'nun Excel'de çalışan hali 0.3.0'da (F4-P2a yenilendi, F4-P2b eklendi); geri aktarma 0.4.0'da (F5-P7 – F5-P9, F5-42 – F5-46). Gizli kimlikler ilk sürümden dosyada olur.
- F3-47 ve F3-48 eklendi: 50 MB notu gri ve saklamaya göre (KP-167).

## 28.12.2026 14:46 (Barbaros)

- Çalışan Proje Raporu örneğini gerçek Excel'de denedi: çalışıyor.
- Programın ürettiği Excel'i Denetleme ajanı da açıp kontrol eder. Kontrol listesi: TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması" 19.

## 28.12.2026 14:38 (Barbaros)

- Proje Raporu Excel'i kendi başına çalışır (formüller, takvim) ve "Excel'den aktar" ile programa geri aktarılabilir. Milestone Raporu ve Durum Raporu'na dokunulmaz. Ayrıntı: TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması".

## 28.12.2026 13:28 (Mimar, BT-083, BT-085)

- Barbaros'un onayladığı istekler F4-P7 – F4-P11 oldu (F4-20 – F4-33).
- **0.2.1** eklendi: günlük yedek, F3-P8c birleşince hemen yayımlanır; gerçek projeler 0.2.0'da yedeksiz.
- Üç fazın paket sırası tek yerde: YOL_HARITASI.md "Güncel sıra".

## 28.12.2026 13:25 (Barbaros)

- Projeler listesinin filtresi seçenek B: tek satırda açılır menüler (Tür, Durum, Öncelik, Formülasyon, Analitik) ve ayrı "Çöp kutusu" düğmesi. Tür, proje adının altında yazar; ayrı Tür sütunu kalkar; "İyileştirme" eklendi.
- 28.12.2026 12:57 kararlarındaki çizimler onaylandı: özet satırın altında, dört açıklama kutusu, "API" etiketi, notların yerleri, program simgesi.

## 28.12.2026 12:57 (Baş tasarımcı; Barbaros'un 12:41 istekleri, çizimler onayında)

- Proje özeti tıklanan satırın altında açılır; "EM" yerine "API"; açıklama kutuları dörde çıkar (Etkin madde siparişi, Patent); etkin madde kartına Açıklama ve Farmakope ve analitik metot alanları; program simgesi logodaki kapsül.
- "Excel'den aktarılan notlar" yerlerine yeni revizyonlarla taşınır (RAP-30). Ayrıntı: TASARIM.md'deki aynı adlı bölümler.

## 28.12.2026 12:54 (Barbaros)

- Projeler listesinde proje adının altında farmasötik form yerine **proje türü** yazar. Yazıya tıklayınca seçenekler açılır (Jenerik, Lansman, Yeni ürün, İyileştirme, Pasif), başka bir tür de yazılabilir. Yanında kalem gibi bir işaret olmaz.
- Tür seçeneklerine eksik olan "İyileştirme" eklenir. Türe göre filtre kalır.
- Filtre bölümü daha kullanışlı bir menü olarak yeniden tasarlanır (tasarım Baş tasarımcıda).
- Yeni ortak klasöre geçildi, 14 proje görünüyor (F4-15 kapandı).

## 28.12.2026 12:41 (Barbaros)

- Projeler listesinde tıklanan projenin bilgileri en altta değil, o satırın hemen altında açılır; "Proje kartını aç" oradadır.
- "Excel'den aktarılan notlar" proje kartında uzun bir yığın olarak durmasın; bilgiler yerlerine yazılsın.
- Etkin maddenin yanındaki "EM" yazısı "API" olur.
- Program simgesi, programın sol üst köşesindeki kapsül resmi olur; yüksek çözünürlüklü.
- Öneri (tasarımı Baş tasarımcıda): etkin madde sipariş durumu ve patent gibi bilgiler için "Proje Durumu ve Açıklamalar" altına yeni kutular.

## 28.12.2026 09:20 (Barbaros)

- **"Kişileri düzenle" penceresi yapılmayacak.** Listede formülasyon ve analitik sorumlularının olması yeter; analistler ve ötekiler alanlara elle yazılır. 08:35 kararının kişi listesi kısmının yerine geçer. F5-36, F5-39, F5-40 iptal (Mimar, 09:21).

## 28.12.2026 09:21 (Mimar, RAP-29)

- F3-45 eklendi (KP, F3-P8c): `ozetler\` klasörü yoksa liste boş gelmez.

## 28.12.2026 08:55 (Barbaros)

- **Faz 5 KODLA** verildi: F5-30 – F5-40; günlük yedek ve yedekten dönüş öne alınıp 0.3.0'a girer. 24.12.2026'daki "Faz 3 ve 4 bitmeden Faz 5'e geçilmez" kararı yalnızca F5-P1, F5-P2 ve F5-P4 için değişti.
- 0.2.0 şirkette denendi; çöp kutusundan geri yükleme ve Excel'den aktarma çalıştı.

## 28.12.2026 08:50 (Mimar, BT-077, BT-078)

- Eski Faz 5 (F5-01 – F5-29) iptal; yeni Faz 5: F5-30 – F5-40 (6 paket). KODLA bekliyor.
- Önerilen sıra: günlük yedek ve yedekten dönüş 0.3.0'da; temizlik, ikinci yedek yeri ve kişi listesi 0.4.0'da. Temizlik, yedeğin şirkette çalıştığı görülmeden açılmaz.
- Yönetici programı ajanı ve posta kutusu kaldırıldı; belgeler güncellendi.

## 28.12.2026 08:43 (Barbaros)

- Dokümanlar ve günlük yedek, ortak klasörden ayrı ikinci bir ağ klasörüne kullanıcı programı tarafından kendiliğinden kopyalanır. Klasör bir kez seçilir. Ayrıntı: TASARIM.md "İkinci yedek yeri". Kontrol Paneli'nin yapılmaması kararı sürer.

## 28.12.2026 08:35 (Barbaros)

- **Ayrı yönetici programı (Kontrol Paneli) yapılmayacak.** 24.12.2026 21:55 kararının yerine geçer. HEDEF.md ve TASARIM.md güncellendi, eski tasarım `docs/arsiv/kontrol_paneli_tasarimi.md` dosyasında.
- Kullanıcı programına üç iş eklenir: günlük yedek, eski kayıtların otomatik temizliği, kişi listesini düzenleme. Kişi listesini herkes düzenleyebilir.
- Temizlik yalnızca o günün yedeği doğrulandıktan sonra yapılır. Özet ve geçmişte son 5 revizyon ve 2 gün, öteki bölümlerde son 10 revizyon ve 30 gün kalır. DEN-143'ün 90 günlük kuralının yerine geçer.
- Kalıcı silme, sürüm bildirimi, bakım modu, duyuru ve parola kapsamdan çıktı.

## 28.12.2026 08:32 (Mimar, DEN-189)

- F3-44'e çakışma koşulu eklendi.
- Hazır klasör kişi listesini kendi içinde getirir; Barbaros ayrıca kayıt kopyalamaz.

## 28.12.2026 06:59 (Mimar, KP-157)

- F3-44 eklendi (KP, F3-P8c, 0.3.0): ağ yokken yapılan değişiklik yeniden açılışta da görünür.

## 28.12.2026 05:00 (Mimar, BT-074)

- F3-P10 eklendi (F3-42, F3-43): ekran salt okunur olurken yarım kalan yazı kaybolmaz. 0.2.0'ı bekletmez, 0.3.0'da çıkar.

## 28.12.2026 04:49 (Baş tasarımcı, MIM-124)

- Ekran salt okunur olurken kutuda yarım kalan yazı kaybolmaz: geçerliyse kaydedilir ve şeritte yazar, geçersizse metniyle gösterilir. Açık pencere kapanmaz. Ayrıntı: TASARIM.md "Ekran salt okunur olurken yarım kalan yazı".

## 28.12.2026 00:13 (Baş tasarımcı, KP-153)

- Eski sürümden geçişte yerel bilgilerin hangi ortak klasöre ait olduğu bağlantı yolundan değil, proje kayıtlarının adlarından anlaşılır. Ayrıntı: TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler" 4 ve 6.

## 27.12.2026 23:53 (Mimar, DEN-183)

- "Süre Referansı" sayfasının atlanması F4-04b oldu (RAP, F4-P2a). Ayrı paket açılmadı: bilgi yanlış yazılmıyor; hazır klasörde bu notları Raporlama ajanı çıkarır.
- F4-17a'nın koşuluna, soruda seçilen durumun yazılması eklendi.

## 27.12.2026 23:35 (Mimar, RAP-27)

- F4-17a eklendi (KP, 0.2.0'dan önce): tarihi yazmayan ama gelmiş sipariş projeye doğru durumla yazılır. Onaylı davranışı bozan hata düzeltmesi.

## 25.12.2026 10:25 (Barbaros)

- Doküman menüsüne "Klasörü aç" eklenmez (MIM-121, 3. soru).

## 25.12.2026 10:20 (Baş tasarımcı, MIM-121)

- Excel'de Geliş tarihi "+" ya da "GELDİ" olan malzeme Temin edildi sayılır, geliş tarihi boş kalır (RAP-25).
- WebDAV klasöründeki 50 MB'den büyük doküman tıklanınca tarayıcıda açılır; eklerken kısa bilgi yazar. Ayrıntı: TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 9.

## 25.12.2026 10:15 (Barbaros)

- İlk yükleme klasörü şimdiden hazırlanır; Raporlama ajanı gördüğü hataları Barbaros'a sorarak düzeltir. 09:50'deki "0.3.0 ile" kararının yerine geçer.

## 25.12.2026 10:15 (Mimar)

- Klasör değişimi düzeltmesi (F4-P6) öne alındı; 0.2.0 ondan sonra yayımlanır, hazır klasör 0.2.0 ile kopyalanır. Kullanıcı tabloları (F3-P8b, F3-P8c) 0.3.0'a kaldı.
- RAP-25: 1 ve 2. bulgu F3-39a oldu; F3-38'in iptali sürüyor (bilgi yanlış yazılmıyor, nota gidiyor).

## 25.12.2026 09:50 (Barbaros)

- Bütün projelerin ilk yüklemesi 0.3.0 sürümüyle yapılır (F4-15). 09:32'deki öneri onaylandı.

## 25.12.2026 09:48 (Mimar, KP-150)

- F4-16 eklendi (Paket F4-P6, Kritik): ortak klasör değişince eski klasörün bekleyen kaydı yeni klasörün aynı numaralı projesine yazılabiliyordu (deneme ile görüldü). Düzeltme birleşmeden şirkette ortak klasör değiştirilmez.
- 0.1.3'ü Barbaros şirkette denedi, sorun görmedi (Barbaros, 09:47).

## 25.12.2026 09:48 (Baş tasarımcı)

- Her ortak klasörün değişmeyen bir kimliği olur; bilgisayardaki yerel kopya ve bekleyen kayıtlar kimliğe göre ayrı tutulur (KP-150). Ayrıntı: TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler".
- Çöp kutusu ekranlarının ayrıntıları kesinleşti (KP-149).
- Barbaros'un 09:10 kararı (ilk yükleme hazır klasörle) TASARIM.md'ye geçti (RAP-22).

## 25.12.2026 09:32 (Mimar, RAP-21)

- Barbaros'un 09:10 kararı (ilk toplu yüklemeyi Raporlama ajanı hazır klasör olarak verir) yol haritasına geçirildi: F3-38 ve F3-40 iptal, F3-39 daraltıldı, F3-33 prova oldu, F4-15 eklendi. 09:02'deki "toplu aktarım" koşulunun yerine geçer.
- Öneri (Barbaros'un onayını bekliyor): Hazır klasör 0.3.0 ile üretilir. Neden: Raporlar o sürümde gelir, ekip Excel'i o zaman bırakabilir; daha erken üretilirse Excel'ler değişmeye devam eder ve klasör eskir.
- Hazır klasör, deneme klasörüne değil yeni ve boş bir ortak klasöre konur; numaralar çakışmaz.

## 25.12.2026 09:02 (Mimar)

- Gerçek dosya denemesinin bulguları (RAP-19) F3-P3c ve F3-P3d paketlerine çevrildi. İkisi ve F3-33 bitmeden toplu aktarım şirkette denenmez.
- `ortak/raporlar` değişince kullanıcı programının testleri de çalışır (DEN-174; F3-22a, KP).

## 25.12.2026 09:01 (Barbaros)

- Timeline dosyalarındaki "U.Y." yazısı "uygulanamaz" demektir (doğrulandı).

## 25.12.2026 09:00 (Baş tasarımcı, RAP-19, RAP-20, KP-146)

- Excel aktarımı kuralları gerçek dosya denemesine göre genişletildi: ara başlıklar, "U.Y.", aynı üretici sorusu, SKT önerisi ve ötekiler. Ayrıntı: TASARIM.md "Excel alanlarının yeri" sonundaki ek.
- Aktarım ekranının halleri kesinleşti; bağlantı koparsa aktarım kendiliğinden durur.

## 25.12.2026 01:43 (Kullanıcı programı ajanının önerisi, PR #115; Denetleme)

- `ortak/veri`, Excel aktarım modelinin yalnızca türlerini `ortak/raporlar` klasöründen alır; program çalışırken iki klasör arasında bağımlılık oluşmaz.

## 24.12.2026 22:48 (Mimar, DEN-166 ve DEN-167)

- Var olan projeye aktarım yazılırken o proje, aktarımı yapan bilgisayarda birkaç saniye salt okunur olur; önce bekleyen değişiklikler yazılır. Neden: Kullanıcının aynı anda yazdığı değer sorusuz kayboluyordu (PR #115). Her zamanlama için ayrı yama yapmak yerine durum baştan önlenir (HATALAR.md H05). Başka bilgisayardaki değişiklik genel birleştirme kuralıyla korunur.
- F3-13b eklendi (aynı dosyanın yeniden eklenmesi).

## 24.12.2026 22:39 (Barbaros)

- Excel aktarımı, Barbaros'un vereceği dolu 2–3 ya da daha fazla gerçek projenin dosyalarıyla bir ajan tarafından programda denenir; eksik bilgi olup olmadığı kontrol edilir (F3-32, F3-33). Barbaros'un şirket denemesinden önce yapılır.

## 24.12.2026 22:02 (Barbaros)

- Faz 5 şimdi başlamaz; Faz 3 ve Faz 4 bitmeden KODLA istenmez. Neden: Aynı anda çok iş karışıklık yapıyor.

## 24.12.2026 21:59 (Mimar)

- Faz 5 adımlara bölündü (29 adım; KODLA bekliyor). Yönetim işlevleri için `ortak/yonetim/` klasörü ayrıldı; sahibi Yönetici programı ajanıdır.
- F3-P6a eklendi: bekleyen sipariş, süre-bitiş bağı ve sapma hesabı tek işlevde (BT-056, BT-058, BT-060; onaylı davranışı bozan hata düzeltmesi). DEN-99'un sapma sorusu kapandı.

## 24.12.2026 21:57 (Baş tasarımcı, DEN-164)

- Görevde planlanan bitiş elle değişince süre yeniden hesaplanır; süre değişince bitiş, başlangıç değişince bitiş kayar. Ayrıntı: TASARIM.md "Hesaplar".

## 24.12.2026 21:55 (Barbaros)

- Kontrol Paneli ekranları ve kuralları onaylandı. Ayrıntı: TASARIM.md "Kontrol Paneli".
- Dokümanlar dahil tam yedek, ortak klasörden ayrı başka bir ağ klasörüne alınır.
- Eski kayıtları yalnızca Kontrol Paneli siler: 10 revizyon geride ve 90 günden eski olanlar (DEN-143).

Aynı tarihte Baş tasarımcı:

- `son_proje_no` okunamıyorsa Kontrol Paneli yeni kaydı okunabilen en büyük numara + 100 ile yazar (DEN-72).
- Bildirim türleri ve genel bakış alanlarının merkezi ayarı Faz 6'ya bırakıldı.

## 24.12.2026 21:48 (Baş tasarımcı, RAP-17)

- "Sapma (gün)" ekranda ve raporda aynı hesaplanır: gerçekleşen süre − planlanan süre. Şirketin Timeline örneğindeki formülle doğrulandı. Görevler ekranındaki bitiş farkı hesabı buna göre düzeltilir.

## 24.12.2026 21:40 (Baş tasarımcı, DEN-163)

- Bekleyen sipariş: durumu yazılmış ama "Temin edildi" ya da "İptal" olmayan her satır; elle yazılan durumlar dahil. Elle yazılmış durumda Geliş tarihi doluysa ya da durum boşsa bekleyen sayılmaz. Programda ve raporlarda aynıdır.

## 24.12.2026 21:35 (Mimar)

- Faz 2 kapandı ve arşivlendi (F2-47). Barbaros'un 0.1.3 denemesinden çıkan bulgular Faz 3'e ek paket olarak girer.

## 24.12.2026 19:02 (Barbaros)

- Faz 4 için KODLA verildi. Raporlama (F4-P1) ve Arayüz (F4-P4) paketleri Faz 3 ile paralel yürür (Mimar).
- MILESTONE.xlsx şablonu herkese açık repoda durabilir. Mimar'ın koşulu: şablon boşaltılmış olur; ürün, kişi ve tarih değeri ile dosya özelliklerindeki yazar ve şirket bilgisi bulunmaz.

## 24.12.2026 18:59 (Barbaros)

- Milestone sekmesindeki "Product Management" yazısı "Milestone" olur (F3-20a, sürüm 0.2.0). Ortak bileşendeki bu tek yazıyı Kullanıcı programı ajanı değiştirir (Mimar'ın izni).

## 24.12.2026 18:26 (Barbaros)

- F2-P21 birleşince Kullanıcı programı ajanı yeni bir sohbette açılır; Faz 3'ün paketlerini (F3-P5'ten başlayarak) yeni sohbet yürütür. Eski sohbet, birleşmeden önce devir notunu tamamlar. Başlatma metnini Mimar verir.

## 24.12.2026 18:21 (Mimar, DEN-156)

- Excel aktarımında %100 olan ama bitişi boş görevin açıklamasına "Tarih girilmedi" yazılmaz; program bunu Gerçekleşen bitiş yerinde zaten gösterir.
- "Var olan projeye ekle"de programdaki görev hiç değiştirilmemişse (durumu "Başlamadı", gerçekleşen tarihleri ve açıklaması boş) boş sayılır, dosyadaki bilgi sorusuz yazılır ve önizlemede görünür. Görevde herhangi biri doluysa soru sorulur, programdaki değer seçili gelir.

## 24.12.2026 18:21 (Barbaros)

- "Rupatadin" adı belge ve testlerde örnek ürün olarak kalabilir. Öteki gerçek ürün adları için kural değişmez.

## 24.12.2026 17:38 (Barbaros)

- Denetleme başlatma metnine izin cümlesi eklendi: rapor yazma, onay verilen PR'ı birleştirme, belgeleri güncelleme ve sıradaki paketi verme için ajan yeniden izin istemez. Birleştirme koşulları (testler, denetim listesi) değişmez.
- Denetleme sohbetleri "PR <no> Denetleme" adını alır; ajan adı kendisi değiştirir.

## 24.12.2026 17:36 (Mimar)

- F2-66a eklendi: arada bir takılan geri alma testinin nedeni 0.1.3'ten önce bulunur (ARY-24); kayıt takılması ihtimali vardır, doğrulanmadı.

## 24.12.2026 17:02 (Mimar, DEN-153; F3-09)

- Listede olmayan sorumlu Analist olur. Bu kural zaten yazılıydı (TASARIM.md "Kişi listesi"); PR #106'daki davranış doğrudur, kaldırılmaz ve soru yapılmaz.
- Excel'deki yüzde (teknik kural): Hücre yüzde biçimindeyse değer kesirdir (0,5 = %50). Yüzde biçiminde değilse ve sütunda 1'den büyük değer varsa sayılar doğrudan yüzdedir (50 = %50). Yüzde biçiminde değilse ve sütunun bütün değerleri 0–1 arasındaysa kesir sayılır. Metin olarak yazılmış "50%" ya da "%50" okunur. 0'dan küçük, 100'den büyük ya da okunamayan değer önizlemede sorulur. Raporlama ajanı kuralı örnek dosyalarla doğrular.

## 24.12.2026 16:51 (Mimar, KP-132; Barbaros'a bildirildi)

- Program bir bilgisayarda bir kez çalışır; yeniden başlatılınca yeni pencere açılmaz, açık pencere öne gelir (F2-63, onaylı "kapanışta ikinci program görünmesin" düzeltmesinin parçası; DENETIM.md A3 ihlali değildir).
- Ağ yokken değişiklik yapılıp program kapatılır ve yine ağ yokken açılırsa ekranda eski değer görünür; değişiklik kaybolmaz, ağ gelince gönderilir. İhmal sınırı içindedir, adım açılmadı.

## 24.12.2026 16:47 (Barbaros)

- Bilgiler sekmesinde kullanıcının kendi tablosu, kendi sütunu ve dosya / bağlantı alanı çizimdeki gibi onaylandı; internet adresi seçeneği dahildir. Ayrıntı: TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı".

## 24.12.2026 16:45 (Mimar, DEN-150 ve DEN-151)

- PR #104'ün RET'i geçersizdir, ret sayısı 0'a alındı. Reddedilen "Projeyi aç" (Aktarım çizimi) ile sorulan "Yalnızca Timeline", "Buraya sürükleyin" ve "Bırakın, eklensin" (Dosyalar çizimi) onaylı çizimlerde yazılıdır. "Yalnızca Durum", "Yalnızca Timeline"ın öteki dosya için karşılığıdır ve kabul edildi.
- DENETIM.md A3'e çizime bakma kuralı eklendi.

## 24.12.2026 16:42 (Mimar)

- Denetleme başlatma metni değişti: repo oturuma yazma (push) erişimiyle eklenir. Neden: Repo herkese açılınca yeni sohbet onu salt okunur açtı; PR #104'ün denetimi sonucunu yazamadı.

## 24.12.2026 16:40 (Barbaros)

- Programın bütün ekranlarında "PM" yerine "Milestone" yazılır ("Milestone ilerleme"). Yalnızca görünen yazı değişir; hesap ve veri dosyalarındaki adlar değişmez.

## 24.12.2026 16:31 (Mimar)

- Faz 4 adımlara bölündü (14 adım, KODLA bekliyor). DENETIM.md'ye H7–H9 eklendi. Açık soru: MILESTONE şablonunun herkese açık repoya konması (Barbaros).

## 24.12.2026 16:27 (Barbaros)

- Proje Raporu ve Durum Raporu'nun içeriği ve görünümü örnek dosyalar üzerinden onaylandı. Milestone Raporu şablondaki gibi kalır. Ayrıntı: TASARIM.md "Raporlar". Barbaros sonradan değişiklik isteyebilir.
- Raporlarda "PM" yerine "Milestone" yazılır.

Aynı tarihte Baş tasarımcı:

- Birden çok proje seçilirse Proje Raporu da her proje için ayrı dosya olur.
- Çöp kutusu kaydında kişi tutulmaz, yalnızca tarih ve saat (MIM-97; HEDEF.md değişmez karar 5).
- Excel aktarımının üç açık sorusu yanıtlandı (MIM-100, BT-048).

## 24.12.2026 16:18 (Mimar, DEN-148)

- Raporlama ajanına `test.yml`'e raporlar test işini ekleme izni MIM-94 ile verildi (24.12.2026 15:59); PR #103'teki değişiklik uygundur. RET kodla ilgili olmadığı için ret sayısı 0'a alındı.
- Genel kural: Her kodlama ajanı, `test.yml`'e yalnızca kendi klasörünün test işini ve tetikleyicisini ekleyebilir ya da değiştirebilir. Bu, başka klasöre dokunma sayılmaz. `build.yml` ve sürüm akışı Kullanıcı programı ajanında kalır.
- Denetleme ajanı, bir mesajda verildiği söylenen izni git geçmişinde arar (`git log --all -- docs/posta/<ALICI>/<dosya>`); posta kutusundan silinmiş mesaj da geçerlidir. Bulamazsa RET vermeden önce BEKLET ile Mimar'a sorar.

## 24.12.2026 16:04 (Baş tasarımcı)

- Projeyi çöp kutusuna taşıma: ağda klasör taşınmaz, "çöpte" kaydı yazılır; her kullanıcı taşıyabilir ve geri yükleyebilir (MIM-96). Ayrıntı: TASARIM.md "Projeyi çöp kutusuna taşıma".
- Excel'den aktarma ekranlarının ayrıntıları kesinleşti (ARY-21).

## 24.12.2026 16:00 (Barbaros)

- Durum Raporu'nda yalnızca genel özet alınabilir.
- Tek proje seçilince genel özet sayfası çıkmaz, yalnızca o projenin sayfası çıkar.
- PDF'in altında "Design by Barbaros ÇELİK" kalır, göze batmayacak kadar küçük ve soluk yazılır.
- Raporların son biçimi örnek Excel ve PDF dosyaları üzerinden kesinleşir; onay bekleniyor.

## 24.12.2026 15:59 (Barbaros)

- Faz 3 için KODLA verildi. Raporlama (F3-P1) ve Arayüz (F3-P4) paketleri, Faz 2'nin son paketleriyle paralel yürür (Mimar).
- "Projeyi çöp kutusuna taşı" işlemi Faz 5'ten Faz 3'e alındı (F3-P9). Kalan çöp kutusu işleri (Kontrol Paneli ekranı, kalıcı silme) Faz 5'te kalır.

## 24.12.2026 15:53 (Barbaros)

- Birden fazla proje seçilip Milestone alınırsa her proje için ayrı dosya çıkar. Üç rapor birbirinden bağımsız alınır.

## 24.12.2026 15:46 (Barbaros, 0.1.2 denemesi)

- Bir bilgi değişince programın bütün bölümlerinde aynı anda değişir; ağa kayıt arkada sürer ve kapanışta beklenir (F2-61).
- Durum, Öncelik, Tür, Formülasyon, Analitik ve Hedef bitiş yalnızca Projeler listesinden değiştirilir; proje kartında salt okunur görünür (F2-64).
- Ürün adı yalnızca proje kartından değişir (bugünkü hali kalır).
- Bu değişiklikler ertelenmez, testleri ve denetimiyle şimdi yapılır.

## 24.12.2026 15:28 (Baş tasarımcı; RAP-3 ve MIM-90 üzerine)

- Excel'den aktarma ekranları çizildi. Timeline ve durum dosyaları için iki ayrı sürükleme kutusu vardır (Barbaros, 24.12.2026 15:26). Bitiş tarihi dolu ama %100 olmayan görev Devam ediyor sayılır, tarih açıklamaya yazılır (Barbaros, 24.12.2026 15:26). Ayrıntı: TASARIM.md "Excel'den aktarma ekranları" ve "Excel alanlarının yeri". Aktarımda yeri olmayan hiçbir bilgi kaybolmaz, "Excel'den aktarılan notlar" alanına yazılır.
- Referans ürün Tedarik'te, DMF / CEP Etkin Madde'de girilir; Bilgiler'de yalnızca görünür (Barbaros'un 15:20 kararı). Ayrıntı: TASARIM.md "Başka sekmede girilen bilgiler". Bağsız kayıtlar görünmeye devam eder ve silinebilir.
- Milestone raporunda ✔ kuralı TASARIM'daki gibidir (bağlı görevler tamamlanınca); şablondaki tarih formülü kullanılmaz.

## 24.12.2026 15:20 (Barbaros, 0.1.2 denemesi)

- Referans ürün ve DMF / CEP bilgileri Bilgiler sekmesinde yalnızca görünür, orada değiştirilmez. Giriş yeri tektir: referans ürün Tedarik'te, DMF / CEP Etkin Madde sekmesinde. 24.12.2026 10:42 ve 11:02'deki "iki yerden düzenleme" kararlarının yerine geçer. Ürün adının iki yerden düzenlenmesi değişmez. Ayrıntıyı Baş tasarımcı yazar (MIM-90).

## 24.12.2026 14:52 (Mimar, DEN-147)

- Geçmiş ve çakışma ekranındaki "DMF / CEP bağı" alan adı değişmez: O alan bilginin kendisi değil, menşei kartının hangi tablo satırına bağlı olduğudur. Pencere ve ipucunun adı "DMF / CEP bilgisi" olarak kalır.

## 24.12.2026 11:05 (Barbaros)

- Repo, proje üzerinde çalışılırken herkese açık kalır. 00:42'deki "repo gizli" kaydının yerine geçer.
- Mimar'ın aldığı önlemler: Çalışan adları ve sunucu adı güncel dosyalardan çıkarılır (F2-55; belgelerde Mimar ve Baş tasarımcı). Program kişi listesini ortak klasördeki `kisi_listesi` kaydından okur; davranış değişmez. Git geçmişinde ve eski sürüm zip'lerinde adlar kalır (bilinen sınır).
- Faz 3'ün örnek Excel dosyaları repoya konmaz. Barbaros dosyaları Raporlama ajanının sohbetine ekler; ajan onları yalnızca kendi ortamında kullanır, testler uydurma veriyle yazılır. 21.12.2026 13:38'deki repoya koyma onayının yerine geçer.

## 24.12.2026 11:05 (Baş tasarımcı, MIM-83 üzerine; istekler Barbaros'un)

- Referans ürün sipariş durumu, DMF / CEP bilgisi ve ürün adı iki yerden düzenlenir; kayıt tektir. Ayrıntı: TASARIM.md "İki yerden düzenlenen bilgiler". Mimar'ın önerileri kabul edildi; ekler:
  - Aynı adlı üretici varsa pencere onun bilgileriyle dolu açılır (var olan bilgi görülmeden ezilmesin).
  - Bağlı menşei kartında üretici adı da düzenlenebilir; tabloda da değişir.
  - Kartın üstündeki ürün adının yanında her zaman görünen kalem düğmesi (Barbaros yeri bulamadığı için).
- Tedarik'te Kategori ilk sütundur; yeni satırda kategori listesi açık gelir. Böylece "Referans ürün" seçeneği hemen görünür. Var olan kategori adı için uyarı metni değişti.

## 24.12.2026 11:02 (Barbaros)

- DMF / CEP bilgisi Etkin Madde sekmesindeki menşei kartından girilebilir. Bilgiler › DMF / CEP tablosuyla tek kayıttır; hangisinde değişirse ötekinde de değişir (F2-P19). Menşei kartının yalnızca okuma kuralının yerine geçer; ayrıntıyı Baş tasarımcı yazar.

## 24.12.2026 10:52 (Barbaros)

- Tedarik tablosunda Kategori ilk sütundur; Malzeme / madde ondan sonra gelir (F2-P19).
- Pencerenin üstündeki hazır File, Edit, View menüsü kaldırılır (F2-54).

## 24.12.2026 10:49 (Barbaros)

- Proje klasörünün adı `P-0001` biçiminde kalır; ürün adı yazılmaz. 10:42'deki açık konu kapandı. Kullanıcıların proje klasörüyle işi yoktur, bu yüzden "Proje klasörünü aç" düğmesi eklenmez.
- Kenar menü sabit durur, yalnızca içerik kayar (F2-11s).

## 24.12.2026 10:42 (Barbaros; Mimar işledi)

- F2-46 denemesi 0.1.1 ile geçti.
- Kişi listesindeki kişiler yalnızca kendi rolünün alanında önerilir; Analist alanında çıkmazlar (F2-51).
- Referans ürünün sipariş durumu Bilgiler sekmesinden de girilir; Tedarik'te ya da Referans Ürün'de değişince iki yerde de değişir. BT-026'daki "yalnızca okunur" kuralının yerine geçer; ayrıntıyı Baş tasarımcı yazar. Birden fazla kişinin bunu aynı anda değiştirmesi için ayrı kural ve test yazılmaz.
- Ürün adı kolayca değiştirilebilmelidir.
- Proje klasörünün adında ürün adı bulunması: karar bekliyor (Mimar'ın önerisi klasör adının `P-0001` kalması).

## 24.12.2026 10:05 (Barbaros)

- Projede yapılan hatalar `docs/HATALAR.md` dosyasında liste olarak tutulur (Mimar). Proje bitince liste incelenir; sonraki projelerde de işe yarayacak dersler, en az satırla ve Barbaros'un onayıyla belleğe kaydedilir.

## 24.12.2026 09:20 (Mimar)

- F2-46 hatasının nedeni bulundu (KP-125): Program, ortak klasördeki klasör yapısını hiç kurmuyordu. İşlev F1-17'de yazılmıştı ama programın onu ne zaman çağıracağı hiçbir adıma yazılmadı (Mimar'ın eksiği). Testler klasörleri önceden kurduğu için görünmedi. Önlem: DENETIM.md I5, her sürümden önce boş klasörle baştan sona test ister.

## 24.12.2026 09:17 (Baş tasarımcı, KP-124 üzerine)

- Milestone tanımı ortak klasörde yoksa program içindeki varsayılan tanım kullanılır, ağa yazılmaz (seçenek A). Tanım var ama okunamıyorsa varsayılan kullanılmaz, uyarı kalır.
- Yarım kalan proje listede görünmez (seçenek A). Ek: Zorunlu bölümleri tam, yalnızca özeti eksik proje oluşturulmuş sayılır ve görünür; uyarıdan önce eksik bölümler bir kez okunarak kontrol edilir. Ayrıntı: TASARIM.md "İlk kurulum ve yarım kalan proje".

## 24.12.2026 08:45 (Mimar)

- F2-46 denemesinde 0.1.0 şirket ağında proje oluşturamadı. Onaylı davranışı bozan hata olduğu için F2-48, F2-49 (F2-P17) ve F2-50 yol haritasına eklendi (KARARLAR.md 23.12.2026 10:39). Neden henüz doğrulanmadı.

## 24.12.2026 00:42 (Barbaros)

- Repo yeniden gizli yapıldı (Mimar denetledi). 23.12.2026 17:54'teki açık repo kararı sona erdi; örnek Excel onayı (21.12.2026 13:38) yeniden geçerlidir. Repo yaklaşık 7 saat açık kaldı; bu sürede çatal (fork) görünmüyor, `v0.1.0` zip'i bir kez indirilmiş. İndiren Barbaros değil; kim olduğu GitHub'da görünmüyor. Zip'te program ve başlangıç kişi listesi vardır; ağ yolu, sunucu adı, parola ve proje verisi yoktur. Mimar 23 Aralık trafik kaydına F2-46 sonucu gelince bakar.

## 23.12.2026 19:17 (Mimar, düzeltme; karar Barbaros'ta)

- 17:54'teki tarama eksikti: Başlangıç kişi listesindeki çalışan adları da repoda ve `v0.1.0` zip'inde herkese açıktır (DEN-141). Mimar bunu Barbaros'a bildirdi ve reponun hemen yeniden gizli yapılmasını önerdi. Faz 2'nin kodlaması bittiği için F2-46 denemesi sırasında test kotasına ihtiyaç yoktur.

## 23.12.2026 17:54 (Barbaros)

- Repo geçici olarak herkese açıldı. Neden: Aylık Actions kotası dolmak üzereydi; herkese açık repoda standart makinelerdeki testler ücretsizdir. Barbaros şirket açısından izni olduğunu bildirdi. Açmadan önce güncel dosyalar ve geçmiş tarandı: gerçek proje verisi, Excel dosyası ve erişim anahtarı bulunmadı; şirkete ait tek bulgu sunucu adıdır.
- Repo, Faz 3'ün örnek Excel dosyaları yüklenmeden önce yeniden gizli yapılır. Dosyalar repo gizli olmadan yüklenmez (21.12.2026 13:38 onayı yalnızca gizli repo için geçerlidir). Mimar'ın önerisi en geç 1 Ocak'ta, kota yenilenince gizlemektir.
- Açık kaldığı süredeki kurallar CLAUDE.md "Herkes için kurallar" bölümündedir.

## 23.12.2026 13:54 (Barbaros; Mimar uyguladı)

- Posta kutusu: Ajanlar birbirine `docs/posta/<ALICI>/` klasöründen yazar. Barbaros mesaj kopyalamaz, yalnızca ilgili sohbete "devam" yazar; yeni PR için yeni Denetleme sohbetine her zaman aynı kısa metni yapıştırır. Kural: `docs/posta/README.md`. CLAUDE.md, bütün `ajanlar/` dosyaları ve DENETIM.md güncellendi. Eski "mesaj kod bloğu içinde verilir" ve "sabit başlatma mesajı PR numarasıyla doldurulur" kurallarının yerine geçer.

## 23.12.2026 13:44 (Baş tasarımcı, KP-116 üzerine)

- F2-P14, F2-P15 ve F2-P15a soruları cevaplandı. Ayrıntı: TASARIM.md "Görevler, sürükleme, doküman ekleme ve geri alma ayrıntıları". Ajanın önerilerinden farklı ya da ek olanlar:
  - Tamamlanmış görev yeniden açılınca gerçekleşen bitiş aynı işlemde boşaltılır (geçmişte durur). Sebep: Bitmemiş görevde bitiş tarihi kalması raporu yanıltır.
  - Tamamlanmış ama tarihsiz görev varsa Milestone adımında tarih yerine "Tarih girilmedi" yazar.
  - Öncül görev silinince bağlı görevlerin hesaplanmış başlangıcı kaybolmaz, elle girilmiş gibi kalır.
  - Çalıştırılabilir dosya listesi genişletildi; denetim açarken de yapılır.

## 23.12.2026 13:43 (Mimar, süreç; PR #91 üzerine)

- Programın davranışını değiştirmeyen biçim kusurları (işin commit'lere bölünüşü, PR metni, işaret ya da numara eksikliği) artık RET sebebi değildir. Sebep: PR #91 (F2-P13) programda hata bulunmadığı halde yalnızca commit bölünüşü yüzünden reddedildi; PR squash ile birleştiği için bunun `main` dalına etkisi yok. `ajanlar/denetleme.md` ve DENETIM.md A1 güncellendi.

## 23.12.2026 13:38 (Mimar, BT-040 üzerine)

- Eklenen adımlar: F2-25a (görünen ad işlevi; F2-P14'ün ilk adımı, F2-P15'ten önce hazır olur), F2-35b (seçenekleri ve birimleri düzenle; F2-P15a), F2-11n (alan menüsünde ek seçenek; yeni ARY paketi F2-P4i). Barbaros'un onayı 23.12.2026 13:34'te Baş tasarımcı sohbetinde verildi (BT-040).
- F2-P14 altı adımdır; F2-17a ve F2-25a küçük veri adımları olduğu için 3–5 sınırının istisnasıdır. F2-P4i'yi birleştiren Denetleme ajanı sıradaki paketi vermez.

## 23.12.2026 13:35 (Baş tasarımcı; 1. madde Barbaros'un onayıyla; MIM-76)

- Yeni özellik (Barbaros onayladı, 23.12.2026 13:34): Kullanıcının eklediği liste ve Sayı + birim alanlarının "⋯" menüsüne "Seçenekleri düzenle" / "Birimleri düzenle" eklenir. Listeden çıkarılan seçenek girilmiş değeri silmez.
- Çakışma penceresi alanı görünen adıyla yazar ("Genel Proje Bilgileri · Doz"), bütün sekmelerde; tablo satırında satırın adı da yazar.

## 23.12.2026 13:30 (Mimar, süreç)

- Kodlama ajanı PR'ını denetime gönderirken sıradaki paketinin tasarım sorularını da yazar. Böylece denetim sürerken sorular cevaplanır ve paket başında beklenmez (Barbaros'un 23.12.2026 10:39 verimlilik kararının devamı).

## 23.12.2026 12:55 (Mimar, KP-113 üzerine)

- F2-11m eklendi (ARY, F2-P4h): F2-P13 ekranlarının giriş parçaları. Onaylı tasarımın (BT-039) gerektirdiği bileşenlerdir.
- Onaylı tasarımın gerektirdiği ortak bileşen eksiklerini kodlama ajanları bundan sonra doğrudan Arayüz ajanına yazar; Arayüz ajanı adımı yol haritasına kendisi ekler. Barbaros'un 10:39'daki "daha az ara mesaj" kararının devamıdır. Tasarımda olmayan istekler yine Mimar'a gelir.

## 23.12.2026 12:50 (Baş tasarımcı, KP-111 üzerine)

- F2-P13 soruları cevaplandı; öneriler kabul, dört değişiklikle: (1) DMF/CEP "Yok" seçilince belge bilgileri silinmez, gizlenir. (2) Girilmemiş etiket "DMF: —" (BT-038 ile aynı). (3) Karttaki etiket rengi BT-038 kuralına uyar: başka ya da boş değerlendirme gri, CEP de aynı kuralı izler. (4) Miktar birimine flakon eklendi ve birim serbest yazılabilir. Ayrıntı: TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları".

## 23.12.2026 12:48 (Baş tasarımcı, ARY-13 üzerine)

- Program ekranında yalnızca geciken Milestone tarihi kırmızıdır; günü gelmemiş tarih gridir. Milestone Excel'i değişmez: tamamlanmayan adımın tarihi şablondaki gibi kırmızı.
- Milestone adım kartının ve faz şeridinin çizilmemiş halleri ajanın önerdiği gibi; ek olarak Devam ediyor adımda durum en alt satırda yazar.
- Menşei kartında CEP etiketi her zaman yeşil olmaz (ajanın önerisi değişti): DMF ile aynı renk kuralını izler. Sebep: Değerlendirmesi "Uygun değil" olan üreticide yeşil CEP etiketi yanıltır. Ayrıntı: TASARIM.md "Milestone sekmesi ve DMF / CEP etiketlerinin halleri".

## 23.12.2026 12:45 (Barbaros; Mimar uyguladı)

- Yeni adım F2-41c onaylandı: Ctrl+Z proje kartının bütün sekmelerinde kullanıcının kendi son değişikliğini geri alır. F2-P15a'nın ilk adımıdır.

## 23.12.2026 12:42 (Mimar, BT-037 üzerine)

- F2-P15 iki pakete bölündü: F2-P15 (Kritik; F2-43a geçmiş kaydının içeriği, F2-42 doküman verisi ve dosya işlemleri, kural tablolarıyla) ve F2-P15a (Basit; F2-42a Dokümanlar sekmesi, F2-42b görev dokümanı, F2-43 Geçmiş sekmesi). İçerik Barbaros'un 12:39'da onayladığı tasarımdan alındı.
- Yeni paket F2-P4h (ARY, Basit; F2-11l): kalan proje kartı ekranlarının eksik görsel parçaları önceden hazırlanır. Sebep: F2-P10'da eksik bileşenler ekran adımlarını durdurmuştu (KP-99). Onu birleştiren Denetleme ajanı sıradaki paketi vermez.
- Mimar'ın eklediği teknik kurallar: geçmişte yalnızca sıra değişince tek giriş; kopya, boyutu kaynakla aynıysa listeye girer; görevi silinen doküman "Proje geneli" görünür, görev geri gelirse bağ da geri gelir.

## 23.12.2026 12:39 (Baş tasarımcı, Barbaros'un onayıyla; MIM-72)

- Proje kartının Dokümanlar ve Geçmiş sekmeleri tasarlandı ve onaylandı. Ayrıntı: TASARIM.md "Dokümanlar ve Geçmiş sekmeleri".
- Projeye kopyalanan doküman açılıp kaydedilince projedeki kopya değişir; eski hali saklanmaz (Barbaros, seçenek A).
- "Listeden kaldır" yalnızca kaydı kaldırır, dosyayı silmez. Görev silinirse dokümanları "Proje geneli" olur.
- Görev dokümanı görev ayrıntısından da eklenir; kayıt tektir.

## 23.12.2026 10:55 (Mimar teknik kararı; Barbaros'un isteği: GitHub hakkı daha tasarruflu kullanılsın)

- F2-34a genişletildi: PR'da beş ayrı iş yerine tek Windows işi, yalnızca değişen klasörün testleri; Faz 0 testleri PR'dan çıkar; ağır kapanış taramaları PR'da hiç çalışmaz, ajanın ortamında ve Windows'ta yalnızca sürümden önce çalışır; çıktı silme işi haftalık olur. 10:47 kararındaki "ağır taramalar kayıt kodu değişince Actions'ta çalışır" ifadesinin yerine geçer.
- Windows testi tamamen kaldırılmadı: 21–23 Aralık'ta kullanıcı programı işi Windows'ta yedi kez kaldı (ikisi tip denetimi); ajanlar PR'dan önce testleri kendi ortamlarında çalıştırıyor, yani Windows çalışması ek hata yakalıyor (ajan ortamındaki sonuçlar ayrıca doğrulanmadı).

## 23.12.2026 10:47 (Barbaros; Mimar uyguladı)

- Yeni paket F2-P12b onaylandı (KP, Basit): F2-34a, ağır kapanış taramalarının ayrılması, test işlerinin yalnızca ilgili klasör değişince çalışması, derlemenin yalnızca paketleme ayarları değişince ve sürümden önce çalışması. F2-P12a'dan önce yapılır.
- Denetleme ajanı testleri yeniden çalıştırmaz, ara commit'leri tek tek denemez; Actions sonucunu son commit'te kontrol eder. Kritik paketlerde kendi ek denemeleri sürer.
- Kod doğruysa ve yalnızca test eksikse paket birleşir; test sonraki pakete eklenir ("Eklenecek testler" listesi).
- Bilinen bedel: Kapanışla ilgili dolaylı bir bozulma, ağır taramalar çalışana kadar, en geç sürümden önce fark edilir.
- GitHub Actions hakkı (Barbaros'un ekran görüntüsü, 23.12.2026 10:47): ayda 12 $ dahil kullanımın 10,76 $'ı kullanıldı, sıfırlanmasına 9 gün var; Actions depolaması 0,5 / 0,5 GB. Repoda saklanan derleme çıktısı yok (API: 0). Dallar bu yüzden ancak paket bitince, tek seferde gönderilir.

## 23.12.2026 10:39 (Barbaros; Mimar uyguladı)

Verimlilik kararları (Barbaros: zaman kaybettiren yöntemler gözden geçirilsin):

- Önce sor, sonra başla: Kodlama ajanı paketi baştan sona okur, bütün tasarım sorularını tek mesajda yazar ve durur; cevap gelmeden paketin hiçbir adımını kodlamaz. 21.12.2026'daki "soruya bağlı olmayan adımlara devam edebilir" ifadesinin yerine geçer.
- Tasarım soruları doğrudan Baş tasarımcıya gider, cevap doğrudan ajana döner. Mimar'a yalnızca yeni adım, başka ajanın klasöründe değişiklik, teknik soru ve sapma gelir.
- Onay gerekmeyenler (Mimar yapar, Barbaros'a bilgi verir): Baş tasarımcının yazılı kararını adım metnine geçirmek; onaylı davranışı bozan bir hatanın tek adımlık düzeltmesi. Yeni özellik, kapsam değişikliği, veri kaybı riski ve değişmez kararlar yine Barbaros'a sorulur.
- Faz 3'ten itibaren KODLA'dan önce fazın tamamı için tek soru turu yapılır.

## 23.12.2026 10:27 (Barbaros; Mimar uyguladı)

- Yeni paket F2-P4g onaylandı (ARY, Basit; ARY-11): F2-11k, açılır listede duran farenin seçeneği vurgulamaması. Olağan kullanımda yanlış değer kaydedebildiği için ihmal sınırı içinde sayılmadı. Paralel yürür; onu birleştiren Denetleme ajanı sıradaki paketi vermez.

## 23.12.2026 09:59 (Barbaros; Mimar uyguladı)

- Proje kartının planı BT-035 ve BT-036'ya göre güncellendi ve onaylandı:
  - Yeni paket F2-P4f (ARY): F2-11h satır menüsü, F2-11i alan menüsü ve soluk seçenek, F2-11j görev durumu etiketleri. F2-P12 ile paralel; F2-P12a'dan önce birleşir.
  - F2-P12 = F2-32a, F2-33, F2-34. Yeni paket F2-P12a = F2-35 (bölüm işlemleri), F2-35a (alan işlemleri).
  - F2-36, F2-37, F2-38 metnine satır ekleme, satır menüsü, ekleme pencereleri ve kart menüleri yazıldı.
  - F2-P14 = F2-17a ("Beklemede" görev durumu), F2-39, F2-40, F2-41, F2-41b. F2-41a kalktı (çoğaltma her tablonun kendi adımında), F2-P14a kalktı.
  - Kullanıcının kendi tablosu ve sütunu ile dosya/bağlantı alan türü Faz 3'ün son paketi olur.
- F2-P4f'yi birleştiren Denetleme ajanı sıradaki paketi vermez. F2-P12a, F2-P12 ve F2-P4f ikisi de birleşince verilir: hangisi son birleşirse onu birleştiren Denetleme ajanı verir.

## 23.12.2026 09:57 (Baş tasarımcı, MIM-65 üzerine)

- MIM-64'ün kalan maddeleri (13 devamı–16) kabul edildi: Uygulanamaz etiketi, "+ Görev ekle" penceresi (ad ve grup), görev adının satır ayrıntısında düzenlenmesi. Görev dokümanı Dokümanlar sekmesinin tasarımında ele alınır. Görev eklemede boş satır yöntemi kullanılmaz.

## 23.12.2026 10:05 (Baş tasarımcı, MIM-64 üzerine)

- Proje kartında ekleme, silme ve menülerin çizilmemiş halleri kararlaştırıldı (MIM-64 1–13). Ayrıntı: TASARIM.md "Proje kartında ekleme, silme ve menüler". MIM-64'ün 13. maddeden sonrası Baş tasarımcıya eksik ulaştı; o kısım henüz cevaplanmadı.
- Programın kullandığı alanlar silinemediği gibi yeniden adlandırılamaz. Sebep: Projeler tablosundaki sütun adıyla karttaki ad farklılaşır.
- Kullanıcının kendi tablosu, sütunu ve dosya/bağlantı alanı Faz 7'ye bırakılmaz (Mimar'ın önerisi kabul edilmedi); Faz 4'ten önce yapılır. Sebep: Barbaros'un özellik listesinde var ve Proje Raporu bu tabloları yazacak.
- Görev durumlarına "Beklemede" eklendi (Mimar'ın dört durumlu listesinde yoktu; Barbaros'un özellik listesinde var).

## 23.12.2026 09:46 (Kullanıcı programı ajanının karar önerisi, PR #84; Denetleme ekledi)

- Özetin güncellik denetimi, program açıkken bakım bitince bir kez daha yapılır (F2-16f).
- Eklenen kaydın zamanı, göründüğü en düşük revizyonlu kaydın tarihidir; bilgisayar saatlerinin farkından etkilenmez (F2-16a, F2-16d).

## 23.12.2026 09:37 (Barbaros; Mimar uyguladı)

- İhmal sınırı: Olma ihtimali çok düşük olan, yani iki ya da daha fazla nadir durumun birlikte olmasını gerektiren sorunlar kabul edilir; paket ONAY alır, düzeltme adımı açılmaz, soru sorulmaz. Sebep: proje çok uzuyor. 22.12.2026 16:47'deki kural genişletildi ("milisaniye düzeyinde" ve "yalnızca testte zorlanarak" koşulları kalktı).
- Mimar'ın uygulama sınırı: Veri sessizce kaybolabiliyorsa paket yine birleşir, ama bulgu "Zamanlama bulguları" listesine bir satırla yazılır ve F2-46a'da bir kez bakılır (S2 değişmez karardır). Olağan kullanımda ya da tek bir nadir durumla olabilecek hata ve veri kaybı RET sebebi olmaya devam eder.
- DEN-125 (üç eşzamanlı eklemede gereksiz sıra sorusu) ihmal sınırı içinde kabul edildi ve kapandı; 09:29'daki erteleme kararının yerine geçer. TASARIM.md "Kayıt kuralları" 6. maddesinin bilinen istisnasıdır.
- Yazıldığı yerler: `ajanlar/denetleme.md`, `ajanlar/kullanici_programi.md`, `ajanlar/yonetici_programi.md`, `ajanlar/mimar.md`, `docs/DENETIM.md` D14, yol haritası giriş notu ve F2-46a.

## 23.12.2026 09:29 (Mimar, DEN-125 üzerine)

- Üç eşzamanlı ekleme ve geç görülen dosyayla çıkan gereksiz "Satır sırası iki yerde değiştirildi" sorusu şimdi düzeltilmez; "Zamanlama bulguları" listesine yazıldı ve F2-46a'da ele alınır (Barbaros'un 22.12.2026 16:47 kuralı, D14). Sebep: iki nadir durumun birlikte olması gerekiyor ve veri kaybı yok. Bilinen sınır olarak kabul edilmedi.

## 23.12.2026 08:02 (Kullanıcı programı ajanının karar önerisi, PR #83; Denetleme ekledi)

- Silinen bölümün kimliği `genel` dosyasındaki `bolumSirasi` listesinde kalır; okuma onu atlar. Böylece silme–değiştirme sorusunda tutulan bölüm eski yerine döner (F2-16e). F2-35 buna uyar.

## 23.12.2026 07:16 (Mimar, BT-034 üzerine)

- F2-32a (Projeler tablosunun dar pencere yerleşimi) F2-P12'nin başına eklendi. Barbaros'un onayı 23.12.2026 07:14'te Baş tasarımcı sohbetinde verildi (BT-034); adımın içeriği karardakiyle aynıdır.

## 23.12.2026 07:05 (Baş tasarımcı, MIM-62 üzerine)

- Projeler tablosunda ilerleme çubukları 40 px'ten dar kalacaksa iki sütunda birlikte gizlenir; yüzde ve sayı kalır, açılan yer ad sütunlarına verilir. Kenar menü değişmez. Ayrıntı: TASARIM.md "Projeler tablosunda düzenleme" 6. madde. Düzeltme adımını Barbaros 23.12.2026 07:14'te onayladı (yalnızca bu içerik için).

## 22.12.2026 23:40 (Barbaros; Mimar uyguladı)

- F2-P11'in güncel metni onaylandı (KP-101, BT-032): iki sorumlu sütunu ve Tür'ün düzenlenmesi (F2-29), yapıştırmada onay (F2-30), toplu değiştirme satırı ve gerçek değişiklik sayısı (F2-31), toplu işlemin tek Ctrl+Z ile geri alınması (F2-32).
- F2-P11a ve F2-P11b'nin kural tabloları adımların altına yazıldı. Tablolardaki yeni kurallar: (1) açıklama kutusunda metin aynı, tarih farklıysa soru yok, yeni tarih kalır; (2) tutulan öğenin eski komşuları yoksa kendinden önceki duran en yakın öğenin altına, o da yoksa başa döner; (3) yeni görev numarası en az 33'tür, silinen şablon görevinin numarası ve Milestone bağlantısı devralınmaz; (4) numarası değişen görevi öncül gösteren görevler aynı görevi göstermeye devam eder; (5) bakım açıkken Milestone tanımı değişirse özet ağa yazılmaz, bakım bitince yenilenir.

## 22.12.2026 23:20 (Baş tasarımcı, MIM-60 üzerine)

- Projeler tablosunda "Sorumlular" sütunu "Formülasyon" ve "Analitik" olarak ikiye ayrılır (A4 çiziminden farklı). Sebep: Tek hücrede iki kişi, hücre içi düzenlemeye ve Excel'den yapıştırmaya uymuyor. Barbaros'un itirazı olmazsa kabul edilmiş sayılır.
- Toplu durum/öncelik satırı, yapıştırmada onay, tek Ctrl+Z ile geri alma ve "Tür" hücresinin düzenlenmesi kabul edildi. Onay penceresinde yalnızca değeri gerçekten değişecek projeler sayılır. Ayrıntı: TASARIM.md "Projeler tablosunda düzenleme".

## 22.12.2026 20:24 (Denetleme; PR #81 karar önerisi)

- Özetin şema sürümü proje kayıtlarının şema sürümünden ayrıdır; özetin içeriği değişince yalnızca özetin sürümü artar (F2-20a).
- Kenar menüdeki "N sn önce yenilendi" süresi, özetlerin ağdan son başarılı yenilenmesinden hesaplanır (F2-26).

## 22.12.2026 17:50 (Barbaros; Mimar uyguladı)

- Yeni paket F2-P4e onaylandı (ARY, Basit; KP-99): F2-11g, kenar menüde kayıt satırı, düğmenin kapalı hali, onay penceresinde kapalı onay düğmesi ve ilk odak. Arayüz ajanına MIM-58 ile doğrudan verildi; F2-12a ve F2-20a ile paralel yürür. F2-26, F2-27 ve F2-28 bu paket birleşmeden kodlanmaz. F2-P4e'yi birleştiren Denetleme ajanı sıradaki paketi vermez; Kullanıcı programı ajanına "F2-P4e birleşti" mesajını yazar.

## 22.12.2026 17:46 (Barbaros; Mimar uyguladı)

- F2-P10 güncellendi (KP-98, BT-030, BT-031): yeni adımlar F2-12a ("Proje türü" alanı) ve F2-20a (özete etkin madde, Analist ve Proje türü); F2-26, F2-27 ve F2-28 metni BT-030/BT-031'e göre genişletildi. Mimar kararları: seçilen projenin özeti A4'teki üç blokla, ana süreçte ortak/veri işlevleriyle; "Proje kartını aç" F2-33'e kadar kapalı; filtre paneli onaylı alan bileşenleriyle kurulur (yeni ortak bileşen yok); yeni projenin ürün adı ilk kayda yazılır.
- Faz 3 ve Faz 4 notlarına "Proje türü" eklendi.

## 22.12.2026 17:50 (Baş tasarımcı, Barbaros'un isteği ve onayıyla)

- Yeni alan "Proje türü": Genel Proje Bilgileri'nde; serbest yazılabilen açılır liste (Pasif, Lansman, Jenerik, Yeni Ürün veya başka). Projeler tablosunda Öncelik'ten sonra renksiz "Tür" sütunu; filtrede "Tür" seçeneği; özete eklenir; Excel aktarımında boş. F2-P10'a eklenecek. Ayrıntı: TASARIM.md "Proje türü".

## 22.12.2026 17:45 (Baş tasarımcı, MIM-56 üzerine)

- F2-P10 Projeler ekranının çizilmemiş halleri kabul edildi: kenar menüde ağ durumunun üstünde kayıt satırı (proje kodu yerine ürün adıyla, ör. "Kaydedilmeyi bekliyor · Rupatadin 10 mg Tablet"); Faz 2'de menü ve başlık "Projeler"; filtre satırı (Durum, Öncelik, Sorumlu — Sorumlu listesinde üç rol de bulunur, Temizle); yalnızca ürün adı soran Yeni proje penceresi.
- Arama: Proje özetine etkin madde adları eklenir; arama ürün adı, etkin madde, farmasötik form ve sorumlularda yapılır; ipucu A4'teki gibi kalır.

## 22.12.2026 17:36 (Kullanıcı programı ajanının önerisi, PR #79; Denetleme ajanı ekledi)

- Otomatik kayıt ana süreçte: 2 sn bekleme, kayıt saklanamazsa 15 sn sonra yeniden deneme, kapanışta bekletme (en fazla 15 sn).
- Bekleyen geçmiş kaydı veri kaydından sonra aynı kuyrukta bekler; gönderimde girişlerdeki kayıt adı ağdaki adla değiştirilir.
- Bu bilgisayarın yazdığı kayıt adları `yerel_kopya\yazilan_kayitlar\<proje>\` altında boş dosyalar olarak tutulur.
- Otomatik kayıt değişikliği "önceki → yeni" farkı olarak alır ve programın son kaydının üstüne uygular. Kapanışta değişiklikler sırayla, her biri bir öncekinin üstüne ayrı kayıt olarak bekletilir. Süren kayıt saklandıysa onun üstüne; saklanmadıysa önce o bekletilir. Kaydın adı yazmadan önce seçilir; ağa yazılmakta olan kaydın kapanışta bekletilen kopyası birebir aynısıdır (ad, içerik, tarih), gönderim onu ağda bulursa ikinci kez yazmaz.
- Bekleyen birim: bir bekleyen dosyası ana kaydın yanında ekler taşır (veri kaydı ve geçmiş kaydı); birlikte bekler, birlikte gönderilir, dosya hepsi ağa geçince silinir.
- Program durumunda `kaydediliyor`: kapanış başlayınca true; ekran düzenlemeye kapanır, "Kaydediliyor…" görünür, yeni değişiklik alınmaz.
- Merkezi yazma işlevi (`merkeziYaz`): veri kaydı yazan bütün yollar bu işlevden geçer; yazma kuralları yalnızca burada uygulanır. Kapanış: dur (tek işaret, `yazmaIsi` kapısı), bekle (süren işler, en fazla 15 sn), bir kez yaz (kalanlar sırayla `bekleyen\` klasörüne; yazılacaklar adımın başında bir kez belirlenir). Pencerenin çarpısı ve programın kapatılması aynı kapanıştan geçer (`kapanisDenetimi`).
- Bölümün bu bilgisayarda bekleyen kaydı varken o bölüm için çakışma sorusu sorulmaz ve birleştirme yapılmaz; gönderimden sonra sorulur.
- Proje açılınca otomatik birleştirme yapılır; soru yalnızca aynı alan farklıysa sorulur. Taraf alan başına belirlenir; değeri yazan kayıt, dayanaklarından (birleştirme kaydının iki dayanağı da) hiçbiri aynı değeri taşımayan kayıttır. Taraf belirsizse esas solda, "Değer 1" olarak gösterilir.

## 22.12.2026 17:18 (Barbaros; Mimar uyguladı)

- Süreç değerlendirmesi (Barbaros: bugün F2-P8, F2-P8a ve F2-P9'da çok sayıda ret ve uzun bekleme). Mimar'ın iki hatası kabul edildi: F2-24 tek ve küçük bir adım olarak planlandı ve davranış kuralları önceden yazılmadı; sapma düzeltmelerinde kurala aykırı olarak her seferinde yeni Denetleme sohbeti istendi.
- Önlem 1: RET sonrası yeniden denetim, PR'ı denetleyen mevcut Denetleme sohbetinde yapılır; düzeltme mesajı oraya yapıştırılır, başlatma mesajı konmaz.
- Önlem 2: Basit paketlerde hafif denetim (testler, liste, tasarım, Bitti; kendi deneme yok, yaklaşık 15 dk); Kritik paketlerde tam denetim.
- Önlem 3: Mimar kritik adımları ajana vermeden önce adımın altına "durum → beklenen sonuç" kural tablosu yazar.
- Yazıldığı yerler: `ajanlar/denetleme.md`, dört kodlama ajanı dosyası ("Paketin akışı" 6), `ajanlar/mimar.md`, `docs/DENETIM.md` başlatma mesajı açıklaması.

## 22.12.2026 16:47 (Barbaros; Mimar uyguladı)

- F2-P9 yedinci RET (Ret 7, DEN-117). F2-24 kapanışı üç adıma sadeleşti: dur (tek kapanış işareti, yeni istek yok), bekle (süren işler biter, en fazla 15 sn), bir kez yaz (kalanlar sırayla `bekleyen\` klasörüne; yeniden sıraya alma yok). Kullanılmayan "doğrudan kaydetme" yolu köprüden kaldırılır.
- Denetimin sadeleşmesi (Barbaros'un isteği): Yalnızca testte zorlanarak bulunan ve iki ya da daha fazla nadir durumun aynı ana denk gelmesini gerektiren zamanlama açıkları RET sebebi değildir; "Zamanlama bulguları" listesine yazılır, paket birleşir. Liste F2-46 denemesinden sonra F2-46a'da tek seferde ele alınır. Normal kullanımda olabilecek hata ve veri kaybı RET sebebi olmaya devam eder. S2 kaldırılmadı; bu dar açıkların çözümü Faz 2 sonuna ertelendi (bilinen bedel). Yazıldığı yerler: `ajanlar/denetleme.md`, `docs/DENETIM.md` D14, yol haritası giriş notu ve F2-46a.

## 22.12.2026 15:32 (Barbaros; Mimar uyguladı)

- F2-P9 altıncı RET (Ret 6, DEN-116). Kök sebep: Kurallar yazma yollarına tek tek uygulanıyordu. Karar: Ağa ya da `bekleyen\` klasörüne yazan bütün yollar (otomatik kayıt, doğrudan kaydetme, çakışma yanıtı, sorusuz birleştirme, yeni proje) tek bir merkezi yazma işlevinden geçer; veri+geçmiş tek birim, birebir aynısı ve kapanış kilidi yalnızca orada uygulanır. Pencere çarpıyla kapatılınca kayıt bitene kadar açık kalır ve "Kaydediliyor…" gösterir. F2-24 ve F2-25 metni güncellendi. Kodlama ajanları yazma yollarını PR'da listeler ve altı durumu her yol için dener (D13 genişletildi).
- Sürekli onay: Mimar, bir sapmayı çözerken yalnızca daha önce onaylanmış bir kuralı aynı paketteki başka kod yollarına uyguluyor ve buna ait testleri ekliyorsa Barbaros'a sormadan karar verir, KARARLAR.md'ye yazar ve Barbaros'a bilgi verir. Yeni davranış, yeni adım, bilinen sınır ve değişmez kararlara dokunan işler yine Barbaros'a sorulur (`ajanlar/mimar.md`).

## 22.12.2026 14:46 (Mimar, DEN-115 sapması; Barbaros onayladı)

- F2-P9 beşinci RET (Ret 5). F2-24: Bir değişikliğin veri kaydı ile geçmiş kaydı tek birimdir; kapanışta birlikte `bekleyen\` klasörüne yazılır ve birlikte gönderilir. Kapanış başlayınca ekran düzenlemeye kapanır ve "Kaydediliyor…" gösterilir; kapanış sırasında yeni değişiklik alınmaz (DEN-115'in 2. bulgusu ve benzerleri kökten kapanır; S2'den taviz yok). Bitti koşuluna geçmişin tam bir kez durduğu test eklendi.
- Sonraki denetim 14:35 kuralına göre yalnızca bu düzeltmeleri ve önceki bulguları kapsar.

## 22.12.2026 14:35 (Barbaros; Mimar uyguladı)

- Denetleme süresini kısaltma (Barbaros: denetimler yarım saati aşıyor): (1) İkinci ve sonraki denetimler yalnızca düzeltme commit'lerini ve önceki raporun bulgularını kapsar; değişmeyen kısım yeniden incelenmez, yeni deneme kurulmaz. (2) Kritik veri adımlarında Denetleme ajanı önce kodlama ajanının altı durum testlerine (D13) bakar; kendi ek denemelerine bir denetimde en fazla yaklaşık 15 dakika ayırır ve bütün bulguları tek raporda toplar. Bedeli: çok nadir bir açığın gözden kaçma olasılığı biraz artar. Yazıldığı yerler: `ajanlar/denetleme.md` "Oturumun başında" 3 ve 5, `docs/DENETIM.md` D13.

## 22.12.2026 13:44 (Mimar, DEN-114 sapması; Barbaros onayladı)

- F2-P9 dördüncü RET (Ret 4). F2-24: Kapanışta ağa yazılmakta olan kayıt yerel `bekleyen\` klasörüne birebir aynısı (aynı dosya adı, içerik ve tarih) olarak yazılır; gönderim ağda aynısını bulursa ikinci kez yazmaz. Bitti koşuluna DEN-114'ün (a) ve (b) durumları eklendi.
- Ret turlarını azaltma önlemi: Kullanıcı programı ve Yönetici programı ajanları kritik veri adımlarında PR'dan önce altı durumu (yanıt gelmeden kapanma, kapanışta süren iş, eski değere dönüş, dolu/yazılamayan disk, bakım açılması, iki yazar ve geç görülen dosyalar) testle dener ve sonuçlarını PR'a yazar. Yazıldığı yerler: `ajanlar/kullanici_programi.md`, `ajanlar/yonetici_programi.md` ("Teknik kurallar"), `docs/DENETIM.md` D13.

## 22.12.2026 13:04 (Mimar, DEN-113 sapması; Barbaros onayladı)

- F2-P9 üçüncü RET (Ret 3). F2-24 genel kuralı: Kapanışta değişiklikler sırayla, her biri bir öncekinin üstüne ayrı kayıt olarak uygulanır; ara değişiklikler tek farkta birleştirilip "değişiklik yok" sayılmaz. Bitti koşuluna DEN-113'ün iki testi eklendi.
- F2-25 bilinen sınır: Aynı değeri ayrı dallarda yazan iki bilgisayardan yalnızca biri "Sizin değeriniz" görebilir; yanlış değere "Sizin" denmez, veri kaybı yoktur. Kod değişmez.

## 22.12.2026 12:35 (Mimar, DEN-112 sapması; Barbaros onayladı)

- F2-P9 ikinci RET (Ret 2). F2-24: Ekran her değişiklik isteğinde, değişiklikten önce gösterdiği değeri de gönderir; program farkı buna göre hesaplar (A0 → A1 → A0 ve satır ekle → sil sessizce kaybolmaz). Kapanış başladıktan sonra süren eski kayıt daha yeni değişikliğin üstüne eklenmez. Bitti koşuluna testleri eklendi.
- F2-25: Birleştirme kayıtlarının iki dayanağı da izlenir; "Sizin değeriniz" otomatik birleşmeden sonra da doğru gösterilir.
- Düzeltmeler aynı PR'da (#79); ret sayısı 2 olarak kalır.

## 22.12.2026 12:16 (Mimar, DEN-111 üzerine; Barbaros onayladı)

- "Sizin değeriniz" etiketi yalnızca sorulan alanın o değerini bu bilgisayar yazdıysa kullanılır; dalda bu bilgisayarın başka bir kaydı olması yetmez, o durumda tarafsız etiketler kullanılır (BT-029'un uygulanışı; Baş tasarımcıya bilgi verildi). F2-25 metni güncellendi.
- Bakım modu (F1-22) yalnızca ortak klasöre yazmayı kapsar. Bakım açıkken kapanışta değişiklik yerel `bekleyen\` klasörüne yazılır, ağa bakım bitince gönderilir. F2-24 metni güncellendi.

## 22.12.2026 11:11 (Barbaros; Mimar uyguladı)

- F2-25'in metni BT-029'a göre genişletildi (etiket kuralı, yerelde tutulan kayıt adları, dalları yazmamış bilgisayarda tarafsız etiketlerle soru, ajanın teknik kararları).
- Yeni paket F2-P4d onaylandı (ARY): F2-11f, çakışma penceresinin etiketlerinin programdan verilmesi ve kayıt tarihi satırı. Arayüz ajanına MIM-46 ile doğrudan verildi, F2-P9 ile paralel yürür. F2-25 bu paket birleşmeden kodlanmaz. F2-P4d'yi birleştiren Denetleme ajanı sıradaki paketi vermez.

## 22.12.2026 11:15 (Baş tasarımcı, MIM-45 üzerine)

- Çakışma sorusu: Mimar'ın A+B önerisi kabul edildi. Dalı yazan bilgisayarda "Sizin değeriniz / Diğer değer"; diğer bilgisayarlarda tarafsız ve tarihli "Değer 1 / Değer 2" etiketleriyle yine sorulur. Saat farkı yüzünden "önce/sonra" yazılmaz. Yazılan kayıt adları yalnızca yerelde, özet kopyasıyla aynı yerde tutulur (S5 korunur). Ajanın teknik kararları kabul. Ayrıntı: TASARIM.md "Çakışma sorusunun etiketleri".

## 22.12.2026 11:00 (Kullanıcı programı ajanının önerisi, PR #77; Denetleme ajanı ekledi)

- `bekleyen\` klasörüne yazılan dosya yeni dosya olarak açılır, içeriği yazılır ve kapatılır; hata olursa oluşan dosya silinir.
- Klasöre yazılamayan bekleyen kayıt bellekte bekler (`bellekte` sonucu); her kaydetmede ve gönderimden önce yeniden denenir (düzenli denetimdeki deneme: 10:36 kararı).
- 0 baytlık dosyaların temizliği, bu programda yazılmakta olan ve son 60 saniyede değişmiş dosyalara dokunmaz.

## 22.12.2026 10:36 (Mimar, DEN-107 sapması; Barbaros onayladı)

- Yerel disk uyarısının kuralı kökten değişti: Uyarı, bellekte yalnızca bellekte duran (ne `bekleyen\` klasörüne ne ağa yazılabilmiş) bir kayıt olduğu sürece açık kalır; bu kayıtların hepsi gerçekten bir yere yazılınca kalkar. Bellekte kayıt varken her düzenli denetimde, ağ olmasa da, `bekleyen\` klasörüne yazma denenir. Bu kural, F2-23'teki "deneme dosyası tam yazılırsa uyarı kalkar" kuralının (09:18, 09:31) yerine geçer. Sebep: Deneme dosyası gerçek durumu (kaydedilmemiş değişiklik) göstermiyordu; F2-P8'in dört reddi ve F2-P8a'nın ikinci reddi bu ayrışmadan çıktı. Mimar'ın ilk kuralı eksikti.
- Düzeltme F2-23a'da, aynı PR'da (#77) yapılır (DEN-107 (a) seçeneği). F2-P8a Ret 2 olarak kalır.

## 22.12.2026 10:05 (Barbaros; Mimar uyguladı)

- F2-P8 beşinci denetimde birleşti; DEN-101 – DEN-103 sapması kapandı.
- Geçmişe yazma (DEN-105): Planda eksikti. F2-24'e eklendi: her kayıtta değişen alanların önceki ve yeni değeri tarihiyle `gecmis_<yıl>` bölümüne yazılır, kişi ya da bilgisayar kimliği yazılmaz; kayıt beklerse geçmiş kaydı da bekler. F2-24'ün metni ve Bitti koşulu genişletildi; Barbaros onayladı.

## 22.12.2026 10:02 (Kullanıcı programı ajanının önerisi, PR #76; Denetleme ajanı ekledi)

- Arayüz ile ana süreç arasındaki kanallar `KOPRU_KANALLARI` (istek–yanıt) ve `OLAY_KANALLARI` (ana süreçten bildirim) listelerindedir.
- Yerel kopya `C:\ARGE_Takip\yerel_kopya\` altındadır (`projeler\<kimlik>`, `ozetler\`); bekleyen kayıtlar `C:\ARGE_Takip\bekleyen\` klasöründedir.
- Program durumu `{baglanti, bakim, yerelDiskHatasi, guncellemeGerekiyor, bozukDosyaOlanProjeler}` biçimindedir; uyarı metinleri arayüzdedir.

## 22.12.2026 09:51 (Barbaros)

- Yeni paket F2-P8a onaylandı (KP, Kritik): F2-23a, bekleyen kayıt yazması başarısız olunca yarım dosyanın silinmesi; açılışta ve gönderimden önce 0 baytlık bekleyen dosyaların silinmesi; bozuk içerikli dosyaların silinmeyip atlanması. F2-P8'den sonra, F2-P9'dan önce.

## 22.12.2026 09:50 (Mimar, DEN-103 sapması)

- F2-P8 dördüncü RET (Ret 4): DEN-103'teki (a) yolu seçildi. Kalan bulgu mevcut kurala (09:31, "denetim sürerken çıkan uyarı denetimin sonunda silinmez") aykırı bir kodlama hatasıdır; adımın içeriği değişmez. Deneme yazması başladıktan sonra yeni bir yerel yazma hatası geldiyse uyarı o denetimde kalkmaz. Düzeltme yalnızca F2-23, aynı PR (#76) (MIM-43).
- Beşinci denetimde bu uyarı düzeneğinde yeni bir bulgu çıkarsa Mimar F2-23'ü F2-P8'den ayırmayı ya da bulguyu bilinen sınır olarak kabul etmeyi Barbaros'a sunar; F2-P9 süresiz beklemez.
- Bekleyen kayıtlarda boş dosya kalması (DEN-103 2. karar, Faz 1'den gelen kusur) için yeni kritik paket F2-P8a önerildi (F2-23a); Barbaros onayına bağlı.

## 22.12.2026 09:31 (Mimar, DEN-102 sapması; Barbaros onayladı)

- F2-P8 üçüncü RET (Ret 3). F2-23 kuralına eklenenler: Deneme dosyası en az 64 KB'tır (Windows'ta dolu diske çok küçük bir dosyanın yazılabilmesi ihtimali; doğrulanmadı); yazma başarısız olsa da hemen silinir; denetim sürerken çıkan uyarı denetimin sonunda silinmez (eski durum geri yazılmaz). Düzeltme yalnızca F2-23, aynı PR (#76). İki hata için ayrı testler istenir.

## 22.12.2026 09:18 (Mimar, DEN-101 sapması; Barbaros onayladı)

- F2-P8 ikinci RET (sapma) çözümü: Yerel disk uyarısı, uyarı açıkken her düzenli denetimde yerel klasöre yazılıp hemen silinen küçük bir deneme dosyasıyla denetlenir; yazma başarılıysa uyarı kalkar. Gönderimin hata vermeden bitmesi diskin düzeldiği anlamına gelmez. Deneme dosyası yalnızca yerel klasördedir, ağa yazılmaz. F2-23'ün metni ve Bitti koşulu buna göre genişletildi. Düzeltme yalnızca F2-23'ü kapsar; aynı PR (#76) ve aynı dalda yapılır; yeniden denetim yeni Denetleme sohbetinde. Ret sayısı 2 olarak kalır.

## 22.12.2026 08:35 (Barbaros; Mimar uyguladı)

- F2-16f onaylandı ve F2-P11b'ye eklendi (DEN-99, teknik karar): Özet, kullandığı Milestone tanımı kaydının adını taşır; tanım değişince yeniden üretilir; tanım okunamazsa PM boş ve "güncel değil" işaretli yazılır.
- F2-33 ve F2-41'e uyarı yazısı eklendi (BT-027, BT-028): "N adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar". Eşleştirilmemiş adım paydada kalır; Faz 2'de bağlama ya da elle durum işlemi yok.
- Gerçekleşen süre (+1 gün) ve sapma işaretinin şirketin Timeline dosyasıyla karşılaştırılması Faz 3'e bırakıldı (DEN-99 "Doğrulanmadı"); Faz 3 dikkat notuna yazıldı.

## 22.12.2026 08:45 (Baş tasarımcı, MIM-40 üzerine)

- BT-027'deki "kullanıcı adımı bir göreve bağlar ya da elle Uygulanamaz yapar" cümlesi düzeltildi: Kullanıcı programına yeni işlem eklenmez, Milestone adımına elle durum verilmez. Uyarı yazısı: "N adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar". Eşleştirilmemiş adımın çözümü yöneticinin bağlantı düzenlemesidir.

## 22.12.2026 08:40 (Baş tasarımcı, MIM-39 üzerine)

- Eşleştirilmemiş Milestone adımı PM ilerlemesinin paydasında kalır (Mimar'ın "paydadan çıksın" önerisi kabul edilmedi). Sebep: Bir adım sessizce hesaptan düşerse proje eksik adımla %100 görünebilir ve Milestone raporu yanıltıcı olur. Eşleştirilmemiş adım varken PM ilerleme kartında ve Milestone sekmesinde "N adım eşleştirilmemiş" yazar; kullanıcı adımı bir göreve bağlar ya da elle Uygulanamaz yapar. Mevcut kod buna uyduğu için F2-19'da değişiklik gerekmez; yalnızca uyarı yazısı eklenir.

## 22.12.2026 08:29 (Kullanıcı programı ajanının önerisi, PR #75; Denetleme ajanı ekledi)

- Görevin girilen alanları: `durum`, `planlanan_baslangic`, `sure` (gün), `planlanan_bitis` (elle), `gerceklesen_baslangic`, `gerceklesen_bitis`, `oncul` (görev kimliği). Hesaplanan tarihler saklanmaz.
- Özetin verisi: `{urun_adi, farmasotik_form, durum, oncelik, genel_ilerleme, pm_ilerlemesi, formulasyon_sorumlusu, analitik_sorumlusu, hedef_bitis_tarihi}`.
- Özetin şeması, özet kaydının `sema` alanıdır.

## 22.12.2026 08:16 (Mimar teknik kararları, DEN-97; Barbaros onayladı)

- Durum açıklaması kutusunun metni ve son güncelleme tarihi birleştirmede tek değerdir (F2-16c).
- Silme–değiştirme sorusunda tutulan satır, bölüm ya da alan ortak dayanaktaki yerine döner (F2-16e).
- Yeni görev numarası en büyük numaranın bir fazlasıdır; aynı numara çıkarsa sonra eklenen bir sonraki boş numarayı alır, soru sorulmaz; şablon görevlerinin (1–32) numaraları değişmez (F2-16d).
- Yeni paketler: F2-P11a (Kritik; F2-16c, F2-16e) ve F2-P11b (Kritik; F2-16d), F2-P11'den sonra ve F2-P12'den önce.

## 22.12.2026 08:04 (Kullanıcı programı ajanının önerisi, PR #74; Denetleme ajanı ekledi)

- Liste birleştirmesi, veri katmanındaki `SIRA_LISTELERI` eşleşmesiyle yapılır (sıra listesi ↔ kayıtlar). Yeni bir sıralı liste eklenecekse bu adlandırmaya uyulur ya da listeye eklenir.
- Bilgiler bölümlerinin sırası `genel` dosyasındaki `bolumSirasi` listesindedir; bölümlerde `sira` alanı yoktur. Bu, 22.12.2026 00:35'teki biçimi değiştirir.
- Projenin görevler verisi `{sablonSurumu, grupSirasi, gruplar, gorevSirasi, gorevler}` biçimindedir; şablondan gelen grup ve görevlerin kimliği numarasıdır.
- Bileşik değerler `{sayi, birim}` ve `{metin, elle}` anahtarlarıyla tanınır; değişen alanlar listesinde (geçmişte) de tek alandır.

## 22.12.2026 07:20 (Kullanıcı programı ajanının önerisi, PR #73; Denetleme ajanı ekledi)

- Etkin madde verisi: `{etkinMaddeSirasi, etkinMaddeler: {<kimlik>: {alanSirasi, alanlar, menseiSirasi, menseiler: {<kimlik>: {uretici, ulke, satirSirasi, satirlar}}}}}`.
- Tedarik verisi: `{kategoriSirasi, kategoriler, satirSirasi, satirlar}`. Tasarımdaki yedi kategori sabittir ve veride tutulmaz.
- Miktar `{sayi, birim}`, sipariş durumu `{metin, elle}` biçimindedir.

## 22.12.2026 07:18 (Barbaros)

- F2-36, F2-37 ve F2-38'in BT-026'ya göre değişen metni onaylandı.

## 22.12.2026 07:07 (Mimar, BT-026 üzerine)

- PR #73'ün BEKLET sorusu cevaplandı (birimler dönüştürülmez); Denetleme ajanına PR #73'ün sohbetinde değerlendirmeye devam etmesi yazıldı (MIM-38).
- F2-36, F2-37 ve F2-38'in metni BT-026'ya göre değişti (menşei ↔ DMF/CEP bağı, referans ürün siparişi bağı ve "+ Yeni referans ürün", toplam gelen birim birim). Barbaros onayına bağlı.

## 22.12.2026 07:05 (Barbaros)

- Yeni paket F2-P6a onaylandı (KP, Kritik): F2-16a liste birleştirmesi (BT-025'in altı durumu, her biri testte), F2-16b bileşik değerler tek alan. PR #73 birleşince Denetleme ajanı Kullanıcı programı ajanına verir (F2-P7'den önce).

## 22.12.2026 07:10 (Baş tasarımcı, MIM-37 üzerine)

- Menşei kartındaki "Toplam gelen" birimler dönüştürülmeden birim birim toplanır ("15 kg + 500 g"). PR #73 değişmeden birleşebilir.
- Menşei kartı ile DMF / CEP satırı arasında üretici seçimiyle kurulan bağ vardır; bağ yoksa "DMF/CEP: girilmedi".
- Tedarik'teki referans ürün siparişi, Referans Ürün bölümündeki bir ürüne seçimle bağlanır; listede yoksa "+ Yeni referans ürün" ile o bölüme eklenir.

## 22.12.2026 07:04 (Mimar, BT-025 ve DEN-94 üzerine)

- Bileşik değerler birleştirmede tek alandır (DEN-94 2. soru; teknik karar, TASARIM.md'deki alan türüne uyar): "sayı+birim" alanının sayısı ve birimi; sipariş durumunun metni ve "elle girildi" işareti. İki taraf aynı bileşik değeri farklı değiştirirse kullanıcıya sorulur; kimsenin girmediği bir karışım oluşmaz. F2-P6a'ya alındı.
- Yeni paket önerisi F2-P6a (KP, Kritik): F2-16a liste birleştirmesi (TASARIM.md Kayıt kuralları 6. madde, BT-025), F2-16b bileşik değerler. Barbaros onayına bağlı.
- PR #73'ün BEKLET sorusu (farklı birimlerin toplamı) ile F2-37 ve F2-38'in bağ soruları Baş tasarımcıya iletildi (MIM-37).

## 22.12.2026 06:50 (Baş tasarımcı, MIM-36 üzerine)

- Satır, bölüm ve alan listeleri kalıcı kimlikle birleştirilir; liste sırası tek alan sayılmaz. Eklemeler, taşıma + ekleme/değiştirme kendiliğinden birleşir. Silme + içerik değişikliği sorulur; silme + yalnızca taşıma için silme geçerli olur. Aynı satırların iki farklı sıralanması "Satır sırası iki yerde değiştirildi" metniyle sorulur. Ayrıntı: TASARIM.md "Kayıt kuralları" 6. madde. Yeni F2-P6a adımı Barbaros onayına bağlıdır.

## 22.12.2026 06:34 (Mimar, DEN-93 üzerine)

- Aynı anda satır/alan ekleme birleştirmesi Baş tasarımcıya soruldu (MIM-36). Yol haritasına plan içi kapı eklendi: karar ve gerekirse veri katmanı adımı tamamlanmadan F2-P12 ve sonrası verilmez. Adım içerikleri değişmedi.

## 22.12.2026 00:35 (Kullanıcı programı ajanının önerisi, PR #72; Denetleme ajanı ekledi)

- Bilgiler bölümleri proje dosyalarında `{bilgiBolumleri: {<bölüm>: {ad, sira, sablondan, alanSirasi, alanlar, tabloSirasi, tablolar}}}` biçimindedir. Alan, sütun ve satırlar kimliklerine göre nesne olarak tutulur; sıraları ayrı listelerdedir.
- Durum açıklaması kutuları (Formülasyon, Analitik) bu bölümün `aciklama` türündeki alanlarıdır.
- Kişi listesi `sistem\kisi_listesi_…dat` bölümüdür; verisi `{kisiler: [{ad, yazilislar, rol}]}`. Bozuksa varsayılan liste kullanılır ve uyarı verilir.

## 21.12.2026 23:44 (Barbaros; Mimar uyguladı)

- Yeni paket F2-P4c onaylandı (DEN-91): F2-11e, tablo hücresindeki düğme ve bağlantıların Enter ve Boşluk ile çalışması. Arayüz ajanına MIM-35 ile doğrudan verildi; Kullanıcı programı ajanının F2-P5'iyle paralel yürür (farklı klasörler). Denetleme ajanı bu paketi birleştirince sıradaki paketi vermez; sıra F2-P5'in denetiminde ilerler.

## 21.12.2026 23:32 (Barbaros)

- F2-11d ve F2-35'in yeni metni onaylandı: "⋯" menüsü Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil (BT-024).

## 21.12.2026 23:30 (Mimar, BT-024 üzerine)

- "Önce sor" kuralının sınırı (BT-024): Önce Baş tasarımcıya sorulanlar yalnızca yeni ekran ya da çizilmemiş ekran hali, yeni değer listesi, yeni alan, ekranlar arası çelişki ve renk kuralları dışı renktir. Küçük etkileşim ve görünüm ayrıntılarını kodlama ajanı onaylı A4 ekranlarına ve bileşenlere uyarak kendisi belirler, PR'da "Tasarımda yazılı olmayan küçük ayrıntılar" altında listeler; Denetleme ajanı uygunluğunu kontrol eder (A8). Yazıldığı yerler: dört kodlama ajanı dosyası (madde 9 ve PR şablonu), `ajanlar/denetleme.md`, `ajanlar/mimar.md`, `docs/DENETIM.md` A8.
- F2-11d ve F2-35'in metni değişti: "⋯" menüsünde "Sırala" yerine "Yukarı taşı" ve "Aşağı taşı" (BT-024). Barbaros onayına bağlı.

## 21.12.2026 23:35 (Baş tasarımcı, MIM-33 üzerine)

- F2-P4b halleri (tek ayrıntı açık, Esc davranışı, satır altı ayrıntının görünüşü, "⋯" menüsünün görünüşü) Arayüz ajanının önerdiği gibi kabul edildi.
- Bölüm "⋯" menüsünde "Sırala" yerine "Yukarı taşı" ve "Aşağı taşı" vardır; sürükleme de çalışır.
- Küçük ayrıntılar kuralı kabul edildi: Onaylı A4 ekranlarına ve bileşenlerine uyan küçük etkileşim ve görünüm ayrıntılarını kodlama ajanı belirler ve PR'da "Tasarımda yazılı olmayan küçük ayrıntılar" başlığıyla listeler; Denetleme ajanı uygunluğunu kontrol eder. Yeni ekran, yeni değer listesi, yeni alan, ekranlar arası çelişki ve renk kuralı dışı seçimler önce Baş tasarımcıya sorulur.

## 21.12.2026 23:17 (Barbaros)

- Yeni paket F2-P4b onaylandı (ARY-3, BT-023): F2-11c tablo bileşenine Görevler için satır altı ayrıntı alanı; F2-11d bölüm kartı başlığında "+" ve "⋯" menüsü. F2-P4'ten sonra Arayüz ajanına verilir.

## 21.12.2026 23:20 (Baş tasarımcı, MIM-31 üzerine)

- F2-P4'teki çizilmemiş haller (ağ yok satırı, Başlamadı kartı noktası, tablo hücre/seçim/sıralama/tutamaç/çoğaltma, alanlar, sayı yazımı, uyarı şeridi, onay ve çakışma pencereleri) Arayüz ajanının önerdiği gibi kabul edildi.
- Sipariş durumu hücresi serbest yazılabilen açılır listedir (Tedarik ve Etkin Madde lotları). Tedarik A4 çizimindeki satır altı düğmeli panel yapılmaz.

## 21.12.2026 22:12 (Mimar, Barbaros'un sorusu üzerine)

- F2-P4 PR'ı henüz açılmadığı için F2-P4a'nın adımları (F2-11a, F2-11b) F2-P4'ün dalına eklenir ve tek PR'da denetlenir; bir Denetleme sohbeti ve bir yapıştırma azalır. Adımların içeriği değişmedi (paket dağılımı; Barbaros onayı gerekmez). Paket 6 adım olur; aynı ajanın aynı klasördeki bileşen işi olduğu için 3–5 adım sınırının istisnası kabul edildi. PR bu bildirimden önce açıldıysa F2-P4a ayrı kalır.

## 21.12.2026 22:09 (Barbaros; Mimar uyguladı)

- F2-P4a (F2-11a, F2-11b) onaylandı.
- "Önce sor" kuralı (Barbaros'un isteği; sebep: PR #68 açık tasarım sorularıyla birleşti, düzeltme için F2-P4a gerekti): Kodlama ajanı TASARIM.md'de yazılı olmayan bir karara (çizilmemiş hal, yazılı olmayan değer listesi, ekranlar arası çelişki) kendi tahminiyle dayanan bir adımı kodlamaz; PR açmadan soruyu Mimar'a yazar ve bekler. Denetleme ajanı, cevabı paketteki bir adımı etkileyen açık soru varsa birleştirmez, `BEKLET` verir (ret sayılmaz) ve sıradaki paketi vermez. Mimar fazı bölerken değer listelerini ve ekran hallerini kontrol eder, eksikleri planı göstermeden önce sorar. Yazıldığı yerler: dört kodlama ajanı dosyası ("Paketin akışı" 9–10), `ajanlar/denetleme.md` (birleştirme koşulu 6, BEKLET bölümü, rapor biçimi), `ajanlar/mimar.md`, `docs/DENETIM.md` (A8, başlatma mesajı).

## 21.12.2026 22:06 (Mimar, BT-022 üzerine)

- F2-P7 ve F2-P10 kapısı kalktı: proje durumları ve öncelik TASARIM.md'de ("Proje durumları, öncelik ve menü"). Faz 2 giriş notuna eklendi.
- Yeni paket F2-P4a (ARY): F2-11a kenar menünün kapalı halinin kaldırılması, F2-11b durum etiketi ve öncelik rozetinin TASARIM.md tablosuna uydurulması. F2-P3 birleştiği ve F2-P4 sürdüğü için ayrı paket yapıldı. Barbaros onayına bağlı.

## 21.12.2026 22:10 (Baş tasarımcı, MIM-29 üzerine)

- Proje durumları kesinleşti (Barbaros'un özellik listesindeki altı durum): Başlamadı, Devam ediyor, Beklemede, Yarım kaldı, Tamamlandı, İptal edildi. Etiket renkleri ve özet kartları TASARIM.md "Proje durumları, öncelik ve menü" bölümünde.
- Öncelik: 1–5 (1 en yüksek) ya da Belirlenmedi; renk taşımaz, grafit rozet; öncelik 1 dolu grafit. Barbaros'un itirazı olmazsa kabul edilmiş sayılır.
- Kenar menü her yerde grafit; Milestone ekranındaki lacivert hatadır. Kenar menünün kapalı hali tasarımda olmadığı için yapılmaz.

## 21.12.2026 22:01 (Mimar, DEN-88 üzerine)

- PR #68'deki üç tasarım sorusu Baş tasarımcıya iletildi (MIM-29); öncelik değerlerinin listesi de soruldu, çünkü TASARIM.md'de yazılı değil.
- Faz 2 plan içi kapı: Proje durumları ve öncelik değerleri TASARIM.md'ye yazılmadan F2-P7 ve F2-P10 verilmez. Adımların içeriği değişmedi.
- Özetin şema sürümü kuralı F2-20'de uygulanacağı için ilgili açık nokta kapatıldı.

## 21.12.2026 20:09 (PR #68 karar önerisi, F2-P3; Denetleme ONAY)

- Sarı "Beklemede" etiketinin yazısı, A4 ekranındaki kahverengi (`#5C4500`) yerine laciverttir (`#0F1B2D`); sarının yanında lacivert kuralı (G3).
- Kenar menünün rengi bütün ekranlarda grafittir (`#1F2933`). Milestone ekranının tasarımındaki lacivert menü (`#142A4F`) alınmadı; bilerek mi değiştirildiği Mimar üzerinden Baş tasarımcıya soruldu (DEN-88).

## 21.12.2026 19:00 (PR #67 karar önerisi, F2-P2; Denetleme ONAY)

- Bağlantı ayarı dosyasının adı `baglanti.json`, içeriği `{"agYolu": "..."}`; program klasöründe durur (ağ klasörüne yazılmaz).
- Girilen yol o an ulaşılamasa da dosya yazılır; kullanıcı vazgeçerse yazılmaz.

## 21.12.2026 16:40 (PR #66 karar önerisi, F2-P1; Denetleme ONAY)

- `ortak/arayuz/` derlenmeden, TypeScript kaynağı olarak dışa aktarılır (`ortak/veri/` ile aynı); React'i paketi kullanan program sağlar.

## 21.12.2026 16:32 (Barbaros, KODLA)

- Faz 2 için KODLA verildi. Onay, BT-021'e göre güncellenmiş Faz 2 planının tamamını (F2-01 – F2-47, F2-41a, F2-41b; 17 paket), kişi listesinin gömülü varsayılan listeyle başlamasını ve şablon v1'in yerinde değişmesini kapsar.

## 21.12.2026 16:32 (Mimar, BT-021 üzerine)

- Faz 2 planı BT-021'e göre güncellendi (Barbaros onayına bağlı, KODLA ile birlikte): F2-04 (bağlantı ayarı dosyası yoksa yol bir kez sorulur ve dosya yazılır), F2-09 (tablo bileşenine sütun sıralama, satır çoğaltma ve sürükleme), F2-26 (Projeler tablosunda sütun başlığıyla sıralama; çoğaltma ve sürükleme yok), F2-44 (zip'te bağlantı dosyası ve ağ yolu yok), F2-46 (denemede yol bir kez girilir). Yeni paket F2-P14a: F2-41a satır çoğaltma, F2-41b sürükle-bırak.
- Dokümanlar ve Geçmiş sekmeleri: F2-P14a birleşince Mimar Barbaros'a hatırlatır; görünüm TASARIM.md'ye yazılmadan F2-P15 verilmez.
- Faz 5 dikkat notuna, Faz 2'deki "yolu bir kez sor" davranışının Kontrol Paneli fazında kaldırılacağı yazıldı.

## 21.12.2026 16:35 (Baş tasarımcı, MIM-27 üzerine)

- Kontrol Paneli gelene kadarki deneme sürümlerinde bağlantı ayarı dosyası yoksa program ortak klasörün yolunu bir kez sorar ve dosyayı kendi klasörüne yazar. Şirketin ağ yolu repoya ve sürüm zip'ine konmaz. Kontrol Paneli fazından sonra bu soru kaldırılır.
- "Satır çoğaltma" ve "sürükle-bırak" proje kartındaki tablolar içindir (satır kopyası; satır, bölüm ve alan sırası). Projeler tablosunda proje satırı çoğaltılmaz ve sürüklenmez. Ayrıntı: TASARIM.md "Diğer".
- Dokümanlar ve Geçmiş sekmelerinin görünümü F2-P15'ten önce Barbaros'la tasarlanacak; Mimar hatırlatacak.

## 21.12.2026 16:26 (Mimar, BT-020 üzerine)

- Faz 2 adımlara bölündü: F2-01 – F2-47, 16 paket (`docs/YOL_HARITASI.md`). Barbaros'un KODLA onayı bekleniyor.
- Kişi listesinin başlangıcı (BT-020'nin istediği çözüm): Liste `sistem\` altında `kisi_listesi` bölümüdür ve yalnızca Kontrol Paneli yazar (Faz 5). Bölüm yoksa kullanıcı programı, içine gömülü varsayılan listeyi (TASARIM.md'deki başlangıç listesi) kullanır. Faz 2'deki ad önerme ve Faz 3'teki Excel aktarımı bu yolla Kontrol Paneli'nden önce çalışır. Şablon v1'deki yöntemle aynıdır. (Barbaros onayına bağlı; plan onayıyla birlikte.)
- Henüz gerçek veri yazılmadığı için varsayılan şablon v1, Bilgiler sekmesi kararlarına göre yerinde değişir; şema sürümü artmaz, dönüşüm adımı gerekmez. Özetin şema kuralı (21.12.2026 10:05) F2-20'de uygulanır.
- Faz 2 plan içi kapılar: Dokümanlar ve Geçmiş sekmelerinin görünümü (F2-P15'ten önce) ve deneme için bağlantı ayarı dosyası (F2-44'ten önce). Genel Tedarik ekranı Faz 6 dikkat notlarına yazıldı.
- "Satır çoğaltma" ve "sürükle-bırak" Faz 2 planına alınmadı; anlamları Baş tasarımcıya soruldu (MIM-27).
- `docs/DENETIM.md` dosyasına G7–G10 eklendi (ekranların A4'e uyması, sonraki faz öğelerinin gösterilmemesi, temsilî verinin gömülmemesi, ekranın veriye yalnızca `ortak/veri/` üzerinden yazması).

## 21.12.2026 16:00 (Baş tasarımcı, Barbaros'un onayıyla)

- Proje kartının Bilgiler, Etkin Madde ve Tedarik sekmeleri tasarlandı ve onaylandı. Ayrıntı: `TASARIM.md` → "Proje kartı sekmeleri" ve "Kişi listesi".
- "Proje sorumlusu" alanı kaldırıldı; Proje Sorumluları: Formülasyon sorumlusu, Analitik sorumlusu, Analist.
- Proje durumu açıklaması iki serbest metin kutusu olur: Formülasyon ve Analitik. durum.xlsx'teki tek metin aktarımda Formülasyon kutusuna yazılır.
- DMF / CEP üretici başına bir satırdır; DMF ve CEP ayrı sütunlarda Var/Yok olarak gösterilir. Etkin Madde sekmesindeki menşei kartında DMF ve CEP etiketleri görünür.
- Etkin madde siparişleri ve lotları yalnızca Etkin Madde sekmesinde girilir; Tedarik sekmesi etkin madde dışındaki siparişler içindir. Referans ürün siparişleri Tedarik'te girilir, Referans Ürün bölümünde okunarak gösterilir.
- Sipariş durumu: Sipariş edilecek, Sipariş edildi, Temin edildi, İptal ya da serbest yazı. Üç tarih ayrıdır: sipariş tarihi, tahmini geliş, geliş tarihi. Sipariş/geliş tarihi girilince durum kendiliğinden değişir, elle değiştirilebilir.
- Soldaki bölüm listesinden seçilen bölüm ekranın ortasına kaydırılır.
- GRLS ve Alternatif Kaynaklar bölümünün sütunları onaylandı: API üreticisi, Menşei, İlgili ürün, Kaynak, Durum / açıklama.
- Kontrol Paneli'nde kişi listesi (ad, farklı yazılışlar, rol) tutulur; Excel aktarımında Timeline'daki "Proje Sorumlusu" isimleri bu listeye göre dağıtılır, listede olmayan isim Analist olur.

## 21.12.2026 14:49 (Mimar, BT-019 üzerine)

- Repoda `sablonlar/` klasörü yok (BT-019). Klasör sahipliği buna göre düzeltildi: varsayılan şablon v1 `ortak/veri/` içinde (KP), MILESTONE şablon dosyası `ortak/raporlar/` içinde (RAP). Ajan dosyalarındaki `sablonlar/` ifadeleri kaldırıldı. 13.12.2026'daki `sablonlar/` sahiplik kararı bununla değişti.
- Faz 2 dikkat notu, genel bakış okuma yöntemi kararına (TASARIM.md, BT-019) göre güncellendi. Faz 2 kapısında yalnızca Bilgiler ve Etkin Madde sekmelerinin tasarımı kaldı.

## 21.12.2026 14:35 (Baş tasarımcı, MIM-26 üzerine)

- Genel bakış ekranı: Yerel kopya hemen gösterilir; düzenli yenileme yalnızca `ozetler\` klasörünün tek listesiyle yapılır. Proje başına klasör listesi gerektiren güncellik kontrolü (F1-19a) her yenilemede değil, program açılışında bir kez arkada ve sırayla, ayrıca açılan proje için yapılır. Ayrıntı: `TASARIM.md` → "Genel bakış ekranının okuma yöntemi".
- Repo klasör listesi koda göre düzeltildi: varsayılan şablon v1 `ortak/veri/`, MILESTONE şablon dosyası `ortak/raporlar/` içindedir; `sablonlar/` repo klasörü yoktur. (Ağdaki `sistem\sablonlar\` klasörü aynen kalır.)

## 21.12.2026 14:00 (Mimar, F1-26)

- Faz 1 tamamlandı ve arşivlendi: `docs/arsiv/faz1_yol_haritasi.md`, `faz1_devir.md`, `faz1_hedef_kontrolu.md`. Hedef kontrolü Baş tasarımcıya MIM-26 ile gönderildi.
- Yerel kopyadaki dosya yazılıp okunmadan önce başka bir program tarafından silinir ya da bozulursa ağa dönülmemesi kabul edildi (PR #65 notu): Sonraki okuma kendini düzeltiyor, ağdaki veri değişmiyor. Faz 2 sürümünde gözlenecek.
- Varsayılan şablon v1'in kodu `ortak/veri/` klasöründe kalır. Baş tasarımcıdan TASARIM.md'deki repo klasör listesini düzeltmesi istendi.
- Faz 2 plan öncesi kapı açıldı: Faz 2, proje kartının Bilgiler ve Etkin Madde sekmeleri ile genel bakış okuma yöntemi tasarlanmadan adımlara bölünmez.

## 21.12.2026 13:45 (Mimar, BT-018 üzerine)

- Yol haritasında Faz 2, Faz 4 ve Faz 5'in başına "Plan öncesi kapı" satırları eklendi. Faz 2'de proje kartının Bilgiler ve Etkin Madde sekmeleri ile genel bakış okuma yöntemi; Faz 4'te üç raporun içeriği ve görünümü; Faz 5'te Kontrol Paneli ekranları ve `son_proje_no` açık sorusu. Kapıdaki tasarım bitmeden faz adımlara bölünmez.
- `ajanlar/mimar.md` dosyasına "Plan öncesi kapılar" kuralı yazıldı. Mimar, fazı bölmeden önce Barbaros'a hatırlatır ve Baş tasarımcıyı başlatmasını ister.

## 21.12.2026 13:42 (PR #64 karar önerisi, F1-P3; Denetleme ONAY)

- Durum açıklaması `genel` bölümünde `durumAciklamasi` (güncel) ve `durumAciklamasiGecmisi` (önceki haller) alanlarında tutulur.
- Milestone tanımı `sistem\milestone_r<n>_<ek>.dat` bölümüdür.
- Şablon sürümleri `sistem\sablonlar\sablon_v<sürüm>_r<n>_<ek>.dat` bölümleridir; her sürüm ayrı bölümdür.
- Şablon kurulmamışsa yeni projeye varsayılan şablon v1 kopyalanır.

## 21.12.2026 13:38 (Barbaros)

- Şirketin örnek Excel dosyaları (Timeline, durum, MILESTONE) repoya test verisi olarak konabilir. Dosyaları Barbaros, ilgili paket geldiğinde o paketin kodlama ajanının sohbetine yükler; ajan, kendi test klasörüne commit eder.
- (DEN-82, Mimar önerisi) Yeni paket F1-P4 (KP): F1-20b · Yerel kopya okunamazsa veri doğrudan ağdan okunur. F1-P3'ten sonra yapılır.
- Rapor çıktıları (Proje Raporu, Milestone Raporu, Durum Raporu) Barbaros'a göre henüz belirlenmedi. TASARIM.md "Raporlar" bölümündeki tanımlar kesin değil; Baş tasarımcı Faz 4'ten önce Barbaros'la belirler (MIM-25).

## 21.12.2026 13:29 (PR #63 karar önerisi, F1-22; Denetleme ONAY)

- Bakım kaydı `sistem\bakim_r<n>_<ek>.dat` bölümüdür, verisi `{acik: boolean}`.
- En yeni bakım kaydının içeriği bozuksa bakım açık sayılır. Kayıt bir dosya ya da ağ hatası yüzünden okunamıyorsa durum bilinmez: kayıt bekletilir, hiçbir şey ağa yazılmaz.
- Yazma işlevleri bakımı yalnızca `bakimKoku` (ortak kök klasör) verilince denetler: kullanıcı programı verir, Kontrol Paneli vermez.

## 21.12.2026 13:05 (PR #62 karar önerisi, F1-21; Denetleme ONAY)

- Bekleyen kayıtların eski adları ile ağdaki adları, `bekleyen\` klasöründe kalıcı eşleşme dosyalarında tutulur. Ağa hiçbir kayıt geçerli bir bekleyen kaydın eski adına dayanarak yazılmaz; dayanağı bekleyen kayıt da bekler. Kaydetme işlevi önce bekleyen listesine, sonra eşleşmelere bakar (21.12.2026 10:38 kararı).

## 21.12.2026 10:38 (Mimar, DEN-78 sapması: F1-P1 ikinci RET)

- F1-21'in içeriği ve "Bitti" koşulu değişmez; kalan bulgu D4'ün zaten istediği bir hatadır. KP düzeltir. Kaydetme işlevi, gönderim sürerken önce bekleyen listesine, sonra eşleşmelere bakar; böylece ağda bulunmayan eski bir ada dayanmaz. KP bunun için "gönderim sürerken aynı bölüme kayıt" testini ekler. Düzeltmeden sonra PR #62 yeni bir Denetleme oturumunda denetlenir.
- Eşleşme dosyası yerel diske yazılamazsa (ör. disk dolu) gönderimin durması kabul edildi: veri kaybolmuyor, disk düzelince kayıpsız devam ediyor. Kullanıcıya uyarı Faz 2'nin işidir (Faz 2 dikkat notu).
- Bekleyen bir dosya bozulursa ona dayanan sonraki kaydın eski ada dayanarak ağa yazılıp çakışma olarak bildirilmesi kabul edildi. Her kayıt bölümün tamamını taşıdığı için sonraki kayıt bozuk olanın içeriğini de kapsar; çakışma, birleştirme kurallarıyla çözülür. Kaydı bekletmek gönderimi süresiz kilitlerdi. Bozuk dosya otomatik silinmez (D11).

## 21.12.2026 10:23 (Mimar, BT-017 üzerine)

- Kodlama ajanları, Denetleme ajanına yazdıkları mesajın gövdesine sabit başlatma mesajının tamamını, PR numarası doldurulmuş olarak koyar. Barbaros'a yazdıkları son satır tam olarak "**Sizden beklenen:** Aşağıdaki mesajı yeni bir sohbete yapıştırın." olur. Barbaros şablonu saklamaz ve PR numarası yazmaz. Mesaj kaybolursa kodlama ajanından ya da Mimar'dan yeniden istenir. Dört kodlama ajanı dosyası ve DENETIM.md güncellendi.

## 21.12.2026 10:19 (Mimar, BT-016 üzerine)

- Paket denetimi ajan dosyalarına, denetim listesine (A1, A2, A4, A5) ve başlatma mesajına işlendi. Kodlama ajanları: paket başına tek dal ve tek PR, her adım ayrı commit, PR açıklamasında adım başına blok, RET'te yalnızca hatalı adımlar düzeltilir. Denetleme ajanı: her adımı ayrı kontrol eder, rapor adım başına bloklu, ret paket satırında sayılır, ONAY'da sıradaki paketi verir. Mimar: fazı adımlara bölüp paketlere ayırır, kritik paketleri işaretler.
- Faz 1'in kalan adımları paketlere ayrıldı; adımların içeriği değişmedi, yeni onay gerekmedi:
  - F1-P1 (Kritik): F1-21. Paket akışından önce tek adım olarak başlamıştı, öyle kalır.
  - F1-P2 (Kritik, ikili): F1-20a, F1-22.
  - F1-P3 (Basit): F1-23, F1-24, F1-25.
  - F1-26 Mimar'ın adımıdır, paket değildir.
- Ret sayısı bundan sonra paket satırında tutulur; kalan adım satırlarından `Ret` alanı kaldırıldı. Tamamlanmış adımların satırları olduğu gibi kaldı.

## 21.12.2026 10:15 (Baş tasarımcı, Barbaros'un onayıyla)

- Denetim artık paket başına yapılır. Basit adımlar tek konuya ait 3–5 adımlık paketler olur. Kritik adımlar (veri kaydı ve birleştirme, şema dönüşümü, Milestone Excel'inin XML ile doldurulması, silme ve geri yükleme) tek başına ya da en fazla ikili paket olur. Kritik adımları Mimar yol haritasında işaretler.
- Her adım ayrı commit olarak yazılır; paket tek PR'dır. Denetleme ajanı tek oturumda paketteki her adımı ayrı kontrol eder. Testler her commit'te çalışmaya devam eder.
- Ret paket için sayılır; ilk retten sonra yalnızca hatalı adımlar düzeltilir, ikinci ret sapmadır ve Mimar'a gider.
- Amaç: Denetim oturumu açılışındaki tekrar eden okumayı azaltmak (token tasarrufu) ve Barbaros'un mesaj taşıma yükünü azaltmak. CLAUDE.md akışı güncellendi.

## 21.12.2026 10:13 (Mimar, DEN-76 üzerine)

- F1-20'deki "yerel kopya bozuk ya da eksikse ağdan baştan okunur" kuralının dosya düzeyinde uygulanması uygun bulundu: Yalnızca bozuk ya da eksik dosya ağdan okunur. Kayıt dosyaları yazıldıktan sonra değişmediği için sonuç aynıdır.
- (Barbaros onayladı) Yeni adım F1-20a (KP): Aynı program içinde aynı bölümün okumaları sırayla yapılır. Yerel kopya diske yazılamazsa veri doğrudan ağdan okunur. F1-21'den sonra yapılır; Denetleme ajanı fazdaki ilk `[ ]` adımı verdiği için sıra kendiliğinden böyle olur.

## 21.12.2026 10:05 (Mimar, DEN-74 üzerine)

- (Barbaros onayladı) F1-21 ve F1-22'ye ek: Özetin güncel okunması sırasında yeni özet ağa yazılamazsa (ağ hatası ya da bakım modu) eldeki özet "güncel değil" işaretiyle döner; okuma hata vermez.
- Genel bakış ekranının hangi okumayı kullanacağı Faz 2'nin işidir. Mimar'ın önerisi Faz 2 dikkat notlarına yazıldı: önce yalnızca özet dosyaları, güncel okuma arkada ve sırayla. Faz 2 planında Baş tasarımcıyla netleşecek.
- Şema değişikliği kuralı (ilk şema değişikliğinden önce uygulanacak): Özet kaydı, üretildiği şema sürümünü taşır. Okuyan program, kendi şemasından eski bir şemayla üretilmiş özeti eski sayar ve yeniden üretir. Kendisinden yeni bir şemayla üretilmiş özete dokunmaz ve onu yeniden yazmaz. İlk şema değişikliği planlanırken bu kural için bir adım eklenecek.

## 21.12.2026 09:36 (Mimar, DEN-72 üzerine)

- `son_proje_no` kaydının veri kısmında yalnızca numara (`{no}`) tutulur; kaydın öteki alanları (şema, dayanak, tarih) genel kayıt biçimindendir. Uygun bulundu.
- Okunan en yeni `son_proje_no` kaydından daha eski bir kayıt okunamıyorsa numara verilmeye devam edilir. Kayıt hiçbir zaman küçülmediği için (TASARIM.md "Proje numarası kuralı", 4. madde) eski kayıt sonucu değiştirmez; bu, hata yalıtımıyla da uyumlu. Uygun bulundu.
- En yeni `son_proje_no` kaydı okunamıyorsa Kontrol Paneli'nin yeni kaydı hangi değerle yazacağı tasarım sorusudur. Faz 5'e kadar gerekmediği için şimdi Baş tasarımcıya gönderilmedi; Faz 5 dikkat notlarına yazıldı ve Faz 5 adımlara bölünmeden önce sorulacak.

## 21.12.2026 09:16 (Mimar, DEN-69 üzerine; Barbaros onayladı)

- Özetin eski bilgide kalması (X → Y → X, geciken ilk güncelleme) için yeni adım F1-19a (KP) eklendi: Özet, üretildiği proje kayıtlarının adlarını taşır; okunurken bunlar en son kayıtlar değilse özet yeniden üretilir; aynı programda aynı projenin özet güncellemeleri sırayla yapılır. F1-18a'dan sonra, F1-20'den önce yapılır; Denetleme ajanı fazdaki ilk `[ ]` adımı verdiği için sıra kendiliğinden böyle olur.

## 21.12.2026 08:47 (Mimar, BT-014 ve BT-015 üzerine; Barbaros onayladı)

- Yeni adım F1-18a (KP): Proje numarası kuralı (TASARIM.md "Proje numarası kuralı"). F1-19'dan sonra yapılır. Denetleme ajanı F1-19'u birleştirince fazdaki ilk `[ ]` adım olarak F1-18a'yı verir.
- "Klasör zaten varsa hata ver" kuralı F1-18'de zaten uygulanmış (PR #57 denetim raporu); F1-18a bunu testle korur.
- WebDAV'da var olan klasörü oluşturmanın hata verdiği doğrulanmadı. Faz 2'nin ilk şirket denemesine kısa kontrol olarak eklendi (Faz 2 dikkat notu).
- `son_proje_no` kaydını Kontrol Paneli kalıcı silmeden önce yazar (Faz 5 dikkat notu).

## 21.12.2026 08:45 (Baş tasarımcı, MIM-21 üzerine)

- Proje numarası hiçbir zaman yeniden kullanılmaz. Yeni numara `projeler\`, `cop_kutusu\`, `ozetler\` ve `sistem\` altındaki `son_proje_no` kaydının en büyüğünün bir fazlasıdır.
- Mimar'ın önerisinden farkı: `son_proje_no` kaydı her yeni projede değil, yalnızca kalıcı silmeden önce Kontrol Paneli tarafından yazılır. Böylece proje oluştururken ek bir ağ yazması olmaz ve kullanıcı programı `sistem\` klasörüne bu kayıt için yazmaz.
- Ayrıntı: `TASARIM.md` → "Proje numarası kuralı (21.12.2026, MIM-21)". Barbaros'un itirazı olmazsa kabul edilmiş sayılır. F1-18'i düzelten yeni adım ayrıca Barbaros'un onayına sunulur.

## 21.12.2026 08:40 (Mimar, DEN-65 üzerine)

- `ozetler\` klasörünü F1-19 oluşturur: F1-19, F1-17'deki klasör yapısı işlevinin listesine `ozetler\`'i ekler (TASARIM.md "Klasör yapısı" ile uyum). Bu bir açıklamadır; F1-19'un içeriği ve "Bitti" koşulu değişmez. F1-17'nin satırı tamamlanmış olarak kalır.
- Silinen projenin numarasının yeniden kullanılıp kullanılmayacağı tasarımda yok. Baş tasarımcıya MIM-21 ile soruldu; çöp kutusuna taşıma adımından önce cevap gerekiyor.
- Eski derleme çıktılarını silme iş akışının (F1-13b) zamanlanmış ilk çalışması (21.12.2026 06:17) görünmedi. Mimar iş akışını elle başlattı (08:36); çalışma başarılı, Actions'ta 52 çıktının hepsi silindi (0 kaldı). Zamanlanmış çalışmanın neden görünmediği doğrulanmadı.

## 20.12.2026 18:38 (Mimar, DEN-56 sapması; Barbaros onayladı)

- Derleme çıktısı kotası doldu. İki yeni adım eklendi (KP):
  - F1-13a: PR derlemesi yalnızca `testler/faz0/` ya da `build.yml` değişince çalışır; PR'da derleme çıktısı yüklenmez. Sürüm akışı değişmez. F0-03 ve F0-04'teki "PR'da Actions çıktısı" kuralı Faz 0'a aitti; artık geçerli değil.
  - F1-13b: Eski Actions çıktılarını her gün silen iş akışı.
- C1 için istisna yazılmadı: F1-13a'nın kendi PR'ında derleme çıktı yüklemediği için kota engel olmaz (doğrulanmadı).
- Sıra: F1-13a → PR #50 (F1-13) `main`'e göre güncellenir ve yeniden denetlenir → F1-13b → F1-14.

## 15.12.2026 14:50 (Mimar, BT-013 üzerine; Barbaros onayladı)

- Yeni adım F1-09a (KP) F1-09'dan sonra eklendi: ortak değeri bilinmeyen alanların birleştirilmesi (TASARIM.md "Faz 1 öncesi kararlar", 6. madde). Dört test: iki ayrı başlangıç, bozuk ara kayıt, kullanıcı seçimini koruyan çapraz birleştirme (soru çıkar), en yakın dayanakları aynı olan çapraz birleştirme (soru çıkmaz). F1-10 Denetleme ajanı tarafından zaten verildiği için F1-09a, F1-10'dan sonra yapılır (Denetleme fazdaki ilk `[ ]` adımı verir).

## 15.12.2026 14:40 (Mimar, DEN-48 sapması; Barbaros onayladı)

- F1-09'un "Bitti" koşulundan "seçilmeyen değer geçmişte duruyor" şartı çıkarıldı. Yeni koşul: Seçimden sonra çakışma kalmıyor ve birleşik kayıt seçilen değeri taşıyor. Şart F1-12'ye taşındı: Kullanıcı seçimiyle yapılan birleştirmede seçilmeyen değer de geçmişe yazılır. PR #45 yeni bir Denetleme sohbetinde yeniden denetlenecek (MIM-18).
- Ortak dayanağı bulunamayan iki dalın (iki ayrı başlangıç kaydı, kopuk zincir, çapraz birleştirme) nasıl birleştirileceği tasarımda yok. Baş tasarımcıya MIM-17 ile soruldu; cevaba göre yeni bir adım (F1-09a) eklenecek ve Barbaros'un onayına sunulacak.

## 15.12.2026 10:58 (Barbaros, KODLA)

- Barbaros Faz 1'i onayladı: KODLA. Faz 1'in yol haritasındaki adımları (F1-01 – F1-26) ayrı onay beklemeden yürür. F1-01, MIM-16 ile Kullanıcı programı ajanına verildi.

## 15.12.2026 11:00 (Mimar, BT-012 üzerine)

- Faz 1 adımları BT-012 kararlarına göre güncellendi: F1-10 (10 revizyon; birleştirilmemiş dallar ve dönüşüm öncesi kayıt korunur), F1-12 (yıl başına `gecmis_<yıl>` bölümü, birleşim, soru yok), F1-15 (dönüşüm yedeği), F1-19 (`ozetler\`; özet çakışmasında proje verisinden yeniden üretme), F1-25 (32 görevin adları TASARIM.md'de).

## 15.12.2026 10:50 (Mimar, BT-011 üzerine)

- Denetim listesi kilitsiz kayıt yöntemine göre güncellendi: D1 (`.dat`), D2 (bozuk kayıt atlanır), D3 (kilit yok; yeni adla yazma; dayanak), D4 (dayanak zinciriyle çakışma; alan düzeyinde birleştirme; birleştirilmemiş dal silinmez), C4 (eşzamanlılık ağsız iki yazar ve gecikmeli liste senaryolarıyla test edilir).
- F0-31 yapıldı (`docs/arsiv/faz0_hedef_kontrolu.md`). Faz 0 arşivlendi: `docs/arsiv/faz0_yol_haritasi.md`, `docs/arsiv/faz0_devir.md`. "Sürüm akışı" genel bölüm olarak yol haritasında kaldı.
- Faz 1, 26 adıma bölündü (F1-01 – F1-26; 25'i KP, 1'i Mimar). Şirket denemesi yok. Mimar'ın önerileri (Baş tasarımcının MIM-15 cevabına bağlı): Değişiklik geçmişi aynı yöntemle yazılan ayrı bir bölüm olur ve birleştirmesi "iki listenin birleşimi" olur. Özetler `ozetler\` klasöründe tutulur. En son kayıttan 10 geride kalan kayıtlar silinir. Dönüşümden önceki son kayıt yedek sayılır.

## 15.12.2026 08:45 (Mimar, BT-010 üzerine; Barbaros onayı KODLA yerine geçer)

- Faz 0'a v0.0.4 adımları eklendi: F0-44 – F0-51 (KP: F0-44 – F0-48; DEN: F0-49; Barbaros: F0-50; Mimar: F0-51). Barbaros'un BT-010'daki onayı bu adımlar için KODLA yerine geçer. F0-31 bu adımlardan sonra yapılacak.
- Eşzamanlı yazma testi kesinleşen kayıt yöntemini dener: `.dat`, kilit dosyası, revizyon numaralı dosya. Her bilgisayar sabit 30 artış yapar. Kayıtlarda bilgisayar ya da kullanıcı adı değil, rastgele çalıştırma kimliği kullanılır.
- Klasör listesi ölçümü "Liste ölçümü" düğmesiyle çalışır: 100 `.dat` dosyalık klasörün değişme tarihleriyle listelenme süresi (3 kez) ve bir dosyadaki değişikliğin listede kaç ms sonra göründüğü ölçülür. Bu sonuç, değişen dosyaları bulma yönteminin ve kilit süre aşımı değerinin önerisine temel olur (F0-51).

## 14.12.2026 17:26 (Barbaros, KODLA)

- Barbaros, Faz 0 tanı testi adımlarını (F0-32 – F0-43) onayladı: KODLA. Bu adımlar ayrı onay beklemeden yürür. F0-32, MIM-11 ile Kullanıcı programı ajanına verildi.

## 14.12.2026 17:30 (Mimar, BT-009 üzerine)

- Faz 0'a tanı testi adımları eklendi: F0-32 – F0-43 (KP: F0-32 – F0-40; DEN: F0-41 sürüm 0.0.3; Barbaros: F0-42; Mimar: F0-43). Uzantılar: .json, .dat, .txt, .bin, .lock ve uzantısız; konumlar: kök ve yeni alt klasör. F0-31 (hedef kontrolü) tanı sonuçlarından sonraya taşındı. KODLA onayı 14.12.2026 17:26'da verildi (yukarıda).
- F0-28 iptal edildi (yarı otomatik güncelleme kararı). Yol haritasına `[-]` (iptal) işareti eklendi.
- Faz 5 dikkat notlarına yarı otomatik güncelleme eklendi.
- Denetim listesi: D2 ad değiştirmeye dayanmayan kayda göre değişti; I4 (kendini otomatik güncellememe, portable EXE yok) eklendi.

## 14.12.2026 13:38 (Denetleme, PR #20'den)

- Milestone raporunda metin değerleri paylaşılan metin tablosuna (sharedStrings.xml) eklenmez, hücreye satır içi metin (inlineStr) olarak yazılır; böylece biçimler ve paylaşılan tablo değişmeden kalır. Formül silindiğinde `calcChain.xml` kaldırılır. (RAP önerisi, Denetleme ONAY.)

## 14.12.2026 13:16 (Mimar, RAP-1 sapması; Barbaros onayladı)

- Sorun: `test.yml` yalnızca `testler/faz0/` testlerini çalıştırıyor; F0-19'un testi `testler/faz0_milestone/` klasöründe olacak ve `test.yml` Kullanıcı programı ajanının.
- Yeni adım F0-18a (KP): `test.yml`'e `testler/faz0_milestone/` için ayrı Windows işi; klasörde `package.json` yoksa atlanır. F0-19'dan önce yapılır. Numaralar kaymasın diye "18a" kullanıldı.
- F0-19 değişti: işlev, testi ve `package.json` `testler/faz0_milestone/` klasöründedir (13.12.2026 kararı korunur; Faz 0 kodu `ortak/raporlar/` klasörüne girmez). Bitti koşuluna, PR'da bu Actions işinin çalışıp geçmesi eklendi. C1 için istisna verilmedi.
- F0-20 değişti: KP işlevi `testler/faz0_milestone/` klasöründen kullanır (kopyalamaz; DENETIM B3).
- RAP'ın planındaki diğer noktalar (yerleşik zlib, değişmeyen dosyaların olduğu gibi kopyalanması, formüllü hücrede formülün silinmesi ve calcChain.xml'in kaldırılması, paylaşılan formülün ana hücresinde açık hata, test içinde üretilen uydurma xlsx, geliştirme aracı olarak vitest) adımın kapsamındadır; ayrıca onay gerekmez.

## 14.12.2026 (Mimar, BT-008 üzerine)

- TASARIM.md "Ek kararlar" denetim listesine işlendi: D10 (şema sürümü ve dönüşüm), D11 (hata yalıtımı), D12 (Ctrl+Z başkasının değişikliğini ezmez), E7 (uygulanabilir görev yoksa ilerleme "—"), F6 (hata kayıtlarında kullanıcı adı, cihaz kimliği, proje içeriği ve dosya yolu yok).
- Ajan dosyalarında program adları "ARGE Proje Takip Programı" ve "ARGE Proje Takip Programı Kontrol Paneli" olarak düzeltildi.
- Yol haritasında Faz 1, 2, 5, 6 ve 7'ye "Dikkat" notları eklendi; adımlara bölme sırasında kullanılacak. Faz 0'ın adımları değişmedi; test programı ağ yolunu sormaya devam eder.

## 14.12.2026 (Denetleme, PR #11'den)

- Kilit süre aşımı 30 saniyedir (kilit en fazla birkaç saniye tutulur; yavaş ağda kilidin yanlışlıkla düşürülmemesi için süre bunun çok üstünde tutuldu). Faz 0 denemesinde gerekirse değiştirilir. (KP önerisi, Denetleme ONAY.)

## 14.12.2026 (Mimar, BT-007 üzerine)

- Altı ajan dosyasına kısa okuma listeleri yazıldı. Hiçbir ajan oturum başında `docs/HEDEF.md` dosyasını okumaz (Mimar yalnızca faz sonu kontrolünde, kapsam sorusunda ya da sapma listesi değişince okur). `TASARIM.md` dosyasından yalnızca adımla ilgili bölüm, `KARARLAR.md` dosyasından yalnızca arayarak bulunan ilgili kararlar okunur.
- HEDEF.md'deki kapsam dışı listesi (K1–K7) ve değişmez kararlar (S1–S7) `docs/DENETIM.md` dosyasına kısa maddeler olarak taşındı; A6 maddesi bunlara bağlandı. HEDEF.md değişirse bu kopyaları Mimar günceller.
- Denetleme ajanının başlatma mesajı yeni okuma listesine göre güncellendi.
- `docs/arsiv/` klasörü açıldı (kural: `docs/arsiv/README.md`). Biten fazın adımları, devir notları ve hedef kontrolü raporu faz sonu kontrolünde Mimar tarafından buraya taşınır.

## 14.12.2026 (Mimar, BT-006 üzerine)

- KODLA faz başına bir kez kuralı dört kodlama ajanı dosyasına işlendi: fazın KODLA onayı `KARARLAR.md` dosyasında yoksa ya da adım yol haritasında yoksa kod yazılmaz. Denetleme ajanı sıradaki adımı verirken artık ayrıca "KODLA" istemez.
- `ajanlar/mimar.md`: Mimar bir fazı adımlara bölünce planı Barbaros'a gösterir, KODLA onayını ister ve onayı tarihiyle buraya yazar. Yeni ya da içeriği değişen adımlar için de Barbaros'un onayı alınır ve buraya yazılır.

## 14.12.2026 (Mimar, Barbaros'un isteğiyle)

- Denetleme sohbetlerinin karışmaması için: Kodlama ajanının Denetleme ajanına yazdığı mesajın gövdesi, `docs/DENETIM.md` başındaki sabit başlatma mesajıdır (PR numarası doldurulmuş). Barbaros her PR için yalnızca bu mesajı yeni bir sohbete yapıştırır; ayrıca şablon yapıştırmaz. Bir PR için tek Denetleme sohbeti açılır; bir Denetleme sohbeti ikinci PR için kullanılmaz. Kodlama ajanlarının sohbetleri adımlar boyunca aynı kalır.

## 14.12.2026 (Mimar, BT-005 üzerine)

- `ajanlar/koordinator.md` kaldırıldı. Koordinatör'ün işleri şöyle dağıtıldı:
  - Denetleme ajanı: PR birleştirme, adımı `[x]` yapma, `Ret` sayısı, birleştirilen PR'ın devir notunu `DEVIR.md`'ye ve karar önerisini `KARARLAR.md`'ye taşıma, sıradaki adımı sorumlusuna verme, sürüm isteği (`docs/SURUM.md`; F0-21 ve F0-23 artık DEN'in adımı).
  - Mimar: ajanlar arası istekler, sapma durumları (ikinci RET ve başarısız sürüm isteği dahil), faz sonu hedef kontrolü (F0-30 ve F0-31 artık MIM'in adımı), `arge-durum` reposundaki `durum.txt` (yalnızca Barbaros'un isteğiyle). Bu işler yeni `ajanlar/mimar.md` dosyasında yazılı.
- Yol haritasında her adım satırına `PR #<no>` ve `Ret <sayı>` alanları eklendi. Kodlama ajanı `[~]`, `[d]` ve PR numarasını; Denetleme ajanı `Ret` sayısını ve `[x]` işaretini; Mimar adımın metnini ve kendi ve Barbaros'un adımlarının işaretlerini yazar. Geçmiş adımlar: F0-01 PR #1 Ret 1; F0-02 – F0-04 PR #2 – #4 Ret 0; F0-05 PR #5.
- Denetleme ajanının birleştirme koşulları: ONAY, Actions testleri geçti, raporda "Bulgular: Yok", sapma işareti yok, PR tek adım ve çakışmasız. Birleştirme squash ile yapılır, dal silinmez.
- Actions'ın doğrulayamadığı ve PR açıklamasında "doğrulanmadı" diye belirtilmiş durumlar (DENETIM.md C4) tek başına RET sebebi değildir.
- Denetleme ajanının sabit başlatma mesajı `docs/DENETIM.md` dosyasının başına yazıldı.

## 14.12.2026 (Mimar, KOR-9 üzerine)

- Ajan oturumları git etiketi ve Release oluşturamıyor, etiket ve dal silemiyor (KP-4). Etiketi ve Release'i artık GitHub Actions iş akışı kendi yetkisiyle oluşturur. İş akışını, Koordinatör'ün `docs/SURUM.md` dosyasına yazıp `main` dalına commit ettiği sürüm isteği başlatır. Kodlama ajanları ve Koordinatör etiket atmaz.
- İş akışı, istenen sürüm paket ayarlarındaki sürümle aynı değilse ya da etiket zaten varsa durur; var olan etiketin ya da Release'in üzerine yazmaz.
- Deneme etiketi ve deneme Release'i kullanılmaz. Derleme, PR'da Actions çıktısıyla (artifact) doğrulanır. F0-03 ve F0-04'ün bitti koşulları buna göre değişti; F0-21 ve F0-23 sürüm isteği dosyasıyla yapılır.
- Birleşen dallar silinmez; Koordinatör talimatındaki dal silme kuralı kaldırıldı.
- Denetim listesine I3 maddesi eklendi.

## 14.12.2026 (Koordinatör, PR #1'den)

- Electron'un yerleşik yazım denetimi programda kapalıdır; açıkken internetten sözlük indiriyor (internet kuralı, 13.12.2026). Kapatma her oturum oluşurken uygulanır. (KP önerisi, Denetleme ONAY, DEN-2.)

## 14.12.2026 (Mimar)

- (BT-004) Kısaltılmış mesaj akışı altı talimat dosyasına işlendi. Kodlama ajanı PR'ı açınca mesajını Denetleme ajanına yazar. Denetleme ajanı ONAY'da Koordinatör'e, ilk RET'te kodlama ajanına, ikinci RET'te ya da sapma işareti gördüğünde Koordinatör'e yazar. Koordinatör ara durumları PR'dan ve yol haritasından izler, Denetleme ajanına normal akışta mesaj yazmaz.
- Yol haritasına `[d]` (denetimde) işareti eklendi. Koordinatör `[~]` ve `[x]` işaretlerini, kodlama ajanı `[d]` işaretini ve RET sonrası `[~]` işaretini koyar. Kodlama ajanı bu işareti ayrı bir commit ile doğrudan `main` dalına yazar; adımın metnine dokunmaz.
- Denetleme ajanı bir adımın kaçıncı RET'i olduğunu PR'daki önceki denetim raporlarından sayar. Sapma işareti görülen PR'ı ilk RET'te bile Koordinatör'e bildirir.
- (BT-003) Geliştirme araçları kuralı ve internete bağlanmama kuralı dört kodlama ajanı dosyasına "Teknik kurallar" bölümü olarak, Denetleme ve Koordinatör dosyalarına da işlendi. Denetim listesine A7 (programa giren kütüphane tasarımda ya da kararlarda yazılı olmalı) ve F5 (kaynaklar programa gömülü, internetten yüklenmez) maddeleri eklendi.

## 13.12.2026 (Barbaros, Koordinatör aracılığıyla)

- F0-01 (PR #1), Actions testi olmadan birleştirilebilir; `test.yml` F0-02'de ekleneceği için bu PR'da C1 uygulanamaz. Diğer şartlar geçerlidir: Denetleme raporu "ONAY" olmalı. İstisna yalnızca F0-01 içindir; F0-02'den itibaren Actions testi şarttır.

## 13.12.2026 (Mimar)

- (BT-002 üzerine) Altı ajan talimat dosyasında oturum başında `docs/HEDEF.md` okunur. Hepsine "Sapma işaretleri" bölümü eklendi: işaret görülürse ajan durur ve Koordinatör'e bildirir; Koordinatör adımı durdurur ve konuyu Baş tasarımcıya iletir.
- Koordinatör her fazın sonunda, sonraki fazın ilk adımını vermeden önce `HEDEF.md`'deki beş soruyla hedef kontrolü raporu yazar; raporu Baş tasarımcıya mesajla, Barbaros'a özet olarak gönderir. Her fazın son adımı bu rapordur (Faz 0'da F0-31).
- Denetleme ajanı tasarımda karşılığı olmayan kodu ve `HEDEF.md`'deki kapsam dışı işleri reddeder (DENETIM.md A6 maddesi eklendi). Rapor biçimine "Sapma işareti" satırı eklendi.
- Faz 0 test programı için denetim listesinin arayüz bölümünden yalnızca G2 ve G4 uygulanır. İmza yazısı F0-05 adımına eklendi.

- Klasör sahipliği tamamlandı. Kullanıcı programı ajanı: `sablonlar/` (`sablonlar/milestone/` hariç), `.github/workflows/`, kök yapılandırma dosyaları, `testler/veri/`, `testler/kullanici_programi/`, `testler/faz0/`. Raporlama ajanı: `sablonlar/milestone/`, `testler/raporlar/`, `testler/faz0_milestone/`. Yönetici programı ajanı: `testler/kontrol_paneli/`. Arayüz ajanı: `testler/arayuz/`. Her ajanın testi `testler/<alan>/` altında durur.
- Faz 0 test programı `testler/faz0/` klasöründe Kullanıcı programı ajanı tarafından yazılır; MILESTONE testi Raporlama ajanınındır.
- Belge rolleri (Baş tasarımcı, Mimar, Koordinatör) belgelerini doğrudan `main` dalına yazar. Kodlama ajanları ve Denetleme ajanı `DEVIR.md` ve `KARARLAR.md` dosyalarına yazmaz; devir notunu ve karar önerisini PR açıklamasına yazar, Koordinatör taşır.
- `docs/MESAJLAR.md` dosyasında her rol yalnızca kendi satırını, ayrı bir commit ile doğrudan `main` dalına yazar.
- Bir PR tek bir adımı kapsar. Koordinatör, testler geçmiş ve Denetleme raporu "ONAY" ise PR'ı squash ile birleştirir ve dalı siler. RET düzeltmesi aynı dalda yapılır.
- Denetleme ajanı kararını PR yorumundaki "Sonuç: ONAY / RET" satırıyla verir; GitHub'ın onay düğmeleri kullanılmaz.
- `arge-durum` reposundaki `durum.txt` dosyasını Koordinatör, yalnızca Barbaros'un açık isteğiyle değiştirir.
- Faz 0'da MILESTONE.xlsx repoya konmaz. Test programı dosyayı kullanıcıya seçtirir; çıktıyı `C:\ARGE_Takip\faz0_cikti\` klasörüne yazar, seçilen dosyaya dokunmaz.
- Faz 0 test programı ağ klasöründe yalnızca kendi açtığı `faz0_test` alt klasörüne yazar.
- Faz 0, 30 adıma bölündü (`docs/YOL_HARITASI.md`). (Sonradan F0-31 hedef kontrolü eklendi; toplam 31.)

## 14.12.2026 (Barbaros ve Baş tasarımcı)

- Faz 0 sonuçlarına göre WebDAV kararları alındı (TASARIM.md, "WebDAV kararları" bölümü): (1) önce tanı testi; (2) içerik JSON kalır, uzantı ve kayıt yöntemi tanıya göre belirlenir, kayıt ad değiştirmeye dayanmaz; (3) yarı otomatik güncelleme: zip ve sürüm dosyası ağda durur, program bildirim gösterir, kullanıcı tarayıcıdan indirip açar; (4) durum kontrolü Electron'un ağ işleviyle yapılır; (5) klasör sürümü kesinleşti, portable EXE kullanılmaz.
- Eski projenin karar kaydı (K04–K73) incelendi. Sonuçlar TASARIM.md'deki "Ek kararlar (14.12.2026)" bölümüne yazıldı. Değişmeyenler: Milestone eşleştirmesi merkezidir, stabilite adımı görev 16 ve 20'ye bağlıdır (20 görev eşli), arşivde klasör taşıma yapılmaz. Eklenenler: program adları ("ARGE Proje Takip Programı" ve "ARGE Proje Takip Programı Kontrol Paneli"), Görevler/Takvim/Dokümanlar/Raporlar modülleri, veri şema sürümü, ağ yolunun sürümle dağıtılması, Milestone ara durumları, ilerlemede kenar durumlar, durum açıklaması geçmişi, geri alma kuralı, hata yalıtımı, yedek güvenliği, toplu işlem onayı, ana ve alt proje arşivi kuralları, hata kayıtlarının içeriği ve Faz 7'de isteğe bağlı projeler arası bilgi kopyalama. Eski kaydın eksik numaraları ve eski taslak dosyalar gerekmiyor.
- Token tasarrufu: Her ajanın oturum başında okuyacağı dosyalar kendi talimat dosyasında kısa bir liste olarak yazılır. Denetleme ajanı CLAUDE.md, ajanlar/denetleme.md ve DENETIM.md dosyalarının tamamını; yol haritasından yalnızca denetlenen ve sıradaki adımın satırlarını; DEVIR.md dosyasından yalnızca "Sıradaki adım" bölümünü okur. HEDEF.md'deki kapsam kontrolleri DENETIM.md'ye taşınır. Biten fazlar ve eski devir notları docs/arsiv/ klasörüne taşınır. Denetleme ajanı her PR için yeni oturumda açılmaya devam eder.
- KODLA faz başına bir kez söylenir. Barbaros fazın planını onaylayıp KODLA dediğinde o fazın yol haritasındaki bütün adımları ayrı onay beklemeden yürür. Yol haritasında olmayan ya da içeriği değişen bir adım için yeniden onay gerekir. Faz 0 için KODLA 13.12.2026 23:27'de verildi.
- Koordinatör rolü kaldırıldı. Denetleme ajanı onay verdiği PR'ı birleştirir ve sıradaki adımı yol haritasındaki sorumlu ajana verir. Ajanlar arası istekler, sapma durumları ve faz sonu hedef kontrolü Mimar'a geçti. Denetleme ajanı her PR için yeni oturumda açılır; süreklilik için yol haritasında her adımın PR numarası ve ret sayısı tutulur. Birleştirme ancak testler geçtiyse ve denetim listesinin tamamı karşılandıysa yapılır.
- Mesaj akışı kısaltıldı. Kodlama ajanı PR'ı açınca mesajını doğrudan Denetleme ajanına yazar. Denetleme ajanı onay verirse Koordinatör'e, adımı ilk kez reddederse kodlama ajanına, ikinci kez reddederse Koordinatör'e yazar.

## 13.12.2026 (Barbaros ve Baş tasarımcı)

- Derleme için electron-vite 2 ve vite 5 (React eklentisiyle birlikte), test için vitest 2 kullanılır (KOR-3, PR #1).
- Geliştirme araçları kuralı: Derleme, test ve paketleme gibi geliştirme sırasında kullanılan araçlar, Electron, React, TypeScript ve Node.js ile uyumlu oldukları sürece onaysız kullanılabilir. Programın içine giren ve kullanıcının bilgisayarında çalışan kütüphaneler ise tasarımda yazılı değilse Koordinatör üzerinden Baş tasarımcıya sorulur.
- Program çalışırken internete bağlanmaz. Tek istisna haftalık durum kontrolüdür. Yazı tipleri (IBM Plex Sans) ve diğer bütün kaynaklar programın içine gömülür.

- Hedeften sapmamak için `docs/HEDEF.md` dosyası eklendi. Bu dosya her oturumda okunur ve yalnızca Baş tasarımcı, Barbaros'un onayıyla değiştirebilir. Koordinatör her fazın sonunda hedef kontrolü raporu yazar.
- Faz 0 test programı A4 temasını kullanmaz, sade bir arayüzle yapılır; ama "Design by Barbaros ÇELİK" yazısı programda bulunur.
- `kurulum/dokumanlar` dalı ajanların yetkisiyle silinemiyor. İçeriği main'de olduğu için dal olduğu gibi kalır; Barbaros'tan GitHub'da işlem yapması istenmez.

- Ajanların birbirine yazdığı mesajlar kod bloğu içinde verilir. Bu mesajlar mesaj numarası, gönderen, alıcı, tarih ve saat başlığıyla başlar. Barbaros'a sohbette yazılan yanıtlar başlık taşımaz, ama "Sizden beklenen" satırıyla biter. Mesaj numaraları `docs/MESAJLAR.md` dosyasında tutulur.

- Sistem iki programdan oluşur: ARGE Proje Takip ve ARGE Kontrol Paneli. Kontrol Paneli'ni yalnızca Barbaros kullanır.
- Sunucu yoktur. Veriler şirketin ortak ağ klasöründe tutulur. IT'nin `sistem\` klasörünü salt okunur yapmayacağı varsayılır; yönetici kuralını yalnızca program uygular ve bu risk kabul edilmiştir.
- Programlar `C:\ARGE_Takip\` altında çalışır, ağda çalışmaz.
- Yaklaşık 10'dan fazla kullanıcı ve 50 civarında proje vardır. İlk etapta çok sayıda proje toplu olarak aktarılacaktır.
- Teknoloji olarak Electron, React, TypeScript ve Node.js kullanılır (AeroSize'daki gibi).
- Veriler bölüm başına JSON dosyası olarak tutulur. Kayıt kilit dosyası ve revizyon numarasıyla yapılır; aynı alan iki kişi tarafından değiştirilirse kullanıcıya sorulur.
- Varsayılan olarak 32 görev ve 9 grup vardır. Görevlerin 30'u Timeline.xlsx'ten gelir, 2'si (31 PV ve 32 in vitro) sonradan eklenmiştir.
- Proje ilerlemesi şöyle hesaplanır: tamamlanan görev / uygulanabilir görev.
- Bir Milestone, bağlı görevlerin tamamı tamamlandığında ✔ alır. Gösterilen tarih, gerçekleşen en geç bitiş tarihidir. Görev–Milestone bağlantıları merkezidir ve yönetici tarafından değiştirilebilir; 16 adım ve 5 faz sabittir.
- Milestone 11 (Stabilite) görev 16 ve 20'ye bağlıdır.
- Raporlar: Proje Raporu (Timeline ve durum dosyalarının birleşimi, Excel), Milestone Raporu (MILESTONE.xlsx ile birebir, Excel) ve Durum Raporu (PDF).
- Milestone raporuna formül yerine sabit değerler yazılır. B3 hücresindeki yazım "ÜRÜN ADI:" olarak düzeltilir.
- Durum PDF'i, kurala bağlı hazır cümlelerle oluşturulur; yapay zekâ ya da internet kullanılmaz.
- Excel aktarımında tek dosya, çift dosya ve toplu aktarım desteklenir.
- Şablon değişiklikleri mevcut projelere yalnızca ekleme olarak aktarılır.
- Güncellemeler Kontrol Paneli'nden yayımlanır. EXE'ye GitHub anahtarı gömülmez.
- Durum kontrolü için public `arge-durum` reposundaki OK/OFF dosyası haftada bir okunur.
- Ajan rolleri şunlardır: Baş tasarımcı, Mimar ve Koordinatör (bu üçü kod yazmaz ve okumaz); Kullanıcı programı, Yönetici programı, Arayüz ve Raporlama ajanları; tek bir Denetleme rolü. Her klasörün tek bir sahibi vardır.
- Tasarım kuralları: Sarı ve kırmızı hiçbir yerde yan yana gelmez. Sarı kullanılan yerde mümkünse yanında lacivert olur. "Design by Barbaros ÇELİK" yazısı görünür.
- Seçilen arayüz A4'tür (grafit, camgöbeği, IBM Plex Sans). Proje kartının Görevler ve Milestone ekranları bu stille çizilmiştir.
- Logonun vektör olarak yeniden çizilmiş hali onaylanmıştır.

## 15.12.2026

- WebDAV tanı sonucu (MIM-12) üzerine Barbaros'un onayıyla: Veri dosyalarının uzantısı `.dat`, içeriği JSON'dur. `.json` uzantısı WebDAV'da yazılamıyor.
- Kayıt yöntemi revizyon numaralı dosyadır. Tasarım, dosya adı değiştirmeye dayanmaz.
- İki bilgisayardan eşzamanlı kilit ve yazma testi ile klasör listesi süre ölçümü için v0.0.4 test sürümü çıkarılır. Barbaros'un bu onayı, bu yeni adımlar için KODLA yerine geçer.
- Proje özetleri tek dosyada toplanmaz. Program özetlerin yerel bir kopyasını tutar, ağdan yalnızca değişen dosyaları okur.
- Kilit süre aşımı, ölçülen yazma süresine (0,6–2,5 sn) göre ayarlanır.
- v0.0.4 sonucu (MIM-14) üzerine Barbaros'un onayıyla: Kilit dosyası kaldırıldı. Her kayıt yeni bir revizyon dosyası (`<bölüm>_r<n>_<rastgele>.dat`) olarak yazılır; üzerine yazma ve ad değiştirme yoktur. Önceki "kilit süre aşımı" kararı geçersizdir.
- Her kayıt, dayandığı kaydın adını taşır. En son kayda bağlanmayan her dal çakışma sayılır ve birleştirilmeden silinmez.
- Çakışmada farklı alanlar otomatik birleştirilir; aynı alan değiştiyse kullanıcıya sorulur.
- Değişiklikler yeni dosya adlarından bulunur. Yeni dosyanın listede görünme süresi Faz 1'de normal kullanımda gözlenecek; Barbaros'tan iki bilgisayarlı test istenmeyecek.
- MIM-15 üzerine (Baş tasarımcı): Değişiklik geçmişi aynı yöntemle yazılan ayrı bir bölümdür, proje başına yıl başına bir bölüm; çakışmada listelerin birleşimi alınır. Özetler tek `ozetler\` klasöründe tutulur; çakışmada proje verisinden yeniden üretilir. En son kayıttan 10 revizyon geride kalanlar silinir. Dönüşümden önceki son kayıt yedek sayılır ve silinmez. 32 görevin adları TASARIM'a yazıldı (1–30 Timeline.xlsx'ten; 31 PV üretimleri ve analizleri; 32 Test/referans ürün in vitro çalışmaları). Barbaros'un itirazı olmazsa kabul edilmiş sayılır.
- MIM-17 üzerine Barbaros'un onayıyla: Ortak dayanağı bulunamayan ya da birden fazla en yakın ortak dayanağı farklı değer taşıyan alanlarda "ortak değer bilinmiyor" kuralı uygulanır: aynıysa alınır, yalnızca bir tarafta doluysa alınır, farklıysa kullanıcıya sorulur. Mimar'ın "en yüksek n'li dayanağı seç" önerisi, kullanıcının önceki birleştirme kararını sessizce ezebileceği için kabul edilmedi. Silinmiş bir satırın geri gelebilmesi bedel olarak kabul edildi. Yeni adım F1-09a (KP) onaylandı.
- (Denetleme, 24.12.2026 16:55; PR #105 birleşti) Program bir bilgisayarda bir kez çalışır. İkinci başlatmada açık pencere öne gelir; kapanış, kaydedilecek bir şey yoksa beklemez (F2-63).
