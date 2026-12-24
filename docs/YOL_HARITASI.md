# Yol haritası

Durum işaretleri şunlardır: `[ ]` bekliyor, `[~]` sürüyor, `[d]` denetimde, `[x]` tamamlandı, `[-]` iptal edildi.

Her adım satırında şu alanlar bulunur: durum işareti, adım kodu, sorumlu, `PR #<no>` (PR yoksa `PR —`), adımın metni ve "Bitti" koşulu.

Paketler (21.12.2026'dan itibaren; CLAUDE.md "Bir adımın akışı"): Adımlar paketlere ayrılır. Paket satırı şu biçimdedir: `**Paket F<faz>-P<no>** · <sorumlu> · Kritik / Basit · Ret <sayı> · <paket adı>: <adımlar>`. Paket tek dal ve tek PR'dır; paketteki her adım ayrı commit'tir. Ret sayısı paket satırında tutulur. Paket akışından önceki adım satırlarında `Ret` alanı kalır. Bu alanları şu roller değiştirir:

- Kodlama ajanı: pakete başlayınca paketteki adımlar `[~]`; PR'ı açınca adım satırlarına `PR #<no>` ve `[d]`; RET alınca hatalı adımlar yeniden `[~]`.
- Denetleme ajanı: RET verince paket satırındaki `Ret` sayısını bir artırır; birleştirince paketteki adımlar `[x]`. Sorumlusu kendisi olan adımları (sürüm isteği) kendisi işaretler.
- Mimar: sorumlusu Mimar ya da Barbaros olan adımları işaretler.

Adımın ve paketin metnini ve "Bitti" koşulunu yalnızca Mimar değiştirir.

Mimar her fazı, başlamadan önce 2–5 dakikalık adımlara böler ve bu adımları ilgili fazın altına yazar. Her fazın son adımı, Mimar'ın hedef kontrolü raporudur (`docs/HEDEF.md`).

## Faz 0 – Altyapı testi `[x]`

Tamamlandı (13–15.12.2026). Adımlar, sonuçlar ve sorular: `docs/arsiv/faz0_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz0_hedef_kontrolu.md`.

## Sürüm akışı

(Mimar, 14.12.2026; Faz 0'da kuruldu, bütün fazlarda geçerli.)

Ajan oturumları git etiketi ve Release oluşturamıyor, etiket ve dal silemiyor (KP-4). Bu yüzden etiketi ve Release'i bir GitHub Actions iş akışı kendi yetkisiyle oluşturur:

1. Denetleme ajanı `docs/SURUM.md` dosyasındaki `surum:` satırına sürüm numarasını yazar ve `main` dalına commit eder.
2. `main` dalına bu dosyada bir değişiklik gelince `build.yml` çalışır.
3. İş akışı şu durumlarda durur ve Release oluşturmaz: dosyadaki sürüm, programın paket ayarlarındaki sürümle aynı değilse; aynı adlı etiket zaten varsa. Var olan etiketin ya da Release'in üzerine yazmaz.
4. Derleme başarılıysa `v<sürüm>` etiketi ve Release aynı iş akışı çalışmasında oluşturulur; zip Release'e konur (Faz 0 test programı portable EXE de üretiyordu; asıl programlarda portable EXE kullanılmaz). GitHub belgelerine göre iş akışının kendi yetkisiyle attığı bir etiket başka bir iş akışını başlatmaz; derleme ve Release bu yüzden tek iş akışındadır (bu repoda doğrulanmadı).
5. İş akışı başarısız olursa Denetleme ajanı durur ve Actions sonucunu Mimar'a yazar (sapma işareti). Mimar düzeltme adımını yol haritasına ekler; düzeltme PR ile yapılır. Düzeltme birleşince Denetleme ajanı aynı sürümü yeniden dener, bunun için `docs/SURUM.md` dosyasındaki `not:` satırını değiştirir.

Deneme etiketi ve deneme Release'i kullanılmaz; derleme PR'da Actions çıktısıyla doğrulanır. Bu yüzden silinmesi gereken bir etiket ya da Release oluşmaz. Birleşen dallar silinemediği için kalır.

## Faz 1 – Veri katmanı `[x]`

Tamamlandı (15–21.12.2026). Adımlar, paketler ve dikkat notları: `docs/arsiv/faz1_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz1_hedef_kontrolu.md`. Veri katmanı `ortak/veri/` klasöründe.

## Faz 2 – Kullanıcı programının çekirdeği `[~]`
Bu fazda proje oluşturma, tablo görünümü, proje kartı, görevler, ilerleme ve Milestone hesabı yapılır.

**Plan öncesi kapı** (BT-018): Tamamlandı (BT-019, BT-020; 21.12.2026). Bilgiler, Etkin Madde ve Tedarik sekmeleri ile genel bakış okuma yöntemi TASARIM.md'de.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Milestone ara durumları: Başlamadı, Devam ediyor, Tamamlandı, Uygulanamaz, Eşleştirilmemiş (Excel çıktısı MILESTONE.xlsx ile aynı kalır).
- İlerlemede kenar durumlar: uygulanabilir görev yoksa "—"; Milestone'a bağlı görev silinirken uyarı; grup başlıkları sayılmaz.
- Geri alma kuralı: Ctrl+Z yalnızca kullanıcının kendi değişikliğini geri alır.
- Toplu işlem onayı: birden fazla projenin durumu ya da önceliği toplu değişirken önce onay.
- Ağa yazılamıyor uyarısı (PR #63 denetim notu): `sistem\` klasörüne kalıcı olarak yazılamıyorsa programlar ağa hiçbir şey yazmaz, bütün kayıtlar bekler. Veri kaybolmaz; kullanıcıya gösterilmesi gerekir.
- Yerel disk dolu uyarısı (DEN-78): Bekleyen kayıtların gönderimi yerel diske yazılamadığı için durursa program kullanıcıya bunu söyler.
- Genel bakış ekranının okuma yöntemi kararlaştırıldı (TASARIM.md "Genel bakış ekranının okuma yöntemi", BT-019): Yerel kopya hemen gösterilir. Düzenli yenileme yalnızca `ozetler\` klasörünün tek listesiyle yapılır ve yalnızca yeni adlı özetler okunur. F1-19a güncellik kontrolü her yenilemede yapılmaz; program açılışında bir kez arkada ve sırayla, bir de kullanıcının açtığı proje için hemen yapılır. Proje başına liste süresi doğrulanmadı; Faz 2 sürümünde gözlenecek.
- İlk şirket denemesine kısa kontrol (BT-015): WebDAV'da var olan bir klasörü yeniden oluşturmaya çalışmak hata veriyor mu? F1-18/F1-18a'daki eşzamanlı proje oluşturma bu hataya dayanıyor; doğrulanmadı. Barbaros'tan ayrı test istenmez, sürüm denemesinin içinde yapılır.

### Faz 2 adımları

Mimar 21.12.2026'da yazdı (TASARIM.md "Kullanıcı programı", "Proje kartı sekmeleri", "Kişi listesi", "Hesaplar", "Görevler, gruplar ve Milestone eşleşmesi", "Genel bakış ekranının okuma yöntemi"; BT-019, BT-020). KODLA onayı 21.12.2026 16:32'de verildi.

Giriş notu:

- Klasörler: Program `kullanici_programi/` (KP), ortak görsel bileşenler `ortak/arayuz/` (ARY), veri katmanı ve bütün hesaplar `ortak/veri/` (KP). Testler `testler/kullanici_programi/`, `testler/arayuz/`, `testler/veri/` klasörlerindedir.
- Görünüm: Tasarım sayfasındaki A4 ekranları esas alınır (https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB): Seçenek A4 (Projeler ekranı), Proje kartı · Bilgiler, Etkin Madde, Görevler, Milestone ve Tedarik. Ekranlardaki proje, kişi, üretici ve tarih bilgileri temsilîdir; programa gömülmez.
- Bu fazda yalnızca bu fazın ekranları görünür. Rapor düğmeleri (Faz 4), Kanban/Gantt/Takvim sekmeleri, "Gantt'ta göster" ve genel Tedarik ekranı (Faz 6), Bildirimler ve Kişisel Ayarlar (Faz 7) ve menüde bunlara ait girişler bu fazda gösterilmez.
- Ekranlar ağdaki dosyalara doğrudan yazmaz ve hesap yapmaz. Her değişiklik `ortak/veri/` işlevleriyle kaydedilir; ilerleme ve Milestone hesapları yalnızca `ortak/veri/` katmanındadır (E6).
- Henüz gerçek veri yazılmadığı için varsayılan şablon v1 yerinde değişir; şema sürümü artmaz ve dönüşüm adımı gerekmez (KARARLAR.md, 21.12.2026).
- Plan içi kapı (BT-021): Tamamlandı (BT-037, 23.12.2026). Dokümanlar ve Geçmiş sekmeleri TASARIM.md'de.
- Proje durumları, öncelik ve kenar menü (BT-022): TASARIM.md "Proje durumları, öncelik ve menü" bölümü esas alınır. Durumlar: Başlamadı, Devam ediyor, Beklemede, Yarım kaldı, Tamamlandı, İptal edildi. Öncelik: 1–5 ya da "Belirlenmedi". F2-12, F2-20, F2-26 ve F2-27 bu listeleri kullanır. Arşiv Faz 6'da geldiği için Faz 2'de arşivlenmiş proje yoktur.
- Sıra (DEN-97): F2-P11a ve F2-P11b, F2-P12'den önce birleşir (açıklama kutuları F2-36, tutulan öğenin yeri F2-35, görev numarası F2-40, özetteki PM yüzdesi F2-26 bunlara dayanır).
- İhmal sınırı (KARARLAR.md 23.12.2026 09:37; DENETIM.md D14): İki ya da daha fazla nadir durumun birlikte olmasını gerektiren sorunlar için adım açılmaz, paket durmaz. Yalnızca veri kaybı ihtimali olanlar `docs/DEVIR.md` "Zamanlama bulguları" listesine yazılır ve F2-46a'da bakılır.
- Ağ yolu (BT-021): Şirketin ağ yolu repoya ve sürüm zip'ine konmaz. Kontrol Paneli gelene kadar program, bağlantı ayarı dosyası yoksa yolu bir kez sorar (F2-04).
- Barbaros'tan iki bilgisayar testi ya da ayrı test istenmez. WebDAV davranışları (yeni dosyanın listede görünme süresi, proje başına klasör listesinin süresi, var olan klasörü oluşturmanın hata vermesi) doğrulanmadı; F2-46 denemesinde normal kullanımda gözlenir.

**Paket F2-P1** · ARY · Basit · Ret 0 · Arayüz iskeleti: F2-01

- [x] **F2-01** · ARY · PR #66 · `ortak/arayuz/` için React + TypeScript paket iskeleti ve `testler/arayuz/` test iskeleti (vitest), örnek bir bileşen testi. — *Bitti:* Yerelde `npm test` geçiyor; paket `kullanici_programi/` tarafından kullanılabilir biçimde dışa aktarım yapıyor.

**Paket F2-P2** · KP · Basit · Ret 0 · Program iskeleti: F2-02, F2-03, F2-04

- [x] **F2-02** · KP · PR #67 · `kullanici_programi/` Electron + React + TypeScript iskeleti (ana süreç, preload, arayüz). `ortak/veri/` ve `ortak/arayuz/` paketlerini kullanır. Pencere başlığı "ARGE Proje Takip Programı". `testler/kullanici_programi/` test iskeleti. — *Bitti:* Yerelde `npm test` ve derleme geçiyor; boş pencere açılıyor.
- [x] **F2-03** · KP · PR #67 · `test.yml`'e `testler/kullanici_programi/` ve `testler/arayuz/` için Windows işleri. `build.yml`'e kullanıcı programının klasör (zip) derlemesi; PR'da yalnızca `kullanici_programi/`, `ortak/` ya da `build.yml` değişince çalışır, çıktı yüklemez (F1-13a kuralı). — *Bitti:* Bu PR'da yeni test işleri ve derleme işi yeşil.
- [x] **F2-04** · KP · PR #67 · Bağlantı ayarı (TASARIM.md "Ek kararlar" → Ağ yolunun dağıtılması; BT-021): Ağ yolu, program klasöründeki bağlantı ayarı dosyasından okunur. Dosya yoksa program ortak klasörün yolunu bir kez sorar ve dosyayı kendi klasörüne yazar; sonraki açılışlarda sormaz. Ağ taraması yapılmaz. Yol ulaşılamıyorsa "ağ klasörüne ulaşılamıyor" durumu döner ve uyarılır. Yerel klasör `C:\ARGE_Takip\` altındadır. — *Bitti:* Testte dosya yokken yol bir kez soruluyor ve dosya yazılıyor; ikinci açılışta sorulmuyor; ulaşılamayan yolda uyarı durumu dönüyor.

**Paket F2-P3** · ARY · Basit · Ret 0 · Tema ve temel bileşenler: F2-05, F2-06, F2-07

- [x] **F2-05** · ARY · PR #68 · Tema: A4 renkleri (grafit #1F2933, camgöbeği #22B8CF ve tasarım sayfasındaki diğer renkler), IBM Plex Sans programın içine gömülü (lisans dosyasıyla), temel yazı boyutları. — *Bitti:* Testte tema değerleri A4 ile aynı; yazı tipi dosyaları paketin içinde, internetten yükleme yok (F5).
- [x] **F2-06** · ARY · PR #68 · Kenar menü (açılıp kapanır), logo (`ortak/arayuz/logo/`) ve imza alanı. Menü girişleri programdan verilir. — *Bitti:* Bileşen testinde menü açılıp kapanıyor; imza metni tek satırda ve birebir "Design by Barbaros ÇELİK".
- [x] **F2-07** · ARY · PR #68 · Durum etiketi, öncelik işareti ve ilerleme çubuğu bileşenleri (A4 görünümü). — *Bitti:* Testte her durum–öncelik birleşiminde sarı ve kırmızı yan yana gelmiyor (G2); sarı kullanılan yerde lacivert eşlik ediyor (G3).

**Paket F2-P4** · ARY · Basit · Ret 0 · Ekran bileşenleri: F2-08, F2-09, F2-10, F2-11

- [x] **F2-08** · ARY · PR #69 · Üst alan (arama kutusu, filtre düğmesi, ağ durumu satırı: "Ağ klasörü bağlı · N sn önce yenilendi" ya da bağlantı yok) ve durum özet kartı. — *Bitti:* Bileşen testinde arama metni ve filtre olayı dışarı veriliyor; ağ durumu iki hali doğru gösteriyor.
- [x] **F2-09** · ARY · PR #69 · Tablo bileşeni: hücre içi düzenleme, klavyeyle gezinme, çoklu hücre seçimi, satır seçimi, sütun başlığıyla sıralama. İsteğe bağlı olarak açılan iki davranış (BT-021): satır çoğaltma ve sürükleyerek satır sırası değiştirme. Veri ve kayıt programdan verilir. — *Bitti:* Bileşen testinde düzenleme, gezinme, seçim, sıralama, çoğaltma ve sürükleme olayları doğru veriliyor; iki davranış kapalıyken görünmüyor.
- [x] **F2-10** · ARY · PR #69 · Sekme bileşeni ve yerinde düzenlenen alan bileşenleri: kısa/uzun metin, sayı, sayı+birim, tarih, açılır liste (serbest yazılabilen dahil), çoklu seçim, onay kutusu; "Bu projeye özel" etiketi; zorunlu alan işareti. — *Bitti:* Bileşen testinde her alan türü değer gösteriyor ve değişikliği dışarı veriyor.
- [x] **F2-11** · ARY · PR #69 · Uyarı şeridi, onay penceresi ve çakışma sorusu penceresinin görünümü ("Sizin değeriniz / Diğer değer"). — *Bitti:* Bileşen testinde üç bileşen verilen metinleri gösteriyor ve seçimi dışarı veriyor.

**Paket F2-P4a** · ARY · Basit · Ret 0 · Menü, durum etiketi ve öncelik düzeltmesi (BT-022): F2-11a, F2-11b

Not (Mimar, 21.12.2026 22:12): F2-P4'ün PR'ı açılmadan önce Arayüz ajanına bildirildiği için F2-11a ve F2-11b, F2-P4'ün dalına ayrı commit'ler olarak eklenir ve F2-P4 PR'ında birlikte denetlenir. Bu durumda F2-P4a ayrı PR açılmaz; Denetleme ajanı F2-P4'ü birleştirince F2-11a ve F2-11b'yi de `[x]` yapar. Arayüz ajanı F2-P4 PR'ını bu bildirimden önce açtıysa F2-P4a ayrı paket olarak kalır.

- [x] **F2-11a** · ARY · PR #69 · Kenar menü (TASARIM.md "Proje durumları, öncelik ve menü"): Kapalı (dar ikon şeridi) hali ve dikey imza kaldırılır. Dar pencerede menü, A4'teki gibi içeriğin üstüne geçer. Menü her yerde grafit (#1F2933). — *Bitti:* Bileşen testinde dar ikon şeridi hali yok; dar pencerede menü içeriğin üstünde açılıyor; imza tek satırda ve birebir.
- [x] **F2-11b** · ARY · PR #69 · Durum etiketi ve öncelik rozeti TASARIM.md'deki tabloya göre: altı durum ve görünümleri (durum etiketlerinde kırmızı yok; İptal edildi'de proje adı gri gösterilebilsin diye bilgi dışarı verilir); öncelik 1–5 ve "Belirlenmedi" için renk taşımayan numaralı grafit çerçeveli rozet, öncelik 1 dolu grafit zemin ve beyaz yazı, iptal edilmiş projede gri rozet. — *Bitti:* Testte altı durumun görünümü tabloyla aynı ve hiçbirinde kırmızı yok; öncelik rozetleri tanımdaki gibi; sarı ile kırmızı yan yana gelmiyor (G2).

**Paket F2-P4b** · ARY · Basit · Ret 0 · Satır altı ayrıntı ve bölüm başlığı (ARY-3, BT-023): F2-11c, F2-11d

- [x] **F2-11c** · ARY · PR #70 · Tablo bileşenine isteğe bağlı satır altı ayrıntı alanı: bir satıra tıklanınca satırın hemen altında açılır, yeniden tıklanınca ya da Esc ile kapanır; içeriği programdan verilir (Görevler sekmesi, F2-39). Yalnızca Görevler tablosunda kullanılır; Tedarik ve Etkin Madde satırlarında kullanılmaz (BT-023). Görünüm A4 tablo görünümüne uyar. — *Bitti:* Bileşen testinde ayrıntı açılıp kapanıyor, verilen içeriği gösteriyor; davranış kapalıyken görünmüyor.
- [x] **F2-11d** · ARY · PR #70 · Bölüm kartı başlığı: "+" düğmesi (alan ya da satır ekle) ve "⋯" menüsü: Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil (BT-024; "Sırala" yok). Aynı menü alanlar ve tablo satırları için de kullanılabilir. Görünüm tasarım sayfasındaki "Proje kartı · Bilgiler" çiziminden ve ARY-5 önerilerinden (BT-024). Seçimler programa olay olarak verilir; silme onayı F2-11 onay penceresiyle. — *Bitti:* Bileşen testinde "+" ve "⋯" menüsünün dört seçeneği doğru olayları veriyor; menü klavyeyle kullanılabiliyor.

**Paket F2-P4c** · ARY · Basit · Ret 0 · Hücre içi düğmeler klavyeyle (DEN-91): F2-11e

- [x] **F2-11e** · ARY · PR #71 · Tablo bileşeninde hücre içindeki düğme ve bağlantılar Enter ve Boşluk ile çalışır. Odak böyle bir düğmedeyken tuş tabloya ya da satır altı ayrıntısına gitmez (F2-09 ve F2-11c'deki kusurun düzeltmesi; DEN-91). F2-P5 ile paralel yürür (KARARLAR.md 21.12.2026 23:44). — *Bitti:* Testte hücre içi düğme Enter ve Boşluk ile çalışıyor ve satır altı ayrıntısı açılmıyor; düğme olmayan hücrelerde Enter eskisi gibi çalışıyor.

**Paket F2-P4d** · ARY · Basit · Ret 0 · Çakışma penceresinin etiketleri (KP-89, BT-029): F2-11f

- [x] **F2-11f** · ARY · PR #78 · Çakışma penceresi (F2-11) etiketleri programdan verilir: iki değerin başlığı (ör. "Sizin değeriniz / Diğer değer" ya da "Değer 1 / Değer 2") ve her değerin altında isteğe bağlı "kaydedildi GG.AA.YYYY SS:DD" satırı (TASARIM.md "Çakışma sorusunun etiketleri"). Etiket verilmezse bugünkü etiketler kalır. Alan alan sırayla sorulduğunda pencerede "Alan 2 / 3" gibi sıra bilgisi gösterilebilir. F2-P9 ile paralel yürür; F2-25'ten önce birleşmelidir. — *Bitti:* Bileşen testinde verilen etiketler ve kayıt tarihi satırları görünüyor; etiket verilmeyince eski etiketler görünüyor; sıra bilgisi verildiğinde görünüyor.

**Paket F2-P4e** · ARY · Basit · Ret 0 · Projeler ekranı için bileşen ekleri (KP-99): F2-11g

- [x] **F2-11g** · ARY · PR #80 · Ortak bileşenlere isteğe bağlı üç ek; verilmezse bileşenler bugünkü gibi kalır. (1) Kenar menü: ağ durumu satırının hemen üstünde, aynı biçimde tek satırlık kayıt satırı; yazıyı program verir, sığmayan metin "…" ile kısalır ve tamamı ipucunda görünür. (2) Düğme: kapalı hali (basılamaz, soluk). (3) Onay penceresi: onay düğmesi kapalı olabilir; içerikte odak için işaretlenmiş bir giriş varsa pencere açılınca odak "Vazgeç" yerine ona gider. F2-12a ve F2-20a ile paralel yürür; F2-26, F2-27 ve F2-28'den önce birleşmelidir. — *Bitti:* Bileşen testinde üç ek çalışıyor (kapalı düğme fareyle ve klavyeyle tetiklenmiyor); ekler verilmeyince eski görünüm ve davranış değişmiyor.

**Paket F2-P4f** · ARY · Basit · Ret 0 · Satır ve alan menüleri, görev etiketleri (BT-035, BT-036): F2-11h, F2-11i, F2-11j

- [x] **F2-11h** · ARY · PR #85 · Tablo satırının sağında "⋯" menüsü: Çoğalt, Yukarı taşı, Aşağı taşı, Sil (TASARIM.md "Proje kartında ekleme, silme ve menüler" 9). Ayrı çoğaltma düğmesi kalkar. İsteğe bağlıdır; hangi seçeneklerin görüneceğini program verir. Yeni satır eklenince ilk hücreyi düzenlemeye açma isteği programdan verilebilir. — *Bitti:* Bileşen testinde dört seçenek fareyle ve klavyeyle doğru olayı veriyor; menü verilmeyen tablo (Projeler) değişmiyor; çoğaltma düğmesi yok.
- [x] **F2-11i** · ARY · PR #85 · Alan adının sağında "⋯" menüsü: Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil (TASARIM.md "Proje kartında ekleme, silme ve menüler" 3, 4). Yalnızca fare alanın üstündeyken ya da alan klavyeyle seçiliyken görünür. Menü seçenekleri soluk (basılamaz) olabilir; bu, bölüm başlığındaki menü (F2-11d) için de geçerlidir. — *Bitti:* Bileşen testinde menü fareyle ve klavye odağıyla görünüyor; soluk seçenek olay vermiyor; menü verilmeyen alan değişmiyor.
- [x] **F2-11j** · ARY · PR #85 · Görev durumu etiketi (TASARIM.md "Proje kartında ekleme, silme ve menüler" 13): Başlamadı, Devam ediyor, Beklemede, Tamamlandı (proje durumlarındaki görünümle), Uygulanamaz (açık gri zemin, gri yazı, çerçevesiz). — *Bitti:* Testte beş etiketin görünümü tasarımla aynı; Uygulanamaz yazısının kontrastı okunur (en az 4,5:1); sarı ile kırmızı yan yana gelmiyor (G2).

F2-P4f, F2-P12 ile paralel yürür; F2-P12a'dan önce birleşmelidir.

**Paket F2-P4g** · ARY · Basit · Ret 0 · Açılır listede duran fare (ARY-11): F2-11k

- [x] **F2-11k** · ARY · PR #87 · Açılır liste (F2-10) bir seçeneği yalnızca fare hareket edince vurgular; klavyeyle açılan listenin üstünde duran fare vurguyu ve değeri değiştirmez (PR #85'teki "⋯" menüleriyle aynı kural). Kullanıcı programı ajanının paketleriyle paralel yürür. — *Bitti:* Testte klavyeyle açılan listenin üstünde duran fareyle Enter'a basınca değer değişmiyor; fare hareket edince ve tıklayınca seçim eskisi gibi çalışıyor.

**Paket F2-P4h** · ARY · Basit · Ret 1 · Kalan proje kartı ekranlarının görsel parçaları: F2-11l, F2-11m

- [x] **F2-11l** · ARY · PR #90 · Etkin Madde, Tedarik, Görevler, Milestone, Dokümanlar ve Geçmiş A4 çizimleri bugünkü ortak bileşenlerle karşılaştırılır. Çizimde olup bileşenlerde olmayan ve programın ekranı kurmak için ihtiyaç duyacağı görsel parçalar eklenir (ör. dosya seçme alanı, dosya türü rozeti, "Dosya bulunamadı" ve geçmiş türü etiketleri, gün ya da grup başlıklı tablo, faz şeridi). Var olan parça yeniden yazılmaz; çizimde olmayan özellik eklenmez; veri ve hesap içermez. Kullanıcı programı ajanının paketleriyle paralel yürür. — *Bitti:* PR'da ekran–parça tablosu var (var / eklendi); eklenen her parçanın testi geçiyor; görünümler A4 çizimine uyuyor.
- [x] **F2-11m** · ARY · PR #90 · F2-P13 ekranlarının giriş parçaları (KP-112, KP-113; TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları"): sayı + birim girişinde isteğe bağlı serbest birim (yalnızca büyük/küçük harf farkı varsa listedeki yazılış verilir); Var/Yok ve belge girişi ("Yok" seçilince belge no ve versiyon gizlenir, değerleri korunur); basılabilir DMF / CEP etiketi (renk ve metni program verir; bağ yokken beyaz zemin, kesik gri çerçeve); ay girişi, üçlü metin girişi, kesik çizgili "+ Satır ekle" düğmesi, daralt/genişlet düğmesi. İsteğe bağlı özellikler verilmezse bileşenler bugünkü gibi kalır. F2-P4h'nin PR'ı açılmadıysa aynı dalda, açıldıysa ayrı PR ile yapılır. F2-36, F2-37 ve F2-38'in ekranları buna bağlıdır. — *Bitti:* Bileşen testinde her parça doğru değeri veriyor; "KG" yazılınca "kg" geliyor; "Yok" sonrası "Var" seçilince belge bilgisi geri geliyor.

**Paket F2-P4i** · ARY · Basit · Ret 0 · Alan menüsünde ek seçenek ve kalan parçalar (BT-040): F2-11n

- [x] **F2-11n** · ARY · PR #92 · Alan menüsüne (F2-11i) isteğe bağlı "Seçenekleri düzenle" / "Birimleri düzenle" seçeneği; yazısını ve görünüp görünmeyeceğini program verir. Kullanıcı programı ajanının F2-P14, F2-P15 ve F2-P15a için doğrudan bildirdiği eksik parçalar da bu pakete ayrı adımlar olarak eklenir. — *Bitti:* Bileşen testinde seçenek verilince görünüyor ve doğru olayı veriyor; verilmeyince menü bugünkü gibi.

**Paket F2-P4j** · ARY · Basit · Ret 0 · Sürükleme ve F2-P14 ekranlarının parçaları (KP-117, KP-118, BT-041): F2-11o, F2-11p, F2-11q, F2-11r

- [x] **F2-11o** · ARY · PR #93 · Tablo dışındaki öğelerin sırasını sürükleyerek değiştiren parça (KP-117; BT-021; TASARIM.md "Görevler, sürükleme, doküman ekleme ve geri alma ayrıntıları" 11): alt alta listede ve alt satıra geçen ızgarada çalışır; tutamaç ve bırakma çizgisi Tablo'dakiyle aynıdır; bırakınca yalnızca öğenin kimliği ve yeni sırası bildirilir; özellik verilmezse tutamaç görünmez. Alan bileşeninde tutamaç adın solunda, yalnızca fare alanın üstündeyken ya da alan klavyeyle seçiliyken görünür. F2-41b buna bağlıdır. — *Bitti:* Bileşen testinde listede ve ızgarada sürükleme doğru kimlik ve sırayı veriyor; yeri değişmeyen öğe olay vermiyor; başka listeden gelen öğe kabul edilmiyor; özellik verilmeyince tutamaç yok.
- [x] **F2-11p** · ARY · PR #93 · Milestone adım kartında tamamlanan adımın tarihi yoksa "—" yerine gri "Tarih girilmedi" yazar (BT-041, aynı bölüm 4). — *Bitti:* Bileşen testinde ✔ ile birlikte "Tarih girilmedi" görünüyor.
- [x] **F2-11q** · ARY · PR #93 · Satır altı ayrıntısı olan tabloda düzenlenebilen hücreye tek tıklamak yalnızca hücreyi seçer; ayrıntı satırın öteki hücrelerine tıklanınca açılır (BT-041, aynı bölüm 1). — *Bitti:* Bileşen testinde düzenlenebilen hücreye tıklama ayrıntıyı açmıyor ve kapatmıyor, çift tıklama düzenliyor; öteki hücreye tıklama açıyor.
- [x] **F2-11r** · ARY · PR #93 · Tabloda satırı görünür hale getirme (KP-118; BT-041, aynı bölüm 14): isteğe bağlı özellikle verilen satır bir kez ekrana kaydırılır ve seçilir, düzenleme açılmaz; verilmezse tablo bugünkü gibi kalır. F2-41c buna bağlıdır. — *Bitti:* Bileşen testinde verilen satır bir kez kaydırılıp seçiliyor, düzenleme ve ayrıntı açılmıyor; ekranda görünen satır için kaydırma olmuyor.

**Paket F2-P5** · KP · Basit · Ret 0 · Şablon ve kişi listesi: F2-12, F2-13, F2-14

- [x] **F2-12** · KP · PR #72 · Varsayılan şablon v1'e Bilgiler sekmesinin 8 bölümü ve alanları (TASARIM.md "Proje kartı sekmeleri"; alanlar tasarım sayfasındaki "Proje kartı · Bilgiler" ekranından). Bölüm–dosya eşleşmesi: Genel Proje Bilgileri, Proje Sorumluları ve Proje Durumu → `genel`; Referans → `referans`; Patent → `patent`; DMF/CEP → `dmf_cep`; GRLS → `grls`; Formülasyon ve Üretim → `formulasyon`. Yalnızca ürün adı zorunludur. Şablon v1 yerinde değişir. — *Bitti:* Testte yeni projede 8 bölüm ve alanlar tasarımdakiyle aynı; "Proje sorumlusu" alanı yok; Formülasyon sorumlusu, Analitik sorumlusu ve Analist alanları var.
- [x] **F2-13** · KP · PR #72 · Durum açıklaması iki kutu (BT-020): `genel` bölümünde Formülasyon ve Analitik açıklamaları ayrı tutulur; her birinin güncel metni, son güncelleme tarihi ve kendi önceki halleri vardır (F1-23 kuralı ikisine ayrı uygulanır). — *Bitti:* Testte iki kutudan birinin değişmesi yalnızca onun geçmişine yazılıyor.
- [x] **F2-14** · KP · PR #72 · Kişi listesi (TASARIM.md "Kişi listesi"; KARARLAR.md 21.12.2026): `sistem\` altında `kisi_listesi` bölümü okunur; kullanıcı programı bu bölümü yazmaz. Bölüm yoksa programa gömülü varsayılan liste (TASARIM.md'deki başlangıç listesi) kullanılır. İsimden rol bulan işlev: farklı yazılışlar dahil; listede olmayan isim Analist. — *Bitti:* Testte bölüm yokken varsayılan liste geliyor; listedeki bir adın farklı yazılışı doğru rolü alıyor, listede olmayan bir isim Analist çıkıyor; bölüm varken onun içeriği kullanılıyor.

**Paket F2-P6** · KP · Basit · Ret 0 · Etkin madde ve sipariş: F2-15, F2-16

- [x] **F2-15** · KP · PR #73 · Veri yapıları: `etkin_madde` bölümünde etkin madde → menşei (üretici, ülke) → sipariş/lot satırı; `tedarik` bölümünde etkin madde dışı sipariş satırları ve kategoriler (yeni kategori eklenebilir). Sütunlar TASARIM.md "Proje kartı sekmeleri" bölümündeki gibidir. Menşei kartının toplam gelen miktarı satırlardan hesaplanır. — *Bitti:* Testte iki etkin madde, iki menşei ve lot satırları yazılıp okunuyor; tedarik satırı yeni kategoriyle yazılıp okunuyor; toplam miktar doğru.
- [x] **F2-16** · KP · PR #73 · Sipariş durumu kuralı (Etkin Madde ve Tedarik için tek işlev): Durumlar Sipariş edilecek, Sipariş edildi, Temin edildi, İptal ya da serbest metin. Sipariş tarihi girilince "Sipariş edildi", geliş tarihi girilince "Temin edildi" olur. Elle seçilen ya da yazılan durum kendiliğinden ezilmez. — *Bitti:* Testte tarihler girilince durum değişiyor; elle "İptal" ya da serbest yazılmış bir durum tarih girilince değişmiyor.

**Paket F2-P6a** · KP · Kritik · Ret 0 · Liste birleştirmesi ve bileşik değerler (DEN-93, BT-025, DEN-94): F2-16a, F2-16b

- [x] **F2-16a** · KP · PR #74 · Liste birleştirmesi (TASARIM.md "Kayıt kuralları" 6. madde; BT-025): Tablo satırları, Bilgiler bölümleri ve alanları kalıcı kimlikle birleştirilir; liste sırası tek alan sayılmaz. Altı durum: (1) iki tarafın eklemeleri kendiliğinden birleşir ve eklendikleri yerde kalır; aynı yere eklenenler ekleme zamanına göre sıralanır; satır çoğaltma da ekleme sayılır; (2) bir taraf taşıdı, diğeri ekledi ya da içeriği değiştirdi → birleşir, soru yok; (3) bir taraf sildi, diğeri yalnızca taşıdı → silme geçerli, soru yok, silinen satır geçmişte; (4) bir taraf sildi, diğeri içeriği değiştirdi → "soru gerekiyor"; (5) aynı satırlar iki farklı sıraya dizildi → "Satır sırası iki yerde değiştirildi" sorusu, iki sıra birlikte döner; (6) hiçbir durumda satır kaybolmaz. Bilgiler tabloları, bölüm/alan listeleri, Etkin Madde lotları, Tedarik ve görevler için geçerlidir. — *Bitti:* Testte altı durumun her biri ayrı senaryoyla deneniyor ve beklenen sonucu veriyor; DEN-93'teki patent tablosu senaryosu soru sormadan birleşiyor.
- [x] **F2-16b** · KP · PR #74 · Bileşik değerler birleştirmede tek alandır (KARARLAR.md 22.12.2026 07:04): "sayı+birim" alanının sayısı ve birimi; sipariş durumunun metni ve "elle girildi" işareti. İki taraf aynı bileşik değeri farklı değiştirirse "soru gerekiyor" döner; yalnızca bir taraf değiştirdiyse o değer alınır. — *Bitti:* Testte DEN-94'teki iki örnek ("5 g" ile "6 kg"; elle "Sipariş edildi" ile geliş tarihi) karışık bir sonuç üretmiyor, soru dönüyor; tek taraflı değişiklik sorusuz alınıyor.

**Paket F2-P7** · KP · Basit · Ret 0 · Hesaplar ve özet: F2-17, F2-18, F2-19, F2-20

- [x] **F2-17** · KP · PR #75 · Görev tarih hesapları (TASARIM.md "Hesaplar"): planlanan bitiş = başlangıç + süre − 1 gün; gerçekleşen süre; sapma (gün). İsteğe bağlı öncül görev: planlanan başlangıç öncülün planlanan bitişinden bir gün sonradır; elle girilen tarih bu hesabın önüne geçer. — *Bitti:* Testte örnek tarihlerle üç hesap doğru; öncül zinciri ve elle girilen tarih doğru çalışıyor.
- [x] **F2-18** · KP · PR #75 · Proje ilerlemesi: tamamlanan görev / uygulanabilir görev; "Uygulanamaz" görevler sayılmaz; uygulanabilir görev yoksa "—"; grup başlıkları görev sayılmaz. Grup başına tamamlanan / uygulanabilir ve uygulanamaz sayısı. — *Bitti:* Testte E2 ve E7 durumları doğru.
- [x] **F2-19** · KP · PR #75 · Milestone hesabı (TASARIM.md "Görevler, gruplar ve Milestone eşleşmesi"): bağlantılar `sistem\` altındaki Milestone tanımından okunur. Ara durumlar: Başlamadı, Devam ediyor, Tamamlandı, Uygulanamaz, Eşleştirilmemiş. Bağlı uygulanabilir görevlerin hepsi tamamlanınca ✔ ve en geç gerçekleşen bitiş; en az biri tamamlanmamışsa planlanan bitiş "gecikmeli" işaretli olabilir (bugünden önceyse); hepsi uygulanamazsa U.Y. PM ilerlemesi ve sıradaki adım. — *Bitti:* Testte Milestone 9 (görev 8, 9), 11 (16, 20) ve 14 (15 uygulanamaz, 17) örnekleri ve PM yüzdesi doğru.
- [x] **F2-20** · KP · PR #75 · Özetin içeriği: Projeler tablosunun sütunları (ürün adı, farmasötik form, durum, öncelik, genel ilerleme, PM ilerlemesi, Formülasyon ve Analitik sorumlusu, hedef bitiş) ve ilerlemeler F2-18/F2-19 işlevleriyle. Özet, üretildiği şema sürümünü taşır; eski şemalı özet yeniden üretilir, daha yeni şemalı özete dokunulmaz (KARARLAR.md 21.12.2026 10:05). — *Bitti:* Testte özet alanları proje verisiyle aynı; eski ve yeni şemalı özet kuralı doğru.

**Paket F2-P8** · KP · Basit · Ret 4 · Program çekirdeği: F2-21, F2-22, F2-23

- [x] **F2-21** · KP · PR #76 · Ana süreç ile arayüz arasındaki köprü (preload): veri katmanının okuma, kayıt, yeni proje ve özet işlevleri ana süreçte çalışır; arayüz Node.js'e doğrudan erişmez. — *Bitti:* Testte arayüz tarafından çağrılan işlevler ana süreçte çalışıyor; arayüzde Node.js erişimi kapalı.
- [x] **F2-22** · KP · PR #76 · Özetlerin okunması (TASARIM.md "Genel bakış ekranının okuma yöntemi"): yerel kopya hemen; `ozetler\` tek listesiyle düzenli yenileme (varsayılan 15 sn), yalnızca yeni adlı özetler okunur. F1-19a güncellik kontrolü açılışta bir kez arkada ve projeler sırayla; açılan proje için hemen. Ekran bu kontrolü beklemez. — *Bitti:* Testte açılışta liste ağ beklenmeden geliyor; yenilemede proje başına klasör listesi alınmıyor; açılış kontrolü projeleri sırayla yapıyor.
- [x] **F2-23** · KP · PR #76 · Uyarılar (Faz 2 dikkat notları): ağ klasörüne ulaşılamıyor; `sistem\` klasörüne yazılamıyor (hiçbir şey yazılmaz, kayıtlar bekler); yerel disk dolu (bekleyen kayıtlar duruyor; uyarı açıkken her düzenli denetimde yerel klasöre en az 64 KB'lık bir deneme dosyası yazılır ve yazma başarılı da olsa başarısız da olsa hemen silinir; yazma tam olarak başarılıysa uyarı kalkar; denetim sürerken çıkan uyarı denetimin sonunda silinmez; ağa hiçbir şey yazılmaz; KARARLAR.md 22.12.2026 09:18 ve 09:31); bakım modu (salt okunur); güncelleme gerekiyor (yeni şemalı veri); bozuk dosya var (proje açılır, uyarı gösterilir). — *Bitti:* Testte her durum kendi uyarısını veriyor; bakım modunda düzenleme kapalı. Yerel klasör okunabiliyor ama yazılamıyorken iki durumda (ağ geri gelip gönderilecek kayıt yokken; kayıt beklerken bakım açılınca) yerel disk uyarısı kalıyor; yazılabilir olunca bir sonraki denetimde kalkıyor. Disk doluyken deneme dosyası birikmiyor (oluşup içi yazılamayan dosya da siliniyor); denetim sürerken çıkan uyarı denetimin sonunda kaybolmuyor. (22.12.2026: Bitti koşulu DEN-101 ve DEN-102 sapmaları üzerine genişletildi; Barbaros onayı.)

**Paket F2-P8a** · KP · Kritik · Ret 2 · Bekleyen klasöründe boş dosya (DEN-103): F2-23a

- [x] **F2-23a** · KP · PR #77 · Bekleyen kayıtlarda yarım dosya (Faz 1 bekleyen kayıt işlevinin düzeltmesi; KARARLAR.md 22.12.2026 09:51): Bir kaydın `bekleyen\` klasörüne yazılması başarısız olursa oluşan yarım ya da boş dosya hemen silinir; kayıt bellekte bekler ve yeniden denenir. Program açılışta ve gönderimden önce `bekleyen\` klasöründeki 0 baytlık dosyaları siler (veri içermezler). İçeriği bozuk olan dosyalar silinmez; atlanır ve hata yalıtımı kuralı (F1-16) uygulanır. Yerel disk uyarısının kuralı değişir (DEN-107; KARARLAR.md 22.12.2026 10:36; F2-23'teki deneme dosyası kuralının yerine geçer): Uyarı, bellekte ne `bekleyen\` klasörüne ne ağa yazılabilmiş bir kayıt bulunduğu sürece açık kalır ve ancak bu kayıtların hepsi gerçekten bir yere yazılınca kalkar. Bellekte kayıt varken her düzenli denetimde, ağ olmasa da, kayıtlar `bekleyen\` klasörüne yazılmaya çalışılır. Deneme dosyası artık uyarıyı kaldırmak için kullanılmaz; gereksiz kalırsa kaldırılır. — *Bitti:* Testte dolu diskte üç başarısız kayıttan sonra `bekleyen\` klasöründe boş dosya kalmıyor; disk düzelince kayıtlar kayıpsız gönderiliyor; önceden kalmış 0 baytlık dosyalar açılışta siliniyor; bozuk içerikli dosya silinmiyor. Bellekte kayıt varken iki durumda (ağ yok ama disk düzelmiş; deneme dosyası sığıyor ama kayıt sığmıyor) uyarı kalkmıyor; birinci durumda bir sonraki denetimde kayıt `bekleyen\` klasörüne yazılıyor ve uyarı ancak o zaman kalkıyor. (22.12.2026: DEN-107 sapması üzerine genişletildi; Barbaros onayı.)

**Paket F2-P9** · KP · Kritik · Ret 7 · Kayıt ve çakışma ekranı: F2-24, F2-25

- [x] **F2-24** · KP · PR #79 · Otomatik kayıt (TASARIM.md "Kayıt kuralları" 1. madde): değişiklikten yaklaşık 2 sn sonra arkada kaydedilir; kaydet düğmesi yoktur; art arda değişiklikler tek kayıtta toplanır. Ağa yazılamazsa kayıt bekler (F1-21) ve ekranda "kaydedilmeyi bekliyor" görünür. Program kapanırken bekleyen değişiklik kaybolmaz; bakım modu açıkken de kapanışta değişiklik yalnızca yerel `bekleyen\` klasörüne yazılır, ağa bakım bitince gönderilir (bakım kuralı yalnızca ortak klasöre yazmayı kapsar; DEN-111, KARARLAR.md 22.12.2026 12:16). Her kayıtta değişen alanların önceki ve yeni değeri tarihiyle projenin `gecmis_<yıl>` bölümüne yazılır (TASARIM.md "Kayıt kuralları" 5. madde; F1-12 işlevleri); kişi ya da bilgisayar kimliği yazılmaz (S5). Kayıt beklerse geçmiş kaydı da birlikte bekler (DEN-105; KARARLAR.md 22.12.2026 10:05). Ekran her değişiklik isteğinde, değişiklikten önce gösterdiği değeri de gönderir; program değişikliği buna göre hesaplar (eski değere dönüş ile eski veri ayırt edilir; DEN-112). Kapanış başladıktan sonra süren eski bir kayıt, daha yeni değişikliğin üstüne eklenmez; sıra korunur. Kapanışta değişiklikler sırayla, her biri bir öncekinin üstüne ayrı kayıt olarak uygulanır; süren bir kayıt zaten yazılmışsa sonraki değişiklik onun üstüne uygulanır. Ara değişiklikler tek bir farkta birleştirilip "değişiklik yok" sayılmaz (DEN-113). Kapanışta ağa yazılmakta olan kayıt, yerel `bekleyen\` klasörüne yeni bir kayıt olarak değil, birebir aynısı (aynı dosya adı, içerik ve tarih) olarak yazılır; gönderim ağda birebir aynısını bulursa ikinci kez yazmaz, böylece ikinci dal oluşmaz (DEN-114). Bir değişikliğin veri kaydı ile geçmiş kaydı tek birimdir: kapanışta ikisi birlikte `bekleyen\` klasörüne yazılır ve birlikte gönderilir; geçmiş kaydı da birebir aynısı kuralıyla ikinci kez yazılmaz. Kapanış başlayınca ekran düzenlemeye kapanır ve "Kaydediliyor…" gösterilir; yeni değişiklik alınmaz (DEN-115). Ağa ya da `bekleyen\` klasörüne yazan bütün yollar (otomatik kayıt, doğrudan kaydetme, çakışma yanıtı, sorusuz birleştirme, yeni proje) tek bir merkezi yazma işlevinden geçer; veri+geçmiş tek birim, birebir aynısı ve kapanış kilidi kuralları yalnızca bu işlevde uygulanır ve bütün yazma isteklerini kapsar. Pencere çarpıyla kapatılınca kayıt bitene kadar açık kalır ve "Kaydediliyor…" gösterir (DEN-116). Kapanış üç adımda ve hep bu sırayla yürür (DEN-117): (1) dur — tek bir kapanış işareti konur, yeni yazma isteği alınmaz; (2) bekle — süren bütün işler (ağa yazma, geçmiş, özet, bakım denetimi) biter, en fazla 15 saniye; (3) bir kez yaz — kalan değişiklikler sırayla `bekleyen\` klasörüne yazılır; bekletilen kayıt yeniden sıraya alınmaz. Kullanılmayan "doğrudan kaydetme" yolu köprüden kaldırılır. — *Bitti:* Testte art arda üç değişiklik tek kayıt oluyor; ağ yazması başarısızken değişiklik bekliyor ve sonra kayıpsız yazılıyor; kapanışta bellekteki değişiklik bekleyen klasörüne yazılmış. Üç değişiklikten sonra geçmişte üç kayıt var, her biri önceki değer, yeni değer ve tarihi taşıyor; kayıtlar beklerken geçmiş kaydı kaybolmuyor. Değişiklik kaydedilmeden bakım açılıp program kapanınca değişiklik `bekleyen\` klasöründe; bakım kapanınca ağa gönderiliyor; bakım sürerken ağa hiçbir dosya yazılmıyor. Ekran yeniden okumadan A0 → A1 (kaydedildi) → A0 ve satır ekle (kaydedildi) → sil, ağ varken ve yokken, son değişikliği kaybetmeden kaydediliyor; ağda A1 kaydı sürerken A2 yazılıp program kapanınca A2 kalıyor. A1 ağa yazılmış, geçmiş ve özet işleri sürerken A0'a dönülüp program kapanınca A0 kalıyor; satır ekle → hemen sil için de satır geri gelmiyor. Ağa yazılan A1'in yanıtı gelmeden program kapanınca ve yanıt kapanıştaki yerel yazmalar sürerken gelince A0 kalıyor ve ikinci dal oluşmuyor; satır ekle → sil için de aynısı. Kapanış geçmiş yazmasının her aşamasına denk getirildiğinde her değişiklik geçmişte tam bir kez duruyor; kapanış başladıktan sonra ekranda değişiklik yapılamıyor. Bütün yazma yolları merkezi işlevden geçiyor; altı durum (D13) her yol için ayrı ayrı test ediliyor; çarpıyla kapatmada pencere kayıt bitene kadar "Kaydediliyor…" ile açık kalıyor; kapanış kilidi doğrudan kaydetme, yeni proje ve çakışma yanıtını da kapsıyor. Bakım açıkken A0 → A1 kaydı sürerken A0'a dönülüp program kapanınca ve "bakım" yanıtı kapanış sırasında gelince A0 kalıyor; satır ekle → sil için de aynısı; köprüde doğrudan kaydetme yolu yok. (22.12.2026: DEN-112 – DEN-117 sapmaları üzerine genişletildi; Barbaros onayı.)
- [x] **F2-25** · KP · PR #79 · Çakışma sorusu (TASARIM.md "Çakışma sorusunun etiketleri"; BT-029, KP-89): veri katmanı "soru gerekiyor" döndürünce soru proje açılınca sorulur. Birden fazla alan çakıştıysa pencere alan alan sırayla açılır; birleşik kayıt hepsi seçilince yazılır. Program bu bilgisayarda yazdığı kayıtların adlarını yalnızca yerelde, yerel özet kopyasıyla aynı yerde kalıcı tutar; ortak klasöre bir şey yazılmaz (S5). Sorulan alanın bir daldaki değerini bu bilgisayar yazdıysa etiketler "Sizin değeriniz / Diğer değer" (birleştirme kayıtlarının iki dayanağı da izlenir; bilinen sınır: iki bilgisayar aynı alana ayrı dallarda aynı değeri yazıp dallar sorusuz birleştiyse ikisinden yalnızca biri "Sizin değeriniz" görebilir, öteki tarafsız etiket görür, yanlış değere hiçbir zaman "Sizin" denmez (DEN-113); dalda bu bilgisayarın başka bir kaydı olması yetmez; DEN-111, KARARLAR.md 22.12.2026 12:16); değerlerden hiçbirini yazmadıysa ya da yerel bilgi silinmişse "Değer 1 · kaydedildi GG.AA.YYYY SS:DD / Değer 2 · kaydedildi GG.AA.YYYY SS:DD" ("önce/sonra" sözcükleri kullanılmaz). Kullanıcı "Sonra karar ver" derse (aradaki bir alanda da) hiçbir şey yazılmaz, iki kayıt da kalır ve soru bir sonraki açılışta baştan sorulur. Geçmiş bölümleri ve içeriği aynı iki dal soru sormadan birleşir. Pencere F2-11f'den sonraki haliyle kullanılır. — *Bitti:* Testte iki yazar aynı alanı değiştirince değeri yazan bilgisayarda "Sizin değeriniz" doğru değerde; karma dalda (bu bilgisayar başka alanı, başka bilgisayar sorulan alanı yazmış) tarafsız etiketler; üçüncü bilgisayarda tarafsız etiketler ve kayıt tarihleri; program yeniden açılınca dalı yazan bilgisayar kendi dalını hâlâ biliyor; seçimden sonra çakışma kalmıyor; seçim yapılmadan hiçbir değer kaybolmuyor. (22.12.2026: BT-029 üzerine genişletildi; Barbaros onayı.) Çakışma yanıtı ve sorusuz birleştirme de F2-24'ün merkezi yazma işlevinden geçer; yanıttan hemen sonra program kapanırsa seçilmeyen değerin geçmiş kaydı kaybolmuyor (DEN-116).

**Paket F2-P10** · KP · Basit · Ret 0 · Projeler ekranı: F2-12a, F2-20a, F2-26, F2-27, F2-28

- [x] **F2-12a** · KP · PR #81 · "Proje türü" alanı (BT-031; TASARIM.md Bilgiler sekmesi): Genel Proje Bilgileri bölümüne eklenir; serbest yazılabilen açılır liste: Pasif, Lansman, Jenerik, Yeni Ürün ya da kullanıcının yazdığı tür. Şablon v1 yerinde değişir; alanı olmayan mevcut projelerde alan boş başlar. — *Bitti:* Testte yeni projede alan var ve dört seçenek geliyor; serbest yazılan tür kaydediliyor; alanı olmayan eski proje açılınca alan boş görünüyor, hata vermiyor.
- [x] **F2-20a** · KP · PR #81 · Özetin genişlemesi (BT-030, BT-031): Proje özetine etkin madde adları (Etkin Madde sekmesindeki API adları), Analist ve Proje türü eklenir. Özetin şema sürümü artar; eski şemalı özet yeniden üretilir (KARARLAR.md 21.12.2026 10:05). — *Bitti:* Testte yeni alanlar proje verisiyle aynı; eski şemalı özet okununca yeniden üretiliyor.
- [x] **F2-26** · KP · PR #81 · Projeler ekranı (A4; BT-030): ekran başlığı ve menü girişi "Projeler", alt yazı "Ar-Ge projelerinin güncel durumu"; altı durum özet kartı (TASARIM.md); proje tablosu (sütunlar F2-20; Öncelik'ten hemen sonra renksiz düz yazıyla "Tür"); arama ürün adı, etkin madde, farmasötik form ve sorumlularda, ipucu "Proje, etkin madde veya sorumlu ara"; sütun başlığıyla sıralama. Proje satırı çoğaltılmaz ve sürüklenmez (BT-021). Kenar menünün altında, ağ durumu satırının hemen üstünde "Kaydedilmeyi bekliyor · <ürün adı>" satırı (uzun ad "…" ile kısaltılır); kapanışta "Kaydediliyor…". Geçerli özeti olmayan proje numarasıyla, diğer hücreler "—" görünür ve yalnızca Toplam'da sayılır. — *Bitti:* Testte uydurma 20 projede kart sayıları ve tablo satırları özetlerle aynı; arama etkin madde ve sorumluya göre de süzüyor; sütun başlığına tıklayınca sıralama değişiyor; bekleyen kayıt varken menü altındaki satır ürün adıyla görünüyor.
- [x] **F2-27** · KP · PR #81 · Filtre ve seçilen projenin özeti (BT-030, BT-031): "Filtrele" düğmesine basınca üst alanın altında bir satır açılır: Durum (6 durum), Öncelik (1–5, Belirlenmedi), Tür (listedeki ve projelerde yazılmış türler), Sorumlu (Formülasyon sorumlusu, Analitik sorumlusu ve Analist; kişi listesinden ve özetlerden), hepsi çoklu seçim, ve "Temizle"; onaylı alan bileşenleriyle kurulur. Seçilen projenin özeti tablonun altında A4'teki üç blokla açılır: Genel bilgiler (etkin madde, doz/form, başlangıç, hedef bitiş, öncelik grubu; Bilgiler › Genel Proje Bilgileri ve Etkin Madde sekmesinden), Milestone fazları (faz başına tamamlanan/uygulanabilir) ve Sıradaki adımlar (ilk 3 tamamlanmamış adım, planlanan bitişiyle). Bloklar ana süreçte ortak/veri işlevleriyle hazırlanır; ekran hesap yapmaz. "Proje kartını aç" düğmesi görünür, F2-33'te bağlanana kadar kapalıdır. — *Bitti:* Testte filtreler (tür ve Analist dahil) doğru süzüyor; seçilen projenin üç bloğu proje verisiyle ve F2-19 sonucuyla aynı.
- [x] **F2-28** · KP · PR #81 · Yeni proje (BT-030): "Yeni Proje" düğmesi küçük bir pencere açar: yalnızca "Ürün adı" ve Oluştur/Vazgeç; ürün adı boşken Oluştur kapalı; bakım ya da kapanış sırasında "Yeni Proje" düğmesi kapalı. Ürün adı projenin ilk kaydına yazılır (yeni proje işlevi isteğe bağlı başlangıç değeri alır). Numara kuralı (F1-18a); numara verilemezse ("okunamadı") proje oluşturulmaz ve kullanıcı uyarılır. Oluşan proje tabloda seçilir ve özeti açılır. — *Bitti:* Testte yeni proje ürün adıyla ilk kayıtta oluşuyor ve tabloda seçili geliyor; okunamayan kaynak varken uyarı çıkıyor ve proje oluşmuyor; bakımda düğme kapalı.

**Paket F2-P11** · KP · Basit · Ret 0 · Tabloda Excel benzeri kullanım: F2-29, F2-30, F2-31, F2-32

Tasarım: TASARIM.md "Projeler tablosunda düzenleme (22.12.2026, MIM-60)" (BT-032). Onay: KARARLAR.md 22.12.2026 23:40.

- [x] **F2-29** · KP · PR #82 · Tabloda hücre içi düzenleme ve otomatik kayıt: "Sorumlular" sütunu "Formülasyon" ve "Analitik" olarak ikiye ayrılır; sütun sırası Proje, Durum, Öncelik, Tür, Genel ilerleme, PM ilerleme, Formülasyon, Analitik, Hedef bitiş. Durum, Öncelik, Tür, Formülasyon, Analitik ve Hedef bitiş düzenlenir; Proje ve iki ilerleme salt okunur. Tür dört seçenekli, iki sorumlu kişi listesinden (F2-14) öneren, serbest yazılabilen açılır listedir. Bakımda ve kapanışta tablo salt okunur. — *Bitti:* Testte altı sütunda düzenlenen hücre kaydediliyor; "Ka" yazılınca kişi listesinden öneri geliyor; salt okunur sütunlar düzenlenemiyor; tablonun 1280 px pencereye sığıp sığmadığı ölçülüp PR'a yazıldı.
- [x] **F2-30** · KP · PR #82 · Çoklu hücre kopyala/yapıştır (tablo içinde ve Excel'den metin olarak). Yapıştırma birden fazla projenin durumunu ya da önceliğini değiştirecekse onay penceresi çıkar; onaylanmazsa hiçbir hücre yazılmaz. Yalnızca başka sütunlar yapıştırılıyorsa onay istenmez. Uygun olmayan değerler yazılmaz, uygun olanlar yazılır; yazılmayanlar tablonun üstündeki uyarı şeridinde listelenir (proje, sütun, değer). — *Bitti:* Testte 2×3 hücrelik yapıştırma doğru hücrelere yazılıyor; uygun olmayan değer yazılmıyor ve şeritte listeleniyor; iki projenin durumunu değiştiren yapıştırma onay istiyor, vazgeçilince hiçbir hücre değişmiyor.
- [x] **F2-31** · KP · PR #82 · Toplu durum ya da öncelik değiştirme: En az iki proje seçilince tablonun üstünde, filtre satırıyla aynı biçimde "N proje seçili" yazısı ile Durum ve Öncelik alanlarını taşıyan bir satır açılır; seçim tek projeye inince kapanır. Değer seçilince onay penceresi çıkar; penceredeki sayı yalnızca değeri gerçekten değişecek projeleri sayar (F2-30 ve F2-32'nin onayında da böyle). Onaydan sonra her proje ayrı kaydedilir. — *Bitti:* Testte onaysız hiçbir proje değişmiyor; onaydan sonra seçilen projelerin hepsi değişiyor; zaten o değerde olan proje sayıya girmiyor.
- [x] **F2-32** · KP · PR #82 · Ctrl+Z: yalnızca kullanıcının bu oturumdaki kendi değişikliğini geri alır; geri alma yeni bir kayıt olarak yazılır. Toplu değişiklik ve yapıştırma tek işlemdir, bir Ctrl+Z hepsini geri alır; birden fazla projenin durumu ya da önceliği geri dönecekse onay istenir. Alan bu arada başkası tarafından değiştirildiyse ezilmez, çakışma sorusu çıkar (D12). — *Bitti:* Testte kendi değişikliği geri alınıyor; üç projelik toplu değişiklik tek Ctrl+Z ve onayla geri dönüyor; başkasının sonradan yaptığı değişiklik ezilmiyor.

**Paket F2-P11a** · KP · Kritik · Ret 0 · Açıklama kutusu ve tutulan satırın yeri (DEN-97): F2-16c, F2-16e

- [x] **F2-16c** · KP · PR #83 · Durum açıklaması kutusunun (Formülasyon, Analitik) metni ve son güncelleme tarihi birleştirmede tek değerdir (KARARLAR.md 22.12.2026 08:16; F2-16b ile aynı kural). İki taraf aynı kutuyu farklı değiştirirse "soru gerekiyor" döner; yalnızca bir taraf değiştirdiyse o değer alınır; kutunun "Önceki açıklamalar" geçmişi birleşimle korunur. — *Bitti:* Testte iki taraf aynı kutuyu değiştirince birinin metni ile ötekinin tarihi birlikte seçilemiyor, soru dönüyor; tek taraflı değişiklik sorusuz alınıyor; iki tarafın eski açıklamaları geçmişte duruyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Kutuyu yalnızca bir taraf değiştirdi | O tarafın metni ve tarihi birlikte alınır, soru yok |
  | İki taraf farklı metin yazdı | "Soru gerekiyor"; seçilen metin kendi tarihiyle gelir, seçilmeyen geçmişte kalır |
  | İki taraf aynı metni yazdı, yalnızca tarih farklı | Soru yok, yeni olan tarih kalır |
  | Bir taraf Formülasyon'u, öteki Analitik'i değiştirdi | İkisi de alınır, soru yok |
  | Birleşme sonrası "Önceki açıklamalar" | İki tarafın eski halleri de durur, aynı kayıt iki kez yazılmaz |

- [x] **F2-16e** · KP · PR #83 · Silme–değiştirme sorusunda (TASARIM.md Kayıt kuralları 6. madde, 4. durum) kullanıcı satırın, bölümün ya da alanın tutulmasını seçerse o öğe ortak dayanaktaki yerine döner; sona eklenmez. — *Bitti:* Testte bölüm, alan ve tablo satırı için "tut" seçilince öğe eski sırasında; içerik kaybı yok.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | "Tut" seçildi, eski komşuları duruyor | Öğe ortak dayanaktaki yerine döner |
  | "Tut" seçildi, eski komşuları silinmiş ya da taşınmış | Kendinden önce gelen ve hâlâ duran en yakın öğenin altına döner; öyle bir öğe yoksa başa gelir |
  | "Sil" seçildi | Öğe silinir, içeriği geçmişte durur |
  | Aynı yere başkası yeni öğe eklemiş | İkisi de kalır; yeni öğe tutulan öğeden sonra gelir |


**Paket F2-P11b** · KP · Kritik · Ret 1 · Yeni görev numarası ve özetin Milestone tanımı (DEN-97, DEN-99): F2-16d, F2-16f

- [x] **F2-16d** · KP · PR #84 · Yeni görevin numarası, projedeki en büyük görev numarasının bir fazlasıdır. Aynı anda eklenen iki görev aynı numarayı alırsa birleştirmede sonra eklenen (ekleme zamanına göre) bir sonraki boş numarayı alır; soru sorulmaz. Şablon görevlerinin (1–32) numaraları hiçbir durumda değişmez; Milestone bağlantıları etkilenmez. Satır çoğaltmayla (F2-40) oluşan görev de bu kuralla numara alır. — *Bitti:* Testte iki yazar aynı anda görev ekleyince numaralar tekil; şablon görevlerinin numaraları ve Milestone bağlantıları değişmiyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Tek taraf görev ekledi | En büyük numaranın bir fazlası, en az 33 |
  | Şablonun son görevi (32) silindi, yeni görev eklendi | Yeni görev en az 33 alır; silinen görevin Milestone bağlantısını devralmaz |
  | İki taraf aynı anda ekledi, numara aynı | Önce eklenen numarasını korur, sonra eklenen bir sonraki boş numarayı alır; soru yok |
  | Numarası değişen görevi öncül gösteren görevler var | Aynı görevi göstermeye devam ederler |
  | Kayıtlar başka bilgisayarda farklı sırayla görülüyor | Her bilgisayarda aynı numaralar çıkar |

- [x] **F2-16f** · KP · PR #84 · Özetin Milestone tanımına dayanması (DEN-99; KARARLAR.md 22.12.2026 08:35): Özet, PM ilerlemesini hesaplarken kullandığı Milestone tanımı kaydının adını taşır. Özetin güncellik kontrolünde (F1-19a, F2-22) Milestone tanımının en son kaydı bundan farklıysa özet proje verisinden yeniden üretilir. Milestone tanımı okunamazsa özet PM ilerlemesi boş ve "güncel değil" işaretli yazılır; sonraki okumada tanım okunabiliyorsa yeniden üretilir. — *Bitti:* Testte Milestone tanımı değişince özetin PM yüzdesi yeni tanıma göre güncelleniyor ve proje kartının hesabıyla aynı; tanım okunamazken özet "güncel değil" işaretli, tanım yeniden okunabilince düzeliyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Milestone tanımı değişti | Özet yeni tanıma göre yeniden üretilir |
  | Tanım okunamıyor | PM ilerlemesi boş ve özet "güncel değil" işaretli |
  | Tanım yeniden okunabiliyor | Özet sonraki okumada yeniden üretilir, işaret kalkar |
  | Tanım değişmedi | Özet yeniden üretilmez, ağa gereksiz kayıt yazılmaz |
  | Bakım açıkken tanım değişti | Ağa yazılmaz; özet bakım bitince yenilenir |


**Paket F2-P12** · KP · Basit · Ret 1 · Dar pencere ve proje kartı: F2-32a, F2-33, F2-34

- [x] **F2-32a** · KP · PR #86 · Projeler tablosunun dar penceredeki yerleşimi (DEN-122, BT-034; TASARIM.md "Projeler tablosunda düzenleme" 6. madde): Genel ilerleme ve PM ilerleme çubukları en az 40 px genişlikte çizilebiliyorsa görünür; biri sığmıyorsa ikisi birlikte, bütün satırlarda gizlenir ve yalnızca yüzde ile sayı kalır. Açılan yer Proje, Formülasyon ve Analitik sütunlarına verilir. Kenar menü değişmez. Ortak bileşende ek gerekiyorsa kodlamadan önce Mimar'a yazılır. — *Bitti:* Testte dar pencerede iki çubuk bütün satırlarda gizli, yüzde ve sayı görünüyor; geniş pencerede iki çubuk da en az 40 px; 1280 px'teki görünüm ölçülüp PR'a yazıldı (Windows görünümü F2-46'da görülür).
- [x] **F2-33** · KP · PR #86 · Proje kartının üst bölümü (ürün adı, durum, öncelik, özet satırı, genel ilerleme, PM ilerlemesi, sıradaki adım) ve sekmeler: Bilgiler, Etkin Madde, Görevler, Milestone, Tedarik, Dokümanlar, Geçmiş. Bağlı görevi olmayan (Eşleştirilmemiş) Milestone adımı varsa PM ilerleme kartının alt yazısında "N adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar" görünür (BT-027, BT-028). Henüz yapılmamış sekmeler boş durum gösterir. — *Bitti:* Testte eşleştirilmemiş adım varken alt yazı doğru sayıyla görünüyor; Testte üst bölümdeki değerler F2-18/F2-19 sonuçlarıyla aynı; sekmeler arasında geçiliyor.
- [x] **F2-34** · KP · PR #86 · Bilgiler sekmesi: solda bölüm listesi, sağda bölüm kartları; listeden seçilen bölüm ekranın ortasına kaydırılır ve listede vurgulanır; değere tıklanınca yerinde düzenlenir; yalnızca ürün adı zorunlu. — *Bitti:* Testte seçilen bölüm ortalanıyor (en alttakiler sayfa sonuna kadar); düzenlenen değer kaydediliyor; ürün adı boş bırakılamıyor.

**Paket F2-P12b** · KP · Basit · Ret 0 · Test ve derleme süresinin kısaltılması (KARARLAR.md 23.12.2026 10:47): F2-34a

- [x] **F2-34a** · KP · PR #88 · GitHub Actions kullanımı (KARARLAR.md 23.12.2026 10:55): (1) PR'da tek bir Windows işi çalışır; bağımlılıkları bir kez kurar ve yalnızca değişen klasörlerin testlerini sırayla çalıştırır (`ortak/veri` değişince veri ve kullanıcı programı; `ortak/arayuz` değişince yalnızca arayüz; `kullanici_programi` değişince kullanıcı programı). Faz 0 testleri PR'da çalışmaz. Yalnızca belge değişen PR'da iş çalışmaz. (2) Ağır kapanış taramaları (`kapanisTaramasi`, `yazmaYollari`, `kapanisYavasAg`) PR'da çalışmaz; ayrı bir komutla ajanın ortamında, Windows'ta ise yalnızca sürüm derlemesinden önce çalışır. (3) PR'daki derleme yalnızca paketleme ayarları ya da `build.yml` değişince çalışır; sürüm akışı aynen kalır. (4) Aynı PR'a yeni commit gelince süren eski çalışma iptal edilir. (5) Eski çıktıları silme işi günlük yerine haftalık çalışır. Program kodu ve testlerin içeriği değişmez. F2-P12a'dan önce yapılır. — *Bitti:* PR'daki Windows işi 4 dakikayı geçmiyor (süre PR'a yazıldı); hangi klasörün hangi testi çalıştırdığı PR'da tablo olarak yazılı; sürüm akışında ağır taramalar derlemeden önce çalışıyor.

**Paket F2-P12a** · KP · Basit · Ret 0 · Bilgiler özelleştirme (KP-106, BT-035): F2-35, F2-35a

- [x] **F2-35** · KP · PR #89 · Bölüm işlemleri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 2, 4, 5): "+ Bölüm ekle" penceresi yalnızca bölüm adını sorar, bölüm en sona boş gelir. Bölüm başlığındaki "⋯": Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil. Programın kullandığı alanları ya da tabloları taşıyan bölümler silinemez ("Sil" soluk), yeniden adlandırılabilir. Silmeden önce onay sorulur; dolu bölümde onay metni kaç dolu alan ve satırın silineceğini yazar; silinen bilgi geçmişte durur. Değişiklik yalnızca o projeyi etkiler. — *Bitti:* Testte bölüm ekleme, adlandırma, taşıma ve silme kaydediliyor ve yalnızca o projede görünüyor; korunan bölüm silinemiyor; onay metnindeki sayı doğru; onaysız silme yok.
- [x] **F2-35a** · KP · PR #89 · Alan işlemleri (TASARIM.md "Proje kartında ekleme, silme ve menüler" 1, 3, 4, 5): bölümün "+" düğmesi pencere açar: Alan adı (zorunlu), Alan türü (Kısa metin, Uzun metin, Sayı, Sayı + birim, Tarih, Açılır liste, Çoklu seçim, Onay kutusu); liste türlerinde Seçenekler, Sayı + birim'de Birimler (her satıra bir tane, en az bir). Alan bölümün sonuna eklenir, "Bu projeye özel" etiketi alır. Alan adının "⋯" menüsü: Yeniden adlandır, Yukarı taşı, Aşağı taşı, Sil. Tasarımın 4. maddesinde sayılan alanlar silinemez ve yeniden adlandırılamaz, yerleri değişebilir. Tablolu bölümde "+" boş satır ekler (satırların düzenlenmesi F2-36). — *Bitti:* Testte sekiz türden alan ekleniyor, kaydediliyor ve yalnızca o projede görünüyor; seçeneksiz liste eklenemiyor; korunan alanda iki seçenek soluk; dolu alan onayla siliniyor.

**Paket F2-P13** · KP · Basit · Ret 1 · Bilgiler tabloları, Etkin Madde ve Tedarik: F2-36, F2-37, F2-38

Tasarım ayrıntıları (BT-038, BT-039): TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları" ve "Milestone sekmesi ve DMF / CEP etiketlerinin halleri". Adım metniyle çelişirse TASARIM.md geçerlidir. Ekran kısımları F2-11m birleşince yapılır.

- [x] **F2-36** · KP · PR #91 · Bilgiler sekmesindeki tablolar ve durum açıklaması: Patent; DMF / CEP (üretici başına satır, DMF ve CEP Var/Yok); GRLS ve Alternatif Kaynaklar; Referans Ürün bölümünde her ürünün sipariş durumu, o ürüne bağlı Tedarik siparişlerinden okunarak gösterilir (BT-026); Proje Durumu ve Açıklamalar'da Formülasyon ve Analitik kutuları, son güncelleme tarihleri ve "Önceki açıklamalar". Satır ekleme pencere açmaz: sona boş satır gelir, ilk hücresi düzenlemeye açılır, ilk değer girilince kaydedilir, değer girilmeden çıkılırsa satır kalmaz. Satır menüsü: Çoğalt (kopya hemen altına), Yukarı taşı, Aşağı taşı, Sil (onayla) (TASARIM.md "Proje kartında ekleme, silme ve menüler" 8, 9). "Önceki açıklamalar" basınca kutunun altında tarih ve metin listesi olarak salt okunur açılır, yeniden basınca kapanır. — *Bitti:* Testte satır ekleme ve düzenleme kaydediliyor; Tedarik'teki referans ürün siparişinin durumu Referans Ürün bölümünde görünüyor ve orada düzenlenemiyor; iki kutunun geçmişi ayrı görünüyor. Boş bırakılan yeni satır kaydedilmiyor; satır menüsünün dört işlemi kaydediliyor, çoğaltmada asıl satır değişmiyor.
- [x] **F2-37** · KP · PR #91 · Etkin Madde sekmesi (A4): etkin madde kartı (API adı, formu, BCS, hedef PSD); menşei kartları (üretici, ülke, toplam gelen miktar birim birim, ör. "15 kg + 500 g"; DMF ve CEP etiketleri, kartta Bilgiler › DMF / CEP tablosundan üretici seçilerek kurulan bağla okunur, bağ veri katmanında menşei kaydında tutulur; bağlı satır yoksa "DMF/CEP: girilmedi"; BT-026); sipariş/lot satırları ve sipariş durumu kuralı (F2-16). "+ Etkin madde ekle" penceresi API adını sorar (zorunlu). "+ Menşei ekle" penceresi Üretici ve Ülke sorar; üretici DMF / CEP tablosundan seçilirse bağ kurulur ve kartta tablodaki ad görünür, serbest yazılırsa bağ kurulmaz. Bağ, karttaki DMF/CEP etiketine basılarak kurulur ya da değiştirilir. Üretici adı (bağ yoksa) ve ülke kartta düzenlenir. Kartların "⋯" menüsü: Yukarı taşı, Aşağı taşı, Sil; lotu olan kartın onay metni lot sayısını yazar (TASARIM.md "Proje kartında ekleme, silme ve menüler" 10, 11). Satır ekleme pencere açmaz: sona boş satır gelir, ilk hücresi düzenlemeye açılır, ilk değer girilince kaydedilir, değer girilmeden çıkılırsa satır kalmaz. Satır menüsü: Çoğalt (kopya hemen altına), Yukarı taşı, Aşağı taşı, Sil (onayla) (TASARIM.md "Proje kartında ekleme, silme ve menüler" 8, 9). — *Bitti:* Testte DMF/CEP etiketi bağlı satırdan geliyor ve burada yeniden girilmiyor; üretici adı Bilgiler'de değişince bağ bozulmuyor; bağ yokken "DMF/CEP: girilmedi" görünüyor; geliş tarihi girilince satır "Temin edildi" oluyor. Etiketten bağ kurulup değiştirilebiliyor; lotu olan kartın onayında lot sayısı doğru. Boş bırakılan yeni satır kaydedilmiyor; satır menüsünün dört işlemi kaydediliyor, çoğaltmada asıl satır değişmiyor.
- [x] **F2-38** · KP · PR #91 · Tedarik sekmesi (A4): etkin madde dışı sipariş satırları, kategori (yeni kategori eklenebilir), üç tarihin açıklaması ekranda yazılı, sipariş durumu kuralı (F2-16). Kategori "Referans ürün" seçilince satır, Referans Ürün bölümündeki ürünlerden birine bağlanır; listenin son seçeneği "+ Yeni referans ürün" Referans Ürün bölümüne yeni ürün ekler (BT-026). Bağ veri katmanında tedarik satırında tutulur. Etkin madde siparişi bu sekmede girilmez. "+ Kategori ekle" penceresi yalnızca kategori adını sorar; kategori o projede geçerlidir (TASARIM.md "Proje kartında ekleme, silme ve menüler" 12). Satır ekleme pencere açmaz: sona boş satır gelir, ilk hücresi düzenlemeye açılır, ilk değer girilince kaydedilir, değer girilmeden çıkılırsa satır kalmaz. Satır menüsü: Çoğalt (kopya hemen altına), Yukarı taşı, Aşağı taşı, Sil (onayla) (TASARIM.md "Proje kartında ekleme, silme ve menüler" 8, 9). — *Bitti:* Testte satır ve yeni kategori kaydediliyor; tarih girilince durum kurala göre değişiyor; elle yazılan durum korunuyor; referans ürün siparişi seçilen ürüne bağlanıyor ve "+ Yeni referans ürün" Referans Ürün bölümüne ürün ekliyor. Boş bırakılan yeni satır kaydedilmiyor; satır menüsünün dört işlemi kaydediliyor, çoğaltmada asıl satır değişmiyor.

**Paket F2-P14** · KP · Basit · Ret 0 · Görünen adlar, Görevler ve Milestone: F2-25a, F2-17a, F2-39, F2-40, F2-41, F2-41b

- [x] **F2-25a** · KP · PR #94 · Görünen ad işlevi (BT-040; TASARIM.md "Çakışma sorusunun etiketleri" 5. madde): `ortak/veri` içinde tek işlev, bir alanın kayıttaki yerinden kullanıcının gördüğü adı verir: "<bölüm ya da sekme> · <alan>"; tablo satırında satırın adı araya girer ("Tedarik · C18 kolon · Durum"), adı boşsa "adsız satır". Çakışma penceresi bütün sekmelerde bunu kullanır; F2-43a ve F2-43 de aynı işlevi kullanacak. — *Bitti:* Testte her sekmeden bir alan ve bir tablo satırı doğru adla geliyor, yeniden adlandırılmış alan yeni adıyla görünüyor; hiçbir pencerede iç yol ya da teknik kod görünmüyor.
- [x] **F2-17a** · KP · PR #94 · "Beklemede" görev durumu (BT-035; TASARIM.md aynı bölüm 13): Görev durumları Başlamadı, Devam ediyor, Beklemede, Tamamlandı, Uygulanamaz. Beklemede görev ilerlemede tamamlanmamış uygulanabilir görev sayılır. Milestone adımına yeni durum eklenmez: Beklemedeki görev, gerçekleşen başlangıcı doluysa Devam ediyor, boşsa Başlamadı gibi hesaba girer. — *Bitti:* Testte Beklemede görevli projede genel ilerleme ve Milestone adımı durumu iki halde de (gerçekleşen başlangıç dolu, boş) doğru; önceki hesap testleri geçiyor.
- [x] **F2-39** · KP · PR #94 · Görevler sekmesi (A4): 9 grup, grup başlığında tamamlanan / uygulanabilir ve uygulanamaz sayısı; satırlar (No, Görev, Durum, Sorumlu, Planlanan bitiş, Gerçekleşen bitiş, Sapma). Göreve tıklayınca ayrıntı açılır: sorumlu, planlanan başlangıç/süre/bitiş, gerçekleşen başlangıç/bitiş, durum, açıklama, öncül görev; alanlar F2-10 bileşenleriyle. Tarih hesapları F2-17'den. Durum beş seçeneklidir (F2-17a, F2-11j). Görev adı ayrıntıda düzenlenir; yalnızca o projeyi etkiler, görev numarası ve Milestone bağlantısı değişmez (TASARIM.md "Proje kartında ekleme, silme ve menüler" 15). Görev dokümanı bu adımda yoktur (Dokümanlar sekmesinin tasarımında ele alınır; BT-036). — *Bitti:* Testte yeni projede 32 görev 9 grupta; süre girilince planlanan bitiş hesaplanıyor; uygulanamaz görev grup sayısına doğru yansıyor. Görev adı değişince numara ve Milestone bağlantısı aynı kalıyor.
- [x] **F2-40** · KP · PR #94 · Görev ekleme ve silme: "+ Görev ekle"; silmeden önce onay; Milestone'a bağlı bir görev silinirken ayrıca uyarı. "+ Görev ekle" penceresi Görev adı (zorunlu) ve Grup (9 gruptan biri) sorar; görev grubun sonuna eklenir, boş satır yöntemi kullanılmaz (TASARIM.md "Proje kartında ekleme, silme ve menüler" 14). Satır menüsü: Çoğalt (kopya altına, yeni numarayla; F2-16d), Yukarı taşı, Aşağı taşı, Sil. — *Bitti:* Testte eklenen görev kaydediliyor; bağlı görev silinirken uyarı çıkıyor; onaysız silme yapılmıyor. Görev seçilen grubun sonuna geliyor; çoğaltılan görev yeni ve tekil numara alıyor.
- [x] **F2-41** · KP · PR #94 · Milestone sekmesi (A4): 5 faz şeridi ve 16 adım; ✔ ve tarih, bekleyen adımda planlanan tarih, gecikmeli planlanan tarih kırmızı, U.Y. adımlar; her adımda bağlı görev numaraları. Eşleştirilmemiş adım varsa sekmenin üstünde "N adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar" yazar; adım paydada kalır (BT-027, BT-028). Hesaplar F2-19'dan. — *Bitti:* Testte örnek projede adım durumları ve PM yüzdesi F2-19 sonucuyla aynı; eşleştirilmemiş adımda üst yazı görünüyor; kırmızı tarih yanında sarı yok (G2).
- [x] **F2-41b** · KP · PR #94 · Sürükle-bırak (BT-021): Görevler, Tedarik, Etkin Madde lot satırları ve Bilgiler tablolarında satır sırası, Bilgiler sekmesinde bölüm ve alan sırası sürüklenerek değiştirilir ve kaydedilir. Görev numaraları sıra değişince değişmez. Projeler tablosunda sürükleme yoktur. — *Bitti:* Testte satır, bölüm ve alan sırası sürüklemeyle değişiyor ve yeniden açılışta korunuyor; görev numaraları aynı kalıyor.

**Paket F2-P15** · KP · Kritik · Ret 1 · Geçmiş kaydının içeriği ve doküman verisi (BT-037): F2-43a, F2-42

Tasarım: TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" (Barbaros onaylı, 23.12.2026 12:39).

- [x] **F2-43a** · KP · PR #95 · Geçmiş kaydının içeriği: Her geçmiş girişi, Geçmiş sekmesinin göstereceği bilgiyi taşır: tarih ve saat, sekme ve bölüm, alanın görünen adı, türü (değişti, eklendi, silindi, çakışma çözüldü), önceki ve yeni değer. Önce bugün hangilerinin tutulduğu kontrol edilir; yalnızca eksik olan eklenir, eksik yoksa yalnızca testleri yazılır (sonuç PR'da). Kişi ya da bilgisayar bilgisi yazılmaz (S5). — *Bitti:* Testte tablodaki her durum geçmişte beklenen bilgiyle tam bir kez duruyor; eski biçimdeki giriş hatasız okunuyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Alan değişti | Sekme, bölüm, alan adı, önceki ve yeni değer |
  | Satır, alan, bölüm, görev ya da doküman eklendi | "Eklendi"; yeni değer dolu alanların kısa özeti, önceki değer boş |
  | Aynıları silindi ya da listeden kaldırıldı | "Silindi"; önceki değer dolu alanların kısa özeti, yeni değer boş |
  | Çakışma sorusu yanıtlandı | "Çakışma çözüldü"; önceki değer seçilmeyen, yeni değer seçilen |
  | Yalnızca sıra değişti | Tek giriş ("Sıra değişti"); her satır için ayrı giriş yazılmaz |
  | Alan sonradan yeniden adlandırıldı ya da silindi | Eski giriş, değişikliğin yapıldığı andaki adla görünür |
  | Eski biçimde yazılmış giriş | Okunur; eksik bilgi boş kalır, etiketsiz gösterilir |

- [x] **F2-42** · KP · PR #95 · Doküman verisi ve dosya işlemleri: Projenin doküman listesi ayrı bir bölümde tutulur (ad, saklama türü, dosya yolu, görev kimliği, eklenme tarihi, açıklama) ve listeler gibi birleşir (Kayıt kuralları 6. madde). İşlevler: projeye kopyala, ağdaki dosyaya bağla, dosya var mı kontrolü, varsayılan programla aç, bağlantıyı değiştir, listeden kaldır. — *Bitti:* Testte tablodaki her durum beklenen sonucu veriyor. Harfli sürücünün ağ adresine çevrilmesi Windows'ta denenmediyse PR'a "doğrulanmadı" yazılır.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Aynı adda dosya zaten var | Yeni kopya "Ad (2).uzantı" olur; var olan dosya değişmez |
  | İki bilgisayar aynı adlı dosyayı aynı anda kopyalıyor | Dosya "yalnızca yoksa oluştur" biçiminde açılır; ikisi de durur, biri numara alır |
  | Kopyalama yarıda kesildi, ağ koptu ya da dosya türü kabul edilmedi | Yarım dosya silinmeye çalışılır, kayıt listeye girmez, uyarı döner |
  | Kopyalama bitti | Kayıt ancak kopyanın boyutu kaynakla aynıysa listeye girer |
  | Bakım açık ya da ağ yok | Ekleme yapılamaz, uyarı döner; liste okunur |
  | Bilgisayardaki dosyaya bağlantı isteniyor | Kabul edilmez; yalnızca kopyalama |
  | Harfli ağ sürücüsündeki dosyaya bağlantı | Tam ağ adresi saklanır; adres bulunamazsa bağlantı kurulmaz |
  | Listeden kaldırıldı | Yalnızca kayıt çıkar; kopya da bağlantıdaki dosya da silinmez |
  | Dokümanın görevi silindi | Doküman "Proje geneli" görünür; görev geri gelirse bağı da geri gelir |
  | Dosya yerinde yok | "Bulunamadı"; ağa ulaşılamıyorsa bu sonuç verilmez |

**Paket F2-P15a** · KP · Basit · Ret 0 · Proje kartında Ctrl+Z, Dokümanlar ve Geçmiş ekranları (BT-037, BT-040): F2-41c, F2-42a, F2-42b, F2-43, F2-35b

- [x] **F2-41c** · KP · PR #96 · Proje kartında Ctrl+Z (KARARLAR.md 23.12.2026 12:45): Kart açıkken Ctrl+Z, kullanıcının bu oturumda o projenin kartında yaptığı son değişikliği geri alır (Bilgiler, Etkin Madde, Görevler, Tedarik, Dokümanlar; alan değişikliği, ekleme, silme, taşıma, çoğaltma). F2-32'nin kuralları geçerlidir: geri alma yeni bir kayıttır, alan başkası tarafından değiştirildiyse ezilmez, çakışma sorusu çıkar (D12). Projeler tablosunun geri alması ayrı kalır. Bir metin kutusu düzenlenirken Ctrl+Z yalnızca o kutudaki yazıyı geri alır. — *Bitti:* Testte her sekmede bir değişiklik ve bir silme geri alınıyor; listeden kaldırılan doküman geri geliyor; geri gelen satır ya da bölüm eski yerinde; başkasının sonradan yaptığı değişiklik ezilmiyor.
- [x] **F2-42a** · KP · PR #96 · Dokümanlar sekmesi (TASARIM.md aynı bölüm, Dokümanlar 1–7): liste (en yeni üstte; Görev ve Açıklama tabloda düzenlenir; ada tıklayınca açılır), "Doküman ekle" penceresi (Dosya zorunlu, Saklama, Görev, Açıklama), "⋯" menüsü (Aç, Bağlantıyı değiştir, Listeden kaldır), "Dosya bulunamadı" etiketi, boş hal. Dosyalar sekme açılınca arkada bir kez kontrol edilir; ekran beklemez. — *Bitti:* Testte kopya ve bağlantı olarak eklenen doküman listede; listeden kaldırma onay istiyor; bulunamayan dosya etiketli, ağ yokken etiket yok; dosyasız kayıt eklenemiyor.
- [x] **F2-42b** · KP · PR #96 · Görev dokümanı (aynı bölüm, Dokümanlar 8): görev ayrıntısının altında o görevin dokümanları ve "+ Doküman ekle"; pencere görev seçili açılır. Kayıt tektir. Görev silme onayı, dokümanların silinmeyip "Proje geneli" olacağını yazar. — *Bitti:* Testte görevden eklenen doküman Dokümanlar sekmesinde de görünüyor ve tek kayıt; görev silinince doküman "Proje geneli" oluyor.
- [x] **F2-43** · KP · PR #96 · Geçmiş sekmesi (aynı bölüm, Geçmiş 1–7): gün başlıkları altında en yeni üstte; Saat, Yer, Alan, Önceki değer, Yeni değer; Eklendi, Silindi ve Çakışma çözüldü etiketleri; uzun metinde "Tamamını göster"; arama ve sekme filtresi; yıl yıl yükleme; iki boş hal. Salt okunur, metin kopyalanabilir. — *Bitti:* Testte farklı günlerdeki değişiklikler doğru başlık ve sırayla; dört tür doğru görünüyor; arama ve filtre süzüyor; eski yıl düğmeyle ekleniyor; kişi ya da bilgisayar bilgisi yok.
- [x] **F2-35b** · KP · PR #96 · "Seçenekleri düzenle" ve "Birimleri düzenle" (BT-040; TASARIM.md "Proje kartında ekleme, silme ve menüler" 17. madde): yalnızca kullanıcının eklediği Açılır liste, Çoklu seçim ve Sayı + birim alanlarının "⋯" menüsünde (F2-11n). Alan ekleme penceresindeki kutu dolu açılır; en az bir seçenek kalır. Listeden çıkarılan ya da yazılışı değişen seçenek, alandaki değeri silmez ve değiştirmez. — *Bitti:* Testte seçenek ekleme, çıkarma ve yazılış değiştirme kaydediliyor; alandaki eski değer duruyor; son seçenek çıkarılamıyor; şablon alanlarında menüde görünmüyor.

**Paket F2-P16** · KP · Basit · Ret 0 · Sürüm hazırlığı: F2-44

- [x] **F2-44** · KP · PR #97 · Sürüm hazırlığı: paket ayarlarında sürüm 0.1.0; derlenen klasör zip'i `C:\ARGE_Takip\` altına açılarak çalışır. Zip'te bağlantı ayarı dosyası ve şirketin ağ yolu bulunmaz; ilk açılışta yol F2-04'teki gibi sorulur (BT-021). — *Bitti:* PR'da derleme yeşil; zip içeriğinde bağlantı ayarı dosyası ve ağ yolu yok.

**Sürüm ve kapanış**

- [x] **F2-45** · DEN · PR — · Sürüm isteği: `docs/SURUM.md` dosyasına 0.1.0 yazılır (Sürüm akışı). — *Bitti:* `v0.1.0` Release'i zip ile oluştu.
- [x] **F2-46** · Barbaros · PR — · Şirkette deneme: zip `C:\ARGE_Takip\` altına açılır; program açılır ve ortak klasörün yolu bir kez girilir, bir deneme projesi oluşturulur, birkaç alan, bir görev ve bir sipariş satırı değiştirilir, program kapatılıp yeniden açılır. Yavaşlık ya da hata görülürse not edilir. — *Bitti:* Barbaros sonucu yazdı.
  - **Sonuç (24.12.2026 08:44, 0.1.0):** Başarısız. Program hızlı açıldı. Proje oluşturma 1–2 dakika bekledi, sonra "Proje oluşturma tamamlanamadı. Ağ bağlantısını denetleyip yeniden deneyin." uyarısı çıktı. Program kapatılıp açıldı, ikinci deneme de aynı uyarıyı verdi. Aynı anda ağ klasörüne Gezgin'den girilebiliyordu. Deneme 0.1.1 ile yinelenecek.

**Paket F2-P17** · KP · Kritik · Ret 0 · Proje oluşturma şirket ağında tamamlanmıyor: F2-48, F2-49

- [x] **F2-48** · KP · PR #98 · Proje oluşturma hatasının düzeltilmesi: Kök neden bulunur ve düzeltilir. Testlere, WebDAV'ı taklit eden bir dosya katmanı eklenir (aşağıdaki tablo); bugünkü hata önce bu taklitle üretilir. Uzun sürme de aynı adımdadır: birbirini beklemesi gerekmeyen yazma ve okumalar birlikte yürür, gereksiz ağ işlemi kaldırılır. Kural değişmesi gerekiyorsa (numara kuralı, kayıt yöntemi) kodlamadan önce Baş tasarımcıya sorulur. — *Bitti:* Tablodaki her satırın testi var; taklit WebDAV'da proje oluşuyor. PR açıklamasında ağ işlemi sayısı önce ve sonra yazılı.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Olmayan dosya ya da klasör okununca ağ "yok" yerine başka bir hata veriyor (ör. EIO) | Üst klasörün listesinde yoksa "yok" sayılır; listede varsa "okunamadı" sayılır ve numara verilmez |
  | Yeni klasör ya da dosya oluştu ama listede geç görünüyor | Proje oluşturma başarısız sayılmaz |
  | Proje klasörü zaten var ve ağ beklenmeyen bir hata kodu veriyor | Var olan klasör kullanılmaz, sonraki numara denenir |
  | Bir yazma 0,6–2,5 sn sürüyor | Proje oluşur; süre yüzünden başarısız sayılmaz |
  | Oluşturma yarıda kaldı | Yarım klasör sonraki denemeyi engellemez, numarası yeniden kullanılmaz ve hiçbir dosya silinmez; ekranda nasıl görüneceği tasarımda yoksa Baş tasarımcıya sorulur |
  | Ağ gerçekten yok | Bugünkü uyarı çıkar |

- [x] **F2-49** · KP · PR #98 · Tanı kaydı: Proje oluşturma başarısız olursa program, `C:\ARGE_Takip\` altındaki yerel klasörüne bir tanı dosyası yazar: her ağ işleminin adı, süresi ve hata kodu. Dosya yolu, kullanıcı adı, cihaz kimliği ve proje içeriği yazılmaz (DENETIM.md F6). Ekrana ve ağa yeni bir şey eklenmez. Paket ayarlarındaki sürüm 0.1.1 olur. — *Bitti:* Testte başarısız oluşturma tanı dosyası bırakıyor ve içinde yol ya da ad yok; sürüm 0.1.1.
- [x] **F2-50** · DEN · PR — · Sürüm isteği: `docs/SURUM.md` dosyasına 0.1.1 yazılır. — *Bitti:* `v0.1.1` Release'i zip ile oluştu. Sonra F2-46 denemesi 0.1.1 ile yinelenir; Barbaros zip'i eski klasörün üzerine açar.
  - **Sonuç (24.12.2026 10:42, 0.1.1):** Geçti. Proje oluştu (`P-0001`), değişiklikler kapatıp açınca duruyor. Bulgular F2-P18 ve F2-P19'da.

**Paket F2-P18** · KP · Basit · Ret 0 · Şirket denemesi bulguları: F2-51, F2-52, F2-53, F2-54, F2-55

- [x] **F2-51** · KP · PR #100 · Sorumlu önerileri role göre: Kişi listesindeki (TASARIM.md "Kişi listesi") bir kişi yalnızca kendi rolünün alanında önerilir; Formülasyon sorumlusu alanında formülasyon, Analitik sorumlusu alanında analitik kişileri. Analist alanında bu kişiler önerilmez; daha önce analist olarak yazılmış adlar önerilebilir. Bütün alanlara serbest ad yazılabilir. Projeler tablosundaki hücreler de aynı kurala uyar. — *Bitti:* Testte üç alanın önerileri role göre ayrı.
- [x] **F2-52** · KP · PR #100 · Proje kartının açılış süresi: Şirket ağında kart 10–15 sn'de açılıyor. Kart, bu bilgisayarda yerel kopya varsa ondan hemen açılır (TASARIM.md "Kilitsiz kayıt yöntemi" 7. madde), ağ arkada denetlenir ve yeni kayıt varsa ekran güncellenir. Yerel kopya yoksa birbirini beklemesi gerekmeyen okumalar birlikte yapılır ve kart yüklendiğini gösterir. Kayıt, birleştirme ve çakışma kuralları değişmez; kullanıcının o sırada yazdığı değer arkadan gelen veriyle ezilmez. — *Bitti:* Yavaş ağ taklidinde ikinci açılış ağı beklemiyor; arkadan gelen yeni kayıt ekrana geliyor; yazılmakta olan değer korunuyor. PR'da ilk açılışın ağ işlemi sayısı önce ve sonra yazılı. (Denetleme bu adımı kritik adım gibi inceler.)
- [x] **F2-53** · KP · PR #100 · İki küçük düzeltme. (1) Yeni Proje'ye basınca ortak klasör sorulduysa, klasör seçildikten sonra Yeni Proje penceresi kendiliğinden açılır. (2) Kenar menüdeki ağ durumu satırı ("N sn önce yenilendi") bir süre sonra kayboluyor; nedeni bulunur, satır her zaman görünür ve her başarılı yenilemede baştan sayar. — *Bitti:* İki davranışın da testi var.

- [x] **F2-54** · KP · PR #100 · Pencerenin üstündeki hazır menü (File, Edit, View…) kaldırılır; Alt tuşuyla da açılmaz (Barbaros, 24.12.2026 10:52). Pencere başlığı ile küçült, büyüt ve kapat düğmeleri kalır. Kes, kopyala, yapıştır, tümünü seç ve programın Ctrl+Z'si çalışmaya devam eder. — *Bitti:* Testte pencerenin menüsü yok; bu kısayollar metin kutusunda ve tabloda çalışıyor.

- [x] **F2-55** · KP · PR #100 · Çalışan adları repodan çıkar (KARARLAR.md 24.12.2026 11:05): Programa gömülü başlangıç kişi listesi boş olur; testlerdeki gerçek adlar uydurma adlarla değişir. Program listeyi bugünkü gibi ortak klasördeki `sistem\` › `kisi_listesi` kaydından okur, kayıt yoksa öneri çıkmaz. Ajan, bugünkü listeyi içeren geçerli ilk kayıt dosyasını üretir ve repoya koymadan Barbaros'a sohbette gönderir. — *Bitti:* Kodda ve testlerde gerçek çalışan adı yok (Barbaros'un imzası hariç); üretilen dosya, uydurma adlı örneğiyle testte okunuyor.

**Paket F2-P4k** · ARY · Basit · Ret 0 · Sabit kenar menü ve ad düzenleme: F2-11s, F2-11t (F2-P18 ile paralel; onu birleştiren Denetleme ajanı sıradaki paketi vermez)

- [x] **F2-11s** · ARY · PR #99 · Kenar menü sabit durur (Barbaros, 24.12.2026 10:49): Sayfa aşağı kaydırılınca yalnızca içerik kayar, menü yerinde kalır. Pencere menüden kısaysa menü kendi içinde kayar; ağ durumu satırı ve imza her zaman görünür. Dar pencerede menünün içeriğin üstüne açılması değişmez. — *Bitti:* Testte uzun içerik kaydırılınca menü aynı yerde; kısa pencerede ağ durumu ve imza görünüyor.

- [x] **F2-11t** · ARY · PR #99 · Başlıkta yerinde düzenlenen ad (TASARIM.md "İki yerden düzenlenen bilgiler" 3. madde): adın yanında her zaman görünen küçük kalem düğmesi; ada ya da kaleme basınca giriş kutusu açılır, Enter kaydeder, Esc vazgeçer, boş ad kabul edilmez. Kaydetme programdan verilir. — *Bitti:* Bileşen testinde bu davranışlar var.

**Paket F2-P4l** · ARY · Basit · Ret 0 · DMF / CEP etiketinin ipucu (KP-129): F2-11u (F2-P19 ile paralel; birleştiren Denetleme ajanı sıradaki paketi vermez)

- [x] **F2-11u** · ARY · PR #102 · Menşei kartındaki DMF / CEP etiketinin ipucu "DMF / CEP bağı" yerine "DMF / CEP bilgisi" olur (TASARIM.md "İki yerden düzenlenen bilgiler" 2); aynı dosyada eskiyen yorumlar düzeltilir. — *Bitti:* Bileşen testinde basılabilen etiketin ipucu "DMF / CEP bilgisi".

**Paket F2-P19** · KP · Basit · Ret 1 · İki yerden düzenlenen bilgiler ve sürüm 0.1.2: F2-56, F2-57, F2-58, F2-59 (F2-P18 ve F2-P4k birleşince başlar)

Tasarım: TASARIM.md "İki yerden düzenlenen bilgiler" (BT-043). Kayıt tektir; aynı anda değiştirme için ayrı test yazılmaz (Barbaros).

- [x] **F2-56** · KP · PR #101 · Tedarik'te Kategori ilk sütun olur; yeni satırda kategori listesi açık gelir, seçilince Malzeme / madde hücresine geçilir. Var olan kategori adı yazılınca uyarı TASARIM.md'deki yeni metinle çıkar. — *Bitti:* Testte sütun sırası, açık gelen liste ve uyarı metni doğru.
- [x] **F2-57** · KP · PR #101 · Referans ürünün sipariş durumu Bilgiler'den de düzenlenir (aynı bölüm, 1. madde). — *Bitti:* Testte iki yönde de değişiklik ötekinde görünüyor; siparişsiz üründe durum seçilince Tedarik'te bağlı tek satır açılıyor; durumu boş siparişte yeni satır açılmıyor.
- [x] **F2-58** · KP · PR #101 · Ürün adı kartın üst bandından düzenlenir (3. madde; kalem düğmesi F2-11t). — *Bitti:* Testte ad iki yerde ve Projeler tablosunda değişiyor; boş ad kabul edilmiyor; Esc vazgeçiyor.
- [x] **F2-59** · KP · PR #101 · DMF / CEP bilgisi menşei kartından düzenlenir (2. madde); paket ayarlarında sürüm 0.1.2 olur. Denetleme bu adımı kritik adım gibi inceler. — *Bitti:* Tablodaki her satırın testi var; sürüm 0.1.2.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Kart bağlı, bir alan değişti | Yalnızca o alan yazılır; Bilgiler tablosunda da değişir |
  | Kart bağlı değil, tabloda aynı adlı tek üretici var | Pencere onun bilgileriyle dolu açılır; Kaydet bağlar, yeni satır açılmaz |
  | Kart bağlı değil, aynı adlı birden çok satır var | Kullanıcı seçer; kendiliğinden bağlanmaz |
  | Kart bağlı değil, aynı ad yok | Kaydet'te tek satır açılır ve kart bağlanır |
  | "Bağ yok" kaydedildi | Yalnızca bağ kalkar; tablo satırı durur |
  | Aynı satıra iki kart bağlı | Pencerede ortak bilgi yazısı var; değişiklik iki kartta da görünür |
  | Kaydet'ten sonra Ctrl+Z | Açılan satır ve bağ birlikte geri alınır |
  | Vazgeç | Hiçbir şey yazılmaz |

- [x] **F2-60** · DEN · PR — · Sürüm isteği: `docs/SURUM.md` dosyasına 0.1.2 yazılır. — *Bitti:* `v0.1.2` Release'i zip ile oluştu; Barbaros'a deneme için bildirildi.

- [x] **F2-46a** · MIM · PR — · Zamanlama bulguları listesinin değerlendirilmesi (KARARLAR.md 23.12.2026 09:37): Liste, F2-46 denemesinin sonucuyla birlikte bir kez okunur. Yalnızca denemede gerçekten görülen ya da veri kaybı ihtimali olanlar Barbaros'a sunulur; ötekiler ihmal sınırı içinde kapanır. — *Bitti:* Liste değerlendirildi; Barbaros'un istediği düzeltme varsa yapıldı.
  - Sonuç (24.12.2026 14:18): DEVIR.md "Zamanlama bulguları" listesi boş, 0.1.1 denemesinde de veri kaybı görülmedi. Yapılacak düzeltme yok.
**Paket F2-P20** · KP · Kritik · Ret 0 · Değişikliğin bütün ekranlarda anında görünmesi: F2-61, F2-62, F2-63 (0.1.2 denemesi; Barbaros, 24.12.2026 15:46)

- [x] **F2-61** · KP · PR #105 · Bir ekranda değişen değer, ağa yazılmayı beklemeden aynı programın bütün ekranlarında (Projeler listesi, kartın üst bandı, bütün sekmeler, ilerleme ve Milestone hesapları) hemen görünür; kayıt arkada sürer, kapanışta beklenir. Program içinde değerlerin tek kaynağı olur, ekranlar kendi eski kopyalarından göstermez ve yazmaz. Kayıt, birleştirme ve kapanış kuralları değişmez. Testler yavaş ağ taklidiyle yapılır (yazma 0,6–2,5 sn, liste geç güncelleniyor). — *Bitti:* Tablodaki her satırın testi var; `npm run test:agir` geçiyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Projeler listesinde değer değişir, yazma bitmeden kart açılır | Kart yeni değeri gösterir |
  | Kartta ürün adı değişir, yazma bitmeden listeye dönülür | Liste yeni adı gösterir |
  | Kartta görev durumu değişir | Üst banttaki ilerleme, Milestone sekmesi ve listedeki yüzde hemen değişir |
  | Aynı bilgisayarda yazma bitmeden başka ekrandan başka alan değişir | İkisi de kaydedilir, soru çıkmaz |
  | Aynı bilgisayarda aynı alan arka arkaya iki ekrandan değişir | Son değer kalır, soru çıkmaz |
  | Durum değiştirildikten sonra doküman eklenir (Barbaros'un gördüğü) | Soru çıkmaz, ikisi de kaydedilir |
  | Yazma bitmeden arkadan ağ yenilemesi gelir | Ekrandaki yeni değer eskisine dönmez |
  | Ağa yazılamıyor | Yeni değer ekranda kalır, "Kaydedilmeyi bekliyor" görünür |
  | Başka bilgisayar aynı alanı değiştirmiş | Bugünkü çakışma sorusu çıkar |

- [x] **F2-62** · KP · PR #105 · Çakışma penceresinde iki seçenek tıklanamıyor, yalnızca "Sonra karar ver" çalışıyor. Neden bulunur ve düzeltilir; neden ortak bileşendeyse Arayüz ajanına yazılır. — *Bitti:* Testte pencere çalışan programın içinde açılıyor, iki seçenek de tıklanıp kaydediliyor; önceden "Sonra karar ver" denmiş soru yeniden açılıp yanıtlanabiliyor.
- [x] **F2-63** · KP · PR #105 · Program kapatılınca ikinci bir program açılmış gibi görünüyor ve kapanması bekleniyor. Neden bulunur. Kapanış yalnızca açık olan pencerede "Kaydediliyor…" gösterir, yeni pencere açılmaz; kaydedilecek bir şey yoksa program beklemeden kapanır. — *Bitti:* Testte kapanışta pencere sayısı artmıyor; bekleyen iş yokken kapanış beklemiyor.

**Paket F2-P21** · KP · Basit · Ret 1 · Birleşti (PR #108, 24.12.2026; DEN-157 düzeltmesinden sonra ONAY) · Tek giriş yeri ve sürüm 0.1.3: F2-64, F2-64a, F2-65, F2-66, F2-66a (F2-P20 birleşince başlar)

- [x] **F2-64** · KP · PR #108 · Projeler listesinde düzenlenen altı bilgi (Durum, Öncelik, Tür, Formülasyon, Analitik, Hedef bitiş) yalnızca listeden değişir; kartın üst bandında ve Bilgiler sekmesinde salt okunur görünür (Barbaros, 24.12.2026 15:46). Bilgiler'deki bu alanlara tıklanınca "Projeler listesinden değiştirilir." yazar. Analist ve öteki alanlar kartta düzenlenmeye devam eder. — *Bitti:* Testte altı alan kartta düzenlenemiyor, listeden değişince kartta yeni değer var.
- [x] **F2-64a** · KP · PR #108 · Ekranlarda "PM ilerleme" yerine "Milestone ilerleme" yazar (Barbaros, 24.12.2026 16:40; BT-050): Projeler sütunu, proje kartı, ipuçları, uyarılar. Dar sütunda başlık iki satıra bölünür. Hesap, veri alanlarının adları ve kayıtlı sütun ayarları değişmez. Ortak bileşende sabit yazı varsa Arayüz ajanına yazılır. — *Bitti:* Testte hiçbir ekranda "PM" yazısı yok; kayıtlı sütun ayarı korunuyor.
- [x] **F2-65** · KP · PR #108 · Referans ürün yalnızca Tedarik'ten girilir; Bilgiler'de salt okunur (TASARIM.md "Başka sekmede girilen bilgiler"). — *Bitti:* Testte Bilgiler'den düzenlenemiyor; Tedarik'ten eklenen ürün bütün bilgileriyle Bilgiler'de görünüyor; 0.1.2'de eklenmiş bağsız kayıt kaybolmuyor ve yeniden bağlanabiliyor.
- [x] **F2-66** · KP · PR #108 · DMF / CEP yalnızca Etkin Madde sekmesinden girilir; Bilgiler'de salt okunur (aynı bölüm). Paket ayarlarında sürüm 0.1.3 olur. — *Bitti:* F2-65'teki testlerin DMF / CEP karşılığı var; sürüm 0.1.3.
- [x] **F2-66a** · KP · PR #108 · Arada bir takılan geri alma testi (ARY-24): `kartGeriAlma.test.ts` "Bitti: her sekmede bir değişiklik ve bir silme geri alınıyor…" yaklaşık 10 denemede bir 30 saniyede bitmiyor. Neden bulunur: sorun yalnızca testteyse test, kayıt ya da geri alma kodunda bir bekleme varsa kod düzeltilir. 0.1.3 bundan önce yayımlanmaz. — *Bitti:* Test art arda 50 kez geçiyor; neden PR'da yazılı.
- [x] **F2-67** · DEN · PR — · Sürüm isteği: `docs/SURUM.md` dosyasına 0.1.3 yazılır. — *Bitti:* `v0.1.3` Release'i zip ile oluştu; Barbaros'a deneme için bildirildi.

- [ ] **F2-47** · MIM · PR — · Faz 2 hedef kontrolü ve arşiv. — *Bitti:* Rapor Baş tasarımcıya ve Barbaros'a gönderildi; Faz 2 arşivlendi.

## Faz 3 – Excel aktarımı `[ ]`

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

**Sıra (Denetleme ajanı için):** F3-P1 → F3-P2 → F3-P3 (RAP); birleşince sıradakini ver. F3-P4 (ARY) paralel yürür, birleşince yeni paket verme. F3-P5, hem F3-P3 hem F2-P21 birleşmişse verilir; ikincisini birleştiren ajan verir. Sonra F3-P6 (F3-P4 de birleşmiş olmalı) → F3-P7 → F3-P9 → F3-P8b → F3-P8c (F3-P8a da birleşmiş olmalı). F3-P8a (ARY) paralel yürür, birleşince yeni paket verme.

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

**Paket F3-P4** · ARY · Basit · Ret 0 · Aktarma ekranlarının ortak bileşenleri: F3-14, F3-15, F3-16, F3-16a

- [x] **F3-14** · ARY · PR #104 · Dosya bırakma kutusu (sürükleme, "Dosya seç", "Klasör seç") ve üç aşamalı başlık. — *Bitti:* Bileşen testleri var; görünüm çizime uyuyor.
- [x] **F3-15** · ARY · PR #104 · Eşleştirme satırı ve önizleme parçaları: proje listesi, soru kartı, uyarı listesi, açılır bölüm. — *Bitti:* Bileşen testleri var.
- [x] **F3-16** · ARY · PR #104 · Aktarım listesi: ilerleme, "Aktarıldı", "Aktarılamadı", "Yeniden dene", "Durdur". — *Bitti:* Bileşen testleri var; sarı ve kırmızı yan yana değil.

- [x] **F3-16a** · ARY · PR #104 · Çöp kutusu için ortak parçalar (TASARIM.md "Projeyi çöp kutusuna taşıma" 1, 2, 5, 7): seçim satırında ek düğme (tek seçimde de görünür), onay penceresinde ad listesi, kartın üstünde düğmeli bilgi şeridi. Var olan bileşen yetiyorsa yenisi yapılmaz. Kişi adı gösterilmez. — *Bitti:* Bileşen testleri var; kırmızı yok.

**Paket F3-P5** · KP · Kritik · Ret 0 · Aktarılan projenin yazılması: F3-17, F3-18

- [ ] **F3-17** · KP · PR — · Aktarım modelinden yeni proje oluşturma (`ortak/veri`). — *Bitti:* Tablodaki her satırın testi var.
- [ ] **F3-18** · KP · PR — · Aktarım modelini var olan projeye ekleme; tek işlem olarak geçmişe yazılır. — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yazma yarıda kaldı | Yarım proje listede görünmez, numarası yeniden kullanılmaz ("İlk kurulum ve yarım kalan proje") |
  | Yarıda kalan proje yeniden denendi | Tek tam proje oluşur |
  | Aktarılmış proje yeniden denendi | İkinci kez yazılmaz |
  | Ağ hata verdi ama dosya yazılmış | Yazılanlar okunup kontrol edilir, eksik olan yazılır |
  | Var olan projede alan dolu | Kullanıcı seçmedikçe değişmez |
  | Var olan projeyi bu sırada başkası değiştirmiş | Genel birleştirme kuralı geçerli; hiçbir değer sessizce ezilmez |

**Paket F3-P6** · KP · Basit · Ret 0 · Aktarma ekranları: F3-19, F3-20, F3-20a

- [ ] **F3-19** · KP · PR — · "Excel'den aktar" düğmesi ve Dosyalar ekranı (E1). — *Bitti:* Testte iki kutu, eşleştirme, ad düzeltme ve işlem seçimi çalışıyor.
- [ ] **F3-20** · KP · PR — · Önizleme ekranı (E2). — *Bitti:* Testte bu ekranda ağa hiçbir şey yazılmıyor; bakılmamış soru varsa onay çıkıyor.

- [ ] **F3-20a** · KP · PR — · Milestone sekmesinin üstünde "Product Management" yerine "Milestone" yazar (Barbaros, 24.12.2026 18:59). Yazı `ortak/arayuz/src/MilestoneSeridi.tsx` dosyasındadır; tek satır olduğu için ayrı Arayüz paketi açılmaz, Kullanıcı programı ajanı bu yazıyı değiştirebilir (Mimar'ın izni). — *Bitti:* Testte hiçbir ekranda "Product Management" yok.

**Paket F3-P7** · KP · Kritik · Ret 0 · Aktarım: F3-21, F3-22

- [ ] **F3-21** · KP · PR — · Aktarım ekranı: projeler sırayla yazılır, "Durdur" ve "Yeniden dene" (E3). Aktarım sürerken program kapatılırsa yazılmakta olan proje biter, kalanlar aktarılmaz. — *Bitti:* Testte bir projedeki hata ötekileri durdurmuyor; yeniden denemede çift proje oluşmuyor.
- [ ] **F3-22** · KP · PR — · Baştan sona test (DENETIM.md I5): boş ortak klasörde, yavaş ağ taklidiyle, uydurma dosyalarla tek, çift ve toplu aktarım. — *Bitti:* Aktarılan projeler kapatıp açınca eksiksiz.

**Paket F3-P9** · KP · Kritik · Ret 0 · Projeyi çöp kutusuna taşıma: F3-23, F3-24 (Barbaros onayladı, 24.12.2026 15:59; şirkette toplu aktarım denenmeden önce tamamlanır)

Tasarım: TASARIM.md "Projeyi çöp kutusuna taşıma". Kişi bilgisi hiçbir yere yazılmaz ve gösterilmez (HEDEF.md değişmez karar 5); yalnızca tarih ve saat.

- [ ] **F3-23** · KP · PR — · Çöp kutusu kaydı (`ortak/veri`): "çöpte" bölümü ve özetteki karşılığı; taşıma, toplu taşıma, geri yükleme. — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Proje çöpe taşındı | Klasör ve dosyalar yerinde; yalnızca yeni kayıt yazıldı |
  | Özet ile proje klasörü uyuşmuyor | Proje klasöründeki kayıt geçerli |
  | Toplu taşımada biri yazılamadı | O proje listede kalır ve bildirilir; ötekiler taşınır |
  | Biri taşırken öteki geri yükledi | Soru yok; geri yükleme geçerli |
  | Çöpteki projede yazılmamış değişiklik var | Değişiklik yazılır, proje çöpte kalır |
  | Geri yüklendi | Bütün bilgiler ve numara aynı |

- [ ] **F3-24** · KP · PR — · Ekranlar: seçili projeler için "Çöp kutusuna taşı", onay penceresi, "Geri al" ve Ctrl+Z, "Çöp kutusu" filtresi, "Geri yükle", çöpteki projenin salt okunur kartı; listelerden, sayılardan ve aktarımın "Programda var" denetiminden çıkarılması; Geçmiş kaydı. — *Bitti:* Testte toplu aktarılmış projeler tek işlemle çöpe taşınıp geri yükleniyor.

**F3-P8 · Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı** (BT-035, BT-051). Tasarım: TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı alanı" (aşağıda K). Üç pakettir.

**Paket F3-P8a** · ARY · Basit · Ret 0 · Ortak parçalar: F3-25, F3-26, F3-27 (F3-P4 birleşince başlar; paralel yürür)

- [x] **F3-25** · ARY · PR #107 · Bölümdeki "+" menüsü ve "Tablo ekle" penceresi (K, K1). — *Bitti:* Bileşen testleri var; aynı sütun adı kabul edilmiyor.
- [x] **F3-26** · ARY · PR #107 · "Sütun ekle" penceresi, tablo ve sütun menüleri, 10 sütun sınırı (K3, K5–K8). — *Bitti:* Bileşen testleri var.
- [x] **F3-27** · ARY · PR #107 · Dosya / bağlantı alanı: görünümü, menüsü ve üç seçenekli penceresi (K11, K14, K15). — *Bitti:* Bileşen testleri var; `http` ve `https` dışındaki adres kabul edilmiyor.

**Paket F3-P8b** · KP · Kritik · Ret 0 · Veri: F3-28, F3-29 (F3-P9 birleşince başlar)

- [ ] **F3-28** · KP · PR — · Kullanıcının tablo ve sütunlarının verisi, kalıcı kimlikle birleşmesi (K1–K10). Eski projeler dönüşüm gerektirmeden açılır; gerektiriyorsa önce Mimar'a yazılır. — *Bitti:* Tablodaki her satırın testi var.
- [ ] **F3-29** · KP · PR — · Dosya / bağlantı alanının verisi ve Dokümanlar ile bağı (K11–K15). — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | İki kişi aynı tabloya birer sütun ekledi | İkisi de kalır |
  | Biri sütunun adını değiştirdi, öteki değer girdi | İkisi de korunur |
  | Biri sütunu sildi, öteki değer girdi | Genel birleştirme kuralı; değer sessizce kaybolmaz |
  | Sütun ya da tablo silindi, sonra Ctrl+Z | Bütün değerler geri gelir |
  | 0.1.x ile oluşturulmuş proje açıldı | Hiçbir bilgi değişmez |
  | Alana bağlı doküman listeden kaldırıldı, sonra Ctrl+Z | Doküman ve bağ birlikte geri gelir |
  | Alandan "Kaldır" | Yalnızca alan boşalır, doküman listede kalır |

**Paket F3-P8c** · KP · Basit · Ret 0 · Ekranlar: F3-30, F3-31

- [ ] **F3-30** · KP · PR — · Bilgiler sekmesinde tablo ve sütun ekleme, düzenleme, sıralama, silme (K1–K9); satır işlemleri öteki tablolardaki gibi (K4). — *Bitti:* Testte kullanıcının tablosu ve hazır tabloya eklenen sütun kaydediliyor, kapatıp açınca duruyor.
- [ ] **F3-31** · KP · PR — · Dosya / bağlantı alanı ve sütunu; Dokümanlar listesinde yeri; internet adresi varsayılan tarayıcıda açılır (K11–K15). — *Bitti:* Testte üç seçenek de çalışıyor; program adrese kendisi bağlanmıyor.

**Sürüm ve deneme:** 0.2.0 (DEN), sonra Barbaros şirkette önce 1–2 gerçek projeyle, sonra toplu aktarımla dener. En sonda faz sonu hedef kontrolü ve arşiv (MIM).

## Faz 4 – Raporlar `[ ]`
Bu fazda raporlar şu sırayla yapılır: Milestone (birebir), Proje Raporu ve Durum PDF'i.

**Kapı açıldı (BT-049, 24.12.2026):** Barbaros üç raporun içeriğini ve görünümünü onayladı. Tasarım: TASARIM.md "Raporlar" (aşağıda R).

**Şablon (Barbaros, 24.12.2026 19:02):** Boşaltılmış MILESTONE.xlsx herkese açık repoda durabilir. Repoya konmadan önce ürün, kişi ve tarih değerleri ile dosya özelliklerindeki yazar ve şirket bilgisi silinir.

### Faz 4 adımları (KODLA: Barbaros, 24.12.2026 19:02)

Rapor içeriğini `ortak/raporlar` üretir; ekran, kayıt yeri ve PDF yazdırma kullanıcı programındadır. Testler uydurma projelerle yapılır. Alt projelerin ayrı sayfa olması (R Milestone 8) Faz 6'da, ana ve alt proje gelince yapılır. Raporlarda "PM" yazmaz.

**Paket F4-P1** · RAP · Kritik · Ret 1 · Milestone Raporu: F4-01, F4-02

- [x] **F4-01** · RAP · PR #111 · Boşaltılmış şablon `ortak/raporlar/` içine konur; şablonun hücrelerini XML düzeyinde doldurma (Faz 0'da denenen yöntem). — *Bitti:* Doldurulan hücreler dışında dosyanın içindeki bütün parçalar şablonla bayt bayt aynı; faz okları duruyor; formül kalmıyor.
- [x] **F4-02** · RAP · PR #111 · Adım, faz başlığı ve genel ilerleme değerleri (R Milestone 1–6). — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Adım tamamlandı | ✔ ve gerçekleşen tarih, siyah |
  | Tamamlandı, tarihi eksik | ✔ ve "Tarih yok" |
  | Tamamlanmadı | İşaret boş, planlanan tarih kırmızı; plan yoksa "—" |
  | Uygulanamaz | İşaret boş, "U.Y."; sayılara girmez |
  | Eşleştirilmemiş | İşaret boş, "—"; sayılara girer |
  | Fazın bütün adımları uygulanamaz | Faz başlığında "U.Y." |

**Paket F4-P2** · RAP · Basit · Ret 0 · Proje Raporu: F4-03, F4-04, F4-05, F4-06 (F3-P8c birleşmeden başlamaz)

- [ ] **F4-03** · RAP · PR — · Ortak görünüm: bant, renkler, tablo ve etiket biçimi, yazdırma ayarları. — *Bitti:* Testte sayfa ayarları ve renkler tasarımla aynı.
- [ ] **F4-04** · RAP · PR — · Proje Kartı sayfası; kullanıcının eklediği alan, tablo, sütun ve bölümler dahil (K16). — *Bitti:* Testte bütün bölümler sırasıyla var; boş tabloda "Kayıt yok"; silinen alan yok.
- [ ] **F4-05** · RAP · PR — · Görevler sayfası ve takvim. — *Bitti:* Testte sapma, uygulanamaz ve tarihsiz görev, ay sütunları ve bugünün çizgisi doğru.
- [ ] **F4-06** · RAP · PR — · Tedarik sayfası; etkin madde siparişleri dahil. — *Bitti:* Testte iki kaynaktan gelen siparişler tek tabloda, sayılar doğru.

**Paket F4-P3** · RAP · Basit · Ret 0 · Birleşti (PR #113, 24.12.2026) · Durum Raporu: F4-07, F4-08, F4-09

- [x] **F4-07** · RAP · PR #113 · Rapor verisi ve hazır özet cümleleri; gecikme ve ortalama kuralları. — *Bitti:* Testte R Durum 3 ve 4'teki her kural var.
- [x] **F4-08** · RAP · PR #113 · Genel özet sayfası. — *Bitti:* Testte sıra, kutular ve yinelenen tablo başlığı doğru.
- [x] **F4-09** · RAP · PR #113 · Proje sayfası ve alt bilgi. — *Bitti:* Testte bir proje bir sayfaya sığıyor; fazlası "ve N … daha" yazıyor; imza doğru.

**Paket F4-P4** · ARY · Basit · Ret 1 · Rapor ekranlarının ortak parçaları: F4-10

- [d] **F4-10** · ARY · PR #112 · Rapor kartı, "Rapor al" penceresi ve sonuç satırı (R Ortak 2, 3, 5). — *Bitti:* Bileşen testleri var.

**Paket F4-P5** · KP · Basit · Ret 0 · Rapor alma: F4-11, F4-12, F4-13, F4-14

- [ ] **F4-11** · KP · PR — · Raporlar menüsü ve ekranı; karttan ve seçim satırından "Rapor al". — *Bitti:* Testte üç yerden de doğru kapsamla açılıyor.
- [ ] **F4-12** · KP · PR — · Kayıt yeri, dosya adı ve sonuç (R Ortak 3–5). — *Bitti:* Testte var olan dosyanın üzerine yazılmıyor; son klasör hatırlanıyor; biri alınamazsa ötekiler alınıyor.
- [ ] **F4-13** · KP · PR — · Durum Raporu'nun PDF'e yazdırılması; yazı tipi gömülü. — *Bitti:* Windows testinde PDF oluşuyor, sayfa sayısı doğru.
- [ ] **F4-14** · KP · PR — · Baştan sona test: uydurma projelerle üç rapor, ağ varken ve yokken; arşiv ve çöp kuralları. — *Bitti:* Üç dosya açılıyor, ağ yokken uyarı yazısı çıkıyor.

**Sıra (Denetleme ajanı için):** F4-P1 → F4-P3 → F4-P2 (RAP); birleşince sıradakini ver. F4-P2, F3-P8c birleşmemişse verilmez. F4-P4 (ARY) paralel yürür, birleşince yeni paket verme. F4-P5 (KP), Faz 3'ün bütün KP paketleri ve F4-P1 – F4-P4 birleşince verilir. Faz 3 ve Faz 4 paralel yürür. Sonra sürüm 0.3.0 ve şirkette deneme.

## Faz 5 – Kontrol Paneli `[ ]`
Bu fazda şablon, ayarlar, sürüm, bakım, yedek, çöp kutusu, sağlık kontrolü, duyurular, hata kayıtları ve parola yapılır.

**Eski kayıtların silinmesi (DEN-143, 24.12.2026):** Silme işlevi (F1-10) yazıldı ama programda hiçbir yerden çağrılmıyor; ortak klasörde eski kayıtlar şimdilik birikir. Silmenin ne zaman ve hangi programda çalışacağı bu fazın bir adımı olur. Adımda şu durumun çözümü ve testi de bulunur: Uzun süre açılmamış projede eski yerel kopya üstünde yapılan değişikliğin dayandığı kayıt ağdan silinmişse değişiklik kaybolmadan kaydedilir. Veri kaybı riski olduğu için kritik adımdır.

**Plan öncesi kapı** (BT-018): Mimar Faz 5'i adımlara bölmeden önce Barbaros'a hatırlatır: "Kontrol Paneli ekranları tasarlanmalı." Barbaros Baş tasarımcıyı başlatır. Aşağıdaki açık soru (en yeni `son_proje_no` kaydı okunamazsa) da bu sırada cevaplanır. Ekranlar tasarlanmadan Faz 5 adımlara bölünmez.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Ağ yolunun sürümle dağıtılması: yol Kontrol Paneli'nde belirlenir, sürümle bağlantı ayarı dosyası olarak dağıtılır; kullanıcı programı yolu sormaz, ağ taraması yapmaz, ulaşamazsa uyarır. Faz 2'deki "dosya yoksa yolu bir kez sor" davranışı (F2-04, BT-021) bu fazda kaldırılır; bunun için bir adım yazılır.
- Yarı otomatik güncelleme (TASARIM.md "WebDAV kararları", 14.12.2026): Kontrol Paneli yeni sürümü ağa bir zip dosyası ve bir sürüm dosyası olarak yükler. Kullanıcı programı açılışta sürüm dosyasını okur ve "Yeni sürüm var" bildirimi gösterir; "İndir" düğmesi zip'i tarayıcıda açar, kullanıcı zip'i `C:\ARGE_Takip\` klasörüne açar. Program kendini otomatik güncellemez; çalışan EXE'nin yerini değiştirme yöntemi kullanılmaz. Eski sürüm yeni şemalı veriye yazmaz ve güncelleme ister.
- Son geçerli yedek otomatik olarak hiçbir zaman silinmez.
- Yedek konumu ağ klasöründen ayrı bir yer olarak seçilebilir.
- Kalıcı silme: Kontrol Paneli, çöp kutusundan kalıcı silmeden hemen önce `sistem\son_proje_no` kaydını o andaki en büyük numarayla yazar; yazamazsa silmez (TASARIM.md "Proje numarası kuralı").
- Açık soru (DEN-72, Baş tasarımcıya Faz 5'ten önce sorulacak): En yeni `son_proje_no` kaydı okunamıyorsa proje oluşturma durur. Kontrol Paneli yeni geçerli kaydı hangi değerle yazacak? Okunamayan kayıttaki numara bilinmediği için dört kaynağın en büyüğü kesin hesaplanamaz.

## Faz 6 – Görünümler `[ ]`
Bu fazda genel bakış, Kanban, Gantt, takvim, tedarik ekranı ile ana ve alt proje yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Görevler, Takvim, Dokümanlar ve Raporlar: bütün projeleri kapsayan ayrı menü modülleri. Kaynaklar, Patent ve DMF/CEP ayrı modül değildir, proje kartındadır.
- Genel Tedarik ekranının görünümü henüz çizilmedi (BT-020). Bu ekranı kullanan adımdan önce Mimar Baş tasarımcıya haber verir; görünüm TASARIM.md'ye yazılmadan o adım verilmez.
- Faz 2'de gösterilmeyen öğeler bu fazda eklenir: Kanban, Gantt ve Takvim sekmeleri, Görevler sekmesindeki "Gantt'ta göster".
- Ana ve alt proje arşivi: alt projeler tek tek arşivlenebilir; aktif alt projesi olan ana proje arşivlenirken uyarı çıkar; arşivlenen proje taşınmaz.

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.

**Fazın son adımı (KARARLAR.md 24.12.2026 10:05):** `docs/HATALAR.md` incelenir, dersler en az satırla Barbaros'a sunulur, onayladıkları belleğe kaydedilir (MIM).

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- İsteğe bağlı projeler arası bilgi kopyalama: seçilen alanlar önizleme ve onayla kopyalanır; dolu alanlar onaysız ezilmez.
