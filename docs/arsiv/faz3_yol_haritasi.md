# Faz 3 — Yol haritası (arşiv)

Mimar, 29.12.2026 13:40. `docs/YOL_HARITASI.md` dosyasından taşındı; değiştirilmez. F3-31c, F3-47 ve F3-49 Faz 5'in, F3-48 Faz 4'ün paketlerinde yapıldı; satırları o fazların bölümündedir.

## Faz 3 – Excel aktarımı `[x]`

**Kapı (KARARLAR.md 24.12.2026 11:05):** Repo herkese açık. Örnek Excel dosyaları repoya konmaz; Barbaros onları Raporlama ajanının sohbetine ekler, testler uydurma veriyle yazılır.
Bu fazda tek dosya, çift dosya ve toplu aktarım yapılır.

Dikkat (Mimar bu fazı adımlara bölerken kullanır):

- "Proje türü" alanı (BT-031) aktarımda boş gelir.
- Aktarılan miktar birimleri TASARIM.md'deki yazılış kuralına uyar (BT-039).
- **Ön inceleme (24.12.2026 14:46, MIM-89):** Raporlama ajanı örnek dosyaları kod yazmadan inceler; yapı bulgularını Mimar'a, bütün tasarım sorularını tek mesajda Baş tasarımcıya yazar. Mimar fazı bu cevaplardan sonra adımlara böler ve Barbaros'tan KODLA ister (KARARLAR.md 23.12.2026 10:39).
- **Ön inceleme sonucu (RAP-4, 24.12.2026):** Timeline'da 30 adımın adları tasarımla birebir; süre, bitiş ve sapma hesapları aynı (DEN-99 sorusu kapandı). Planlanan süre sütunu örnek dosyada kırık formül olduğu için planlanan tarihler dosyadan gelmeyebilir; önizleme bunu bildirir. Ürün adı Timeline'da boş; dosyaların nasıl eşleşeceği Baş tasarımcıda (RAP-3). Önerilen sıra: okuma, hesap kontrolü, tek dosya önizlemesi, çift dosya, toplu aktarım, kullanıcı tablosu ve dosya/bağlantı alanı.
- **Tasarım cevapları (BT-044, BT-045, 24.12.2026):** TASARIM.md "Excel'den aktarma ekranları" ve "Excel alanlarının yeri"; ekranlar çizildi. Her proje ayrı yazılır; yarıda kalma ve yeniden deneme kritik adımdır. Toplu aktarımdan önce şirkette 1–2 projeyle deneme yapılır.
- Fazın son paketi, Faz 4'ten önce tamamlanır (BT-035; Barbaros onaylı 23.12.2026 09:59): kullanıcının Bilgiler sekmesine kendi tablosunu ve sütununu eklemesi; dosya/bağlantı alan türü. Proje Raporu bu tabloları da yazacak. Görünümü çizili değilse Baş tasarımcıya sorulur.

- F2-17'deki gerçekleşen süre (+1 gün sayımı) ve sapma işareti (artı = gecikme) şirketin Timeline dosyasındaki formüllerle karşılaştırılır; Barbaros örnek dosyaları bu fazda ajana yükler (KARARLAR.md 21.12.2026 13:38; DEN-99).

### Faz 3 adımları (KODLA: Barbaros, 24.12.2026 15:59)

Tasarım: TASARIM.md "Excel'den aktarma ekranları" (aşağıda E) ve "Excel alanlarının yeri" (aşağıda Y). Kaynak dosyalar yalnızca okunur. Testler uydurma dosyalarla yapılır. F3-P1 – F3-P4, Faz 2'nin son paketleriyle paralel yürüyebilir; F3-P5 ve sonrası F2-P21 birleşince başlar. Sorumluluk: dosyadan aktarım modeline kadar Raporlama, modelin ortak klasöre yazılması ve ekranlar Kullanıcı programı, ortak bileşenler Arayüz ajanı.

**Paket F3-P1** · RAP · Basit · Ret 0 · Birleşti (PR #103, 24.12.2026) · Dosyaların okunması: F3-01, F3-02, F3-03, F3-04

- [x] **F3-01** · RAP · PR #103 — · Testler için uydurma Timeline ve durum dosyası üreten yardımcı: örneklerdeki düzen, iki kopya malzeme listesi, 0 değerli tarihler, yer tutucular, kırık süre formülü, birden çok proje sayfası. — *Bitti:* Üretilen dosyalar repoda gerçek veri içermiyor ve sonraki testlerde kullanılıyor.
- [x] **F3-02** · RAP · PR #103 — · Dosya türünü düzeninden tanıma ve boş sayılan hücreler (E1, Y). — *Bitti:* Testte yanlış kutudaki dosya doğru türle, tanınmayan dosya ayrı dönüyor; 0 tarih ve #REF! boş sayılıyor.
- [x] **F3-03** · RAP · PR #103 — · Timeline'ın iki sayfasının okunması. — *Bitti:* Testte bütün bölümler ve 30 görev satırı ham değerleriyle okunuyor.
- [x] **F3-04** · RAP · PR #103 — · durum dosyasının okunması; aynı düzendeki her sayfa ayrı projedir. — *Bitti:* Testte iki sayfalı dosyadan iki proje çıkıyor.

**Paket F3-P2** · RAP · Basit · Ret 1 · Birleşti (PR #106, 24.12.2026; DEN-153 düzeltmelerinden sonra ONAY) · Alanların yeri: F3-05, F3-06, F3-07, F3-08, F3-09

- [x] **F3-05** · RAP · PR #106 · Aktarım modelinin türleri: programdaki bölümlerin karşılığı, sorular, uyarılar, notlar. Türler `ortak/veri` yapılarını kullanır; Kullanıcı programı ajanı F3-P5'te bunu yazar. — *Bitti:* Türler dışa açık ve kısa açıklamalı.
- [x] **F3-06** · RAP · PR #106 · Genel bilgiler, patent, kaynak araştırması ve GRLS, DMF / CEP ve menşei kartları (Y). — *Bitti:* Y'deki her kuralın testi var.
- [x] **F3-07** · RAP · PR #106 · Malzeme listeleri: iki kopyanın birleşmesi, Batch / SKT satırları, kategori önerisi, sipariş durumu, referans ürün (Y). — *Bitti:* Y'deki her kuralın testi var.
- [x] **F3-08** · RAP · PR #106 · Lotlar ve durum dosyasının öteki alanları (Y). — *Bitti:* Y'deki her kuralın testi var.
- [x] **F3-09** · RAP · PR #106 · Görevler ve durumları; sorumluların role göre dağılımı (Y; "Kişi listesi"). Bitişi dolu ama %100 olmayan görev soru olur. — *Bitti:* Y'deki her kuralın testi var.

**Paket F3-P3** · RAP · Basit · Ret 1 · Birleşti (PR #109, 24.12.2026; DEN-155 düzeltmelerinden sonra ONAY) · Eşleştirme ve önizleme verisi: F3-10, F3-11, F3-12, F3-13

- [x] **F3-10** · RAP · PR #109 · Proje adını bulma ve iki dosyayı eşleştirme (E1). — *Bitti:* Testte ad sırası, "Adı kontrol edin" ve eşleşmeyen dosyalar doğru.
- [x] **F3-11** · RAP · PR #109 · Önizleme verisi: sorular (önerilen seçenek işaretli), uyarılar, aktarılacak bilgiler (E2). — *Bitti:* Testte her soru türü var; cevap modele işleniyor.
- [x] **F3-12** · RAP · PR #109 · Hiçbir bilgi sessizce kaybolmaz: yeri olmayan her dolu hücre "Excel'den aktarılan notlar"a yazılır (E4). — *Bitti:* Testte uydurma dosyadaki her dolu hücre ya modelde ya notlarda bulunuyor.
- [x] **F3-13** · RAP · PR #109 · Var olan projeyle karşılaştırma: boş alan dolar, olmayan satır eklenir, farklı dolu alan soru olur ve programdaki değer seçili gelir (E1). — *Bitti:* Testte dolu alan sorusuz değişmiyor.

**Paket F3-P3a** · RAP · Basit · Ret 0 · Birleşti (PR #110, 24.12.2026) · F3-13a (F3-P5 ile paralel yürüyebilir; birleşince yeni paket verme)

- [x] **F3-13a** · RAP · PR #110 · Var olan projeye eklerken görevin sorumlusu, süresi ve planlanan tarihleri programda dolu ve dosyadakinden farklıysa, görev hiç başlamamış olsa da sorulur (BT-053). Kod bunu zaten yapıyorsa yalnızca testi eklenir. — *Bitti:* Testte dolu plan alanı sorusuz değişmiyor.

**Paket F3-P3b** · RAP · Basit · Ret 0 · Birleşti (PR #117, 24.12.2026) · F3-13b (paralel; birleşince yeni paket verme)

- [x] **F3-13b** · RAP · PR #117 · Önizlemede kategorisi "Referans ürün" seçilen malzeme, aynı dosya yeniden eklenince var olan referans ürünle eşleşir; ikinci satır açılmaz (DEN-167). — *Bitti:* Testte aynı dosya iki kez eklenince hiçbir tabloda satır sayısı artmıyor.

**Paket F3-P3c** · RAP · Basit · Ret 1 · Birleşti (PR #121, 25.12.2026; DEN-177 düzeltmelerinden sonra ONAY) · Gerçek dosya bulguları, yanlış yazılan bilgiler: F3-34, F3-35, F3-36, F3-37 (RAP-19, BT-066, BT-067; birleşince F3-P3d verilir)

Kural: TASARIM.md "Excel alanlarının yeri" ve sonundaki 25.12.2026 eki. Her adımda aynı düzen uydurma veriyle kurulup test edilir. PR'dan önce Barbaros'un altı gerçek dosyası ajanın ortamında yeniden okunur; PR'a yalnızca sayılar yazılır.

- [x] **F3-34** · RAP · PR #121 · Tarihler: formülün yazı sonucu, 2000'den önceki tarihler, virgüllü yazım, gün sayısı olarak gelen tarih (RAP-19: 1, 2, 9, 10). — *Bitti:* Hiçbir halde geçersiz tarih yazılmıyor; okunamayan değer nota gidiyor.
- [x] **F3-35** · RAP · PR #121 · PSD hedefi, Doz / form, DMF ve CEP ("-", "CEP YOK") okunması (3, 4, 5). — *Bitti:* Her halin testi var; ayrışmayan metin yalnızca nota gidiyor.
- [x] **F3-36** · RAP · PR #121 · "Genel notlar / Açıklamalar" bölümü notlara gider; malzeme listesindeki ara başlıklar sipariş olmaz (6; BT-066 1, 2). — *Bitti:* Testte sahte sipariş oluşmuyor.
- [x] **F3-37** · RAP · PR #121 · "Aynı üretici" sorusu ve elle yazılmış "U.Y." görevler için proje başına tek soru (BT-066 3, 4; yeni kural). — *Bitti:* Testte soru sayısı ve önerilen seçenek doğru; formülden gelen "U.Y." boş sayılıyor.

**Paket F3-P3d** · RAP · Basit · Ret 1 · Birleşti (PR #124, 27.12.2026; DEN-181 düzeltmelerinden sonra ONAY) · Boş sayılan değerler ve şablon yazısı: F3-39, F3-39a (birleşince yeni paket verme; 25.12.2026 09:32: F3-38 ve F3-40 iptal; ilk yüklemeyi Raporlama ajanı hazırlayacağı için okuyucuda yalnızca yanlış bilgi yazan hatalar düzeltilir, RAP-21)

- [-] **F3-38** · RAP · PR — · Bütün hücreleri büyük harfli yazı olan tablo satırı bölüm başlığı sayılmaz; "Etken" sütunu olmayan lot tablosu tanınır; "-" ile ayrılmış sorumlular ayrılır (7, 8, 11). — *Bitti:* Her halin testi var.
- [x] **F3-39** · RAP · PR #124 · "-" ve "U.Y." boş sayılır (sahte sipariş ve "U.Y." proje kodu oluşmaz); 29 ve 30 numaralı görevlerdeki şablon yazısı açıklama olarak gelmez (13, 14). — *Bitti:* Bu değerler ne alana ne siparişe yazılıyor; DMF sürümündeki "U.Y" kuralı ve elle yazılmış "U.Y." görev sorusu bozulmuyor.
- [x] **F3-39a** · RAP · PR #124 · Geliş Tarihi hücresinde "+" / "GELDİ" ve tarihin yanında yazı (RAP-25: 1); parantezli ara başlık sipariş olmaz (RAP-25: 2). İlk kural Baş tasarımcının onayına bağlı (MIM-121). — *Bitti:* Her halin testi var; gelmiş malzeme "Sipariş edildi" görünmüyor.
- [-] **F3-40** · RAP · PR — · Kategori önerileri ve BT-066'nın 5. ve 6. maddesi (15). — *Bitti:* Her halin testi var.

**Gerçek dosyalarla deneme** (Barbaros'un isteği, 24.12.2026 22:39) · RAP · F3-32, F3-33. Barbaros dolu 2–3 ya da daha fazla projenin Excel dosyalarını Raporlama ajanının sohbetine ekler. Dosyalar ve içlerindeki bilgiler repoya, PR'a ya da posta kutusuna yazılmaz; repoya yalnızca sayılar ve alan adları yazılır.

- [x] **F3-32** · RAP · PR yok · Okuma denemesi (hemen yapılabilir): Her dosyada her dolu hücrenin yeri bulunur; okunamayan, yanlış alana giden ya da nota düşen bilgiler listelenir. Hata çıkarsa düzeltme adımı için Mimar'a yazılır. — *Bitti:* Barbaros'a sohbette proje proje sonuç verildi: aktarılan, nota yazılan, sorulan, eksik.
- [-] **F3-33** · RAP · PR — · Hazır klasörün provası (F3-P7 ve F3-P3d birleşince): Aynı altı dosyadan, programın kendi kayıt işleviyle boş bir yerel klasör üretilir; program bu klasörle açılır, kapatılıp yeniden açılır, ekrandaki bilgiler Excel'deki her dolu hücreyle karşılaştırılır. — *Bitti:* Barbaros'a proje proje sonuç verildi; eksik ya da yanlış bilgi kalmadı. Klasör repoya konmaz. (25.12.2026 10:15: F4-15 ile birleşti.)

**Paket F3-P4** · ARY · Basit · Ret 0 · Aktarma ekranlarının ortak bileşenleri: F3-14, F3-15, F3-16, F3-16a

- [x] **F3-14** · ARY · PR #104 · Dosya bırakma kutusu (sürükleme, "Dosya seç", "Klasör seç") ve üç aşamalı başlık. — *Bitti:* Bileşen testleri var; görünüm çizime uyuyor.
- [x] **F3-15** · ARY · PR #104 · Eşleştirme satırı ve önizleme parçaları: proje listesi, soru kartı, uyarı listesi, açılır bölüm. — *Bitti:* Bileşen testleri var.
- [x] **F3-16** · ARY · PR #104 · Aktarım listesi: ilerleme, "Aktarıldı", "Aktarılamadı", "Yeniden dene", "Durdur". — *Bitti:* Bileşen testleri var; sarı ve kırmızı yan yana değil.

- [x] **F3-16a** · ARY · PR #104 · Çöp kutusu için ortak parçalar (TASARIM.md "Projeyi çöp kutusuna taşıma" 1, 2, 5, 7): seçim satırında ek düğme (tek seçimde de görünür), onay penceresinde ad listesi, kartın üstünde düğmeli bilgi şeridi. Var olan bileşen yetiyorsa yenisi yapılmaz. Kişi adı gösterilmez. — *Bitti:* Bileşen testleri var; kırmızı yok.

**Paket F3-P4a** · ARY · Basit · Ret 0 · Birleşti (PR #116, 24.12.2026) · Aktarma ekranlarının ek bileşen halleri (KP-138, BT-061): F3-16b, F3-16c, F3-16d (F3-P5 ve F3-P6 ile paralel; F3-P6 bunlar birleşmeden tamamlanamaz. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-16b** · ARY · PR #116 · Eşleştirme tablosunda "Var olan projeye ekle" için aranabilir proje listesi ve altında uyarı (E 6). — *Bitti:* Bileşen testleri var; arama ad ve numarada, harf farkı sayılmadan buluyor.
- [x] **F3-16c** · ARY · PR #116 · "Tanınmayan dosya" kutusunda açılamayan dosyanın yazısı (E 6). — *Bitti:* Bileşen testi var.
- [x] **F3-16d** · ARY · PR #116 · Önizlemedeki proje listesinde "Okunamadı" (E 6). — *Bitti:* Bileşen testi var; sarı ve kırmızı yok.

**Paket F3-P4b** · ARY · Basit · Ret 0 · Birleşti (PR #118, 25.12.2026) · Hata düzeltmesi (KP-141): F3-16e (F3-P6'nın PR'ı bunu bekliyor. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-16e** · ARY · PR #118 · Eşleştirme tablosunda satırın kendi dosyası eşleşmemişler listesindeyse dosya listesinde iki kez çıkmıyor. — *Bitti:* Testi var.

**Paket F3-P5** · KP · Kritik · Ret 1 · Birleşti (PR #115, 25.12.2026) · Aktarılan projenin yazılması: F3-17, F3-18

- [x] **F3-17** · KP · PR #115 · Aktarım modelinden yeni proje oluşturma (`ortak/veri`). — *Bitti:* Tablodaki her satırın testi var.
- [x] **F3-18** · KP · PR #115 · Aktarım modelini var olan projeye ekleme; tek işlem olarak geçmişe yazılır. — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yazma yarıda kaldı | Yarım proje listede görünmez, numarası yeniden kullanılmaz ("İlk kurulum ve yarım kalan proje") |
  | Yarıda kalan proje yeniden denendi | Tek tam proje oluşur |
  | Aktarılmış proje yeniden denendi | İkinci kez yazılmaz |
  | Ağ hata verdi ama dosya yazılmış | Yazılanlar okunup kontrol edilir, eksik olan yazılır |
  | Var olan projede alan dolu | Kullanıcı seçmedikçe değişmez |
  | Var olan projeyi bu sırada başkası değiştirmiş | Genel birleştirme kuralı geçerli; hiçbir değer sessizce ezilmez |
  | Aktarım başlarken bu bilgisayarda o projenin yazılmamış değişikliği var | Önce o değişiklik yazılır, sonra proje yeniden okunup karşılaştırılır |
  | Aktarım o projeyi yazarken kullanıcı bu bilgisayarda kartını açar | Kart o birkaç saniye salt okunurdur, "Excel'den aktarılıyor…" yazar; yazma bitince açılır |
  | Önizlemeden sonra alan değişmiş (bu ya da başka bilgisayar) | Soru çıkar; iki değer de saklanır |

**Paket F3-P6** · KP · Basit · Ret 1 · Birleşti (PR #119, 25.12.2026) · Aktarma ekranları: F3-19, F3-20, F3-20a

- [x] **F3-19** · KP · PR #119 · "Excel'den aktar" düğmesi ve Dosyalar ekranı (E1). — *Bitti:* Testte iki kutu, eşleştirme, ad düzeltme ve işlem seçimi çalışıyor.
- [x] **F3-20** · KP · PR #119 · Önizleme ekranı (E2). — *Bitti:* Testte bu ekranda ağa hiçbir şey yazılmıyor; bakılmamış soru varsa onay çıkıyor.

- [x] **F3-20a** · KP · PR #119 · Milestone sekmesinin üstünde "Product Management" yerine "Milestone" yazar (Barbaros, 24.12.2026 18:59). Yazı `ortak/arayuz/src/MilestoneSeridi.tsx` dosyasındadır; tek satır olduğu için ayrı Arayüz paketi açılmaz, Kullanıcı programı ajanı bu yazıyı değiştirebilir (Mimar'ın izni). — *Bitti:* Testte hiçbir ekranda "Product Management" yok.

**Paket F3-P6a** · KP · Basit · Ret 1 · Ortak hesap kuralları: F3-20b, F3-20c, F3-20d (F3-P6'dan sonra)

- [x] **F3-20b** · KP · PR #120 · Bekleyen sipariş tek kuralla sayılır (BT-056; TASARIM.md): "Temin edildi" ve "İptal" dışındaki yazılı durumlar bekleyendir; durumu boş satır ile elle yazılmış durumda Geliş tarihi dolu satır sayılmaz. Kural `ortak/veri` içinde tek işlevdir; Tedarik sekmesi, kart ve özet onu kullanır. — *Bitti:* Testte her hal var, üç yerde sayı aynı.
- [x] **F3-20c** · KP · PR #120 · Planlanan başlangıç, süre ve bitiş birbirine bağlıdır; biri değişince ötekiler TASARIM.md "Hesaplar"daki kurala göre değişir (BT-060, DEN-164). — *Bitti:* Oradaki her halin (silme, ters tarih, Ctrl+Z, tutmayan eski kayıt) testi var.
- [x] **F3-20d** · KP · PR #120 · Sapma = gerçekleşen süre − planlanan süre (BT-058). Hesap `ortak/veri` içinde tek işlevdir; Görevler ekranı onu kullanır. — *Bitti:* Testte plan 01.10–31.10, gerçekleşen 03.10–07.11 için "+5 g".

**Paket F3-P7** · KP · Kritik · Ret 0 · Birleşti (PR #122, 25.12.2026) · Aktarım: F3-21, F3-22, F3-22a

- [x] **F3-21** · KP · PR #122 · Aktarım ekranı: projeler sırayla yazılır, "Durdur" ve "Yeniden dene" (E3). Aktarım sürerken program kapatılırsa yazılmakta olan proje biter, kalanlar aktarılmaz. — *Bitti:* Testte bir projedeki hata ötekileri durdurmuyor; yeniden denemede çift proje oluşmuyor.
- [x] **F3-22** · KP · PR #122 · Baştan sona test (DENETIM.md I5): boş ortak klasörde, yavaş ağ taklidiyle, uydurma dosyalarla tek, çift ve toplu aktarım. — *Bitti:* Aktarılan projeler kapatıp açınca eksiksiz.

- [x] **F3-22a** · KP · PR #122 · `test.yml`: `ortak/raporlar` değişince kullanıcı programının testleri de çalışır (DEN-174). — *Bitti:* PR'da iki iş de görünüyor.

**Paket F3-P9** · KP · Kritik · Ret 1 · Birleşti (PR #125, 28.12.2026) · Projeyi çöp kutusuna taşıma: F3-23, F3-24 (Barbaros onayladı, 24.12.2026 15:59; şirkette toplu aktarım denenmeden önce tamamlanır)

Tasarım: TASARIM.md "Projeyi çöp kutusuna taşıma". Kişi bilgisi hiçbir yere yazılmaz ve gösterilmez (HEDEF.md değişmez karar 5); yalnızca tarih ve saat.

- [x] **F3-23** · KP · PR #125 · Çöp kutusu kaydı (`ortak/veri`): "çöpte" bölümü ve özetteki karşılığı; taşıma, toplu taşıma, geri yükleme. — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Proje çöpe taşındı | Klasör ve dosyalar yerinde; yalnızca yeni kayıt yazıldı |
  | Özet ile proje klasörü uyuşmuyor | Proje klasöründeki kayıt geçerli |
  | Toplu taşımada biri yazılamadı | O proje listede kalır ve bildirilir; ötekiler taşınır |
  | Biri taşırken öteki geri yükledi | Soru yok; geri yükleme geçerli |
  | Çöpteki projede yazılmamış değişiklik var | Değişiklik yazılır, proje çöpte kalır |
  | Geri yüklendi | Bütün bilgiler ve numara aynı |

- [x] **F3-24** · KP · PR #125 · Ekranlar: seçili projeler için "Çöp kutusuna taşı", onay penceresi, "Geri al" ve Ctrl+Z, "Çöp kutusu" filtresi, "Geri yükle", çöpteki projenin salt okunur kartı; listelerden, sayılardan ve aktarımın "Programda var" denetiminden çıkarılması; Geçmiş kaydı. — *Bitti:* Testte toplu aktarılmış projeler tek işlemle çöpe taşınıp geri yükleniyor.

**Paket F3-P9a** · ARY · Basit · Ret 0 · Birleşti (PR #123, 25.12.2026) · F3-24a (KP-151; paralel yürür. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-24a** · ARY · PR #123 · Satır menüsüne "Geri yükle" işlemi. — *Bitti:* Bileşen testi var.

**F3-P8 · Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı** (BT-035, BT-051). Tasarım: TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı" (aşağıda K). Üç pakettir.

**Paket F3-P8a** · ARY · Basit · Ret 0 · Ortak parçalar: F3-25, F3-26, F3-27 (F3-P4 birleşince başlar; paralel yürür)

- [x] **F3-25** · ARY · PR #107 · Bölümdeki "+" menüsü ve "Tablo ekle" penceresi (K, K1). — *Bitti:* Bileşen testleri var; aynı sütun adı kabul edilmiyor.
- [x] **F3-26** · ARY · PR #107 · "Sütun ekle" penceresi, tablo ve sütun menüleri, 10 sütun sınırı (K3, K5–K8). — *Bitti:* Bileşen testleri var.
- [x] **F3-27** · ARY · PR #107 · Dosya / bağlantı alanı: görünümü, menüsü ve üç seçenekli penceresi (K11, K14, K15). — *Bitti:* Bileşen testleri var; `http` ve `https` dışındaki adres kabul edilmiyor.

**Paket F3-P8b** · KP · Kritik · Ret 1 · Birleşti (PR #129, 28.12.2026) · Veri: F3-28, F3-29 (F4-P6 birleşince başlar)

- [x] **F3-28** · KP · PR #129 · Kullanıcının tablo ve sütunlarının verisi, kalıcı kimlikle birleşmesi (K1–K10). Eski projeler dönüşüm gerektirmeden açılır; gerektiriyorsa önce Mimar'a yazılır. — *Bitti:* Tablodaki her satırın testi var.
- [x] **F3-29** · KP · PR #129 · Dosya / bağlantı alanının verisi ve Dokümanlar ile bağı (K11–K15). — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | İki kişi aynı tabloya birer sütun ekledi | İkisi de kalır |
  | Biri sütunun adını değiştirdi, öteki değer girdi | İkisi de korunur |
  | Biri sütunu sildi, öteki değer girdi | Genel birleştirme kuralı; değer sessizce kaybolmaz |
  | Sütun ya da tablo silindi, sonra Ctrl+Z | Bütün değerler geri gelir |
  | 0.1.x ile oluşturulmuş proje açıldı | Hiçbir bilgi değişmez |
  | Alana bağlı doküman listeden kaldırıldı, sonra Ctrl+Z | Doküman ve bağ birlikte geri gelir |
  | Alandan "Kaldır" | Yalnızca alan boşalır, doküman listede kalır |

**Paket F3-P8d** · ARY · Basit · Ret 0 · F3-31b (KP-160; F3-P8b ile paralel, F3-31 bunu bekliyor. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-31b** · ARY · PR #128 · Dosya / bağlantı alanında "Doküman listeden kaldırılmış" hali (K19). — *Bitti:* Bileşen testi var; menüde "Aç" yok.

**Paket F3-P8c** · KP · Basit · Ret 0 · Birleşti (PR #133, 28.12.2026) · Ekranlar: F3-30, F3-31, F3-31a, F3-44, F3-45, F3-46 (F5-P2 ve F5-P4 birleşince başlar)

- [x] **F3-30** · KP · PR #133 · Bilgiler sekmesinde tablo ve sütun ekleme, düzenleme, sıralama, silme (K1–K9); satır işlemleri öteki tablolardaki gibi (K4). — *Bitti:* Testte kullanıcının tablosu ve hazır tabloya eklenen sütun kaydediliyor, kapatıp açınca duruyor.
- [x] **F3-31** · KP · PR #133 · Dosya / bağlantı alanı ve sütunu; Dokümanlar listesinde yeri; internet adresi varsayılan tarayıcıda açılır (K11–K15). — *Bitti:* Testte üç seçenek de çalışıyor; program adrese kendisi bağlanmıyor.
- [x] **F3-31a** · KP · PR #133 · WebDAV klasöründeki 50.000.000 bayttan büyük doküman tıklanınca tarayıcıda açılır; eklerken kısa bilgi yazar (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 9; Barbaros denedi: 119 MB zip açılmıyor, küçük zip açılıyor). — *Bitti:* Testte sınırın altı ve üstü ile adresin hesaplanamadığı hal; gerçek ağ adresi repoda yok.
- [x] **F3-44** · KP · PR #133 · Ağ yokken yapılan değişiklik, program kapatılıp ağ yokken yeniden açılınca da ekranda görünür (KP-157; kayıt kaybolmuyor, yalnızca eski değer gösteriliyordu). — *Bitti:* Testte kart, liste ve genel sayılar bekleyen değeri gösteriyor; ağ gelince yazılıyor ve iki kez yazılmıyor; önceki klasörün bekleyen kaydı görünmüyor; aynı alan ağ yokken iki ayrı açılışta değiştirilince son değer çakışma sorusu çıkmadan yazılıyor (DEN-189).
- [x] **F3-45** · KP · PR #133 · Ortak klasörde `projeler\` dolu, ama `ozetler\` klasörü yoksa liste boş gelmez; özetler proje kayıtlarından yeniden üretilir (RAP-29). — *Bitti:* Testte klasör yokken, boşken ve bir projenin özeti eksikken bütün projeler listede; ağ okunamıyorsa "0 proje" yerine ağ uyarısı çıkıyor.
- [x] **F3-46** · KP · PR #133 · Paket ayarlarında sürüm 0.2.1. — *Bitti:* Derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

**Paket F3-P10** · KP · Kritik · Ret 0 · Birleşti (PR #138, 28.12.2026) · Ekran salt okunur olurken yarım kalan yazı: F3-42, F3-43 (F3-P8c birleşince başlar; tasarım: TASARIM.md "Ekran salt okunur olurken yarım kalan yazı", BT-074)

- [x] **F3-42** · KP · PR #138 · Kutudaki yarım yazı (1, 2). — *Bitti:* Tablodaki her satırın testi var; ekranı salt okunur yapan hallerin (çöp kutusu, Excel aktarımı, ortak klasör değişimi, klasöre yazılamaması) hepsinde denendi. Bakım modu ve zorunlu güncelleme kapsamdan çıktı (Barbaros, 28.12.2026).
- [x] **F3-43** · KP · PR #138 · Açık ekleme pencereleri (3). — *Bitti:* Testte pencere kapanmıyor, kaydetme düğmesi soluk ve nedeni yazıyor, yazılanlar duruyor; salt okunurluk kalkınca düğme açılıyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Geçerli yazı, proje çöpe taşındı | Yazı kaydedilir, şeritte yazar; proje çöpte kalır |
  | Geçerli yazı, ortak klasöre yazılamaz oldu | Bekleyen kayıt olur; yazılabilince yazılır |
  | Geçerli yazı, aynı alanı başkası değiştirdi | Çakışma sorulur, iki değer de kaybolmaz |
  | Yazı eski değerle aynı | Kayıt oluşmaz, şerit çıkmaz |
  | Geçersiz yazı | Kaydedilmez; metni şeritte durur, kullanıcı kapatınca gider |
  | Ortak klasör değişti | Yazı yeni klasöre yazılmaz; önceki klasörün bekleyen kaydı olur (F4-16) |

**Paket F3-P11a** · ARY · Basit · Ret 0 · Birleşti (PR #139, 28.12.2026) · F3-52 (KP-171; F3-P11 ile paralel, F3-51 bunu bekliyor. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-52** · ARY · PR #139 · `OnayPenceresi`'nde vazgeçme düğmesinin adı değişebilir, ör. "Geri dön" (TASARIM "Ekran salt okunur olurken yarım kalan yazı" 4). — *Bitti:* Bileşen testi var; ad verilmezse "Vazgeç" yazıyor.

**Paket F3-P11** · KP · Kritik · Ret 1 · Birleşti (PR #141, 29.12.2026) · Kutuda yazarken gelen değişiklik ve kapanış: F3-50, F3-51 (KP-170; F3-P10'dan hemen sonra. 0.3.0'dan önce öteki bilgisayarlara kurulmaz)

- [x] **F3-50** · KP · PR #141 · Başkasının değeri sorusuz ezilmez: değişiklik, kutu açılırken görülen değere göre verilir. Kart, Projeler listesi ve bütün düzenlenen kutular. — *Bitti:* Tablodaki satırların testi var; düzeltmeden önce testin kaldığı PR'da yazıyor; düzenlenen kutuların listesi PR'da.
- [x] **F3-51** · KP · PR #141 · Program kapatılırken kutudaki yarım yazı kaybolmaz (geçersiz yazı için Baş tasarımcının yanıtı: MIM-139). — *Bitti:* Tablodaki satırların testi var; kapanış süresi uzamıyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | A yazarken B aynı alanı değiştirdi, A Enter'a bastı | Çakışma sorulur; iki değer de görünür |
  | A yazarken B aynı alana A'nın yazdığını yazdı | Soru çıkmaz |
  | A yazarken B başka alanı değiştirdi | İkisi de kalır, soru çıkmaz |
  | A kutuyu açtı, değiştirmeden çıktı; B bu arada değiştirdi | B'nin değeri kalır, kayıt yazılmaz |
  | Kutuda geçerli yazı varken pencere kapatıldı (ağ varken ve yokken) | Yazı kaydedilir ya da bekleyen kayıt olur; açılışta görünür |
  | Kutuda değişmemiş yazı varken kapatıldı | Kayıt oluşmaz |

**Paket F3-P12** · KP · Kritik · Ret 0 · Birleşti (PR #144, 29.12.2026) · Arada kalan iki test: F3-53, F3-54 (H26: gerçek hata sayılır; F4-P8'den hemen sonra)

- [x] **F3-53** · KP · PR #144 · Bir kez kalan test (ARY-48): `yarimKalanYazi.test.tsx`, "Geçersiz yazı (aktarım)". Programda gerçek bir hata mı, testin zamanlaması mı bulunur (H26: arada kalan test gerçek hata sayılır). — *Bitti:* Neden PR'da yazıyor; Excel aktarımı ekran salt okunur olmadan başlayıp bitse de kutudaki yazının kaybolmadığını gösteren test var.
- [x] **F3-54** · KP · PR #144 · Yavaş bilgisayarda çakışma sorusunun 8 saniyede çıkmaması (KP-175): `kutudaGelenDegisiklik.test.tsx`, "Uzun açıklama". — *Bitti:* Neden PR'da yazıyor. Tablodaki satırların testi var; düzeltmeden sonra aynı yük altında en az 50 yinelemede kalmıyor. Testin süresini uzatmak tek başına çözüm sayılmaz.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yavaş bilgisayarda iki kişi aynı kutuyu değiştirdi | Soru, kart açıkken kendiliğinden çıkar |
  | Soru çıkmadan kart kapatıldı ya da program kapandı | Kart yeniden açılınca sorulur; iki değer de durur |
  | Soru beklerken üçüncü bir değişiklik geldi | Değer sessizce seçilmez; hepsi sorulur |

**Sürüm ve deneme:** 0.2.0, F4-P6 birleşince yayımlanır (DEN); Excel aktarımı, çöp kutusu ve klasör kimliği onda gelir. Barbaros şirkette denedi: çöp kutusundan geri yükleme ve Excel'den aktarma çalıştı (28.12.2026 08:55). Sonra bütün bilgisayarlar 0.2.0'a geçer ve hazır klasör kopyalanır (F4-15). **0.2.1** yayımlandı (28.12.2026 14:55), F3-P8c ile: Barbaros gerçek projelerle çalışmaya başladı ve 0.2.0'da otomatik yedek yok; günlük yedek 0.2.1 ile gelir. F3-P10 0.3.0'da çıkar. En sonda faz sonu hedef kontrolü ve arşiv (MIM).
