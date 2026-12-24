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

Tamamlandı (21–24.12.2026; son sürüm 0.1.3). Adımlar, paketler ve kural tabloları: `docs/arsiv/faz2_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz2_hedef_kontrolu.md`. Barbaros'un 0.1.3 denemesi bekleniyor; bulgu çıkarsa Faz 3'e ek paket olarak girer.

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

- [~] **F3-17** · KP · PR — · Aktarım modelinden yeni proje oluşturma (`ortak/veri`). — *Bitti:* Tablodaki her satırın testi var.
- [~] **F3-18** · KP · PR — · Aktarım modelini var olan projeye ekleme; tek işlem olarak geçmişe yazılır. — *Bitti:* Tablodaki her satırın testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yazma yarıda kaldı | Yarım proje listede görünmez, numarası yeniden kullanılmaz ("İlk kurulum ve yarım kalan proje") |
  | Yarıda kalan proje yeniden denendi | Tek tam proje oluşur |
  | Aktarılmış proje yeniden denendi | İkinci kez yazılmaz |
  | Ağ hata verdi ama dosya yazılmış | Yazılanlar okunup kontrol edilir, eksik olan yazılır |
  | Var olan projede alan dolu | Kullanıcı seçmedikçe değişmez |
  | Var olan projeyi bu sırada başkası değiştirmiş | Genel birleştirme kuralı geçerli; hiçbir değer sessizce ezilmez |

**Paket F3-P6** · KP · Basit · Ret 0 · Aktarma ekranları: F3-19, F3-20, F3-20a, F3-20b

- [ ] **F3-19** · KP · PR — · "Excel'den aktar" düğmesi ve Dosyalar ekranı (E1). — *Bitti:* Testte iki kutu, eşleştirme, ad düzeltme ve işlem seçimi çalışıyor.
- [ ] **F3-20** · KP · PR — · Önizleme ekranı (E2). — *Bitti:* Testte bu ekranda ağa hiçbir şey yazılmıyor; bakılmamış soru varsa onay çıkıyor.

- [ ] **F3-20a** · KP · PR — · Milestone sekmesinin üstünde "Product Management" yerine "Milestone" yazar (Barbaros, 24.12.2026 18:59). Yazı `ortak/arayuz/src/MilestoneSeridi.tsx` dosyasındadır; tek satır olduğu için ayrı Arayüz paketi açılmaz, Kullanıcı programı ajanı bu yazıyı değiştirebilir (Mimar'ın izni). — *Bitti:* Testte hiçbir ekranda "Product Management" yok.

- [ ] **F3-20b** · KP · PR — · Bekleyen sipariş tek kuralla sayılır (BT-056; TASARIM.md): "Temin edildi" ve "İptal" dışındaki yazılı durumlar bekleyendir; durumu boş satır ile elle yazılmış durumda Geliş tarihi dolu satır sayılmaz. Kural `ortak/veri` içinde tek işlevdir; Tedarik sekmesi, kart ve özet onu kullanır. — *Bitti:* Testte her hal var, üç yerde sayı aynı.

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

**Paket F4-P2a** · RAP · Basit · Ret 0 · Proje Raporu'nun kart sayfası ve bekleyen sipariş kuralı: F4-04, F4-04a (F3-P8c birleşmeden başlamaz)

- [ ] **F4-04** · RAP · PR — · Proje Kartı sayfası; kullanıcının eklediği alan, tablo, sütun ve bölümler dahil (K16). — *Bitti:* Testte bütün bölümler sırasıyla var; boş tabloda "Kayıt yok"; silinen alan yok.

- [ ] **F4-04a** · RAP · PR — · Raporlar bekleyen siparişi F3-20b'deki ortak işlevle sayar ve listeler (BT-056). — *Bitti:* Testte elle yazılmış durum Durum Raporu'nda görünüyor; rapor ve program sayısı aynı.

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

**Sıra (Denetleme ajanı için):** F4-P1 → F4-P3 → F4-P2 (RAP); birleşince sıradakini ver. F4-P2a, F3-P8c birleşince verilir; F3-P8c'yi birleştiren ajan verir. F4-P4 (ARY) paralel yürür, birleşince yeni paket verme. F4-P5 (KP), Faz 3'ün bütün KP paketleri ve F4-P1 – F4-P4 birleşince verilir. Faz 3 ve Faz 4 paralel yürür. Sonra sürüm 0.3.0 ve şirkette deneme.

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
