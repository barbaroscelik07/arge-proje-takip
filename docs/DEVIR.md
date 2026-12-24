# Devir notu

**Son güncelleme:** 24.12.2026 · Denetleme ajanı

Biten fazların devir notları `docs/arsiv/` klasöründe (`faz0_devir.md`, `faz1_devir.md`).

## Durum

- Faz 0 (altyapı testi) 15.12.2026'da, Faz 1 (veri katmanı) 21.12.2026'da tamamlandı. Hedef kontrolleri `docs/arsiv/` klasöründe.
- Veri katmanı `ortak/veri/` klasöründe: kilitsiz kayıt (`.dat`, revizyon dosyaları, dayanak zinciri, birleştirme), geçmiş, şema, özetler, yerel kopya, bekleyen kayıtlar, bakım modu, şablon v1 ve Milestone tanımı (TASARIM.md "Kilitsiz kayıt yöntemi", "Faz 1 öncesi kararlar").
- Tasarım: TASARIM.md ve KARARLAR.md. Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Akış: Paket denetimi (21.12.2026). Kodlama ajanı paket başına tek PR açar, Denetleme mesajının içine başlatma mesajının tamamını koyar.
- Ajanlar: Mimar, Kullanıcı programı, Yönetici programı, Arayüz, Raporlama, Denetleme (`ajanlar/`).
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Faz 2'de birleşen paketler

**F2-P1 · Arayüz iskeleti (F2-01) · PR #66 · 21.12.2026**

- `ortak/arayuz/` artık `@arge/arayuz` adlı React + TypeScript paketi; testleri `testler/arayuz/` klasöründe. Örnek bileşen `Imza` yalnızca imza yazısıdır; imza alanının yeri ve görünüşü F2-06'da.
- F2-02 için (KP): `kullanici_programi/package.json` → `"@arge/arayuz": "file:../ortak/arayuz"`; içe aktarma `from '@arge/arayuz'`. Programın `tsconfig.json` dosyasında `paths` gerekir: `"react": ["./node_modules/@types/react"]`, `"react/*": ["./node_modules/@types/react/*"]`; yoksa tip kontrolü "react/jsx-runtime" bulunamadı hatası verir. `testler/kullanici_programi/` vitest ayarında `resolve.dedupe: ['react', 'react-dom']` gerekebilir (örnek: `testler/arayuz/vitest.config.ts`).
- F2-03 için (KP): `testler/arayuz/` komutları `npm ci`, `npm run typecheck`, `npm test`.
- Doğrulanmadı: arayüz testlerinin Windows'ta çalışması (F2-03'te Actions'a bağlanacak); paketin gerçek pencerede görünmesi (F2-02).

**F2-P2 · Program iskeleti (F2-02, F2-03, F2-04) · PR #67 · 21.12.2026**

- `kullanici_programi/` Electron + React + TypeScript projesi kuruldu; testleri `testler/kullanici_programi/` klasöründe. Bütün paketler `devDependencies`'te ve derlemeye gömülür. Boş pencere yalnızca `Imza` bileşenini ve gerekirse bağlantı uyarısını gösterir.
- Actions: `test.yml`'de "Kullanıcı programı" ve "Ortak arayüz" Windows işleri; `build.yml`'de kullanıcı programının klasör + zip derlemesi ve pencere açılış kontrolü. Kullanıcı programının sürüm (Release) akışı F2-44'te.
- Bağlantı ayarı program klasöründeki `baglanti.json` dosyasında. Bağlantı durumu ana süreçte `baglantiAyariniHazirla` sonucunda tutulur; sonraki adımlar veri işlevlerine `agYolu` ve `YEREL_KLASORLER` değerlerini verir.
- Sürüm klasörleri: Yeni sürüm ayrı klasöre açılınca `baglanti.json` orada olmaz; kopyalanmazsa program yolu yeniden sorar (F2-44/F2-46 ya da sürüm geçişi adımında ele alınmalı).
- Yol yanlış girilirse program her açılışta "Ağ klasörüne ulaşılamıyor." der; düzeltmek için `baglanti.json` silinir.
- Doğrulanmadı: WebDAV klasörünün klasör seçme penceresinde seçilebilmesi; ulaşılamayan ağ yolunda hatanın ne kadar sürede döndüğü (program pencereyi bu cevaptan sonra açar); yalnızca `ortak/` ya da yalnızca `testler/faz0/` değişen PR'da doğru derleme işinin seçilmesi.

**F2-P3 · Tema ve temel bileşenler (F2-05, F2-06, F2-07) · PR #68 · 21.12.2026**

- `ortak/arayuz/` paketinde A4 teması (`RENKLER`, yazı boyutları, `TEMEL_STIL`), gömülü IBM Plex Sans, `KenarMenu`, `Logo`, `Imza` (`vurgulu` seçeneği), `DurumEtiketi`, `OncelikIsareti` ve `IlerlemeCubugu` var. Yazı tipi, paket içe aktarılınca kendiliğinden yüklenir.
- KP: Programın en dış öğesine `style={TEMEL_STIL}` verilir; menü `<KenarMenu girisler secili onSec />` ile kullanılır, imza menünün içindedir.
- KP (F2-44, sürüm zip'i): Yazı tipinin lisansı (`ortak/arayuz/yazi_tipi/OFL.txt`) dağıtılan klasöre de konmalı; derleme bunu kendiliğinden kopyalamıyor.
- KP: Gecikmiş tarihin kırmızısı (`RENKLER.gecikmeKirmizi`) "Beklemede" etiketinin hemen yanındaki hücreye konmamalı (G2).
- ARY: Seçili satırdaki etiket ve çubuk zemini (`suruyorSeciliZemin`, `cubukSeciliZemin`) F2-09'da tabloyla birlikte ele alınacak. Ağ durumu satırı F2-08'de.
- Doğrulanmadı: bileşenlerin gerçek Electron penceresindeki görünüşü (Chromium tarayıcısında bakıldı); menünün kapalı halinin görünüşü tasarımda çizili değil.

**F2-P4 · Ekran bileşenleri (F2-08, F2-09, F2-10, F2-11; F2-P4a'dan F2-11a, F2-11b) · PR #69 · 21.12.2026**

- `ortak/arayuz/` paketine eklendi: `UstAlan`, `AramaKutusu`, `FiltreDugmesi`, `Dugme`, `AgDurumu`, `DurumOzetKarti`/`DurumOzeti`, `Tablo`, `Sekmeler`, `Alan` ve giriş kutuları, `UyariSeridi`, `OnayPenceresi`, `CakismaPenceresi`, `ProgramCercevesi`, `PROJE_DURUMLARI`/`ProjeDurumuEtiketi`. Kenar menünün kapalı hali kaldırıldı.
- KP: Dış çerçeve `<ProgramCercevesi menu={<KenarMenu … agDurumu={…} />}>`; `TEMEL_STIL` bunun içindedir, ayrıca verilmez.
- KP: Değerler: tarih `"YYYY-AA-GG"` ya da `null`; sayı `number` ya da `null`; sayı+birim `{ sayi, birim }`; çoklu seçim metin dizisi; öncelik 1–5 ya da `null` (Belirlenmedi).
- KP: Tablo sütunu `duzenle: (satir, g) => <TarihGirisi {...g} deger={satir.bitis} />`; değer `onDuzenle(satır, sütun, değer)` ile gelir. `duzenle`/`onDuzenle` (`Alan`'da `onDegis`) verilmezse salt okunur (bakım modu, F2-23). Sıralama, seçim ve kayıt programda tutulur.
- KP: Sipariş durumu ve sorumlu adı (F2-29) hücresi `<ListeGirisi serbest … />`. Kopyala/yapıştır (F2-30) için seçili hücreler `onHucreSec` ile gelir; pano işlemi programdadır.
- KP: `BaglantiUyarisi` görünüşü için `UyariSeridi` kullanılabilir. Geciken tarihin kırmızısı sarı etiketle aynı hücreye konmaz.
- Doğrulanmadı: bileşenlerin gerçek Electron penceresindeki görünüşü (Chromium/Chrome'da bakıldı); yüzlerce satırlı tabloda hız.

**F2-P4b · Satır altı ayrıntı ve bölüm başlığı (F2-11c, F2-11d) · PR #70 · 21.12.2026**

- KP (F2-39): `<Tablo … ayrinti={(gorev) => …} />`. Yalnızca Görevler tablosunda verilir (BT-023). Düzenlenebilir hücrede Enter düzenlemeyi, salt okunur hücrede ayrıntıyı açar.
- KP (F2-35): `<BolumBasligi ad kimlik eklenen="alan" onEkle onIslem kapaliIslemler />`. İlk bölümde `['yukariTasi']`, son bölümde `['asagiTasi']` kapalı verilir. Bakım modunda `onEkle` ve `onIslem` verilmezse düğmeler görünmez. "Sil" yalnızca olay verir; onayı program `OnayPenceresi` ile sorar.
- KP: Alan ve tablo satırı için `<IslemMenusu ad onSec kapali />`; tuşları ve tıklamaları tabloya karışmaz.
- Doğrulanmadı: gerçek Electron penceresindeki görünüş ve davranış (Chromium'da denendi).

**F2-P4c · Hücre içi düğmeler klavyeyle (F2-11e) · PR #71 · 22.12.2026**

- KP: Değişiklik gerekmiyor; `Tablo`nun kullanımı aynı. Odak hücredeki bir düğme ya da bağlantıdayken tuşlar tabloya gitmez; yalnızca Esc açık ayrıntıyı kapatır.
- Doğrulanmadı: gerçek Electron penceresinde denenmedi (Chromium'da denendi).

**F2-P5 · Şablon ve kişi listesi (F2-12, F2-13, F2-14) · PR #72 · 22.12.2026**

- Şablon v1 artık Bilgiler sekmesinin 8 bölümünü taşır (`ortak/veri/src/bilgiBolumleri.ts`); yeni projede altı dosyaya boş değerlerle kopyalanır. `bilgiler` alanı olmayan şablon kaydı geçersiz sayılır.
- KP (F2-20): Değerler `genel` verisinde `bilgiBolumleri.<bölüm>.alanlar.<alan>.deger` yolundadır. `genel` bölümü: `urun_adi`, `farmasotik_form`, `durum`, `oncelik`, `hedef_bitis_tarihi`; `sorumlular` bölümü: `formulasyon_sorumlusu`, `analitik_sorumlusu`, `analist`.
- KP (F2-35): `bilgiBolumleriniOku` sıralı görünüm verir; alan ekleyen, sıralayan ya da silen işlev henüz yok.
- KP: Durum ve öncelik değerlerinin saklama biçimi belirlenmedi (alan boş gelir); ekran adımında TASARIM.md'deki listelere göre yazılır.
- KP: Durum açıklaması `durumAciklamasiniDegistir(genelVeri, kutu, metin, tarih)` ve `durumAciklamasiOku(genelVeri, kutu)`; kişi listesi `kisiListesiniOku(kok)`, `kisiyiBul`, `isimdenRol`.
- Doğrulanmadı: gerçek ağ klasöründe davranış.

**F2-P6 · Etkin madde ve sipariş (F2-15, F2-16) · PR #73 · 22.12.2026**

- `ortak/veri/src/siparis.ts`: `etkin_madde` (etkin madde → menşei → sipariş/lot satırı) ve `tedarik` (satırlar, kategoriler) veri yapıları ile sipariş durumu kuralı. Yeni projede iki bölüm `{}` ile açılır; okuma işlevleri bunu boş veri sayar.
- KP (F2-37): `etkinMaddeleriOku` sıralı görünümü ve menşei başına `toplamGelen` listesini verir (birim birim, dönüştürülmez; BT-026). Değiştirme: `etkinMaddeEkle`, `menseiEkle`, `lotSatiriEkle`, `lotSatiriniDegistir`. Menşei ile DMF/CEP satırı arasındaki bağ henüz yok; F2-37'de eklenecek.
- KP (F2-38): `tedarikOku`, `tedarikKategorileri`, `tedarikKategorisiEkle`, `tedarikSatiriEkle`, `tedarikSatiriniDegistir`. Tedarik satırı ile referans ürün arasındaki bağ henüz yok; F2-38'de eklenecek.
- KP: Durum metin olarak verilirse elle girilmiş sayılır ve tarihlerle değişmez; boş verilirse durum yeniden tarihlerden bulunur.
- KP (F2-P6a): Sıra listeleri `etkinMaddeSirasi`, `menseiSirasi`, `satirSirasi`, `kategoriSirasi`, `alanSirasi`. Sıra listesinde olmayan kayıt okumada sona gelir.
- Kart alanı ekleme, satır silme, sıralama ve çoğaltma işlevleri henüz yok; ekran adımlarının işi.
- Doğrulanmadı: gerçek ağ klasöründe davranış.

**F2-P6a · Liste birleştirmesi ve bileşik değerler (F2-16a, F2-16b) · PR #74 · 22.12.2026**

- Satır, bölüm, alan ve görev listeleri kalıcı kimlikle birleşir (`ortak/veri/src/birlestirme.ts`). `{sayi, birim}` ve `{metin, elle}` birleştirmede ve geçmişte tek değerdir.
- KP (F2-35, F2-41b): Bölüm sırası `genel` dosyasındaki `bolumSirasi` listesindedir; bölümün kendisi kendi dosyasındadır, bu yüzden bölüm eklemek iki dosyaya yazılır. Listede olmayan bölüm okumada sona gelir.
- KP (F2-17 – F2-19, F2-39 – F2-41): Görevler `gorevler[<kimlik>]` ve `gorevSirasi` biçimindedir; bir grubun görevleri sıra listesinden `grup` alanına göre süzülür. Şablondan gelen görevin kimliği numarasıdır.
- KP (F2-40): Yeni görev rastgele kimlik almalı, numarası kimlik olarak kullanılmamalı.
- KP (çakışma ekranı): Sıra sorusunda (`tur: 'sira'`) `esasDeger` ve `dalDeger` iki tam sıradır; "Satır sırası iki yerde değiştirildi" metniyle yan yana gösterilir.
- Doğrulanmadı: gerçek ağ klasöründe davranış; iki bilgisayarın saati farklıysa aynı yere eklenen satırların sırası (satır kaybı olmaz).

**F2-P7 · Hesaplar ve özet (F2-17, F2-18, F2-19, F2-20) · PR #75 · 22.12.2026**

- Hesaplar `ortak/veri/` içinde: `gorevTarihHesaplari` (planlanan başlangıç/bitiş, gerçekleşen süre, sapma), `projeIlerlemesi` (proje ve grup sayıları), `milestoneHesabi` (16 adım, PM ilerlemesi, sıradaki adım; `bugun` "YYYY-AA-GG" olarak verilir).
- KP (F2-33, F2-34, F2-39, F2-41): Ekranlar hesapları bu işlevlerden alır, kendisi hesaplamaz. Projeler tablosu özetin alanlarını kullanır (`projeOzetiUreticisi`). Tarih yalnızca `gecikmeli: true` ise kırmızı gösterilir.
- Milestone tanımı yoksa özetteki PM ilerlemesi boştur (`null`, "—").
- Özet, üretildiği şemayı kaydın `sema` alanında taşır; eski şemalı özet yeniden üretilir, daha yeni şemalıya dokunulmaz.
- Doğrulanmadı: Gerçekleşen sürenin +1 günle sayılması ve sapmanın işareti (artı = gecikme) şirketin Timeline dosyasıyla karşılaştırılmadı (dosya repoda yok).

**F2-P8 · Program çekirdeği (F2-21, F2-22, F2-23) · PR #76 · 22.12.2026**

- KP (F2-24 ve sonrası): Ekranlar veriye yalnızca `window.arge` ile erişir. Kayıt `kaydet({kimlik, bolum, dayanak, veri})`; `dayanak` okunan bölümün `esas.ad` değeridir. Projeler listesi `ozetler()` ve `ozetlerDegisti` ile gelir; proje açılınca `projeAcildi(kimlik)` çağrılır.
- KP: `duzenlemeAcik(programDurumu)` false iken (bakım modu) düzenleme kapalı gösterilir. Uyarılar düz kutudur; tasarıma göre görünüş ekran adımlarında yapılır.
- KP (F2-25): Okunan bölümde `cakismaVar` true ise birleştirme ve soru ekranı henüz yok.
- Kayıtla birlikte geçmiş bölümüne (`gecmis_<yıl>`) yazma bu pakette yapılmadı (TASARIM.md "Kayıt kuralları" 5; açık nokta, DEN-105).
- Kayıttan sonra yazılan özet, listeye en geç 15 saniyede gelir.
- Doğrulanmadı: Windows'ta disk dolu olduğunda verilen hata kodu ve davranış (dolu disk Linux'ta denendi); proje başına klasör listesinin WebDAV'daki süresi; ilk iki commit'in Windows'ta tek başına çalışması.

**F2-P8a · Bekleyen klasöründe boş dosya (F2-23a) · PR #77 · 22.12.2026**

- Klasöre yazılamayan bekleyen kayıt bellekte bekler; her kaydetmede, her düzenli denetimde (ağ olmasa da) ve gönderimden önce yeniden denenir. Yerel disk uyarısı bellekte kayıt kaldıkça açıktır; gönderimin yerel diske yazamaması da uyarıyı açar. Deneme dosyası kaldırıldı.
- KP (F2-24): `kaydet` artık `bellekte` sonucunu da döndürebilir. Ekran bunu "kaydedilmedi" saymamalı; dönen `ad` sonraki düzenlemenin dayanağı olarak kullanılabilir. `kaydedilemedi` yalnızca beklenmeyen hatada döner.
- Yerel disk uyarısının metni değişmedi; yalnızca bellekte bekleyen kayıt için farklı metin istenirse bu tasarım kararıdır.
- Doğrulanmadı: Windows'ta disk dolu olduğunda verilen hata kodu ve davranış (Linux'ta denendi, Windows testlerinde taklit edildi). Program kapanırsa yalnızca bellekteki kayıtlar kaybolur.

**F2-P4d · Çakışma penceresinin etiketleri (F2-11f) · PR #78 · 22.12.2026**

- `CakismaPenceresi` üç isteğe bağlı özellik aldı: `etiketler` (iki değerin başlığı), `kayitZamanlari` (ISO zaman ya da `null`; değerin altında "kaydedildi GG.AA.YYYY SS:DD"), `sira` ("Alan 2 / 3"). Verilmezse pencere eskisi gibidir. `onSec`: 'sizin' birinci (soldaki), 'diger' ikinci değerdir.
- KP (F2-25): Dallardan birini bu bilgisayar yazdıysa `etiketler` verilmez. Yazmadıysa `etiketler={['Değer 1', 'Değer 2']}` ve `kayitZamanlari={[zaman1, zaman2]}` verilir. Alan alan sorulurken `sira={{ no, toplam }}` verilir. Zaman bilgisayarın saat dilimine göre yazılır (`zamanYaz`).
- Doğrulanmadı: pencerenin Electron içindeki görünüşü.

**F2-P9 · Kayıt ve çakışma ekranı (F2-24, F2-25) · PR #79 · 22.12.2026**

- KP (F2-26 ve sonrası): Ekranlar değişiklikleri `window.arge.degisiklik` ile gönderir ve değişiklikten önce gösterdikleri bölüm verisini (`onceki`) de ekler. Köprüde doğrudan kaydetme yok. `duzenlemeAcik(durum)` false iken (bakım ya da kapanış) alanlar salt okunur gösterilir.
- KP (F2-33): Proje açılınca `<CakismaSorulari kimlik=... />` bileşeni projeyle birlikte açılmalı.
- KP: Veri kaydı yazan her yeni yol `merkeziYaz` üzerinden yazar; ağa yazan her yeni iş `yazmaIsi` kapısından başlatılır ki kapanış onu beklesin.
- "Kaydedilmeyi bekliyor" yazısının yeri ve görünüşü ekran adımlarında (F2-26/F2-33) belirlenecek; şimdilik pencerenin üstünde düz yazı.
- `yazilan_kayitlar` klasöründeki adlar temizlenmiyor; kayıt sayısı kadar boş dosya birikiyor.
- F2-22'nin "Düzenli yenileme" testi yük altında ara sıra düşüyor (yeniden çalıştırmada geçti).
- Doğrulanmadı: Windows'ta Electron'da çarpıyla kapatma, "Kaydediliyor…" yazısının ve çakışma penceresinin görünüşü; gerçek ağda 15 sn'lik kapanış beklemesi (yerel disk de takılırsa toplam 30 sn'yi bulabilir); gerçek ağ kopması; iki bilgisayardan gerçek eşzamanlı yazma ve WebDAV'da yeni dosyanın listede görünme süresi.

**F2-P4e · Projeler ekranı için bileşen ekleri (F2-11g) · PR #80 · 22.12.2026**

- KP (F2-26): `KenarMenu` isteğe bağlı `kayitDurumu` yazısını alır; ağ durumunun hemen üstünde tek satırda görünür, verilmezse ya da boşsa görünmez. Menüde yazıya 184 px yer kalıyor: "Kaydedilmeyi bekliyor · Rupatadin 10 mg Tablet" ekranda "Kaydedilmeyi bekliyor · Rupatad…" görünür, tamamı ipucundadır.
- KP (F2-28): `Dugme` `kapali`, `OnayPenceresi` `onayKapali` alır. İlk odak için `data-odaklan` doğrudan `<input>` üzerinde olmalı (sarmalayan öğede değil). Girişte Enter'a basınca oluşturma pencerede yok; istenirse programda bağlanır.
- Doğrulanmadı: eklerin Electron penceresindeki görünüşü.

**F2-P10 · Projeler ekranı (F2-12a, F2-20a, F2-26, F2-27, F2-28) · PR #81 · 22.12.2026**

- Ağ durumu ve kayıt satırı `Menu.tsx`, ekranın listesi `projelerListesi.ts`, filtre `projeFiltresi.ts` dosyasında.
- KP (F2-29): Öncelik 1–5 sayısı ya da boş (Belirlenmedi) olarak yazılmalı; okuma "1" metnini de kabul ediyor. "Proje türü" `projeTurunuDegistir` ile yazılmalı (eski projede alanı doğru yerde oluşturur). Sorumlular A4'teki gibi tek sütunda (F ve A); hücre içi düzenlemede iki adın nasıl düzenleneceği F2-29'da çözülmeli.
- KP (F2-33): "Proje kartını aç" düğmesi `ProjeOzetPaneli.tsx` içinde bağlanacak.
- KP (F2-35): "Proje türü" alanı eski projede okurken eklendiği için kullanıcı bu alanı silerse yeniden boş görünür; alan silme yapılırken "silindi" ile "hiç yoktu" ayrılmalı.
- KP: Özetin içeriği değişince `OZET_SEMA_SURUMU` artırılmalı. Özet bölümlerine temizlik uygulanırsa `programSemasi: OZET_SEMA_SURUMU` verilmeli.
- Ağ yokken seçilen projenin Milestone fazları ve Sıradaki adımlar blokları "—" gösterir (Milestone tanımı yalnızca ağdan okunuyor).
- Doğrulanmadı: ekranların Windows'taki görünüşü; gerçek WebDAV klasöründe yeni projenin listede hemen görünmesi (geç görünürse sonraki yenilemede gelir ve seçili olur).

**F2-P11 · Tabloda Excel benzeri kullanım (F2-29, F2-30, F2-31, F2-32) · PR #82 · 23.12.2026**

- İşlem, onay, uyarı ve geri alma akışı `useTabloIslemleri.tsx`; bekleyen değerin tabloda gösterilmesi `useTabloSatirlari.ts`; pano `tabloPanosu.ts`; geri alma `geriAlma.ts` dosyasında. Hücre değişikliği ana süreçte `hucreDuzenleme.ts` ile otomatik kayda verilir.
- Kayıt yoluna eklenenler: `KaydetIstegi.dalda` (kayıt, programın kendi son kaydına yeniden dayandırılmaz), `OtomatikKayit.hemenKaydet` ve `tutulanVeri`. Yazma yine `merkeziYaz` ve `yazmaIsi` üzerinden.
- KP: Tabloda düzenlenecek yeni bir alan `ortak/veri/src/tabloAlanlari.ts` ve ekrandaki `tabloAlanlari.ts` dosyalarına eklenir.
- KP (F2-33 ve sonrası): Ctrl+Z geçmişi yalnızca tablodaki işlemleri tutar; proje kartındaki düzenlemeler bağlı değil. Yazılamayan geri alma geçmişten çıkar, ikinci Ctrl+Z onu yeniden denemez (değer uyarı şeridinde listelenir).
- Doğrulanmadı: Windows'taki görünüş; Excel programının kendisiyle kopyala/yapıştır (PM ilerlemedeki "3/16" yazısını Excel tarihe çevirebilir); gerçek WebDAV klasöründe hız.

**F2-P11a · Açıklama kutusu ve tutulan satırın yeri (F2-16c, F2-16e) · PR #83 · 23.12.2026**

- Açıklama kutusunun metni ve tarihi birleştirmede tek değer; "Önceki açıklamalar" listeleri birleşir, seçilmeyen açıklama da bu listeye girer (`birlestirme.ts`, `durumAciklamasi.ts`).
- Silme–değiştirme sorusunda tutulan satır, alan ya da bölüm ortak dayanaktaki yerine döner (`yerineKoy`). Ortak sıra bilinmiyorsa (zincir kopuk) yeri garanti değildir, öğe kaybolmaz.
- KP (F2-35): Bölüm silinirken kimliği `bolumSirasi` listesinden çıkarılmaz (KARARLAR.md 23.12.2026 08:02). Bölüm taşınırken silinmiş bölümlerin kimlikleri `yerineKoy(eskiSira, gorunenYeniSira, eskiSira)` ile korunur. Alan, tablo ve satır silinirken kimlik eskisi gibi listeden çıkarılır.
- KP (F2-36): Kutular `durumAciklamasiniDegistir` ile yazılır; birleştirme "Önceki açıklamalar"ı kendisi tamamlar.
- Doğrulanmadı: çakışma penceresinin Windows'taki görünüşü; gerçek WebDAV klasöründe davranış; bölüm ve alan silme ekranı (F2-35) ile kutunun ekranı (F2-36) henüz yok, testte silme doğrudan veride yapıldı.

**F2-P11b · Yeni görev numarası ve özetin Milestone tanımı (F2-16d, F2-16f) · PR #84 · 23.12.2026**

- KP (F2-40): Görev `gorevEkle(veri, gorev, sonra?)` ile eklenir ve çoğaltılır; numara elle verilmez. Numara birleştirmede değişebilir: ekran numarayı kayıttan okur, görevi kimliğiyle izler.
- En büyük numaralı eklenmiş görev silinirse sonraki yeni görev aynı numarayı alır (kural: en büyük numaranın bir fazlası).
- Özet üreten kod `projeOzetiUreticisi(await milestoneTanimKaydiniOku(kok))` kullanır. Özetin şema sürümü 3; eski özetler ilk denetimde yeniden üretilir. "Güncel değil" işareti ekranda gösterilmiyor (tasarımda yok).
- Faz 5: Tanım değişince açık kalan bilgisayarlarda öteki projelerin özeti, proje açılınca, program yeniden açılınca ya da bakım bitince yenilenir.
- Doğrulanmadı: tanımı değiştiren ekran (Faz 5) ve görev ekleme ekranı henüz yok; çok projede ilk denetimin gerçek WebDAV klasöründeki süresi.

**F2-P4f · Satır ve alan menüleri, görev etiketleri (F2-11h, F2-11i, F2-11j) · PR #85 · 23.12.2026**

- KP: Satır menüsü `satirMenusu={{ islemler: SATIR_ISLEMLERI, onSec: (satir, islem) => … }}`. "sil" silmez; onayı program sorar. İlk satırda Yukarı taşı, son satırda Aşağı taşı kendiliğinden soluktur; başkaları `kapali(satir)` ile. Eski `onCogalt` ve çoğaltma düğmesi kalktı.
- KP: Yeni satırın kimliği `duzenlenecekSatir` ile verilir (ilk hücre düzenlemeye açılır), bitince `undefined` yapılır. Boş satırı kaldırmak programdadır: satırdan çıkış `onHucreSec` (başka satır) ve tabloyu saran öğenin `onBlur`'u (tablo dışı) ile anlaşılır; kutudaki değer `onDuzenle` ile bu olaylardan önce gelir.
- KP: Alan menüsü `onIslem` ve `kapaliIslemler`; programın kullandığı alanlarda `['yenidenAdlandir', 'sil']`. Bakım modunda `onIslem` ve `satirMenusu` verilmez.
- KP: Etkin madde ve menşei kartında `<IslemMenusu ad islemler={['yukariTasi', 'asagiTasi', 'sil']} onSec />`.
- KP (F2-17a): `GorevDurumuEtiketi` beş durumludur; adlar veri katmanındaki listeyle aynı olmalı ("Beklemede" orada henüz yok).
- Doğrulanmadı: menülerin Electron penceresindeki (Windows) görünüşü.

**F2-P4g · Açılır listede duran fare (F2-11k) · PR #87 · 23.12.2026**

- KP için değişiklik gerekmiyor; açılır listenin kullanımı aynı. Seçenek yalnızca fare hareket edince vurgulanır; klavyeyle açılan listenin üstünde duran fare değeri değiştirmez.
- Doğrulanmadı: Electron penceresinde (Windows) denenmedi.

**F2-P12b · Test ve derleme süresinin kısaltılması (F2-34a) · PR #88 · 23.12.2026**

- PR'da tek Windows işi var; yalnızca değişen klasörlerin testleri çalışır (tablo PR #88'de). Üç klasör birden değişince 3:33 sürdü.
- Kayıt, bekleyen kayıt, birleştirme ya da kapanış kodu değişen pakette ajan `testler/kullanici_programi/` içinde `npm run test:agir` komutunu kendi ortamında çalıştırır, sonucunu PR'a yazar (DENETIM.md C1).
- Test adımları Windows'ta PowerShell'de çalışmalı; `bash` ile "klasöre yazılamıyor" testlerinden 3'ü kaldı (kesin sebebi doğrulanmadı).
- `ortak/arayuz` değişince kullanıcı programının testleri PR'da çalışmaz; Arayüz ajanı onları kendi ortamında çalıştırır (`ajanlar/arayuz.md`).
- Kod değişikliği PR'da derlemeyi başlatmaz; paketlemeyi bozan bir kod değişikliği ancak derlemede görülür. Kullanıcı programının sürüm akışı F2-44'te eklenecek.
- Doğrulanmadı: sürüm akışının yeni sırası (ağır taramalar → derleme → Release) gerçek bir sürümle; yeni commit gelince eski çalışmanın iptali.

**F2-P12 · Dar pencere ve proje kartı (F2-32a, F2-33, F2-34) · PR #86 · 23.12.2026**

- F2-35 ve F2-35a: yeni işlemler `BilgiIslemi` türüne ve `bilgiIslemiUygula` işlevine eklenir; ekran `degistir(islem)` ile gönderir. Bölüm başlığında `onEkle` ve `onIslem` henüz verilmiyor, bu yüzden "+" ve "⋯" görünmüyor.
- F2-36: Bilgiler sekmesindeki tablolar ve iki açıklama kutusu şimdilik salt okunur. A4'te olup F2-36'ya kalanlar: tabloların altındaki notlar, hücrelerdeki etiketler, açıklama kutularının çerçevesi ve "Son güncelleme" satırı, "+ Satır ekle".
- Yeni sekmeler `ProjeKarti.tsx` içindeki sekme alanına eklenir; verileri `projeKarti` yanıtına konur.
- Tablonun adı, bölümde alan ya da başka tablo da varsa üstünde yazılır ve tablo çerçeve içinde görünür; yalnızca tek tablosu olan bölümde yazılmaz.
- Doğrulanmadı: Windows görünümü (F2-46); gerçek WebDAV klasöründe kartın açılma süresi.

**F2-P12a · Bilgiler özelleştirme (F2-35, F2-35a) · PR #89 · 23.12.2026**

- F2-36: "+" ile açılan boş satır yalnızca ekrandadır (`BolumKarti` içindeki `bosSatir`); kaydedilmez. Satır kaydı için `BilgiIslemi` türüne satır işlemleri eklenir. A4'teki "+ Satır ekle" düğmesi (Birim formül) F2-36'dadır.
- F2-41b (sürükle-bırak): bölüm ve alan sırası `bolumTasi` ve `alanTasi` ile birer adım taşınır; sürükleme için hedef sırayı alan bir işlem gerekir. Silinmiş bölümlerin kimlikleri `yerineKoy` ile korunur.
- Programın kullandığı alan ve tabloların listesi `KORUNAN_BILGILER` (`bilgiDuzenleme.ts`). Şablona program için yeni bir alan eklenirse bu liste de güncellenir.
- Yeni alan türleri veri biçimine eklendi (`uzun_metin`, `sayi`, `sayi_birim`, `liste`, `coklu_secim`, `onay_kutusu`). Şema sürümü artırılmadı: program henüz yayımlanmadı.
- Doğrulanmadı: Windows görünümü (F2-46).

**F2-P4h · Kalan proje kartı ekranlarının görsel parçaları (F2-11l, F2-11m) · PR #90 · 23.12.2026**

- Ekran–parça tablosu PR #90'ın açıklamasındadır.
- F2-37: `BelgeEtiketleri` DMF / CEP renk ve yazı kuralını (BT-038) kendisi uygular; program yalnızca bağlı satırın DMF, CEP ve değerlendirme değerlerini verir. Yazıyı ve rengi kendisi vermek isterse `BelgeEtiketi` kullanır. İkisi de `MenseiKarti`'nin `etiketler` özelliğine verilir.
- SKT ekranda AA.YYYY'dir; `AyGirisi`'nin verdiği değer "YYYY-AA" metnidir.
- Serbest birim `serbestBirim` özelliğiyle açılır. Önce harfi harfine aynı birim, yoksa harf farkı gözetmeden eşleşen birim alınır; değiştirilmeyen miktar kayıttaki haliyle kalır.
- "N adım eşleştirilmemiş" yazısı programdadır; `UyariSeridi` ile gösterilecekse "bilgi" türü kullanılır ("uyari" sarıdır, geciken kırmızı tarihle aynı ekranda durur; G2).
- `SayiBirimGirisi` `ParcaliGirisler.tsx` dosyasına taşındı; dışa aktarılan adı aynı.
- Doğrulanmadı: Electron penceresinde denenmedi (yalnızca Chromium).

**F2-P13 · Bilgiler tabloları, Etkin Madde ve Tedarik (F2-36, F2-37, F2-38) · PR #91 · 23.12.2026**

- Kart işlemlerinin tek girişi `kartIslemiUygula` (`ortak/veri/src/kartIslemleri.ts`); bir işlem birden çok dosyayı değiştirebilir. Görevler (F2-39, F2-40) aynı yola eklenebilir; satır tabloları için ekranda `KartTablosu.tsx` var.
- F2-41b (sürükle-bırak): satırlar `satirTasi` ile birer adım taşınıyor; sürükleme için hedef sırayı alan bir işlem gerekir.
- Bağ, kaydın içinde bağlı satırın kimliğidir (`referans_urun`, `dmf_satiri`). Bağlı satır silinince kimlik kayıtta kalır ama yok sayılır, son ad kayda yazılır; satır geri gelince bağ da kendiliğinden geri gelir (proje kartında Ctrl+Z: F2-41c).
- Kart açıkken yapılan her işlemde kartın bütün dosyaları ana sürece gidip geliyor; ağa yalnızca değişen dosya yazılıyor.
- Doğrulanmadı: Windows görünümü (F2-46).

**F2-P4i · Alan menüsünde ek seçenek (F2-11n) · PR #92 · 23.12.2026**

- F2-35b: `Alan` bileşenine isteğe bağlı `ekIslem` ({ ad, onSec }) verilince "⋯" menüsünde "Yeniden adlandır"ın altında programın yazısıyla bir seçenek görünür. Hangi alanda görüneceğine program karar verir; `onIslem` verilmeyen alanda (bakım modu) menü de seçenek de görünmez.
- Kullanıcı programı ajanından bu pakete eklenecek başka parça isteği gelmedi.
- Doğrulanmadı: Electron penceresinde denenmedi (yalnızca Chromium).

**F2-P4j · Sürükleme ve F2-P14 ekranlarının parçaları (F2-11o, F2-11p, F2-11q, F2-11r) · PR #93 · 23.12.2026**

- F2-41b: `TasinabilirListe` öğeyi bir işlevle çizdirir ve tutamacı o işleve verir. Bölüm listesinde program tutamacı düğmenin soluna koyar; alanlarda `Alan`'ın `tutamac` özelliğine verir. Listenin ya da ızgaranın dizilişi `stil` ile verilir. `onTasi` verilmezse (bakım modu) tutamaç yoktur.
- F2-41: Tamamlanan Milestone adımının tarihi null verilince kartta gri "Tarih girilmedi" yazar.
- F2-39: Satır altı ayrıntısı olan tabloda düzenlenebilen hücreye tek tıklamak yalnızca hücreyi seçer; ayrıntı öteki hücrelerden açılır.
- F2-41c: `Tablo`'ya `gosterilecekSatir` verilince satır bir kez ekrana kaydırılır ve seçilir. Aynı satırı yeniden göstermek için arada undefined verilir. Satır kapalı bir görev grubundaysa grubu önce program açar.
- Doğrulanmadı: Electron penceresinde denenmedi (yalnızca Chromium).

**F2-P14 · Görünen adlar, Görevler ve Milestone (F2-25a, F2-17a, F2-39, F2-40, F2-41, F2-41b) · PR #94 · 23.12.2026**

- Görev işlemleri `gorevIslemleri.ts` içindedir ve kartın tek girişinden (`kartIslemiUygula`) geçer. `tasi` artık "yukari"/"asagi" yanında yeni sıra numarası da alır.
- `bilgiDegistir`, son okunan Milestone tanımını kullanır (`sonTanim`); her değişiklikte ağdan yeniden okumaz.
- F2-43a ve F2-43: Geçmiş, alan adları için `gorunenAlan` ve `gorunenAd` işlevlerini (`gorunenAd.ts`) kullanmalı.
- Küçük not (düzeltme istenmedi, denenmedi): Yeni eklenen görevin grubu kapatılıp yeniden açılırsa görev bir kez daha seçilip ekrana getirilebilir.
- Doğrulanmadı: gerçek fareyle sürükleyip bırakma; şirket bilgisayarında (Windows, WebDAV) davranış (F2-46).

**F2-P15 · Geçmiş kaydının içeriği ve doküman verisi (F2-43a, F2-42) · PR #95 · 23.12.2026**

- KP (F2-43): Geçmiş sekmesi `gecmisSatirlari(gecmisiOku(…))` çıktısını gösterir. Görünen adlar ve değerler değişiklik yapılırken girişin `gosterim` alanına yazılır; gösterimi boş olan giriş ekranda çıkmaz.
- KP (F2-42a): Dokümanlar sekmesi `KartGorunumu.dokumanlar` listesini kullanır. Ekleme iki adımdır: `dokumanHazirla` "hazır" dönünce `dokumanEkle` işlemi `bilgiDegistir` ile verilir. `dokumanVazgec` isteğin başından yanıt dönene kadar geçerlidir.
- Projenin onuncu bölümü `dokumanlar`. Bu bölümü olmayan (daha önce oluşturulmuş) projede doküman eklenemez; eski projeler için dönüşüm yazılmadı (denenmedi, koddan görüldü).
- Geçmişte ve silme–değiştirme sorusunda doküman yalnızca adıyla yazılır (onaylı ekrandaki örnek gibi); öteki bilgileri geçmiş kaydının içinde durur.
- Bağlantı kopup yanıt vermeyen kopyalama kapanışı en fazla 15 saniye bekletir; yarım dosya klasörde kalabilir, listeye girmez.
- Doğrulanmadı: WebDAV'da "yalnızca yoksa oluştur", kopya boyutunun okunması ve büyük dosya kopyalama; harfli WebDAV sürücüsünün tam ağ adresine çevrilmesi (Windows'ta SMB ile denendi); dosyanın varsayılan programla açılması ve dosya seçme penceresi.

**F2-P15a · Proje kartında Ctrl+Z, Dokümanlar ve Geçmiş ekranları (F2-41c, F2-42a, F2-42b, F2-43, F2-35b) · PR #96 · 23.12.2026**

- KP: Karta yeni bir işlem türü eklenirse `gosterilecekYer.ts` tip denetimi, geri alınca gösterilecek yeri ister. Kart testleri için ortak sahne: `test/yardimci/kart.tsx`.
- Kartın geri alma sırası proje başına ana süreçte tutulur; kart kapanınca kalır, program kapanınca silinir. Yazılamayan geri alma sıradan çıkar (tablodaki gibi).
- Doğrulanmadı: şirket ağındaki WebDAV davranışı (kopyalama süresi, büyük dosya, iki bilgisayarın gerçek eşzamanlı yazması); Windows'ta dosya seçme penceresi ve dosyanın varsayılan programla açılması (F2-46).

**F2-P16 · Sürüm hazırlığı (F2-44) · PR #97 · 23.12.2026**

- Sürüm akışı (`build.yml`) artık kullanıcı programını yayımlar: sürüm isteği ve etiket denetimi → ağır kapanış taramaları → derleme ve zip denetimleri → Release. Faz 0 test programı yayımlanmaz.
- F2-45: `v0.1.0` Release'i oluştu (`arge-proje-takip-0.1.0.zip`, yaklaşık 119 MB). Sürüm akışı ilk kez çalıştı ve bütün denetimleri geçti; ağır taramalar 130/130.
- Zip'te üst klasör yoktur; dosyalar doğrudan açılan klasöre gelir. Program Electron'un varsayılan simgesini kullanır.
- Doğrulanmadı: şirket bilgisayarında ve şirket ağında çalışma (F2-46).

**F2-P17 · Şirket ağında proje oluşturma ve sürüm 0.1.1 (F2-48, F2-49) · PR #98 · 24.12.2026**

- Kök neden: program ortak klasördeki klasör yapısını hiç kurmuyordu. Artık eksik klasörler ilk proje oluşturulurken kurulur.
- Bölümler birlikte yazılır, `genel` en son. `genel` kaydı olmayan proje yarım sayılır: listeye girmez, özeti üretilmez, numarası yeniden kullanılmaz, silinmez.
- Milestone tanımının kaydı yoksa program içindeki varsayılan tanım (`varsayilan_v1`) kullanılır. Varsayılan tanım değişirse adındaki sürüm artırılır.
- Başarısız oluşturma `C:\ARGE_Takip\tani\` klasörüne tanı dosyası yazar. F2-46'da hata yinelenirse bu dosya istenir.
- Ağ yeni dosyaları listede geç gösterirse yeni projenin kartı o sırada boş açılır; değişiklik "yazılmadı" yanıtı alır, kaybolmaz (denetimde taklit ağda denendi).
- Doğrulanmadı: şirket ağında hiçbir şey denenmedi; ilk denemedeki 1–2 dakikalık beklemenin sebebi kesin değil (F2-46).

**F2-P4k · Sabit kenar menü ve ad düzenleme (F2-11s, F2-11t) · PR #99 · 24.12.2026**

- Kenar menü sayfa kayarken yerinde kalır; kısa pencerede logo ve girişler menünün içinde kayar. Kayan yine sayfanın kendisidir, kullanıcı programında değişiklik gerekmez.
- KP (F2-58): `<h1><YerindeBaslik kalem zorunlu ad="Ürün adı" deger={…} onDegis={…} /></h1>`; yazı boyunu h1'den alır. `onDegis` verilmezse (bakım modu) yalnızca yazı görünür. Kutudan çıkmak da kaydeder.
- Yerleşim ya da kaydırma ölçen arayüz testleri `testler/arayuz/test/yardimci/tarayici.ts` ile yazılır (geliştirme aracı `playwright-core`; tarayıcısı olmayan ajan ortamında atlanır, Actions'ta atlanmaz).
- Kullanıcı programı testlerinin yereldeki ilk çalıştırmasında bir test kaldı, sonraki ikisi geçti; hangi test olduğu kaydedilmedi. Yinelenirse adı yazılmalı.
- Doğrulanmadı: Electron penceresinde (Windows) denenmedi.

**F2-P18 · Şirket denemesi bulguları (F2-51, F2-52, F2-53, F2-54, F2-55) · PR #100 · 24.12.2026**

- Kart, yerel kopya sağlamsa ağı beklemeden ondan açılır (`projeKarti(kimlik, true)`, yanıtta `ilk`); ağ hemen ardından okunur. Proje klasörü bir kez listelenir, dosyalar birlikte okunur (`klasoruYereldenOku`). Taklit ağda ilk açılış 37'den 12 ağ işlemine indi.
- Sorumlu önerileri `filtreSecenekleri().roller` ile role göre gelir; `kisiler` bütün adlardır (Sorumlu filtresi, görev sorumlusu).
- Programa gömülü kişi listesi boş; liste ortak klasördeki `kisi_listesi` kaydından okunur. Testlerde kişi listesi: `test/yardimci/kisiler.ts` (uydurma adlar).
- Sürüm numarası değişmedi (0.1.1); 0.1.2 F2-P19 ile çıkar.
- Doğrulanmadı: şirket ağında açılış süresi (taklit ağ, aynı anda gelen okumaları sınırlamaz); kısayolların Windows'ta çalışması (Linux'ta denendi); 0.1.1'de Yeni Proje penceresinin neden kapandığı; Barbaros'a verilen kişi listesi dosyası (Denetleme görmedi).

**F2-P4l · DMF / CEP etiketinin ipucu (F2-11u) · PR #102 · 24.12.2026**

- Menşei kartındaki DMF / CEP etiketinin ipucu "DMF / CEP bilgisi" oldu; yalnızca metin değişti. İki yorum da güncellendi. Test: `kartParcalari.test.tsx` (ipucu kontrolü). Ret 0, ilk denetimde ONAY.
- Doğrulanmadı: yok.

## Sıradaki adım

PR #104 (F3-P4, ARY) yeniden denetimde ONAY aldı ve birleşti (squash, 26055b1; Denetleme, 24.12.2026 16:55). İlk denetimdeki RET (DEN-150) Mimar'ın MIM-101 kararıyla geçersiz sayıldı; A3 çizime bakma kuralıyla güncellendi (KARARLAR.md 24.12.2026 16:45). F3-14, F3-15, F3-16, F3-16a `[x]`.

Devir notu (PR #104): Bırakılan klasör `File` olarak gelir; yolunu ve dosya mı klasör mü olduğunu program bulur (F3-P6, KP). Eşleşmemiş dosyaların listesi ve yüzde program tarafından verilir; "Dosya yok" seçilince `onDosya` null verir (F3-P6, KP). `TopluDegistirme` içindeki satır yerine `SecimSatiri` kullanılabilir (F3-P9, KP).

Doğrulanamayanlar (PR #104): Dokuman.tsx (SecenekKartlari) ve ParcaliGirisler.tsx değişikliklerinin mevcut ekranlardaki görünümü çizimle karşılaştırılmadı; kullanıcı programı testleri geçti.

Yeni paket verilmedi: F3-P3 (RAP) ve F2-P21 birleşmeden F3-P5 verilmez. Sıra: F3-P2 (RAP, DEN-149) sürüyor.

F3-P1 (PR #103) yeniden denetimde ONAY aldı ve birleşti (squash, dfddbca; Denetleme, 24.12.2026 16:30). `test.yml` izni KARARLAR.md 24.12.2026 16:18 kaydında. F3-01…F3-04 `[x]`. Sıradaki paket F3-P2 (F3-05…F3-09, Basit) Raporlama ajanına DEN-149 ile verildi. Dal: `adim/f3-05-alanlarin-yeri`.

1. Faz 2 KODLA onayı 21.12.2026 16:32'de verildi. F2-P1 (PR #66), F2-P2 (PR #67), F2-P3 (PR #68), F2-P4 (F2-P4a ile birlikte, PR #69), F2-P4b (PR #70), F2-P4c (PR #71) ve F2-P5 (PR #72) birleşti. F2-P6 (PR #73), F2-P6a (PR #74), F2-P7 (PR #75) ve F2-P8 (PR #76, beşinci denetimde ONAY) de birleşti. F2-P8a (F2-23a, PR #77) üçüncü denetimde ONAY aldı ve birleşti (Denetleme, 22.12.2026 11:00). Sıradaki paket F2-P9 (F2-24, F2-25; Kayıt ve çakışma ekranı, kritik) Kullanıcı programı ajanına DEN-108 ile verildi. Dal: `adim/f2-24-kayit-ve-cakisma`. Paralel yürüyen F2-P4d (F2-11f, PR #78) ONAY aldı ve birleşti (Denetleme, 22.12.2026 11:19); F2-25 artık kodlanabilir. Bu birleşmeyle yeni paket verilmedi; sıradaki paket hâlâ F2-P9. F2-P9 (PR #79) ilk denetimde RET aldı (Ret 1; Denetleme, 22.12.2026 11:37): hatalı adım F2-24, düzeltme Kullanıcı programı ajanında (DEN-110). İki tasarım sorusu Mimar'da (DEN-111; MIM-48 ile cevaplandı). F2-P9 ikinci denetimde de RET aldı (Ret 2, sapma işareti; Denetleme, 22.12.2026 12:34): karar Mimar'da (DEN-112). F2-P9 üçüncü denetimde de RET aldı (Ret 3, sapma işareti; Denetleme, 22.12.2026 13:00): karar Mimar'da (DEN-113). F2-P9 dördüncü denetimde de RET aldı (Ret 4, sapma işareti; Denetleme, 22.12.2026 13:42): karar Mimar'da (DEN-114). F2-P9 beşinci denetimde de RET aldı (Ret 5, sapma işareti; Denetleme, 22.12.2026 14:40): karar Mimar'da (DEN-115; MIM-53 ile cevaplandı). F2-P9 altıncı denetimde de RET aldı (Ret 6, sapma işareti; Denetleme, 22.12.2026 15:35): karar Mimar'da (DEN-116; MIM-54 ile cevaplandı). F2-P9 yedinci denetimde de RET aldı (Ret 7, sapma işareti; Denetleme, 22.12.2026 16:45): karar Mimar'da (DEN-117; MIM-55 ile cevaplandı). F2-P9 sekizinci denetimde ONAY aldı ve birleşti (Denetleme, 22.12.2026 17:36). Sıradaki paket F2-P10 (F2-26, F2-27, F2-28; Projeler ekranı, basit) Kullanıcı programı ajanına DEN-118 ile verildi. Dal: `adim/f2-26-projeler-ekrani`. Paralel yürüyen F2-P4e (F2-11g, PR #80) ilk denetimde ONAY aldı ve birleşti (Denetleme, 22.12.2026 18:56); F2-26, F2-27 ve F2-28 artık kodlanabilir (DEN-119). Bu birleşmeyle yeni paket verilmedi; sıradaki paket hâlâ F2-P10. F2-P10 (PR #81) ilk denetimde ONAY aldı ve birleşti (Denetleme, 22.12.2026 20:24). Sıradaki paket F2-P11 (F2-29, F2-30, F2-31, F2-32; Tabloda Excel benzeri kullanım, basit) Kullanıcı programı ajanına DEN-120 ile verildi. Dal: `adim/f2-29-tabloda-duzenleme`. F2-P11 (PR #82) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 00:59). Sıradaki paket F2-P11a (F2-16c, F2-16e; Açıklama kutusu ve tutulan satırın yeri, kritik) Kullanıcı programı ajanına DEN-121 ile verildi. Dal: `adim/f2-16c-aciklama-kutusu`. F2-P11a (PR #83) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 08:01). Sıradaki paket F2-P11b (F2-16d, F2-16f; Yeni görev numarası ve özetin Milestone tanımı, kritik) Kullanıcı programı ajanına DEN-123 ile verildi. Dal: `adim/f2-16d-gorev-numarasi`. F2-P11b (PR #84) ilk denetimde RET aldı (Ret 1; Denetleme, 23.12.2026 09:06): hatalı adım F2-16d (yalnızca eksik test), F2-16f uygun; düzeltme Kullanıcı programı ajanında (DEN-124). F2-P11b ikinci denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 09:46). Sıradaki paket F2-P12 (F2-32a, F2-33, F2-34, F2-35; Dar pencere, proje kartı ve Bilgiler, basit) Kullanıcı programı ajanına DEN-126 ile verildi. Dal: `adim/f2-32a-dar-pencere`. Paralel yürüyen F2-P4f (F2-11h, F2-11i, F2-11j, PR #85) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 10:28). Bu birleşmeyle yeni paket verilmedi: F2-P12 henüz birleşmedi. F2-P12 birleşince onu birleştiren Denetleme ajanı F2-P12a'yı (F2-35, F2-35a; KP) verir. Paralel yürüyen F2-P4g (F2-11k, PR #87) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 10:58). Bu birleşmeyle yeni paket verilmedi (KARARLAR.md 23.12.2026 10:27). F2-P12 (PR #86) ilk denetimde RET aldı (Ret 1; Denetleme, 23.12.2026 11:08): hatalı adım F2-34 (Durum etiketi, "Öncelik 1" yazısı ve "Birim formül" başlığı A4'e uymuyor); F2-32a ve F2-33 uygun; düzeltme Kullanıcı programı ajanında (DEN-127). F2-P12b (F2-34a, PR #88) ilk denetimde ONAY aldı ve F2-P12'den önce birleşti (Denetleme, 23.12.2026 11:21; DEN-128). Bu birleşmeyle yeni paket verilmedi: F2-P12 (PR #86) hâlâ düzeltme bekliyor. F2-P12 birleşince onu birleştiren Denetleme ajanı F2-P12a'yı (F2-35, F2-35a; KP) verir. F2-P12 ikinci denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 12:28). Sıradaki paket F2-P12a (F2-35, F2-35a; Bilgiler özelleştirme, basit) Kullanıcı programı ajanına DEN-129 ile verildi. Dal: `adim/f2-35-bilgiler-ozellestirme`. F2-P12a (PR #89) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 12:46). Sıradaki paket F2-P13 (F2-36, F2-37, F2-38; Bilgiler tabloları, Etkin Madde ve Tedarik, basit) Kullanıcı programı ajanına DEN-130 ile verildi. Dal: `adim/f2-36-bilgiler-tablolari`. Paralel yürüyen F2-P4h (F2-11l, F2-11m, PR #90) ilk denetimde RET aldı (Ret 1; Denetleme, 23.12.2026 13:10): hatalı adım F2-11m (sayı + birim girişi, yalnızca harf büyüklüğüyle ayrılan birimleri karıştırıyor); F2-11l uygun; düzeltme Arayüz ajanında (DEN-132). F2-P13'ün ekran kısımları F2-P4h birleşene kadar bekler; F2-P4h birleşince yeni paket verilmez (KARARLAR.md 23.12.2026 12:42). F2-P4h ikinci denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 13:16; DEN-133). F2-P13'ün ekran kısımları artık yapılabilir. Bu birleşmeyle yeni paket verilmedi. F2-P13 (PR #91) ilk denetimde RET aldı (Ret 1; Denetleme, 23.12.2026 13:30): tek bulgu A1, F2-37'nin commit'i F2-38'in veri işlemlerini de içeriyor; F2-36 uygun, programın davranışında hata bulunmadı; düzeltme Kullanıcı programı ajanında (DEN-134). F2-P13 ikinci denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 13:42). Sıradaki paket F2-P14 (F2-25a, F2-17a, F2-39, F2-40, F2-41, F2-41b; Görünen adlar, Görevler ve Milestone, basit) Kullanıcı programı ajanına DEN-135 ile verildi. Dal: `adim/f2-25a-gorevler-ve-milestone`. Paralel yürüyen F2-P4i (F2-11n, PR #92) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 13:45). Bu birleşmeyle yeni paket verilmedi (KARARLAR.md 23.12.2026 13:38); sıradaki paket hâlâ F2-P14. Paralel yürüyen F2-P4j (F2-11o, F2-11p, F2-11q, F2-11r, PR #93) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 14:01; DEN-136). F2-P14'ün ekran adımları (F2-39, F2-41, F2-41b) artık yapılabilir. Bu birleşmeyle yeni paket verilmedi; F2-P14 sürüyor. F2-P14 (PR #94) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 14:22). Sıradaki paket F2-P15 (F2-43a, F2-42; Geçmiş kaydının içeriği ve doküman verisi, kritik) Kullanıcı programı ajanına DEN-137 ile verildi. Dal: `adim/f2-43a-gecmis-ve-dokuman`. F2-P15 (PR #95) ilk denetimde RET aldı (Ret 1; Denetleme, 23.12.2026 17:39): hatalı adım F2-42 (kopyalamadan önceki denetimler sürerken basılan "Vazgeç" kayboluyor); F2-43a uygun. Düzeltme Kullanıcı programı ajanında (DEN-138). F2-P15 ikinci denetimde ONAY aldı ve birleşti (PR #95; Denetleme, 23.12.2026 17:48). Sıradaki paket F2-P15a (F2-41c, F2-42a, F2-42b, F2-43, F2-35b; Basit) Kullanıcı programı ajanına DEN-139 ile verildi. Dal: `adim/f2-41c-geri-alma-dokuman-gecmis`. F2-P15a (PR #96) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 18:36). Sıradaki paket F2-P16 (F2-44; Sürüm hazırlığı, basit) Kullanıcı programı ajanına DEN-140 ile verildi. Dal: `adim/f2-44-surum-hazirligi`. F2-P16 (PR #97) ilk denetimde ONAY aldı ve birleşti (Denetleme, 23.12.2026 18:54). F2-45 yapıldı: `v0.1.0` Release'i oluştu (Denetleme, 23.12.2026 19:03). Sıradaki adım F2-46 (şirkette deneme) Barbaros'tadır; sonra F2-46a ve F2-47 Mimar'dadır (DEN-141). F2-46 denemesi 0.1.0 ile başarısız oldu; F2-P17 (F2-48, F2-49, PR #98) ilk denetimde ONAY aldı ve birleşti (Denetleme, 24.12.2026 09:56). F2-50 yapıldı: `v0.1.1` Release'i oluştu (Denetleme, 24.12.2026 10:04). Sıradaki adım F2-46 (şirkette deneme, 0.1.1 ile) Barbaros'tadır; sonra F2-46a ve F2-47 Mimar'dadır. F2-46 denemesi 0.1.1 ile geçti (24.12.2026 10:42). F2-P4k (F2-11s, F2-11t, PR #99) ilk denetimde ONAY aldı ve birleşti (Denetleme, 24.12.2026 11:24). Bu birleşmeyle yeni paket verilmedi: F2-P18 (KP) sürüyor. F2-P18 birleşince onu birleştiren Denetleme ajanı F2-P19'u (F2-56, F2-57, F2-58, F2-59; KP) verir. F2-P18 (PR #100) ilk denetimde ONAY aldı ve birleşti (Denetleme, 24.12.2026 12:45). Sıradaki paket F2-P19 (F2-56, F2-57, F2-58, F2-59; İki yerden düzenlenen bilgiler ve sürüm 0.1.2, basit) Kullanıcı programı ajanına DEN-142 ile verildi. Dal: `adim/f2-56-iki-yerden-duzenleme`. PR #101 (F2-P19) ilk denetimde RET aldı (Ret 1; Denetleme, 24.12.2026 13:54; DEN-144): hatalı adım F2-59 (üretici adında "ı" ile "i" eşitlemesi, tasarımda yok; A3). F2-56, F2-57 ve F2-58 uygun. Düzeltme (caca7a6, DEN-144 sonrası KP-130) denetlendi: ONAY (Denetleme, 24.12.2026 14:19; yeniden denetim). PR #101 squash ile birleşti (f12e701). F2-56, F2-57, F2-58, F2-59 `[x]`. Sürüm isteği F2-60 (0.1.2) Denetleme tarafından `docs/SURUM.md` dosyasına yazıldı; `v0.1.2` Release'i zip ile oluştu (Actions, 24.12.2026 14:27); F2-60 `[x]`. Paket F2-P19 tamamlandı; fazın kodlama adımları bitti; kalan adım F2-47 (Faz 2 hedef kontrolü ve arşiv) Mimar'da (DEN-145, DEN-146). F2-P4l (F2-11u, PR #102) 24.12.2026 14:47'de ONAY aldı ve birleşti (Denetleme, ilk denetim); bu birleşmeyle yeni paket verilmedi (F2-P4l satırı). Fazın kodlama adımları bitti; Mimar'a "fazın kodlama adımları bitti" mesajı yazıldı (DEN-147).
2. Sonraki paketleri Denetleme ajanı birleştirdikten sonra sırayla verir.

## Açık noktalar

- (Denetleme, 24.12.2026; DEN-149) F3-P2'nin üç açık sorusu (üretici adı satırları, GRLS menşei, Format Bilgileri/Üretim Yöntemi çakışması) Baş tasarımcıya gitti; cevap Raporlama kutusuna gelecek. exceljs `dependencies` eklemesi F3-P2'nin ilk adımında (MIM-99).

- (Denetleme, 24.12.2026; DEN-147) `ortak/veri/src/gorunenAd.ts` 221. satırda alan adı hâlâ "DMF / CEP bağı". TASARIM.md 6. maddesiyle uyuşup uyuşmadığı Mimar'da (ortak/veri, Kullanıcı programı ajanının klasörü; PR #102 kapsamında değil).

- (Denetleme, 24.12.2026; DEN-143) Eski kayıtların silinmesi (F1-10) programda henüz hiçbir yerden çağrılmıyor. Devreye alınmadan önce çözülmeli: uzun süre açılmamış projede eski yerel kopya üstünde yapılan değişikliğin dayandığı kayıt ağdan silinmişse değişiklik kaydedilemiyor, sürekli yeniden deneniyor (denetimde denendi). Bugün oluşamaz.


- F2-46 denemesi 0.1.1 ile geçti (24.12.2026 10:42). Bulgular F2-P18 (KP, MIM-84) ve F2-P19 (BT cevabı bekleniyor, MIM-83); sonra 0.1.2. Repo, çalışma süresince herkese açık (KARARLAR.md 24.12.2026 11:05).

- (Mimar, 23.12.2026) F2-P4h birleşti (PR #90); F2-P13 birleşti (PR #91). Kullanıcı programı ajanından F2-P14 ve F2-P15'in soruları önden istendi (MIM-75). DEN-131'in iki sorusu cevaplandı (BT-040) ve adıma çevrildi: F2-25a, F2-35b, F2-11n (ARY, F2-P4i; MIM-77).

- (Mimar, 23.12.2026) GitHub Actions hakkı 10:47'de 12 $'ın 10,76 $'ıydı, 1 Ocak'ta sıfırlanıyor. F2-P12b birleşti; kullanıcı programı paketinin testi 9 dakikadan 2 dk 40 sn'ye indi (PR #86). Hak biterse Mimar Barbaros'a sorar.
- (Mimar, 23.12.2026; BT-037 → MIM-73) F2-P15 kapısı kapandı; F2-P15 ve F2-P15a yol haritasında. F2-P4h (F2-11l, ARY) paralel verildi.
- (Mimar, 23.12.2026) Proje kartında Ctrl+Z (F2-41c) Barbaros onaylı (12:45), F2-P15a'da.


- (Mimar, 23.12.2026; KP-106 → BT-035, BT-036 → MIM-66, MIM-67) Proje kartının planı güncellendi (Barbaros onaylı 09:59). F2-P4f (ARY) ile F2-P12 (KP) paralel. F2-P12a ikisi de birleşince verilir; son birleşen paketi birleştiren Denetleme ajanı verir.

- (Mimar, 23.12.2026; DEN-122 → BT-034) Dar pencere yerleşimi F2-32a olarak F2-P12'ye eklendi (Barbaros onaylı 07:14). F2-P11 birleşti; F2-P11a Kullanıcı programı ajanında (DEN-121).
- (Mimar, 22.12.2026) F2-P11a ve F2-P11b'nin kural tabloları yol haritasında (Barbaros onaylı 23:40); Denetleme ajanı sırası gelince verebilir.

- (Denetleme, 22.12.2026 17:36; DEN-118) F2-P9 birleşti (PR #79); DEN-110 – DEN-117 sapması kapandı. Zamanlama bulgusu yok.
- (Mimar, 22.12.2026) Süreç önlemleri yürürlükte (KARARLAR.md 17:18): yeniden denetim aynı Denetleme sohbetinde; Basit paketlerde hafif denetim; kritik adımlardan önce kural tablosu. PR #79'un MIM-55 düzeltmesi, DEN-117'yi yazan mevcut Denetleme sohbetine yapıştırılır.

- (Mimar, 22.12.2026) Denetleme süresi kuralları eklendi (KARARLAR.md 14:35). Şu an süren PR #79 denetimi eski kuralla bitecek; yeni kural sonraki Denetleme sohbetlerinde geçerli.

- (Denetleme, 22.12.2026; DEN-117) F2-P9 yedinci RET (PR #79, Ret 7; sapma işareti). DEN-116'nın üç bulgusu düzeldi, F2-25 uygun. F2-24'te MIM-54 düzeltmesiyle gelen iki bulgu: (1) Doğrudan kaydetme ağı okurken program kapanırsa değişiklik hiçbir yere yazılmıyor (bugün hiçbir ekran bu yolu kullanmıyor). (2) Bakım açıkken kapanışta, süren kaydın "bakım" yanıtı yerel yazma sırasında gelirse eski değere dönüş (A0 → A1 → A0) sessizce kayboluyor; düşük olasılık. Karar Mimar'da; (1) için düzeltme, yolun kaldırılması ya da bilinen sınır.
- (Denetleme, 22.12.2026; DEN-116) F2-P9 altıncı RET (PR #79, Ret 6; sapma işareti). DEN-115'in iki bulgusu otomatik kayıtta düzeldi. (1) F2-25: Çakışma sorusu yanıtlandıktan hemen sonra program kapanırsa seçilmeyen değerin geçmiş kaydı kalıcı olarak kayboluyor; "tek birim" kuralı çakışma yanıtına uygulanmamış. (2) F2-24: Pencere çarpı ile kapatılınca "Kaydediliyor…" hiç görünmüyor (pencere kayıttan önce yok oluyor; veri kaybı yok). (3) F2-24, küçük: kapanış kilidi doğrudan kaydetme, yeni proje ve çakışma yanıtını kapsamıyor. Karar Mimar'da; (2) için düzeltme ya da kabul.
- (Denetleme, 22.12.2026; DEN-115) F2-P9 beşinci RET (PR #79, Ret 5; sapma işareti). DEN-114'ün iki durumu düzeldi; F2-25 uygun. F2-24: (1) Değişiklik ağa yazılmış, geçmiş kaydı henüz yazılmamışken program kapanırsa o değişikliğin geçmiş kaydı kalıcı olarak kayboluyor (değer doğru kalıyor; eski değere dönüş gerekmiyor). (2) Çok düşük olasılık: kapanış sürerken, A0'a dönüş yerel klasöre yazılırken değer yeniden A1 yapılırsa A0 kalıyor. Karar Mimar'da; (2) için düzeltme ya da bilinen sınır.
- (Denetleme, 22.12.2026; DEN-114) F2-P9 dördüncü RET (PR #79, Ret 4; sapma işareti). DEN-113'ün örnekleri düzeldi; F2-25 uygun. F2-24: A1 ağa yazılırken A0'a dönülüp program kapanırsa ve program A1'in yazıldığını henüz öğrenmemişse, A1 yerel klasöre ikinci bir kayıt olarak yazılıyor; iki dal birleşince A1 kalıyor, A0'a dönüş sessizce kayboluyor (satır ekle → sil için de). Karar Mimar'da.
- (Denetleme, 22.12.2026; DEN-113) F2-P9 üçüncü RET (PR #79, Ret 3; sapma işareti). DEN-112'nin örnekleri düzeldi. F2-24: A1 ağa yazılmış, aynı kaydın geçmiş ve özet işleri sürerken kullanıcı A0'a dönüp (ya da yeni satırı silip) programı kapatırsa dönüş sessizce kayboluyor; kapanışta süren ve yeni değişiklik birleşince "değişiklik yok" sayılıyor. F2-25 (küçük, veri kaybı yok): aynı değeri iki bilgisayar ayrı dallarda yazıp dallar birleştiyse yalnızca biri "Sizin değeriniz" görüyor. Karar Mimar'da.

- (Denetleme, 22.12.2026; DEN-112) F2-P9 ikinci RET (PR #79, Ret 2; sapma işareti). F2-24: (1) ekran projeyi yeniden okumadan kullanıcı kaydedilmiş bir değeri eski haline döndürürse ya da yeni eklenen satırı silerse değişiklik sessizce kayboluyor (DEN-110 düzeltmesiyle geldi; program "eski veri" ile "eski değere dönüş"ü ayırt edemiyor); (2) kapanışta ağda süren eski kayıt, yeni değişikliğin üstüne eklenebiliyor (Electron'da sıklığı doğrulanmadı). F2-25: (3) otomatik birleşmiş kayıtta değeri yazan bilgisayar tarafsız etiket görebiliyor. Karar Mimar'da.

- (Mimar, 22.12.2026; DEN-117 sapma → MIM-55) F2-P9 Ret 7: kapanış dur-bekle-bir kez yaz; doğrudan kaydetme yolu kaldırılıyor (Barbaros onaylı 16:47). Düzeltme aynı PR'da (#79); sonraki denetimde D14 geçerli.

- (Denetleme, 22.12.2026; DEN-110, DEN-111) F2-P9 RET (PR #79, Ret 1). F2-24 bulguları: (1) proje yeniden okununca eski veriye dayanan kayıt, bekleyen kaydın devamı sayılıyor ve önceki değişikliği sessizce geri alıyor; (2) kapanışta yerel yazma ağ okumalarını beklediği için ağ yavaşsa 15 sn dolup değişiklik kaybolabiliyor. Mimar'a sorulanlar: (a) F2-25: bir dalda hem bu bilgisayarın hem başkasının kaydı varsa etiket ne olmalı? Kod o dalı "Sizin değeriniz" sayıyor; değer başkasınınki olabiliyor. (b) F2-24: kaydedilmemiş değişiklik varken bakım açılır ve program kapanırsa değişiklik hiçbir yere yazılmıyor (F1-22 ile F2-24 çelişiyor).

- (Mimar, 22.12.2026; KP-89 → BT-029) F2-25 cevaplandı ve metni genişletildi; F2-P4d (F2-11f, ARY) paralel verildi (MIM-46). Kullanıcı programı ajanı F2-25'i F2-P4d birleşince kodlar (MIM-47). F2-P4d'yi birleştiren Denetleme ajanı sıradaki paketi vermez; Kullanıcı programı ajanına "F2-P4d birleşti" bilgisini yazar.

- (Denetleme, 22.12.2026; DEN-108) F2-P8a birleşti (PR #77); DEN-107 sapması kapandı. Denetimde görülen ve F2-24'te giderilmesi istenen iki eski durum (F2-24'ün "Ağa yazılamazsa kayıt bekler" kuralı kapsamında): (1) kayıt ağa yazıldıktan hemen sonra ağ koparsa, proje yeniden okunmadıysa sonraki kaydetme "dayanak bulunamadı" diye geri çevriliyor ve beklemeye alınmıyor; (2) `bekleyen\` klasörü okunamaz hale gelirse oradaki bir kayda dayanan kaydetme hatayla bitiyor, kayıt belleğe alınmıyor ve uyarı açılmıyor. Ayrıca bilgi olarak: ağ yazma sırasında koparsa aynı içerikli kayıt ağda iki kez oluşabiliyor (çok sık kopan ağ taklidinde seyrek görüldü; veri kaybı yok).

- (Mimar, 22.12.2026; DEN-105) Geçmişe yazma F2-24'e eklendi (Barbaros onaylı 10:05).

- (Denetleme, 22.12.2026) F2-P8 birleşti (PR #76); DEN-101, DEN-102 ve DEN-103'ün F2-23 bulguları kapandı. Boş bekleyen dosyalar F2-P8a'da.

- (Mimar, 22.12.2026) F2-P8 birleşti (sapma kapandı). F2-P8a (F2-23a) Kullanıcı programı ajanında (DEN-104).

- (Mimar, 22.12.2026) DEN-99: F2-16f F2-P11b'ye eklendi; eşleştirilmemiş adım uyarısı F2-33 ve F2-41'de (BT-027, BT-028; Barbaros onaylı 08:35). Timeline karşılaştırması Faz 3 dikkat notunda.

- (Denetleme, 22.12.2026; DEN-99) Mimar'a soruldu: (1) Eşleştirilmemiş Milestone adımı PM ilerlemesinin paydasına girsin mi? Kod, TASARIM.md metnine uyarak paydada sayıyor; Faz 2'de bağlı görev silinince (F2-40) PM %100'e ulaşamaz. F2-P14'ten önce karar gerekir. (2) Özetin güncellik kontrolü yalnızca projenin kayıtlarına bakıyor; Milestone tanımı değişirse ya da okunamadan özet yazılırsa özetteki PM ilerlemesi eski ya da boş kalabilir.
- (Mimar, 22.12.2026) DEN-97'nin üç konusu F2-P11a ve F2-P11b ile çözülecek (Barbaros onaylı, 08:16); bu paketler F2-P12'den önce.

- (Denetleme, 22.12.2026) F2-P6a birleşti (PR #74); DEN-93 ve DEN-94'ün soruları kapandı, F2-P12 ve sonrasının kapısı (F2-P6a) açıldı.
- (Denetleme, 22.12.2026; DEN-97) Mimar'a soruldu: (1) Durum açıklaması kutularının metni ve tarihi birleştirmede tek değer sayılsın mı? F2-36'dan önce karar gerekir. (2) Aynı anda eklenen iki görev aynı numarayı alabilir; yeni görevin numarası nasıl verilecek? F2-40'tan önce karar gerekir. (3) Bölüm sırası ile bölüm içeriği farklı dosyalarda; silme + içerik değişikliği sorusunda bölüm tutulursa sona gelebilir (içerik kaybolmaz). Bölüm silme adımından (F2-35) önce değerlendirilmeli.
- (Mimar, 22.12.2026; BT-026) PR #73'ün sorusu cevaplandı; Denetleme ajanına MIM-38 yazıldı. F2-36 – F2-38'in BT-026'ya göre değişen metni Barbaros onaylı (07:18).

- (Mimar, 21.12.2026; ARY-5 → BT-024 → MIM-34) F2-P4b soruları cevaplandı (1–3 uygun; "Sırala" yerine "Yukarı taşı/Aşağı taşı"). F2-11d ve F2-35 metin değişikliği Barbaros onaylı (23:32). Küçük ayrıntılar kuralı ajan dosyalarına ve DENETIM A8'e yazıldı.

- (Mimar, 21.12.2026) "Önce sor" kuralı ve Denetleme'de BEKLET kararı eklendi (KARARLAR.md 22:09). Çalışan ajan sohbetleri bunu oturum başında okur; F2-P4'ü yapan Arayüz ajanına MIM-30 ile bildirildi.

- (Baş tasarımcı, 21.12.2026) Genel Tedarik ekranının görünümü çizilmedi; Faz 6'da o adımdan önce haber verilecek (Faz 6 dikkat notu).
- (Barbaros, 21.12.2026) Rapor çıktıları henüz belirlenmedi; Faz 4 kapısı (MIM-25).
- Kontrol Paneli ekranları henüz tasarlanmadı; Faz 5 kapısı.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\<sunucu>\DavWWWRoot\…\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- WebDAV'daki gerçek davranış (yeni dosyanın listede görünme süresi, var olan klasörü oluşturmanın hata vermesi, gerçek eşzamanlı yazma) doğrulanmadı. Faz 2'nin ilk şirket sürümüyle görülecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 21.12.2026) MIM-29 cevaplandı (BT-022): proje durumları, öncelik, kenar menü rengi; kapalı menü yapılmaz. F2-P7 ve F2-P10 verilebilir.
- (Baş tasarımcı, 21.12.2026) MIM-31 cevaplandı (BT-023): F2-P4 halleri uygun; sipariş durumu açılır liste, satır altı panel yok.
- (Baş tasarımcı, 21.12.2026) MIM-33 cevaplandı (BT-024): F2-P4b halleri uygun; "Sırala" yerine Yukarı/Aşağı taşı; küçük ayrıntılar kuralı kabul edildi.
- (Baş tasarımcı, 22.12.2026) MIM-37 cevaplandı (BT-026): birim birim toplam; DMF/CEP ve referans ürün bağları.
- (Baş tasarımcı, 22.12.2026) MIM-39 cevaplandı (BT-027): Eşleştirilmemiş adım paydada kalır, uyarı yazısı eklenir.
- (Baş tasarımcı, 22.12.2026) MIM-45 cevaplandı (BT-029): çakışma sorusu etiketleri.

## Eklenecek testler

Denetleme ajanı yazar (DENETIM.md C2). Her satır: adım, eksik test, hangi ajan. Test eklenince satır silinir.

(Boş: F2-52 ve F2-54 testleri PR #101 ile eklendi, 24.12.2026 14:19.)

## Zamanlama bulguları

İhmal sınırı içinde kalan ama veri kaybı ihtimali olan bulgular (KARARLAR.md 23.12.2026 09:37; DENETIM.md D14). F2-46a'da bir kez bakılır.

- (henüz yok)
- (Baş tasarımcı, 22.12.2026) MIM-60 cevaplandı (BT-032): Projeler tablosunda düzenleme; sorumlular iki sütun. F2-P11 başlayabilir.
- (Baş tasarımcı, 23.12.2026) MIM-62 cevaplandı (BT-033): dar pencerede ilerleme çubukları gizlenir; düzeltme adımını Barbaros onayladı (BT-034).
- (Baş tasarımcı, 23.12.2026) MIM-64'ün 1–13. maddeleri cevaplandı (BT-035). Mesajın 13. maddeden sonrası eksik geldi; Mimar kalanını yeni mesajla gönderecek. F2-35 – F2-38 beklemez.
- (Baş tasarımcı, 23.12.2026) MIM-65 cevaplandı (BT-036); MIM-64 tamamlandı. Dokümanlar sekmesi tasarlanırken görev dokümanı da ele alınacak.
- (Baş tasarımcı, 23.12.2026) ARY-13 cevaplandı (BT-038): Milestone kartı, faz şeridi, DMF/CEP etiketleri. F2-P4h başlayabilir. Bu haller F2-37 ve F2-41 (KP) için de geçerli.
- (Baş tasarımcı, 23.12.2026) KP-111 cevaplandı (BT-039): F2-P13 başlayabilir. Faz 3 notu: Excel aktarımında birimler TASARIM.md'deki yazılış kuralına uyar.
- (Baş tasarımcı, 23.12.2026) MIM-76 cevaplandı (BT-040): Seçenekleri düzenle (Barbaros onaylı) ve çakışma penceresinde görünen alan adı.
- (Baş tasarımcı, 23.12.2026) KP-116 cevaplandı (BT-041): F2-P14, F2-P15 ve F2-P15a tasarım soruları kapandı. Faz 4 notu: Milestone Excel'inde "Tarih girilmedi" halinin nasıl yazılacağı rapor tasarımında belirlenecek.
- (Baş tasarımcı, 24.12.2026) KP-124 cevaplandı (BT-042): Milestone tanımı ve yarım kalan proje. F2-P17 PR'ı açılabilir.
- (Baş tasarımcı, 24.12.2026) MIM-83 cevaplandı (BT-043): iki yerden düzenlenen bilgiler, Tedarik'te Kategori ilk sütun. Mimar F2-P19'u adımlara bölebilir.
- (Baş tasarımcı, 24.12.2026) MIM-86 uygulandı: TASARIM.md'de çalışan adı ve sunucu adı kalmadı.
- (Baş tasarımcı, 24.12.2026) RAP-3 cevaplandı (BT-044), MIM-90 cevaplandı (BT-045). Sıra üç raporun tasarımında (Faz 4 kapısı; Milestone aynen kalır, Barbaros 24.12.2026).
- (Baş tasarımcı, 24.12.2026 15:57) MIM-92 TASARIM.md'ye işlendi. Proje Raporu ve Durum Raporu çizildi (tasarım sayfası, en alt iki satır), Barbaros'un onayı bekleniyor. Onaydan sonra TASARIM.md "Raporlar" yazılacak ve Mimar'a haber verilecek.
- (Baş tasarımcı, 24.12.2026 16:04) ARY-21 ve MIM-96 yanıtlandı (BT-046, BT-047). Bekleyen: rapor örneklerinin onayı, sonra TASARIM.md "Raporlar"; F3-P8 tasarımı.
- (Baş tasarımcı, 24.12.2026 16:27) Raporlar onaylandı ve TASARIM.md "Raporlar" yeniden yazıldı (BT-049). MIM-97 ve MIM-100 işlendi (BT-048). Sırada: F3-P8 tasarımı (kullanıcının tablosu, sütunu, dosya/bağlantı alanı).
- (Baş tasarımcı, 24.12.2026 16:48) F3-P8 tasarımı onaylandı ve yazıldı (BT-051). Bekleyen tasarım: Kontrol Paneli ekranları (Faz 5 öncesi; tüm projeler için şablon tablosu dahil), genel Tedarik ekranı (Faz 6 adımından önce).
