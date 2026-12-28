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

## Faz 2 – Kullanıcı programının çekirdeği `[x]`

Tamamlandı (21–24.12.2026; son sürüm 0.1.3). Adımlar, paketler ve kural tabloları: `docs/arsiv/faz2_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz2_hedef_kontrolu.md`. Barbaros 0.1.3'ü şirkette denedi, sorun görmedi (25.12.2026).

## Faz 3 – Excel aktarımı `[~]`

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

**Sıra (Denetleme ajanı için):** F3-P1 → F3-P2 → F3-P3 (RAP); birleşince sıradakini ver. F3-P4 (ARY) paralel yürür, birleşince yeni paket verme. F3-P5, hem F3-P3 hem F2-P21 birleşmişse verilir; ikincisini birleştiren ajan verir. Sonra F3-P6 (F3-P4 de birleşmiş olmalı) → F3-P6a → F3-P7 → F3-P9 → **F4-P6** → sürüm 0.2.0 (F4-P6'yı birleştiren ajan yayımlar, aynı anda F3-P8b'yi verir) → F3-P8b → F3-P8c (F3-P8a da birleşmiş olmalı) → F3-P10. F3-P8a (ARY) paralel yürür, birleşince yeni paket verme.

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

**Paket F3-P8b** · KP · Kritik · Ret 0 · Veri: F3-28, F3-29 (F4-P6 birleşince başlar)

- [~] **F3-28** · KP · PR — · Kullanıcının tablo ve sütunlarının verisi, kalıcı kimlikle birleşmesi (K1–K10). Eski projeler dönüşüm gerektirmeden açılır; gerektiriyorsa önce Mimar'a yazılır. — *Bitti:* Tablodaki her satırın testi var.
- [~] **F3-29** · KP · PR — · Dosya / bağlantı alanının verisi ve Dokümanlar ile bağı (K11–K15). — *Bitti:* Tablodaki her satırın testi var.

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

- [d] **F3-31b** · ARY · PR #128 · Dosya / bağlantı alanında "Doküman listeden kaldırılmış" hali (K19). — *Bitti:* Bileşen testi var; menüde "Aç" yok.

**Paket F3-P8c** · KP · Basit · Ret 0 · Ekranlar: F3-30, F3-31, F3-31a, F3-44

- [ ] **F3-30** · KP · PR — · Bilgiler sekmesinde tablo ve sütun ekleme, düzenleme, sıralama, silme (K1–K9); satır işlemleri öteki tablolardaki gibi (K4). — *Bitti:* Testte kullanıcının tablosu ve hazır tabloya eklenen sütun kaydediliyor, kapatıp açınca duruyor.
- [ ] **F3-31** · KP · PR — · Dosya / bağlantı alanı ve sütunu; Dokümanlar listesinde yeri; internet adresi varsayılan tarayıcıda açılır (K11–K15). — *Bitti:* Testte üç seçenek de çalışıyor; program adrese kendisi bağlanmıyor.
- [ ] **F3-31a** · KP · PR — · WebDAV klasöründeki 50.000.000 bayttan büyük doküman tıklanınca tarayıcıda açılır; eklerken kısa bilgi yazar (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 9; Barbaros denedi: 119 MB zip açılmıyor, küçük zip açılıyor). — *Bitti:* Testte sınırın altı ve üstü ile adresin hesaplanamadığı hal; gerçek ağ adresi repoda yok.
- [ ] **F3-44** · KP · PR — · Ağ yokken yapılan değişiklik, program kapatılıp ağ yokken yeniden açılınca da ekranda görünür (KP-157; kayıt kaybolmuyor, yalnızca eski değer gösteriliyordu). — *Bitti:* Testte kart, liste ve genel sayılar bekleyen değeri gösteriyor; ağ gelince yazılıyor ve iki kez yazılmıyor; önceki klasörün bekleyen kaydı görünmüyor; aynı alan ağ yokken iki ayrı açılışta değiştirilince son değer çakışma sorusu çıkmadan yazılıyor (DEN-189).

**Paket F3-P10** · KP · Kritik · Ret 0 · Ekran salt okunur olurken yarım kalan yazı: F3-42, F3-43 (F3-P8c birleşince başlar; tasarım: TASARIM.md "Ekran salt okunur olurken yarım kalan yazı", BT-074)

- [ ] **F3-42** · KP · PR — · Kutudaki yarım yazı (1, 2). — *Bitti:* Tablodaki her satırın testi var; ekranı salt okunur yapan beş halin (çöp kutusu, bakım, zorunlu güncelleme, Excel aktarımı, ortak klasör değişimi) hepsinde denendi. Zorunlu güncelleme henüz yapılmadıysa ortak salt okunur yolu üzerinden denenir ve PR'da yazılır.
- [ ] **F3-43** · KP · PR — · Açık ekleme pencereleri (3). — *Bitti:* Testte pencere kapanmıyor, kaydetme düğmesi soluk ve nedeni yazıyor, yazılanlar duruyor; salt okunurluk kalkınca düğme açılıyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Geçerli yazı, proje çöpe taşındı | Yazı kaydedilir, şeritte yazar; proje çöpte kalır |
  | Geçerli yazı, bakım açıldı | Bekleyen kayıt olur; bakım bitince yazılır |
  | Geçerli yazı, aynı alanı başkası değiştirdi | Çakışma sorulur, iki değer de kaybolmaz |
  | Yazı eski değerle aynı | Kayıt oluşmaz, şerit çıkmaz |
  | Geçersiz yazı | Kaydedilmez; metni şeritte durur, kullanıcı kapatınca gider |
  | Ortak klasör değişti | Yazı yeni klasöre yazılmaz; önceki klasörün bekleyen kaydı olur (F4-16) |

**Sürüm ve deneme:** 0.2.0, F4-P6 birleşince yayımlanır (DEN); Excel aktarımı, çöp kutusu ve klasör kimliği onda gelir. Barbaros şirkette dener, sonra bütün bilgisayarlar 0.2.0'a geçer ve hazır klasör kopyalanır (F4-15). F3-P8b, F3-P8c ve F3-P10 0.3.0'da çıkar. En sonda faz sonu hedef kontrolü ve arşiv (MIM).

## Faz 4 – Raporlar `[~]`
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

**Paket F4-P2** · RAP · Basit · Ret 0 · Birleşti (PR #114, 24.12.2026) · Proje Raporu: F4-03, F4-05, F4-06

- [x] **F4-03** · RAP · PR #114 · Ortak görünüm: bant, renkler, tablo ve etiket biçimi, yazdırma ayarları. — *Bitti:* Testte sayfa ayarları ve renkler tasarımla aynı.
- [x] **F4-05** · RAP · PR #114 · Görevler sayfası ve takvim. — *Bitti:* Testte sapma, uygulanamaz ve tarihsiz görev, ay sütunları ve bugünün çizgisi doğru.
- [x] **F4-06** · RAP · PR #114 · Tedarik sayfası; etkin madde siparişleri dahil. — *Bitti:* Testte iki kaynaktan gelen siparişler tek tabloda, sayılar doğru.

**Paket F4-P2a** · RAP · Basit · Ret 0 · Proje Raporu'nun kart sayfası ve bekleyen sipariş kuralı: F4-04, F4-04a, F4-04b (F3-P8c birleşmeden başlamaz)

- [ ] **F4-04** · RAP · PR — · Proje Kartı sayfası; kullanıcının eklediği alan, tablo, sütun ve bölümler dahil (K16). — *Bitti:* Testte bütün bölümler sırasıyla var; boş tabloda "Kayıt yok"; silinen alan yok.

- [ ] **F4-04a** · RAP · PR — · Raporlar bekleyen siparişi F3-20b'deki, süre ve sapmayı F3-20c ve F3-20d'deki ortak işlevle hesaplar (BT-056, BT-058, BT-060). — *Bitti:* Testte elle yazılmış durum Durum Raporu'nda görünüyor; rapor ve program sayısı aynı.
- [ ] **F4-04b** · RAP · PR — · Excel aktarımında "Süre Referansı" sayfası atlanır, not üretmez (TASARIM.md "Atlananlar"; RAP-19: 12, DEN-183). — *Bitti:* Testte bu sayfadan hiçbir not gelmiyor; öteki sayfaların notları değişmiyor.

**Paket F4-P3** · RAP · Basit · Ret 0 · Birleşti (PR #113, 24.12.2026) · Durum Raporu: F4-07, F4-08, F4-09

- [x] **F4-07** · RAP · PR #113 · Rapor verisi ve hazır özet cümleleri; gecikme ve ortalama kuralları. — *Bitti:* Testte R Durum 3 ve 4'teki her kural var.
- [x] **F4-08** · RAP · PR #113 · Genel özet sayfası. — *Bitti:* Testte sıra, kutular ve yinelenen tablo başlığı doğru.
- [x] **F4-09** · RAP · PR #113 · Proje sayfası ve alt bilgi. — *Bitti:* Testte bir proje bir sayfaya sığıyor; fazlası "ve N … daha" yazıyor; imza doğru.

**Paket F4-P4** · ARY · Basit · Ret 1 · Birleşti (PR #112, 24.12.2026) · Rapor ekranlarının ortak parçaları: F4-10

- [x] **F4-10** · ARY · PR #112 · Rapor kartı, "Rapor al" penceresi ve sonuç satırı (R Ortak 2, 3, 5). — *Bitti:* Bileşen testleri var.

**Paket F4-P5** · KP · Basit · Ret 0 · Rapor alma: F4-11, F4-12, F4-13, F4-14

- [ ] **F4-11** · KP · PR — · Raporlar menüsü ve ekranı; karttan ve seçim satırından "Rapor al". — *Bitti:* Testte üç yerden de doğru kapsamla açılıyor.
- [ ] **F4-12** · KP · PR — · Kayıt yeri, dosya adı ve sonuç (R Ortak 3–5). — *Bitti:* Testte var olan dosyanın üzerine yazılmıyor; son klasör hatırlanıyor; biri alınamazsa ötekiler alınıyor.
- [ ] **F4-13** · KP · PR — · Durum Raporu'nun PDF'e yazdırılması; yazı tipi gömülü. — *Bitti:* Windows testinde PDF oluşuyor, sayfa sayısı doğru.
- [ ] **F4-14** · KP · PR — · Baştan sona test: uydurma projelerle üç rapor, ağ varken ve yokken; arşiv ve çöp kuralları. — *Bitti:* Üç dosya açılıyor, ağ yokken uyarı yazısı çıkıyor.

**Paket F4-P6** · KP · Kritik · Ret 0 · Birleşti (PR #127, 28.12.2026) · Ortak klasör değişince yerel bilgiler karışmaz: F4-16, F4-17, F4-17a, F4-18 (KP-150; tasarım: TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler"; F3-P9'dan hemen sonra, 0.2.0'dan önce)

- [x] **F4-16** · KP · PR #127 · Klasör kimliği; yerel kopya, bekleyen kayıtlar, yazılan kayıtlar ve geri alma bilgisi kimliğe göre ayrı tutulur (1–4). — *Bitti:* Tablodaki her satırın testi var; `deneme/mim-119-klasor-degisimi` dalındaki iki test geçiyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Bağlantı başka klasöre çevrildi, bekleyen kayıt var | Kayıt yeni klasöre yazılmaz ve silinmez |
  | Bağlantı başka klasöre çevrildi, iki klasörde de P-0001 var | Eski klasörün projesi ekranda hiç görünmez |
  | Aynı klasörün başka yazılışı (sürücü harfi, ağ yolu) | Başka klasör sayılmaz; bekleyen kayıtlar yazılır |
  | Klasöre ulaşılamıyor, hangi klasör olduğu bilinmiyor | Hiçbir kayıt yazılmaz, bekler |
  | Önceki sürümden kalan yerel bilgiler, klasör değişmedi | Hiçbir bilgi kaybolmaz |
  | İki bilgisayar aynı anda kimlik yazdı, öteki kayıt 2–4 sn geç göründü | İkisi de sonunda aynı kimliği kullanır; o arada yazılan ve bekleyen kayıtlar kaybolmaz |
  | Eski klasöre yeniden bağlanıldı | Ayrılmış kayıtlar o klasöre gönderilir |

- [x] **F4-17** · KP · PR #127 · Önceki klasöre yazılamamış kayıtların şeridi, "Göster" listesi ve "Kopyala" (5). — *Bitti:* Testte sayı ve liste doğru; bekleyen kayıt yoksa hiçbir şey görünmüyor.
- [x] **F4-17a** · KP · PR #127 · Excel aktarımında geldiği belli ama tarihi yazmayan sipariş projeye "Temin edildi" yazılır (`ortak/veri` siparişin durumunu yalnızca tarihlerden hesaplıyor; BT-070, RAP-27). — *Bitti:* Testte önizleme ile projeye yazılan durum aynı; sonradan girilen tarih durumu bozmuyor; var olan satırda kullanıcının elle yazdığı durum sorusuz değişmiyor; önizlemedeki durum sorusunda "Dosyadaki" seçilince o durum projeye yazılıyor (DEN-183).
- [x] **F4-18** · KP · PR #127 · Paket ayarlarında sürüm 0.2.0. — *Bitti:* Derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

**Paket F4-P6a** · ARY · Basit · Ret 0 · Birleşti (PR #126, 28.12.2026) · F4-17b (KP-155; F4-17 bunu bekliyor, öncelikli. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F4-17b** · ARY · PR #126 · Bilgi penceresi (geniş, içeriği kayan) ve `BasitTablo`nun dışa açılması. — *Bitti:* Bileşen testi var; uzun listede başlık ve düğmeler yerinde kalıyor.

**İlk yükleme** (Barbaros'un kararları, 25.12.2026 09:10 ve 10:15; RAP-21) · RAP · F4-15. Hazırlık şimdi başlar, kopyalama 0.2.0 ile yapılır.

- [~] **F4-15** · RAP · PR — · **Hazırlık (şimdi):** Ajan, Claude projesindeki RAR'dan her projeyi okur, gördüğü hataları ve emin olmadıklarını Barbaros'a sohbette sorar, yanıtlara göre düzeltir. Düzeltmeler ayrı tutulur; bir Excel sonradan değişirse yalnızca o proje yeniden okunur, yanıtlar yeniden sorulmaz. **Üretim:** Klasör programın kayıt işleviyle üretilir. **Kopyalama (0.2.0):** Yeni ve boş bir ortak klasöre, kendi kimliğiyle; deneme klasörü olduğu gibi kalır, `kisi_listesi` Barbaros'un verdiği rollerle hazır klasörün içinde gelir, ayrıca kopyalanmaz (MIM-125). Bütün bilgisayarlar 0.2.0'a geçmeden ortak klasör değiştirilmez (BT-069). — *Bitti:* Klasör 0.2.0'da açılıyor, kapatılıp yeniden açılıyor; her dolu hücre ekrandaki bilgiyle karşılaştırıldı; sorular yanıtlandı; yeni proje sıradaki numarayı alıyor. Dosyalar, klasör ve içlerindeki bilgiler repoya yazılmaz.

**Sıra (Denetleme ajanı için):** F4-P1 → F4-P3 → F4-P2 (RAP); birleşince sıradakini ver. F4-P2a, F3-P8c birleşince verilir; F3-P8c'yi birleştiren ajan F3-P10 (KP) ile birlikte verir. F4-P4 (ARY) paralel yürür, birleşince yeni paket verme. F4-P5 (KP), Faz 3'ün bütün KP paketleri ve F4-P1 – F4-P4 birleşince verilir. F4-P6 öne alındı, sırası Faz 3'te. Faz 3 ve Faz 4 paralel yürür. Sonra sürüm 0.3.0 ve şirkette deneme.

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

## Faz 6 – Görünümler `[ ]`
Bu fazda genel bakış, Kanban, Gantt, takvim, tedarik ekranı ile ana ve alt proje yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Görevler, Takvim, Dokümanlar ve Raporlar: bütün projeleri kapsayan ayrı menü modülleri. Kaynaklar, Patent ve DMF/CEP ayrı modül değildir, proje kartındadır.
- Genel Tedarik ekranının görünümü henüz çizilmedi (BT-020). Bu ekranı kullanan adımdan önce Mimar Baş tasarımcıya haber verir; görünüm TASARIM.md'ye yazılmadan o adım verilmez.
- Faz 2'de gösterilmeyen öğeler bu fazda eklenir: Kanban, Gantt ve Takvim sekmeleri, Görevler sekmesindeki "Gantt'ta göster".
- Ana ve alt proje arşivi: alt projeler tek tek arşivlenebilir; aktif alt projesi olan ana proje arşivlenirken uyarı çıkar; arşivlenen proje taşınmaz.
- Ana proje seçiminde çöpteki projeler görünmez; ana projesi çöpte olan alt projede adın yanında "(çöp kutusunda)" yazar (TASARIM.md "Projeyi çöp kutusuna taşıma" 6; DEN-185. Ana proje seçme ekranı bu fazda geldiği için F3-24'te yapılmadı).

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.

**Fazın son adımı (KARARLAR.md 24.12.2026 10:05):** `docs/HATALAR.md` incelenir, dersler en az satırla Barbaros'a sunulur, onayladıkları belleğe kaydedilir (MIM).

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- İsteğe bağlı projeler arası bilgi kopyalama: seçilen alanlar önizleme ve onayla kopyalanır; dolu alanlar onaysız ezilmez.
