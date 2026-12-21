# Devir notu

**Son güncelleme:** 21.12.2026 · Denetleme ajanı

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

## Sıradaki adım

1. Faz 2 KODLA onayı 21.12.2026 16:32'de verildi. F2-P1 (PR #66), F2-P2 (PR #67), F2-P3 (PR #68) ve F2-P4 (F2-P4a ile birlikte, PR #69) birleşti. Sıradaki paket F2-P4b (F2-11c, F2-11d, Satır altı ayrıntı ve bölüm başlığı) Arayüz ajanına DEN-89 ile verildi. Dal: `adim/f2-11c-satir-alti-ayrinti`.
2. Sonraki paketleri Denetleme ajanı birleştirdikten sonra sırayla verir. F2-P14a birleşince Mimar, Barbaros'a Dokümanlar ve Geçmiş sekmelerinin tasarımını hatırlatır.

## Açık noktalar

- (Mimar, 21.12.2026; ARY-5 → MIM-33) F2-P4b "Önce sor" ile bekliyor: ayrıntı alanının davranışı ve görünüşü, "⋯" menüsünün görünüşü, F2-35 için "Sırala"nın anlamı Baş tasarımcıya soruldu. Ayrıca küçük etkileşim ayrıntıları için genel bir kural önerildi.

- (Mimar, 21.12.2026) "Önce sor" kuralı ve Denetleme'de BEKLET kararı eklendi (KARARLAR.md 22:09). Çalışan ajan sohbetleri bunu oturum başında okur; F2-P4'ü yapan Arayüz ajanına MIM-30 ile bildirildi.

- (Mimar, 21.12.2026) Faz 2 plan içi kapı (BT-021): F2-P14a birleşince Barbaros'a Dokümanlar ve Geçmiş sekmelerinin tasarlanması hatırlatılır; görünüm TASARIM.md'ye yazılmadan F2-P15 verilmez.
- (Baş tasarımcı, 21.12.2026) Genel Tedarik ekranının görünümü çizilmedi; Faz 6'da o adımdan önce haber verilecek (Faz 6 dikkat notu).
- (Barbaros, 21.12.2026) Rapor çıktıları henüz belirlenmedi; Faz 4 kapısı (MIM-25).
- Kontrol Paneli ekranları henüz tasarlanmadı; Faz 5 kapısı.
- Ortak ağ klasörü: Şirketin ortak klasörüne yalnızca WebDAV yoluyla erişiliyor (`\\passiflora\DavWWWRoot\firma\…`); IT, WebDAV olmayan bir yol vermiyor (Barbaros, 14.12.2026). Programın kullanacağı asıl klasör henüz belirlenmedi.
- WebDAV'daki gerçek davranış (yeni dosyanın listede görünme süresi, var olan klasörü oluşturmanın hata vermesi, gerçek eşzamanlı yazma) doğrulanmadı. Faz 2'nin ilk şirket sürümüyle görülecek; Barbaros'tan ayrı test istenmez.
- (Baş tasarımcı, 21.12.2026) MIM-29 cevaplandı (BT-022): proje durumları, öncelik, kenar menü rengi; kapalı menü yapılmaz. F2-P7 ve F2-P10 verilebilir.
- (Baş tasarımcı, 21.12.2026) MIM-31 cevaplandı (BT-023): F2-P4 halleri uygun; sipariş durumu açılır liste, satır altı panel yok.
- (Baş tasarımcı, 21.12.2026) MIM-33 cevaplandı (BT-024): F2-P4b halleri uygun; "Sırala" yerine Yukarı/Aşağı taşı; küçük ayrıntılar kuralı kabul edildi.
