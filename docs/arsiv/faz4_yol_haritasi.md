# Faz 4 — Yol haritası (arşiv)

Mimar, 30.12.2026 14:29. `docs/YOL_HARITASI.md` dosyasından taşındı; değiştirilmez.

## Faz 4 – Raporlar `[x]`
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

**Paket F4-P5a** · ARY · Basit · Ret 0 · Birleşti (PR #147, 29.12.2026) · "Rapor al" menüsü: F4-11a (BT-103; F4-11 bunu kullanır, sürüm 0.3.0'dan önce birleşir. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F4-11a** · ARY · PR #147 · "Rapor al" düğmesi ve üç satırlı menüsü; "⋯" menüsündeki "Rapor al" satırı da aynı üç seçeneği gösterir (R Ortak 2). — *Bitti:* Bileşen testi var; klavye ve odak öteki menülerle aynı, rapor hazırlanırken düğme soluk.

**Paket F4-P5b** · ARY · Basit · Ret 0 · Birleşti (PR #148, 29.12.2026) · Seçim satırında menü yeri: F4-11b (KP-182; F4-11 bunu kullanır, sürüm 0.3.0'dan önce birleşir. Birleştiren Denetleme ajanı yeni paket vermez, Kullanıcı programı ajanına birleştiğini yazar)

- [x] **F4-11b** · ARY · PR #148 · Seçim satırının sağında, düğmelerin solunda "Rapor al" menüsüne yer (R Ortak 2). — *Bitti:* Bileşen testi var; menü "Çöp kutusuna taşı"nın solunda ve aynı hizada.

**Paket F4-P5** · KP · Basit · Ret 1 · Birleşti (PR #150, 29.12.2026) · Rapor alma: F4-11, F4-12, F4-13, F4-14, F4-19, F4-40

- [x] **F4-11** · KP · PR #150 · Raporlar menüsü ve ekranı; karttan ve seçim satırından "Rapor al". — *Bitti:* Testte üç yerden de doğru kapsamla açılıyor.
- [x] **F4-12** · KP · PR #150 · Kayıt yeri, dosya adı ve sonuç (R Ortak 3–5); `projeRaporu` işlevine projenin ve ortak klasörün kimliği verilir, ağ yolu verilmez (RAP-32). — *Bitti:* Testte var olan dosyanın üzerine yazılmıyor; son klasör hatırlanıyor; biri alınamazsa ötekiler alınıyor.
- [x] **F4-13** · KP · PR #150 · Durum Raporu'nun PDF'e yazdırılması; yazı tipi gömülü. — *Bitti:* Windows testinde PDF oluşuyor, sayfa sayısı doğru.
- [x] **F4-14** · KP · PR #150 · Baştan sona test: uydurma projelerle üç rapor, ağ varken ve yokken; arşiv ve çöp kuralları. İlerleme yüzdesinde tam yarımlar yukarı yuvarlanır (23 / 40 → %58; RAP-32). — *Bitti:* Üç dosya açılıyor, ağ yokken uyarı yazısı çıkıyor; 1–200 görevin bütün oranlarında program ile Excel aynı yüzdeyi gösteriyor.
- [x] **F4-40** · KP · PR #150 · Kişisel Ayarlar'da "Ortak klasör" bölümü ve "Değiştir" (Ortak klasörün hatırlanması 6; Barbaros onayladı, 28.12.2026 15:31). Ekran menüde yoksa bu bölümle açılır. — *Bitti:* Testte ağ varken ve yokken klasör değişiyor; değiştirme F4-39'daki denetimden geçiyor; bekleyen kayıtlar F4-16'daki kurala uyuyor.
- [x] **F4-19** · KP · PR #150 · Paket ayarlarında sürüm 0.3.0. — *Bitti:* Derleme yeşil; zip'te bağlantı ayarı dosyası ve ağ yolu yok.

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

**Paket F4-P12** · KP · Kritik · Ret 0 · Birleşti (PR #145, 29.12.2026) · Ortak klasörün hatırlanması ve seçimin denetlenmesi: F4-38, F4-39 (0.3.0; MIM-138, BT-093; TASARIM.md aynı adlı bölüm)

- [x] **F4-38** · KP · PR #145 · Bağlanılan yol bilgisayardaki yerel klasörde de saklanır (1); `docs/YEDEKTEN_DONUS.md` 50. satırdaki "`baglanti.json` dosyasını silin" adımı buna göre düzeltilir. — *Bitti:* Testte yeni sürüm boş klasöre açılınca soru çıkmıyor; hatırlanan yola ulaşılamıyorsa yeniden sorulmuyor.
- [x] **F4-39** · KP · PR #145 · Seçilen klasörün denetlenmesi (2–5; 6. madde F4-40'ta). — *Bitti:* Tasarımdaki tablonun her satırının testi var; karar verilene kadar seçilen klasöre ve ayara hiçbir şey yazılmadığı gösterildi; bir üst, iki üst ve bir alt klasör denendi; önceden yanlış kaydedilmiş yol açılışta yakalanıyor.

**Paket F4-P9** · KP · Kritik · Ret 1 · Birleşti (PR #146, 29.12.2026) · Yeni bilgi alanları: F4-29, F4-30

- [x] **F4-29** · KP · PR #146 · "Etkin madde siparişi" ve "Patent" açıklama kutuları (tarihi, önceki açıklamaları). — *Bitti:* Tablodaki satırların testi var.
- [x] **F4-30** · KP · PR #146 · Etkin madde kartında "Açıklama" ve "Farmakope ve analitik metot"; "API" etiketi. — *Bitti:* Tablodaki satırların testi var.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Var olan projede bu alanların kaydı yok | Boş görünür; açmakla hiçbir kayıt yazılmaz |
  | 0.2.x sürümü aynı bölüme yazar | Yeni alanlardaki bilgi kaybolmaz (yazamıyorsa kullanıcıya bildirilir) |
  | İki kişi aynı anda iki ayrı kutuya yazar | İkisi de kalır |
  | İki kişi aynı kutuya yazar | Çakışma sorulur |
  | Kutu boşaltılır | Eski yazı "Önceki açıklamalar"da durur |

**Paket F4-P10** · RAP · Basit · Ret 0 · Birleşti (PR #149, 29.12.2026) · Yeni alanlar raporlarda: F4-31 (0.3.0)

- [x] **F4-31** · RAP · PR #149 · Proje Raporu ve Durum Raporu'nda dört açıklama kutusu; Proje Raporu'nda etkin maddenin iki uzun alanı. — *Bitti:* Testte dolu olanlar yazılıyor, boşlar yer kaplamıyor.

**Paket F4-P14** · RAP · Basit · Ret 1 · Birleşti (PR #151, 29.12.2026) · Aktarılan notların yerinin belirlenmesi: F4-32 (0.4.0; F4-P10'dan sonra kodlanır, 0.3.0 yayımlanmadan birleştirilmez: tek başına çıkarsa önizlemede yazan yer ile yazılan yer tutmaz)

- [x] **F4-32** · RAP · PR #151 · Excel aktarımı notları yeni yerlerine yazar (Taşıma tablosu; 6–9); yazan yarısı F4-43. — *Bitti:* Tablodaki her türün testi var; yeri belirlenemeyen satır notlarda kalıyor.

**Paket F4-P15** · ARY · Basit · Ret 0 · Birleşti (PR #152, 29.12.2026) · Rapor sonucunda ek yazı: F4-44 (BT-107; 0.4.0)

- [x] **F4-44** · ARY · PR #152 · `RaporSonucu`'nda sonuç satırının altında isteğe bağlı gri yazı (TASARIM.md "Raporlar › Ortak kurallar" 7). — *Bitti:* Bileşen testi var; yazı verilmezse görünüm eskisiyle aynı.

**Paket F4-P13** · KP · Kritik · Ret 0 · Birleşti (PR #154, 29.12.2026) · Aktarılan notların yerine yazılması ve yerel kopya uyarısı: F4-43, F4-45 (RAP-37, BT-107; F4-P14 ve F4-P15 birleşince; 0.4.0)

- [x] **F4-43** · KP · PR #154 · **Önce (RAP-41):** `testler/veri/test/aktarimVarOlan.test.ts` › "Alan dolu: …" testi PR #151'den sonra kırıktır; PR #151 açıklamasındaki satırla düzeltilir (kural değişmez). `.github/workflows`'taki koşula `ortak/raporlar` eklenir ki `testler/veri` o klasör değişince de çalışsın. Arada bir kalan test de düzeltilir (ARY-51): `yarimKalanYazi.test.tsx` › "Başkası kartta başka bir alanı değiştirdi: iki değer de projede, soru yok"; kayıt sayısı ve ağdaki değerler beklenerek denetlenir, yük altında en az 50 yineleme kalmadan geçer. **Sonra:** Aktarım, Raporlama ajanının yerini bildirdiği notu oraya yazar (Taşıma 1, 6–9); model etkin madde kartlarını da verir. Önizlemede "Programda yeri olmayan bilgiler" yalnızca yeri olmayan notları gösterir. — *Bitti:* Tablodaki her satırın testi var; uydurma dosyayla baştan sona denemede önizlemede yazan yer ile notun yazıldığı yer aynı.
- [x] **F4-45** · KP · PR #154 · Rapor hazırlanırken ağdan okunamayıp bu bilgisayardaki kopyadan yazılan projeler sonuç satırında adıyla söylenir (TASARIM.md "Raporlar › Ortak kurallar" 7). — *Bitti:* Testte ağ yarıda kopunca yalnızca yerel kopyadan yazılan projeler sayılıyor; ağ hiç kopmazsa yazı çıkmıyor.

  | Durum | Beklenen sonuç |
  | --- | --- |
  | Yeri olan not, hedef boş | Yerine yazılır, notlara yazılmaz; kutuda "Excel'den: " ile başlar, tarihi aktarım günüdür |
  | Aynı kutuya giden birden çok not | Tek yazı olur, hepsi içindedir |
  | Hedef dolu | Var olan yazı durur, gelen altına eklenir |
  | Aynı yazı hedefte ya da kutunun önceki açıklamalarında var | Yeniden yazılmaz |
  | Programda zaten olduğu için alınmayan not | Yazılmaz; önizlemede kapalı satırda görünür (Taşıma 9) |
  | Yeri bulunamıyor (kart ya da DMF / CEP bölümü silinmiş) | Not, notlara yazılır; kaybolmaz |
  | Önizlemeden sonra başkası hedefi değiştirdi | Genel birleştirme kuralı; hiçbir yazı sessizce ezilmez |
  | Aktarım yarıda kaldı, yeniden denendi | Yazı iki kez eklenmez |

**Paket F4-P16** · ARY · Basit · Ret 0 · Arada bir kalan arayüz testi: F4-47 (KP-186; H26)

- [x] **F4-47** · ARY · PR #155 · `genelEkranlarTarayici.test.ts` › "Genel Bakış: 1440 px'te altı kart tek satırda…" testinin Windows'ta 5 saniyelik süreyi aşmasının nedeni bulunur ve giderilir; süre yalnızca neden tarayıcının ilk açılışıysa uzatılır ya da açılış `beforeAll`'a alınır. — *Bitti:* Neden PR'da kanıtıyla yazılı; Windows'ta ve yük altında yinelemelerde kalmıyor.

**Paket F4-P11** · RAP · Kritik · Ret 0 · Tamamlandı (30.12.2026, PR yok) · Gerçek projelerdeki notların taşınması: F4-33 (0.3.0 Barbaros'ta kurulunca; paketi Mimar verir; PR yok, sonuç Barbaros'a sohbette)

- [x] **F4-33** · RAP · PR — · Barbaros'un verdiği güncel klasör kopyasından yalnızca yeni revizyon dosyaları üretilir (Taşıma 1–5). — *Bitti:* Tablodaki satırlar önce kopyada denendi; var olan hiçbir dosya değişmedi; Barbaros sonucu programda gördü. Hiçbir gerçek bilgi repoya yazılmaz.
- [x] **F4-51** · RAP · PR — · Güncel Milestone Excel'lerindeki tarihler, bağlı görevlere bir kez taşınır (Barbaros, 30.12.2026 11:34; kural: MIM-157'nin yanıtı). Tarihler farklıysa Milestone'daki geçerlidir; boş tarih programdakini silmez. — *Bitti:* Yalnızca belirsiz tarihler Barbaros'a soruldu; Milestone sekmesi dosyadaki tarihleri gösteriyor; tablodaki koşullar burada da sağlanıyor.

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

**Sıra:** Dosyanın başındaki "Güncel sıra".
