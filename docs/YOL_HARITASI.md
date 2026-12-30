# Yol haritası

Durum işaretleri şunlardır: `[ ]` bekliyor, `[~]` sürüyor, `[d]` denetimde, `[x]` tamamlandı, `[-]` iptal edildi.

Her adım satırında şu alanlar bulunur: durum işareti, adım kodu, sorumlu, `PR #<no>` (PR yoksa `PR —`), adımın metni ve "Bitti" koşulu.

Paketler (21.12.2026'dan itibaren; CLAUDE.md "Bir adımın akışı"): Adımlar paketlere ayrılır. Paket satırı şu biçimdedir: `**Paket F<faz>-P<no>** · <sorumlu> · Kritik / Basit · Ret <sayı> · <paket adı>: <adımlar>`. Paket tek dal ve tek PR'dır; paketteki her adım ayrı commit'tir. Ret sayısı paket satırında tutulur. Paket akışından önceki adım satırlarında `Ret` alanı kalır. Bu alanları şu roller değiştirir:

- Kodlama ajanı: pakete başlayınca paketteki adımlar `[~]`; PR'ı açınca adım satırlarına `PR #<no>` ve `[d]`; RET alınca hatalı adımlar yeniden `[~]`.
- Denetleme ajanı: RET verince paket satırındaki `Ret` sayısını bir artırır; birleştirince paketteki adımlar `[x]`. Sorumlusu kendisi olan adımları (sürüm isteği) kendisi işaretler.
- Mimar: sorumlusu Mimar ya da Barbaros olan adımları işaretler.

Adımın ve paketin metnini ve "Bitti" koşulunu yalnızca Mimar değiştirir.

Mimar her fazı, başlamadan önce 2–5 dakikalık adımlara böler ve bu adımları ilgili fazın altına yazar. Her fazın son adımı, Mimar'ın hedef kontrolü raporudur (`docs/HEDEF.md`).

## Güncel sıra

(Denetleme ajanı için; bütün fazların tek sırası. Mimar, 29.12.2026 13:40.)

1. **Kullanıcı programı ajanı:** F5-P3 birleşti (PR #156, 30.12.2026) → **F5-P5** (DEN-225 ile verildi) → F5-P11 → F5-P10 → F5-P9 (F5-P8 de birleşmiş olmalı) → F5-P13 (F5-P12 de birleşmiş olmalı) → *sürüm 0.4.0*. F5-P14 0.4.0'dan sonra, Mimar verir. Her paketi, öncekini birleştiren Denetleme ajanı verir.
2. **Raporlama ajanı:** Bekleyen paketi yok (F4-P11 tamamlandı, 30.12.2026). Sıradaki F6-P5, F6-P3'ten sonra.
3. **Arayüz ajanı:** **F5-P12** (MIM-165 ile verildi; birleştiren ajan yeni paket vermez). Sonra F6-P2a, Faz 6 yeniden başlayınca.
4. **0.4.0'ın önündeki yedek denetimi tamam:** Barbaros günlük yedek zip'ini açtı, kayıtlar içinde (30.12.2026 15:00). 0.4.0'dan sonra durulur.
5. **Faz 6:** F6-P3 ve sonrasını 0.4.0'dan sonra Mimar başlatır.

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

## Faz 3 – Excel aktarımı `[x]`

Tamamlandı (24–29.12.2026; şirkette son denenen sürüm 0.2.1, son üç KP paketi 0.3.0 ile gelecek). Adımlar, paketler ve kural tabloları: `docs/arsiv/faz3_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz3_hedef_kontrolu.md`.

## Faz 4 – Raporlar `[x]`

Tamamlandı (24–30.12.2026; sürüm 0.3.0). F4-32, F4-43 – F4-46 ve F4-48 – F4-50 kodda birleşti, 0.4.0 ile çıkar. Adımlar ve tablolar: `docs/arsiv/faz4_yol_haritasi.md`. Hedef kontrolü: `docs/arsiv/faz4_hedef_kontrolu.md`.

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

- [x] **F5-34** · KP · PR #156 · Eski kayıtların silinmesi (Y Otomatik temizlik 1–7). — *Bitti:* Tablodaki satırların testi var; silinecek dosyaları seçen kural tek işlevde ve silmeden ayrı.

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

**Paket F5-P5** · KP · Kritik · Ret 1 · İkinci yedek yeri: F5-37, F5-38 (0.4.0; F5-P4 birleşince)

- [d] **F5-37** · KP · PR #157 · Yerin seçilmesi ve kaydı; günlük yedeğin ikinci kopyası (1, 2, 7). — *Bitti:* Ortak klasör, onun içi ve bilgisayar diski seçilemiyor; yer repoda yok; değiştirince eski yerdekilere dokunulmuyor.

- [~] **F5-38** · KP · PR #157 · Dokümanların yedeği: eklerken ve günde bir kez; durum ve uyarı (3–6, 8, 9). — *Bitti:* Tablodaki satırların testi var.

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

**Sıra:** Dosyanın başındaki "Güncel sıra".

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

**Paket F5-P8** · RAP · Basit · Ret 1 · Dosyanın okunması ve karşılaştırılması: F5-43, F5-44, F4-46, F4-48 – F4-50

- [x] **F5-43** · RAP · PR #153 · Proje Raporu'nun tanınması ve okunması (E 9, 13, 16). — *Bitti:* Excel'de kaydedilmiş, adı değişmiş, sıralanmış ve satır eklenmiş dosyalar okunuyor; gizli bilgisi silinmiş dosya reddediliyor.
- [x] **F5-44** · RAP · PR #153 · Değişikliklerin bulunması (E 11, 12, 20). Yazmaz, yalnızca değişiklik listesi üretir. — *Bitti:* F5-P9 tablosundaki satırların okuma kısmı test edildi.
- [x] **F4-46** · RAP · PR #153 · Aktarımda içinde ikinci bir etkin madde olabilecek ad API formu'na yazılmaz, notlarda kalır (TASARIM.md taşıma maddesi 9; BT-108). — *Bitti:* Testte "Etken A + Etken B" notlarda, tuz adı API formu'nda; "1 mg/2 mL" gibi yazı etkilenmiyor.
- [x] **F4-48** · RAP · PR #153 · Timeline ve durum dosyası okunurken yalnızca bilgi olan satırlarda ilerlenir (RAP-45; DEN-222'deki hatanın aynısı, `aktarim/xlsx.ts`). — *Bitti:* Son satırı boş olarak yazılmış uydurma dosya hızlı okunuyor; öteki dosyaların sonucu değişmiyor.
- [x] **F4-49** · RAP · PR #153 · Proje Raporu › Tedarik: sütun başlıkları süzme düğmesinin altında kalmaz ("Sipariş tarihi", "Tahmini geliş"; Barbaros'un gerçek Excel görüntüsü, 30.12.2026). — *Bitti:* Başlıkların hepsi düğmeyle birlikte tam okunuyor; sayfa genişliği ve yazdırma alanı taşmıyor.
- [x] **F4-50** · RAP · PR #153 · Proje Raporu › Tedarik: Kategori ve Durum listeden seçilir (Barbaros, 30.12.2026; MIM-154, Baş tasarımcının yanıtına göre). — *Bitti:* Testte listeler dosyada; liste dışı yazının davranışı tasarımdaki gibi.

**Paket F5-P9** · KP · Kritik · Ret 0 · Projeye yazılması ve ekran: F5-45, F5-46 (F5-P5, F5-P7, F5-P8 birleşince)

- [ ] **F5-45** · KP · PR — · Değişikliklerin projeye yazılması (E 11–17, 23). — *Bitti:* Tablodaki her satırın testi var.
- [ ] **F5-46** · KP · PR — · Ekrana bağlanması; "Bu satır daha önce aktarılmış olabilir." sorusu ve sonuç kartındaki "yeni rapor alın" yazısı (E 23, BT-110); küçük düzeltme: Excel hücresi "Excel'den: " sözüyle başlıyorsa not her aktarımda yeniden eklenmez (DEN-224); paket ayarlarında sürüm 0.4.0. — *Bitti:* Testte rapor alınıp Excel'de değiştirilip geri aktarılıyor; derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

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
  | Aynı dosya, aktarmadan sonra Excel'de eklenen satır değiştirilip yeniden aktarılır | Sorulur; "Var olanı güncelle" seçili gelir (E 23) |
  | Aktarma yarıda kesilir | Proje bozulmaz; yeniden aktarınca tamamlanır |
  | Excel'e girmeyenler (dokümanlar, Geçmiş, önceki açıklamalar) | Değişmez |

**0.3.0 denemesinde ölçülecekler:** günlük yedeğin süresi ve boyutu; özet klasörünün az ve çok dosyayla listelenme süresi (Y Temizlik 9). **0.4.0 denemesinde:** 50 MB'tan büyük dosyanın ikinci yere yazılması; her kullanıcının ikinci klasöre yazabilmesi.

**Menü, ağ durumu ve proje numarası (Barbaros onayladı, 30.12.2026 15:35 ve 15:43; BT-114).** Tasarım: TASARIM.md aynı adlı bölüm (aşağıda M) ve "Ortak klasörün hatırlanması" 6. **Projeler başlığına yeni "Rapor al" düğmesi eklenmez** (Barbaros, 30.12.2026 15:48: düğme zaten var); seçim satırındaki ve karttaki düğme yeterlidir.

**Paket F5-P12** · ARY · Basit · Ret 0 · Menü, ağ durumu ve numara parçaları: F5-51, F5-52, F5-53 (0.4.0; birleştiren Denetleme ajanı yeni paket vermez)

- [ ] **F5-51** · ARY · PR — · Menü: Raporlar yok, "Ayarlar" en altta, ağ durumunun üstünde (M 1, 2). — *Bitti:* Bileşen testi var; daraltılmış menüde de sıra aynı.
- [ ] **F5-52** · ARY · PR — · Ağ durumu ve tıklayınca açılan küçük pencere (M 3). — *Bitti:* Tablodaki üç halin testi var; pencere kapalıyken yazı kımıldamıyor, klavyeyle açılıp kapanıyor.
- [ ] **F5-53** · ARY · PR — · Proje numarasının listede ve kart başlığında yeri; tıklayınca kopyalama (M 4). — *Bitti:* Bileşen testi var; uzun adda numara görünür kalıyor.

**Paket F5-P13** · KP · Basit · Ret 0 · Menü, ağ durumu, numara ve klasör uyarısının bağlanması: F5-54, F5-55, F5-56, F5-57 (0.4.0; F5-P9 ve F5-P12 birleşince)

- [ ] **F5-54** · KP · PR — · Raporlar ekranının kaldırılması, "Ayarlar" (M 1, 2). — *Bitti:* Testte üç rapor karttan ve seçim satırından alınıyor; başlıktaki onay kutusu listede görünenlerin hepsini seçiyor.
- [ ] **F5-55** · KP · PR — · Ağ durumunun bağlanması (M 3). — *Bitti:* Bekleyen değişiklik, ağ yok ve "Şimdi yenile" halleri test edildi.
- [ ] **F5-56** · KP · PR — · Numaranın listelerde, kartta ve aramada görünmesi (M 4). — *Bitti:* "P-0001", "p0001" ve "0001" projeyi buluyor.
- [ ] **F5-57** · KP · PR — · Başka kimlikli ya da boş klasör seçilince uyarı; kimliği aynı kopya seçilince geçilmez (BT-114, 3; "Ortak klasörün hatırlanması" 6). — *Bitti:* Aynı klasörün başka yazılışı (sürücü harfi, ağ adresi) sorusuz geçiyor; ötekilerde eski klasör kalıyor.

**Paket F5-P14** · KP · Kritik · Ret 0 · Ortak klasörün başka yere taşınması (TASARIM.md aynı adlı bölüm; Barbaros onayladı, BT-114). 0.4.0'ı bekletmez, program öteki bilgisayarlara kurulmadan önce çıkar. Adımları ve durum tablosunu Mimar 0.4.0'dan sonra yazar; önce 0.3.0'ın bakım kaydına uyup yazmayı bıraktığına bakılır. Taşımadan sonra 30 gün otomatik temizlik çalışmaz (F5-34'ün koşullarına eklenir).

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

**Paket F6-P2a** · ARY · Basit · Ret 0 · Yalnızca bitişi olan görev: F6-05a (BT-113; Faz 6 yeniden başlayınca verilir, F6-P8'den önce biter)

- [ ] **F6-05a** · ARY · PR — · Zaman Çizelgesi'nde yalnızca bitişi olan görev, bitiş gününde kısa çubukla gösterilir (TASARIM.md "Projeler: Kartlar ve Zaman Çizelgesi" 6). — *Bitti:* Bileşen testi var; başlangıcı ya da süresi uydurulmuyor.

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
- (Mimar, 29.12.2026) `FiltreDugmesi` (ortak/arayuz) hiçbir ekranda kullanılmıyor; bu fazda kaldırılır (PR #143).
- (Mimar, 29.12.2026) Program ağ yokken açılırsa günlük yedeğe bir saat sonra yeniden bakılır. Veri kaybı yok; ağ gelince hemen bakılıp bakılmayacağı bu fazdan önce Baş tasarımcıya sorulur (PR #131).
- (Mimar, 30.12.2026) Kutuya ya da kullanıcının kendi alanına yazılırken başkası o alanı silerse yarım yazı uyarısız kayboluyor (PR #146; çok nadir, yalnızca henüz kaydedilmemiş yazı). Nasıl korunacağı bu fazdan önce Baş tasarımcıya sorulur.
