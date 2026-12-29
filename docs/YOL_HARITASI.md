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

**Güncel sıra (Denetleme ajanı için; üç fazın tek sırası, Mimar 28.12.2026 13:28):**

1. **Kullanıcı programı ajanı:** F3-P8c → *sürüm 0.2.1* → F3-P10 → **F3-P11** → F4-P8 (F4-P7 de birleşmiş olmalı) → **F3-P12** → F4-P12 → F4-P9 → F4-P5 → *sürüm 0.3.0* (F4-P2a, F4-P2b ve F4-P10 da birleşmiş olmalı; sonuncuyu birleştiren ajan yayımlar).
2. **F3-P8c'yi birleştiren ajan:** Sürüm 0.2.1'i yayımlar; F3-P10'u (KP) verir. F4-P2a'yı Mimar verdi (MIM-136).
3. **Raporlama ajanı:** F4-P2a → F4-P2b → F4-P10 (F4-P9 da birleşmiş olmalı; ikincisini birleştiren ajan verir). F4-P11'i yalnızca Mimar verir.
4. **Arayüz ajanı:** F4-P7 paralel (MIM-135); birleştiren ajan yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar. F5-P7 de paralel (MIM-137).
5. **0.3.0'dan sonra durulur.** F5-P3 → F5-P5 → F5-P11 → F5-P10 → F5-P9 (F5-P7 ve F5-P8 de birleşmiş olmalı) → sürüm 0.4.0 sırasını, yedeğin şirkette çalıştığı görülünce Mimar başlatır. F5-P8 (RAP), F4-P10'dan sonra verilir.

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

**Proje Raporu Excel'de çalışır (Barbaros, 28.12.2026 14:38; BT-086):** Tasarım: TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması" (aşağıda E). Çalışan dosya 0.3.0'da, geri aktarma 0.4.0'da (F5-P7 – F5-P9). Milestone Raporu ve Durum Raporu değişmez. Barbaros örneği gerçek Excel'de denedi, çalışıyor (14:46). **Bu işin bütün paketlerinde (F4-P2a, F4-P2b, F4-P10, F5-P8) Bitti koşulu:** PR'da uydurma verili üç proje (boş; uygulanamaz görevli; kullanıcının tablosu ve görevi olan) için üretilmiş Excel dosyaları bulunur, Denetleme ajanı bunları açıp kontrol eder (DENETIM.md H10, E 19).

**Paket F4-P2a** · RAP · Basit · Ret 0 · Birleşti (PR #135, 28.12.2026) · Proje Raporu'nun kart sayfası ve gizli bilgiler: F4-04, F4-34, F4-04a, F4-04b

- [x] **F4-04** · RAP · PR #135 · Proje Kartı sayfası; kullanıcının eklediği alan, tablo, sütun ve bölümler dahil (K16); her alan ayrı hücrede (E8), hesaplanan hücreler gri formül (E1, E2, E7). — *Bitti:* Testte bütün bölümler sırasıyla var; boş tabloda "Kayıt yok"; silinen alan yok; iki bilgi tek hücrede birleşmiyor; formülün sonucu programdaki değerle aynı.
- [x] **F4-34** · RAP · PR #135 · Gizli sayfa ve kimlik sütunları: biçim sürümü, ortak klasör, proje ve satır kimlikleri, raporun alındığı andaki değerler (E9); üç sayfanın hepsi için. — *Bitti:* Testte dosya geri okunup her satırın kimliği ve her düzenlenebilir hücrenin ilk değeri bulunuyor (0.3.0 ile alınan dosya 0.4.0'da aktarılabilsin diye); ağ yolu yok.

- [x] **F4-04a** · RAP · PR #135 · Raporlar bekleyen siparişi F3-20b'deki, süre ve sapmayı F3-20c ve F3-20d'deki ortak işlevle hesaplar (BT-056, BT-058, BT-060). — *Bitti:* Testte elle yazılmış durum Durum Raporu'nda görünüyor; rapor ve program sayısı aynı.
- [x] **F4-04b** · RAP · PR #135 · Excel aktarımında "Süre Referansı" sayfası atlanır, not üretmez (TASARIM.md "Atlananlar"; RAP-19: 12, DEN-183). — *Bitti:* Testte bu sayfadan hiçbir not gelmiyor; öteki sayfaların notları değişmiyor.

**Paket F4-P3** · RAP · Basit · Ret 0 · Birleşti (PR #113, 24.12.2026) · Durum Raporu: F4-07, F4-08, F4-09

- [x] **F4-07** · RAP · PR #113 · Rapor verisi ve hazır özet cümleleri; gecikme ve ortalama kuralları. — *Bitti:* Testte R Durum 3 ve 4'teki her kural var.
- [x] **F4-08** · RAP · PR #113 · Genel özet sayfası. — *Bitti:* Testte sıra, kutular ve yinelenen tablo başlığı doğru.
- [x] **F4-09** · RAP · PR #113 · Proje sayfası ve alt bilgi. — *Bitti:* Testte bir proje bir sayfaya sığıyor; fazlası "ve N … daha" yazıyor; imza doğru.

**Paket F4-P4** · ARY · Basit · Ret 1 · Birleşti (PR #112, 24.12.2026) · Rapor ekranlarının ortak parçaları: F4-10

- [x] **F4-10** · ARY · PR #112 · Rapor kartı, "Rapor al" penceresi ve sonuç satırı (R Ortak 2, 3, 5). — *Bitti:* Bileşen testleri var.

**Paket F4-P2b** · RAP · Basit · Ret 0 · Birleşti (PR #137, 28.12.2026) · Görevler ve Tedarik sayfaları Excel'de çalışır: F4-35, F4-36, F4-37 (F4-P2a birleşince)

- [x] **F4-35** · RAP · PR #137 · Görevler: "Öncül görev no" sütunu ve formüller (E2, E3); Tedarik sayıları. — *Bitti:* Testte her formülün dosyadaki sonucu programın hesabıyla aynı; süre, öncül ve tarih değiştirilip yeniden hesaplanınca da aynı.
- [x] **F4-36** · RAP · PR #137 · Kendiliğinden yenilenen takvim, bugün çizgisi ve geciken tarihler (E4). — *Bitti:* Testte tarih değişince boyanan hücreler doğru.
- [x] **F4-37** · RAP · PR #137 · Açılır listeler, tarih denetimi, "Excel'de eklenen görevler" ve uzayan Tedarik tablosu (E5, E6). — *Bitti:* Testte yeni satırın formülleri çalışıyor; yazdırma alanı değişmiyor; makro, koruma ve parola yok.

**Paket F4-P5** · KP · Basit · Ret 0 · Rapor alma: F4-11, F4-12, F4-13, F4-14, F4-19, F4-40

- [ ] **F4-11** · KP · PR — · Raporlar menüsü ve ekranı; karttan ve seçim satırından "Rapor al". — *Bitti:* Testte üç yerden de doğru kapsamla açılıyor.
- [ ] **F4-12** · KP · PR — · Kayıt yeri, dosya adı ve sonuç (R Ortak 3–5); `projeRaporu` işlevine projenin ve ortak klasörün kimliği verilir, ağ yolu verilmez (RAP-32). — *Bitti:* Testte var olan dosyanın üzerine yazılmıyor; son klasör hatırlanıyor; biri alınamazsa ötekiler alınıyor.
- [ ] **F4-13** · KP · PR — · Durum Raporu'nun PDF'e yazdırılması; yazı tipi gömülü. — *Bitti:* Windows testinde PDF oluşuyor, sayfa sayısı doğru.
- [ ] **F4-14** · KP · PR — · Baştan sona test: uydurma projelerle üç rapor, ağ varken ve yokken; arşiv ve çöp kuralları. İlerleme yüzdesinde tam yarımlar yukarı yuvarlanır (23 / 40 → %58; RAP-32). — *Bitti:* Üç dosya açılıyor, ağ yokken uyarı yazısı çıkıyor; 1–200 görevin bütün oranlarında program ile Excel aynı yüzdeyi gösteriyor.
- [ ] **F4-40** · KP · PR — · Kişisel Ayarlar'da "Ortak klasör" bölümü ve "Değiştir" (Ortak klasörün hatırlanması 6; Barbaros onayladı, 28.12.2026 15:31). Ekran menüde yoksa bu bölümle açılır. — *Bitti:* Testte ağ varken ve yokken klasör değişiyor; değiştirme F4-39'daki denetimden geçiyor; bekleyen kayıtlar F4-16'daki kurala uyuyor.
- [ ] **F4-19** · KP · PR — · Paket ayarlarında sürüm 0.3.0. — *Bitti:* Derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

**Barbaros'un gerçek projelerle ilk istekleri (28.12.2026 12:41 ve 12:54; çizimler onaylı, 13:25; BT-083, BT-085).** Tasarım: TASARIM.md "Projeler listesinde tür ve filtre", "Proje özetinin satırın altında açılması", "Proje Durumu ve Açıklamalar", "Etkin madde kartı: API etiketi ve iki uzun alan", "'Excel'den aktarılan notlar'ın yerlerine taşınması", "Program simgesi".

**Paket F4-P7** · ARY · Basit · Ret 0 · Birleşti (PR #134, 28.12.2026) · Ortak bileşenler: F4-20, F4-21, F4-22, F4-23, F4-24

- [x] **F4-20** · ARY · PR #134 · Açılır filtre düğmesi: çoklu seçim, sayılar, arama kutusu, "Temizle" (Tür ve filtre 6, 7). — *Bitti:* Bileşen testi var; klavyeyle kullanılıyor.
- [x] **F4-21** · ARY · PR #134 · Listede satırın altında açılan özet alanı (Özet 1–5). — *Bitti:* Bileşen testi var; tıklanan satır kaymıyor; kopyalama ve seçime girmiyor.
- [x] **F4-22** · ARY · PR #134 · Ad altındaki tür yazısı ve seçenek listesi, "Başka tür yazın" (Tür 1–4). — *Bitti:* Bileşen testi var; kalem simgesi yok; tıklamak özeti açmıyor.
- [x] **F4-23** · ARY · PR #134 · Boşken küçük düğmeye dönen metin kutusu; "API" etiketi. — *Bitti:* Bileşen testi var.
- [x] **F4-24** · ARY · PR #134 · Program simgesi dosyalarının logo klasörüne alınması. — *Bitti:* `.ico` 16–256 boyutlarını taşıyor.

**Paket F4-P8** · KP · Basit · Ret 0 · Birleşti (PR #143, 29.12.2026) · Projeler listesi ve simge: F4-25, F4-26, F4-27, F4-28, F3-48, F4-42 (F4-P7 birleşince)

- [x] **F4-25** · KP · PR #143 · Tür, proje adının altında; ayrı sütun kalkar; "İyileştirme" eklenir (Tür 1–5). — *Bitti:* Testte listeden seçme, serbest yazma ve boşaltma çalışıyor; kayıtlı türler değişmiyor.
- [x] **F4-26** · KP · PR #143 · Filtre satırı ve "Çöp kutusu" düğmesi (Filtre 6–8). — *Bitti:* Testte sayılar doğru, menüler birlikte süzüyor, seçim yeniden açılınca duruyor; geri yükleme çalışıyor.
- [x] **F4-27** · KP · PR #143 · Özetin satırın altında açılması. — *Bitti:* Testte sıralama, filtre, çöpe taşıma, yenileme ve karttan dönüş halleri doğru.
- [x] **F4-28** · KP · PR #143 · EXE, pencere ve görev çubuğu simgesi. — *Bitti:* Windows derlemesinde EXE'nin simgesi yeni dosyadan geliyor.
- [x] **F3-48** · KP · PR #143 · "Dosya / bağlantı" penceresinde 50 MB notu gri yazıyla ve seçilen saklamaya göre (KP-167; F3-47'yi kullanır, F5-P7 birleşmemişse sonraki pakete kalır). — *Bitti:* Testte iki saklama için not doğru.
- [-] **F4-41** · Sürüm 0.2.2 iptal (Barbaros, 28.12.2026 15:54: 0.3.0 beklenebilir).
- [x] **F4-42** · KP · PR #143 · Hata (Barbaros, 28.12.2026 15:54, 0.2.1): Sayfa en alttayken bir projeye tıklanınca sayfa yukarı kayıyor ve aradaki bir dizi proje birlikte seçiliyor. Olası neden (doğrulanmadı): özet değişirken sayfanın boyu kısalıyor, fare basılıyken satırlar imlecin altından kayıyor ve sürükleyerek seçme sanılıyor. — *Bitti:* Hata önce 0.2.1'deki düzende testle üretildi; F4-27'den sonra sayfanın başında, ortasında ve en altında tıklanan tek satır seçiliyor, sayfa kaymıyor; bilerek sürükleyerek seçme çalışıyor. Neden ortak tablodaysa Arayüz ajanına yazılır.

**Paket F4-P12** · KP · Kritik · Ret 0 · Ortak klasörün hatırlanması ve seçimin denetlenmesi: F4-38, F4-39 (0.3.0; MIM-138, BT-093; TASARIM.md aynı adlı bölüm)

- [~] **F4-38** · KP · PR — · Bağlanılan yol bilgisayardaki yerel klasörde de saklanır (1); `docs/YEDEKTEN_DONUS.md` 50. satırdaki "`baglanti.json` dosyasını silin" adımı buna göre düzeltilir. — *Bitti:* Testte yeni sürüm boş klasöre açılınca soru çıkmıyor; hatırlanan yola ulaşılamıyorsa yeniden sorulmuyor.
- [~] **F4-39** · KP · PR — · Seçilen klasörün denetlenmesi (2–5; 6. madde F4-40'ta). — *Bitti:* Tasarımdaki tablonun her satırının testi var; karar verilene kadar seçilen klasöre ve ayara hiçbir şey yazılmadığı gösterildi; bir üst, iki üst ve bir alt klasör denendi; önceden yanlış kaydedilmiş yol açılışta yakalanıyor.

**Paket F4-P9** · KP · Kritik · Ret 0 · Yeni bilgi alanları: F4-29, F4-30

- [ ] **F4-29** · KP · PR — · "Etkin madde siparişi" ve "Patent" açıklama kutuları (tarihi, önceki açıklamaları). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F4-30** · KP · PR — · Etkin madde kartında "Açıklama" ve "Farmakope ve analitik metot"; "API" etiketi. — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Var olan projede bu alanların kaydı yok | Boş görünür; açmakla hiçbir kayıt yazılmaz |
  | 0.2.x sürümü aynı bölüme yazar | Yeni alanlardaki bilgi kaybolmaz (yazamıyorsa kullanıcıya bildirilir) |
  | İki kişi aynı anda iki ayrı kutuya yazar | İkisi de kalır |
  | İki kişi aynı kutuya yazar | Çakışma sorulur |
  | Kutu boşaltılır | Eski yazı "Önceki açıklamalar"da durur |

**Paket F4-P10** · RAP · Basit · Ret 0 · Yeni alanlar raporlarda ve Excel aktarımında: F4-31, F4-32 (F4-P2a ve F4-P9 birleşince)

- [ ] **F4-31** · RAP · PR — · Proje Raporu ve Durum Raporu'nda dört açıklama kutusu; Proje Raporu'nda etkin maddenin iki uzun alanı. — *Bitti:* Testte dolu olanlar yazılıyor, boşlar yer kaplamıyor.
- [ ] **F4-32** · RAP · PR — · Excel aktarımı notları yeni yerlerine yazar (Taşıma tablosu; 6). — *Bitti:* Tablodaki her türün testi var; yeri belirlenemeyen satır notlarda kalıyor.

**Paket F4-P11** · RAP · Kritik · Ret 0 · Gerçek projelerdeki notların taşınması: F4-33 (0.3.0 Barbaros'ta kurulunca; paketi Mimar verir; PR yok, sonuç Barbaros'a sohbette)

- [ ] **F4-33** · RAP · PR — · Barbaros'un verdiği güncel klasör kopyasından yalnızca yeni revizyon dosyaları üretilir (Taşıma 1–5). — *Bitti:* Tablodaki satırlar önce kopyada denendi; var olan hiçbir dosya değişmedi; Barbaros sonucu programda gördü. Hiçbir gerçek bilgi repoya yazılmaz.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Barbaros hedef alanı doldurmuş | Onunki korunur; metinde altına eklenir, tek değerde sorulur |
  | Kopya alındıktan sonra programda değişiklik yapılmış | Olağan birleştirme; değişiklik kaybolmaz |
  | Dosyaların yalnızca bir kısmı kopyalandı | Program açılır; kalanlar sonra eklenebilir, bilgi iki kez yazılmaz |
  | Aynı dosyalar yeniden kopyalandı | Hiçbir şey değişmez |
  | Notu olmayan proje | Kaydına dokunulmaz |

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

- [x] **F4-15** · RAP · PR — · (Barbaros yeni klasöre geçti, 14 proje görünüyor; 28.12.2026 12:54.) **Hazırlık (şimdi):** Ajan, Claude projesindeki RAR'dan her projeyi okur, gördüğü hataları ve emin olmadıklarını Barbaros'a sohbette sorar, yanıtlara göre düzeltir. Düzeltmeler ayrı tutulur; bir Excel sonradan değişirse yalnızca o proje yeniden okunur, yanıtlar yeniden sorulmaz. **Üretim:** Klasör programın kayıt işleviyle üretilir. **Kopyalama (0.2.0):** Yeni ve boş bir ortak klasöre, kendi kimliğiyle; deneme klasörü olduğu gibi kalır, `kisi_listesi` Barbaros'un verdiği rollerle hazır klasörün içinde gelir, ayrıca kopyalanmaz (MIM-125). Bütün bilgisayarlar 0.2.0'a geçmeden ortak klasör değiştirilmez (BT-069). Program şu an yalnızca Barbaros'un bilgisayarında kurulu (28.12.2026 08:57); öteki bilgisayarlara 0.2.0 ya da sonrası, geçişten sonra doğrudan yeni klasörle kurulur. — *Bitti:* Klasör 0.2.0'da açılıyor, kapatılıp yeniden açılıyor; her dolu hücre ekrandaki bilgiyle karşılaştırıldı; sorular yanıtlandı; yeni proje sıradaki numarayı alıyor. Dosyalar, klasör ve içlerindeki bilgiler repoya yazılmaz.

**Sıra:** Faz 3 bölümünün başındaki "Güncel sıra".

## Faz 5 – Yedek ve temizlik `[~]`
Bu fazda kullanıcı programına günlük yedek, dokümanların ikinci yere yedeği ve eski kayıtların otomatik temizliği eklenir.

**Karar (Barbaros, 28.12.2026 08:35 ve 08:43):** Kontrol Paneli yapılmayacak. F5-01 – F5-29 iptal (`docs/arsiv/faz5_kontrol_paneli_plani.md`). Tasarım: TASARIM.md "Günlük yedek ve otomatik temizlik" (aşağıda Y).

**KODLA: Barbaros, 28.12.2026 08:55** (yedek 0.3.0'a girecek şekilde).

**Neden iki sürüm (Mimar):** Yedek, gerçek verinin yanında bir an önce olmalı; bu yüzden F5-P1 ve F5-P2 0.3.0'a girer. Temizlik dosya sildiği için yedeğin şirkette çalıştığı görülmeden açılmaz, 0.4.0'da çıkar. F5-33 temizlikten bir sürüm önce bütün bilgisayarlara dağıtılmış olmalıdır; yoksa eski sürümlü program silinen dosyada hata verebilir.

**Büyük dosya (Barbaros denedi, 25.12.2026):** Program 119 MB'lık dosyayı ağa yazabildi, ama ağdan geri okuyamadı; küçük zip açıldı. Olası neden: Windows'un WebDAV istemcisi varsayılan olarak 50.000.000 bayttan büyük dosyayı indirmez (tam sınır ölçülmedi). Doğrulamak için geri okunan yedek zip'i bu sınırın altında kalmalıdır.

### Faz 5 adımları (Mimar, 28.12.2026 08:50)

**Paket F5-P1** · KP · Kritik · Ret 0 · Günlük yedek: F5-30, F5-31 (0.3.0)

- [x] **F5-30** · KP · PR #131 · Günlük yedeğin alınması, geri okunup doğrulanması (Y Günlük yedek 1–3). — *Bitti:* Tablodaki satırların testi var; zip'teki dosyalar ortak klasördekilerle aynı; alınma süresi 14 uydurma projeyle PR'a yazıldı. Program artık `hata_kayitlari\` klasörünü oluşturmaz; var olana dokunmaz (BT-079).
- [x] **F5-31** · KP · PR #131 · Eski yedeklerin silinmesi ve uyarı şeridi (4, 5). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yedek yarıda kesildi | Geçerli sayılmaz; yeniden alınır, 2 gün sonra silinir |
  | İki bilgisayar aynı anda aldı ya da biri ötekininkini geç gördü | İkisi de geçerli; proje verisi etkilenmez |
  | Yedek alınırken proje değişti | Her bölüm için geçerli bir kayıt yedekte; yarım kayıt yok |
  | Bütün yedekler 30 günden eski | En yeni 5 geçerli yedek kalır |
  | Bilgisayarın saati ileri | En yeni 5 geçerli yedek yine kalır |
  | Klasör listesi tam okunamadı ya da bir kayıt okunamadı | Yedek "tamamlandı" sayılmaz |
  | Ağa yazılamıyor ya da zip okunamıyor | Yedek geçersiz; kullanıcı beklemez, 3 gün sonra uyarı çıkar |
  | Zip 40 MB'ı geçecek | Parçalara bölünür; "tamamlandı" kaydı bütün parçalar doğrulanınca yazılır |
  | Parçalardan biri eksik ya da bozuk | Yedeğin tamamı geçersiz |

**Paket F5-P2** · KP · Kritik · Ret 0 · Yedekten dönüş ve silinmiş dosya: F5-32, F5-33 (0.3.0)

- [x] **F5-32** · KP · PR #132 · Yedekten elle dönüşün uydurma verili klasörde denenmesi ve `docs/YEDEKTEN_DONUS.md` (Y Günlük yedek 6). — *Bitti:* Tablodaki satırlar denendi; adımları Barbaros'un tek başına uygulayabileceği kadar kısa ve açık.
- [x] **F5-33** · KP · PR #132 · Listede görünüp okunurken silinmiş dosya (Y Temizlik 6). — *Bitti:* Bütün okuma yolları PR'da listelendi, her birinin testi var: hata çıkmıyor, liste yenileniyor, son geçerli kayıt gösteriliyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yedek yeni, boş klasöre açıldı | Program bağlanır; bütün projeler yedek günündeki haliyle görünür |
  | Tek proje geri kondu | Öteki projeler değişmez |
  | Bilgisayardaki yerel kopya geri konandan yeni | Ekran ortak klasördekini gösterir; yerel kopya kendiliğinden ağa yazılmaz |
  | Geri dönüşten önceki bekleyen değişiklik var | Kaybolmaz; değer farklıysa sorulur |

**Paket F5-P3** · KP · Kritik · Ret 0 · Otomatik temizlik: F5-34 (0.4.0; F5-P1 şirkette çalıştığı görülmeden verilmez)

- [ ] **F5-34** · KP · PR — · Eski kayıtların silinmesi (Y Otomatik temizlik 1–7). — *Bitti:* Tablodaki satırların testi var; silinecek dosyaları seçen kural tek işlevde ve silmeden ayrı.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | O günün yedeği yok, yarım ya da doğrulanmamış | Hiçbir dosya silinmez |
  | Yalnızca revizyon ya da yalnızca gün koşulu doldu | Silinmez |
  | Geçerli son kayıt; birleştirilmemiş dal ve dayanağı; dönüşüm yedeği; bozuk kayıt; doküman; `sistem\` kaydı; tanınmayan dosya | Hiçbir zaman silinmez (her biri ayrı test) |
  | Klasör listesi eksik geldi ya da dayanak zinciri çözülemiyor | O bölüm atlanır |
  | Bilgisayarın saati 2 günden fazla ileride | O gün temizlik yapılmaz |
  | Temizlik yarıda kesildi | Kalan kayıtlar okunur; ertesi gün sürer |
  | İki bilgisayar aynı anda temizliyor | Hata çıkmaz; kalması gereken hiçbir kayıt silinmez |
  | Temizlik sürerken yeni kayıt ya da eski dayanaklı dal geldi | Yeni kayıt ve dayanağı kalır |
  | Uzun süre kapalı bilgisayardaki değişikliğin dayanağı silinmiş | Değişiklik kaybolmaz; değer farklıysa sorulur |

**Paket F5-P4** · ARY · Basit · Ret 0 · Ortak parçalar: F3-31c, F5-35 (F5-36 iptal) (paralel yürür, F3-P8c'den önce biter; birleştiren Denetleme ajanı yeni paket vermez)

- [x] **F3-31c** · ARY · PR #130 · Bağlı doküman listeden kaldırılmışken "Değiştir" ile açılan pencerenin düğmesinde "Değiştir" yazar (DEN-191, BT-077). — *Bitti:* Bileşen testi var.
- [x] **F5-35** · ARY · PR #130 · Kişisel Ayarlar'ın "Yedek" bölümü (Y İkinci yedek yeri 1, 8). — *Bitti:* Bileşen testi var; var olan bileşen yetiyorsa yenisi yapılmaz.
- [-] **F5-36** · ARY · PR #130 · "Kişileri düzenle" penceresi (Y Kişileri düzenle 1, 2). — *Bitti:* Bileşen testi var. (İptal: Barbaros, 28.12.2026 09:20.)

**Paket F5-P5** · KP · Kritik · Ret 0 · İkinci yedek yeri: F5-37, F5-38 (0.4.0; F5-P4 birleşince)

- [ ] **F5-37** · KP · PR — · Yerin seçilmesi ve kaydı; günlük yedeğin ikinci kopyası (1, 2, 7). — *Bitti:* Ortak klasör, onun içi ve bilgisayar diski seçilemiyor; yer repoda yok; değiştirince eski yerdekilere dokunulmuyor.

- [ ] **F5-38** · KP · PR — · Dokümanların yedeği: eklerken ve günde bir kez; durum ve uyarı (3–6, 8, 9). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | İkinci yere yazılamadı | Doküman ekleme bozulmaz; sonra yeniden denenir |
  | Kopyalama yarıda kesildi | Dosya listeye geçmez; yeniden kopyalanır |
  | Doküman değişti | Eski kopya kalır, yenisi tarihli adla yazılır |
  | Proje çöpe taşındı ya da doküman listeden kaldırıldı | Kopya kalır |
  | 50 MB'tan büyük doküman eklendi | Kaynak dosyadan kopyalanır, ağdan okunmaz |
  | O bilgisayarın ikinci yere yetkisi yok | Atlanır; başka bilgisayar tamamlar |

**Paket F5-P6** · İptal (Barbaros, 28.12.2026 09:20): "Kişileri düzenle" gerekmiyor; F5-39, F5-40

- [-] **F5-39** · KP · PR — · Kişi listesinin kaydı ve kuralları (Y Kişileri düzenle 3, 4). — *Bitti:* Testte iki kişinin aynı anda eklediği adlar kaybolmuyor; ad değişince eski ad farklı yazılış oluyor; kayıt yoksa ilk ekleyen oluşturuyor. (İptal: Barbaros, 28.12.2026 09:20.)
- [-] **F5-40** · KP · PR — · Kişileri düzenle penceresinin üç listeden açılması. (İptal: Barbaros, 28.12.2026 09:20.) Sürüm adımı F5-41 oldu.

**Sıra:** Faz 3 bölümünün başındaki "Güncel sıra".

**Paket F5-P10** · KP · Kritik · Ret 0 · Haftalık Excel kopyası: F5-47, F5-48 (0.4.0; F5-P5 birleşince; Barbaros, 28.12.2026 14:50; TASARIM.md "Haftalık Excel kopyası")

- [ ] **F5-47** · KP · PR — · Kopyaların hazırlanması ve yazılması (1–5, 7). — *Bitti:* 14 uydurma projeyle toplam süre PR'da yazıyor; hazırlık sürerken ekranın takılmadığı ölçülerek gösterildi; kapanış gecikmiyor; yalnızca değişen proje yeniden üretiliyor.
- [ ] **F5-48** · KP · PR — · Saklama kuralı (6). — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Projenin 5. dosyası yazıldı | En eskisi silinir, en yeni 4 kalır |
  | Eski dosya Excel'de değiştirilmiş (boyutu ya da tarihi farklı) | Silinmez |
  | Klasörde programın yazmadığı bir dosya var | Silinmez |
  | Eski dosya o an Excel'de açık | Silinemezse geçilir, hata çıkmaz |
  | Proje uzun süre değişmemiş | En yeni dosyası yaşına bakılmadan kalır |
  | Hazırlık yarıda kesildi | Yarım dosya kopya sayılmaz; kalan projeler sonra sürer |
  | İki bilgisayar aynı anda hazırladı | Hiçbir dosya bozulmaz; fazlası sonraki saklamada temizlenir |

**Paket F5-P11** · KP · Kritik · Ret 0 · Kaldırılan dokümanın kopyasının silinmesi: F5-49, F5-50 (0.4.0; F5-P5 birleşince; Barbaros onayladı, BT-097; TASARIM.md "Dokümanlar ve Geçmiş sekmeleri" 5)

- [ ] **F5-49** · KP · PR — · Kaldırma tarihinin saklanması, yeni onay yazısı, "Kaldırılan dokümanlar" listesi ve "Geri al". — *Bitti:* Testte doküman, görev ve alan bağıyla geri geliyor; bağlantıda eski davranış sürüyor.
- [ ] **F5-50** · KP · PR — · 30 gün sonra silme; projedeki ve ikinci yedekteki kopya. — *Bitti:* Tablodaki her satırın ayrı testi var; silinecek dosyayı seçen kural silmeden ayrı işlevde.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Kaldırılalı 29 gün oldu | Silinmez |
  | Kaldırılalı 30 gün oldu, bütün koşullar sağlandı | İki yerdeki kopya silinir |
  | Bağlantı (kopya değil) | Asıl dosyaya hiçbir zaman dokunulmaz |
  | Aynı dosyayı kullanan başka kayıt var | Silinmez |
  | Doküman geri alındı | Silinmez |
  | Kayıttaki yol projenin `dokumanlar\` klasörünün dışını gösteriyor | Silinmez |
  | Dosya kaldırıldıktan sonra değiştirilmiş | Silinmez |
  | Doküman kaydı tam okunamadı ya da birleştirilmemiş dalı var | Silinmez |
  | Proje çöp kutusunda | Silinmez |
  | O günün yedeği yok ya da saat güvenilir değil | Silinmez |
  | Doküman 0.4.0'dan önce kaldırılmış, tarihi yok | Silinmez |

**Proje Raporu'nun geri aktarılması (Barbaros, 28.12.2026 14:38; E 9–18; 0.4.0)**

**Paket F5-P7** · ARY · Basit · Ret 0 · Ortak parçalar: F3-47, F3-49, F5-42 (paralel; birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F3-47** · ARY · PR #136 · `DosyaBaglantiPenceresi`'nde seçilen saklamaya bağlı gri not (KP-167). — *Bitti:* Bileşen testi var.
- [x] **F3-49** · ARY · PR #136 · `OnayPenceresi`'nde kaydetme düğmesi kapalıyken nedeni (KP-168; TASARIM "Ekran salt okunur olurken yarım kalan yazı" 3; F3-43 bunu bekliyor). — *Bitti:* Bileşen testi var; neden yokken pencereler değişmiyor.
- [x] **F5-42** · ARY · PR #136 · Aktarma ekranında üçüncü kutu ve yalnızca değişenleri gösteren önizleme: yer, programdaki değer, Excel'deki değer (E 10, 14). Çizimi yoksa önce Baş tasarımcıya sorulur. — *Bitti:* Bileşen testi var; var olan bileşen yetiyorsa yenisi yapılmaz.

**Paket F5-P8** · RAP · Basit · Ret 0 · Dosyanın okunması ve karşılaştırılması: F5-43, F5-44 (F4-P10 birleşince)

- [ ] **F5-43** · RAP · PR — · Proje Raporu'nun tanınması ve okunması (E 9, 13, 16). — *Bitti:* Excel'de kaydedilmiş, adı değişmiş, sıralanmış ve satır eklenmiş dosyalar okunuyor; gizli bilgisi silinmiş dosya reddediliyor.
- [ ] **F5-44** · RAP · PR — · Değişikliklerin bulunması (E 11, 12, 20). Yazmaz, yalnızca değişiklik listesi üretir. — *Bitti:* F5-P9 tablosundaki satırların okuma kısmı test edildi.

**Paket F5-P9** · KP · Kritik · Ret 0 · Projeye yazılması ve ekran: F5-45, F5-46 (F5-P5, F5-P7, F5-P8 birleşince)

- [ ] **F5-45** · KP · PR — · Değişikliklerin projeye yazılması (E 11–17). — *Bitti:* Tablodaki her satırın testi var.
- [ ] **F5-46** · KP · PR — · Ekrana bağlanması; paket ayarlarında sürüm 0.4.0. — *Bitti:* Testte rapor alınıp Excel'de değiştirilip geri aktarılıyor; derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Hücre Excel'de değişmemiş, programda değişmiş | Programdaki kalır, soru yok |
  | Hücre yalnızca Excel'de değişmiş | Excel'deki yazılır |
  | İkisinde de değişmiş ve farklı | Sorulur; Excel'deki seçili gelir |
  | Kimliği olmayan ya da kopyalanmış satır | Yeni kayıt; asıl satır değişmez |
  | Excel'den satır silinmiş | Proje başına tek soru; "Kalsın" seçili; onaysız silinmez |
  | Gri hücreye elle yazılmış | Alınmaz, adıyla yazılır (Planlanan başlangıç dışında) |
  | Proje programda yok | Yeni proje açılır, bütün bilgiler gelir |
  | Dosya başka bir ortak klasörden (numara burada olsun olmasın; E 20) | Var olan projeye hiçbir zaman yazılmaz; yalnızca "Yeni proje oluştur" ya da "Atla"; aynı adlı proje varsa "Atla" seçili gelir |
  | Aynı projenin iki raporu birlikte seçildi | Excel'de en son kaydedilen seçili gelir |
  | Proje çöp kutusunda | Aktarılmaz, nedeni yazar |
  | Aynı dosya ikinci kez aktarılır | "Yeni bilgi yoktu"; satırlar iki kez eklenmez |
  | Aktarma yarıda kesilir | Proje bozulmaz; yeniden aktarınca tamamlanır |
  | Excel'e girmeyenler (dokümanlar, Geçmiş, önceki açıklamalar) | Değişmez |

**0.3.0 denemesinde ölçülecekler:** günlük yedeğin süresi ve boyutu; özet klasörünün az ve çok dosyayla listelenme süresi (Y Temizlik 9). **0.4.0 denemesinde:** 50 MB'tan büyük dosyanın ikinci yere yazılması; her kullanıcının ikinci klasöre yazabilmesi.

## Faz 6 – Genel ekranlar, arşiv, ana ve alt proje `[~]`
Bu fazda Genel Bakış, bütün projelerin Görevler, Tedarik, Takvim ve Dokümanlar ekranları, Kartlar, Zaman Çizelgesi, Arşiv ile ana ve alt proje (dozlar) yapılır.

**Kapı açıldı (BT-097, BT-098):** Bütün ekranların tasarımı Barbaros'ça onaylandı (28.12.2026). Tasarım TASARIM.md'deki aynı adlı bölümlerdedir. **KODLA: Barbaros, 28.12.2026 17:11;** şimdilik yalnızca Arayüz ajanı başlar.

Genel kurallar: Ekranda "Kanban", "Gantt" yazmaz; Projeler'de Takvim sekmesi yoktur. Kaynaklar, Patent ve DMF/CEP ayrı ekran değildir, proje kartındadır. Yeni liste ekranları sayfaya sığmayan sayıda satırla ve kaydırılmış halde de denenir (HATALAR H28). Eşzamanlılık denemelerinde "kutu açık, henüz girilmemiş" hali de vardır (H29).

### Faz 6 adımları (Mimar, 28.12.2026 17:06)

**Paket F6-P1** · ARY · Basit · Ret 0 · Genel ekranların ortak parçaları: F6-01, F6-02, F6-03

- [x] **F6-01** · ARY · PR #140 · Genel Bakış'ın bölümleri ve kenar menünün yeni satırları (Genel Bakış 1–3, 6, 8). — *Bitti:* Bileşen testi var; sarı etiket ile kırmızı tarih yan yana gelmiyor.
- [x] **F6-02** · ARY · PR #140 · Görevler, Tedarik ve Dokümanlar'ın ortak düzeni: sayılı görünüm düğmeleri, süzgeç satırı, sıralanan tablo. — *Bitti:* Bileşen testi var; var olan bileşen yetiyorsa yenisi yapılmaz.
- [x] **F6-03** · ARY · PR #140 · Takvim'in ay görünümü (Takvim 8–11). — *Bitti:* Testte ay geçişi, artık yıl, 4'ten çok satır ve türlerin ayrımı doğru.

**Paket F6-P2** · ARY · Basit · Ret 0 · Kartlar, Zaman Çizelgesi ve doz parçaları: F6-04, F6-05, F6-06

- [x] **F6-04** · ARY · PR #142 · Kartlar: sütunlar, kart, sürükleme ve klavye yolu (1–4). — *Bitti:* Bileşen testi var; kartın içinde sarı yok.
- [x] **F6-05** · ARY · PR #142 · Zaman Çizelgesi: açılır satırlar, çubuklar, aralık, küçük pencere (5–8). — *Bitti:* Bileşen testi var; çubuk sürüklenmiyor.
- [x] **F6-06** · ARY · PR #142 · Listede açılır ana proje satırı, "Doz ekle" penceresi, "ortak bilgi" şeridi (Ana ve alt proje 3, 4, 6). — *Bitti:* Bileşen testi var.

**Paket F6-P3** · KP · Kritik · Ret 0 · Özet kaydının genişlemesi: F6-07 (F6-P4 – F6-P8 ve F6-P10 bunu bekler)

- [ ] **F6-07** · KP · PR — · Genel Bakış, Kartlar, Zaman Çizelgesi, Arşiv ve dozlar için gereken bütün bilgiler özete tek seferde eklenir (sürüm bir kez artar). — *Bitti:* Tablodaki satırların testi var; özetin boyutu ve 14 projede listeleme süresi önce / sonra PR'da.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Klasörde eski biçimde özet var | Proje kayıtlarından yeniden üretilir; ekran beklemez |
  | Aynı anda eski ve yeni sürüm program çalışıyor | Birbirinin özetini durmadan yeniden yazmazlar; proje kaydı etkilenmez |
  | Projenin yazılmamış (bekleyen) değişikliği var | Ekranda görünür, sayılara girer |
  | Bir projenin kaydı bozuk | Öteki projeler gösterilir |

**Paket F6-P4** · KP · Basit · Ret 0 · Genel Bakış: F6-08, F6-09, F6-10

- [ ] **F6-08** · KP · PR — · Kenar menünün satırları; Genel Bakış açılış ekranı olur; durum kartları ve bölümler (1–4, 6, 7). — *Bitti:* Testte her bölümün içeriği, sırası ve sayılmayan projeler doğru; Durum Raporu ile aynı gecikme sayısı.
- [ ] **F6-09** · KP · PR — · Tıklama ve bağlantılar (2, 5). — *Bitti:* Testte her bağlantı doğru sekme ve satırı açıyor.
- [ ] **F6-10** · KP · PR — · "PDF al" (9); içerik F6-P5'ten. — *Bitti:* Windows testinde PDF oluşuyor; var olan dosyanın üzerine yazılmıyor.

**Paket F6-P5** · RAP · Basit · Ret 0 · Genel Bakış PDF'inin içeriği: F6-11 (F6-P3 birleşince; F6-P4'ten önce biter)

- [ ] **F6-11** · RAP · PR — · Genel Bakış PDF'i (10, 11). — *Bitti:* Örnek PDF PR'da; listeler kısaltılmıyor, sayfa geçişinde başlık yineleniyor.

**Paket F6-P6** · KP · Basit · Ret 0 · Bütün projelerin Görevler ve Tedarik ekranları: F6-12, F6-13, F6-14

- [ ] **F6-12** · KP · PR — · Bütün projelerin kayıtlarının yerel kopyadan okunması ve arkada yenilenmesi (Tedarik ve Takvim "Okuma"). — *Bitti:* 14 ve 50 uydurma projeyle açılış süresi PR'da; ekran takılmıyor; ekran kapalıyken çalışmıyor.
- [ ] **F6-13** · KP · PR — · Görevler ekranı (1–5). — *Bitti:* Testte buradaki değişiklik kartta, karttaki burada hemen görünüyor; öncül kayması, Ctrl+Z ve çakışma projedekiyle aynı.
- [ ] **F6-14** · KP · PR — · Tedarik ekranı (1–7). — *Bitti:* Testte etkin madde satırı salt okunur ve pencere çıkıyor; durum kuralı projedekiyle aynı.

**Paket F6-P7** · KP · Basit · Ret 0 · Takvim ve Dokümanlar ekranları: F6-15, F6-16

- [ ] **F6-15** · KP · PR — · Takvim (8–12). — *Bitti:* Testte üç tür tarih, geciken ve bitmiş satırlar doğru.
- [ ] **F6-16** · KP · PR — · Dokümanlar ekranı (6–9). — *Bitti:* Testte dosya kontrolü yalnızca görünen satırlarda ve ekranı bekletmeden yapılıyor.

**Paket F6-P8** · KP · Basit · Ret 0 · Kartlar ve Zaman Çizelgesi: F6-17, F6-18, F6-19

- [ ] **F6-17** · KP · PR — · Kartlar (1–4). — *Bitti:* Testte sürükleme yalnızca bırakılan projeyi değiştiriyor, Ctrl+Z geri alıyor, çakışma soruluyor.
- [ ] **F6-18** · KP · PR — · Zaman Çizelgesi ve Görevler sekmesinden geçiş (5–10). — *Bitti:* Testte kapalı satırlar özetten, açılan proje kayıtlarından çiziliyor.
- [ ] **F6-19** · KP · PR — · Paket ayarlarında sürüm 0.5.0. — *Bitti:* Derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

**Paket F6-P9** · KP · Kritik · Ret 0 · Arşiv: F6-20, F6-21

- [ ] **F6-20** · KP · PR — · Arşiv işareti ve tarihi; arşivleme, çıkarma, geri alma (2, 5). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F6-21** · KP · PR — · Arşiv ekranı ve salt okunur kart (3, 4, 7). — *Bitti:* Testte arşivdeki proje öteki ekran ve sayılarda yok; yedekte ve haftalık Excel kopyasında var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Başkası projeyi düzenlerken arşivlendi | Yarım yazı kuralı işler (F3-42); hiçbir değişiklik kaybolmaz |
  | Aynı anda arşivlendi ve çöpe taşındı | Çöpte görünür; geri yüklenince arşivde olur |
  | Eski sürüm program arşivdeki projeyi açtı | Arşiv işareti kaybolmaz |

**Paket F6-P10** · KP · Kritik · Ret 0 · Ana ve alt proje, veri: F6-22, F6-23 (kayıtların yeri değişir)

- [ ] **F6-22** · KP · PR — · Ana proje kaydı ve "Yeni doz" (1, 2, 4). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F6-23** · KP · PR — · Ortak bilgilerin doz kartında gösterilmesi ve ana projede düzenlenmesi (3, 10). — *Bitti:* Testte ana projedeki değişiklik bütün dozlarda hemen görünüyor; doz kartından yazılamıyor.

**Paket F6-P11** · KP · Kritik · Ret 0 · Ana ve alt proje, bağlama ve ayırma: F6-24, F6-25

- [ ] **F6-24** · KP · PR — · Programdaki projenin bağlanması ve ortak bilgilerin birleştirilmesi (4). — *Bitti:* Tablodaki satırların testi var.
- [ ] **F6-25** · KP · PR — · Ayırma, Ctrl+Z ve çöp kutusu kuralları (5, 8). — *Bitti:* Tablodaki satırların testi var.

  F6-P10 ve F6-P11'in ortak tablosu:

  | Durum | Beklenen sonuç |
  | --- | --- |
  | İşlem yarıda kesildi (program ya da ağ gitti) | Proje ya eski ya yeni halindedir; hiçbir bilgi kaybolmaz; yeniden açılınca tamamlanır ya da geri döner |
  | İki kişi aynı projeye aynı anda doz ekledi | Tek ana proje kalır, iki doz da durur |
  | Biri dozu bağlarken öteki ortak bilgiyi değiştirdi | Değişiklik kaybolmaz; değer farklıysa sorulur |
  | Aynı alanda farklı değer var | Sorulur; seçilmeyen değer dozun eski kaydında kalır ve ait olduğu projenin Geçmiş'ine yazılır; sorular bitmeden hiçbir şey yazılmaz |
  | Bir yanda boş, öteki yanda dolu değer var | Sorulmaz; dolu olan alınır (BT-100) |
  | Ağ yokken doz eklendi | Ağ gelince yazılır, iki kez oluşmaz |
  | Ayırma | Doz, ortak bilgilerin o anki haliyle bağımsız olur; öteki dozlar değişmez |
  | Ekleme ya da ayırma Ctrl+Z ile geri alındı | Önceki hal eksiksiz döner; arada başkasının yazdığı ezilmez |
  | Eski sürüm program klasöre bağlı | Dozlu projeye yazamaz ya da bilgi bozmaz; kullanıcıya bildirilir |
  | Yedekten dönüş, otomatik temizlik, haftalık kopya | Ana proje ve dozların bağı korunur |

**Paket F6-P12** · KP · Basit · Ret 0 · Dozların ekranlarda görünmesi: F6-26, F6-27, F6-28

- [ ] **F6-26** · KP · PR — · Tablo, sayılar, sıralama ve süzgeç (6). — *Bitti:* Testte sayılara yalnızca dozlar giriyor.
- [ ] **F6-27** · KP · PR — · Öteki ekranlar ve Arşiv'de dozlar (7; Arşiv 6). — *Bitti:* Testte etkin madde siparişi genel Tedarik'te bir kez görünüyor.
- [ ] **F6-28** · KP · PR — · Rapor alırken ana projenin seçilmesi; paket ayarlarında sürüm 0.6.0. — *Bitti:* Testte ana proje seçilince bütün dozları seçiliyor; derleme yeşil; zip'te ağ yolu yok.

**Paket F6-P13** · RAP · Basit · Ret 0 · Dozlar raporlarda ve Excel aktarımında: F6-29, F6-30 (F6-P10 birleşince)

- [ ] **F6-29** · RAP · PR — · Proje Raporu'nda ortak bilgiler; Milestone Raporu'nda dozların ayrı sayfaları (9). — *Bitti:* Örnek dosyalar PR'da (DENETIM.md H10); Milestone sayfalarında şekiller duruyor.
- [ ] **F6-30** · RAP · PR — · Geri aktarma ve Excel aktarımında ortak bilgi (9). — *Bitti:* Testte ortak bilgi yalnızca ana projeye gidiyor, "Bütün dozlarda değişir" bilgisi üretiliyor.

**Sıra (KP ve RAP paketleri 0.4.0'dan sonra, Mimar başlatır):** F6-P1 → F6-P2 (ARY; şimdi, paralel). F6-P1'i birleştiren Denetleme ajanı F6-P2'yi verir; F6-P2'yi birleştiren yeni paket vermez. Kullanıcı programı ajanının ortak bileşen isteği her zaman önce yapılır. F6-P3 → F6-P5 (RAP) → F6-P4 → F6-P6 → F6-P7 → F6-P8 → *sürüm 0.5.0* → F6-P9 → F6-P10 → F6-P11 → F6-P12 (F6-P13 paralel) → *sürüm 0.6.0*.

**Bilgi:** Barbaros'un 14 projesinde aynı ürünün ayrı doz projesi görünmüyor; iki projede iki doz tek kayıtta (28.12.2026 ekran görüntüsü). "Programdaki bir proje" yine de yapılır (BT-098, 5).

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.

**Fazın son adımı (KARARLAR.md 24.12.2026 10:05):** `docs/HATALAR.md` incelenir, dersler en az satırla Barbaros'a sunulur, onayladıkları belleğe kaydedilir (MIM).

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- İsteğe bağlı projeler arası bilgi kopyalama: seçilen alanlar önizleme ve onayla kopyalanır; dolu alanlar onaysız ezilmez.
