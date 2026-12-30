# Devir notu

**Son güncelleme:** 30.12.2026 14:00 · Denetleme

Biten fazların devir notları `docs/arsiv/` klasöründe (`faz0_devir.md`, `faz1_devir.md`, `faz2_devir.md`, `faz3_devir.md`). Gerekirse arama yapılır, tamamı okunmaz.

## Durum

- Günlük yedek şirkette çalışıyor: zip 28.12 ve 30.12.2026'da oluştu (Barbaros; 29.12'de şirkette değildi). Zip'in açılması henüz denenmedi; 0.4.0'dan önce Mimar sorar.
- Sürüm 0.3.0 şirkette denendi, sorun yok (Barbaros, 30.12.2026 11:02): liste, tür, filtre, yeni kutular, üç rapor, kapatırken yarım yazı. İki kişinin aynı anda çalışması denenmedi; program hâlâ yalnızca Barbaros'ta.
- Faz 0, 1, 2 ve 3 (Excel aktarımı) tamamlandı. Hedef kontrolleri `docs/arsiv/` klasöründe. Faz 4 (raporlar) sürüyor; Faz 5 ve Faz 6'nın kalanı 0.3.0'dan sonra. Excel aktarımının yazma kuralları (F5-P9'a gerekirse): `docs/arsiv/faz3_devir.md`, PR #115 ve #122 notları.
- Veri katmanı `ortak/veri/` klasöründe: kilitsiz kayıt (`.dat`, revizyon dosyaları, dayanak zinciri, birleştirme), geçmiş, şema, özetler, yerel kopya, bekleyen kayıtlar, bakım modu, şablon v1 ve Milestone tanımı (TASARIM.md "Kilitsiz kayıt yöntemi", "Faz 1 öncesi kararlar").
- Tasarım: TASARIM.md ve KARARLAR.md. Arayüz tasarımları: https://claude.ai/artifact/BFJDefhqC8Q4P5xAVXc3eB (seçilen A4).
- Akış: Paket denetimi (21.12.2026). Kodlama ajanı paket başına tek PR açar, Denetleme mesajının içine başlatma mesajının tamamını koyar.
- Ajanlar: Mimar, Kullanıcı programı, Arayüz, Raporlama, Denetleme (`ajanlar/`). Yönetici programı ajanı kaldırıldı (28.12.2026).
- Birleşen dallar silinmez (ajanların dal silme yetkisi yok).

## Sıradaki adım

PR #156 (F5-P3, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 7f04410; Denetleme, 30.12.2026 13:59). F5-34 `[x]`; 0.4.0'da çıkar. Program, günlük yedek tamamlanınca eski kayıtları siler. Sıradaki KP paketi **F5-P5** (DEN-225).

Devir notu (PR #156; F5-P5 ve F5-P11, KP):
- Silinecek kayıtları seçen kural `ortak/veri/src/temizlik.ts` › `silinecekKayitlar`; silme `otomatikTemizlik.ts`. "O günün yedeği tamam, saat güvenilir" koşulları `calis` içindedir (`YEDEK_YOK`, `SAAT`); F5-P11'deki doküman silme aynı koşullara bağlanır.
- Yeni bir proje bölümü eklenirse `temizlik.ts` › `PROJE_BOLUMU` listesine de yazılır; yazılmazsa o bölüm hiç temizlenmez.
- Windows'ta silinmekte olan dosya kısa süre "erişim yok" verir; okuma ve silme `agIslemi.ts` › `silinirkenBekle` ile en çok 3 kez denenir.
- Dayandığı kayıt silinmiş açık karttaki değişiklik artık kaydediliyor, değer farklıysa soruluyor (`kaydetIc`).

Doğrulanmayanlar (PR #156): Şirket ağında silme süresi, silinmiş dosyanın listede ne kadar göründüğü ve ağın verdiği hata kodu; gerçek Electron penceresi. 0.4.0 şirkette denenirken bakılır. 0.3.0'da kalan bir bilgisayar, 0.4.0'lı bilgisayar temizlerken kısa süre "bozuk dosya" uyarısı gösterebilir; bilgi kaybı yok.

PR #155 (F4-P16, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a7d3032; Denetleme, 30.12.2026 13:57). F4-47 `[x]`. Yeni paket verilmedi (MIM-149). Neden: yeni bir Windows makinesinde tarayıcının ilk sayfası ve ilk yazısı bir kereliğine yavaş; gerçek tarayıcı açan arayüz testlerinin süresi 5 yerine 30 saniye. Programın davranışı değişmedi.

Devir notu (PR #155): Kullanıcı programının gerçek tarayıcı testi zaten 60 saniye sınırla çalışıyor; orada iş yok.

Doğrulanmayanlar (PR #155): PR #154'ün kalan çalışmasında adım süreleri ölçülmemişti; neden, PR #155'teki ölçümden çıkarıldı.

PR #153 (F5-P8, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, eec886f; Denetleme, 30.12.2026 11:38). F5-43, F5-44, F4-46, F4-48, F4-49, F4-50 `[x]`; 0.4.0'da çıkar. İlk denetimdeki hata giderildi: son satırı boş yazılmış dosya artık bir saniyenin altında okunuyor. F5-P9 için F5-P8 ve F5-P7 hazır, F5-P5 bekleniyor. Sıradaki RAP işi **F4-P11** (MIM-152, MIM-158).

Devir notu (PR #153; F5-45, F5-46, KP):
- `projeRaporuOku(yol)` → `{ tur: 'degil' }`, `{ tur: 'bilgiYok' }` ("Bu dosyada program bilgisi yok, aktarılamıyor.") ya da `{ tur: 'rapor', rapor }`. Proje `rapor.klasorler` ve `rapor.proje` ile **birlikte** tanınır; `rapor.sonKayit` Excel'de son kayıttır.
- `raporuKarsilastir(rapor, veriler)`: `veriler` projenin bölümleridir (rapora verilenler gibi). Proje programda yoksa ya da rapor başka klasördense `null`: proje `rapor.veriler` ile açılır, üzerine sonuç yazılır, `silinenler` sorulmadan yazılmaz.
- `degisiklikler` sorulmadan, `cakismalar` sorularak yazılır. `yol` değerin programdaki yeridir. `deger` null ise alan boşaltılmıştır.
- **Öncül** kimlikledir: `{ gorev: kimlik }` ya da aynı dosyadaki yeni görev `{ yeni: kod }`. Döngü denetimi yazandadır.
- **Tedarik kategorisi** adıyladır. **Miktarın birimi** yeni satırda boş ('') olabilir.
- Yeni satırda `alan`, satırın içindeki yerdir (`dmf/belge_no`, `miktar/siparis`). `tablo: 'lot'` yeni etkin madde siparişidir: `etkinMadde`, `uretici` (null olabilir). Yeni görevde `grup.kimlik` null ise o adla grup açılır; `no` programda doluysa yeni numara verilir.
- `belkiAktarilmis`: "Var olanı güncelle" için `degisiklikler`, "Yeni satır olarak ekle" için `satir`.
- `bolumler`, `DegisecekBilgiler`e doğrudan verilebilir; sorulanlar içinde yoktur.
- Görevde durum ve gerçekleşen tarihler birlikte gelebilir; Excel'deki durum, tarihin kendiliğinden yaptığı durum değişikliğinden sonra yazılmalı.
- Var olan siparişin kategorisi "Etkin madde" yapılmışsa değişiklik olarak gelmez, uyarı olarak gelir (E 23).

Doğrulanmayanlar (PR #153): Tedarik'teki süzme düğmesinin ve uyarı penceresinin gerçek (Türkçe) Excel'deki görünüşü. Programda durum elle farklı yazılmışsa ("temin edildi") rapordaki sayı ile programdaki sayı ayrılabilir; program yalnızca tam yazılışı sayar.

PR #154 (F4-P13, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 40b2ab8; Denetleme, 29.12.2026 23:31). F4-43 ve F4-45 `[x]`; 0.4.0'da çıkar. Sıradaki KP paketini (yol haritası "Güncel sıra" 4, F5-P3) Mimar başlatır (DEN-224).

Devir notu (PR #154): `AktarimProjesi.notlar` içinde `yer` taşıyan not yerine yazılır, taşımayan notlara. `aktarimHedefi(…).mevcut.etkinMaddeler` projedeki bütün kartları verir (F5'teki Proje Raporu aktarımı da kullanabilir). `ProjeVerileri.yerelden`: proje bu bilgisayardaki kopyadan mı okundu.

Doğrulanmayanlar (PR #154): gerçek Excel dosyalarıyla aktarım; gerçek şirket ağında kopma.

Sürüm **0.3.0** yayımlandı (29.12.2026 21:08; Denetleme): Release `v0.3.0`, zip var, ağır taramalar (130) ve açılış denetimi Windows'ta geçti. Barbaros'un kurması bekleniyor; kurunca Mimar'a yazar (F4-P11'i Mimar verir). ARY **F4-P16**'da (MIM-149). Ondan sonrası yol haritası "Güncel sıra": yeni paketi Mimar başlatır.

PR #152 (F4-P15, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 4cb8109; Denetleme, 29.12.2026 22:09). F4-44 `[x]`.

Devir notu (PR #152; F4-45, KP): `RaporSonucu`'na verilen "bitti" sonucuna isteğe bağlı `ekYazi` eklendi; bileşen yazıyı olduğu gibi gösterir. Cümleyi (en çok 5 ad, "ve 4 proje daha", "Bütün projeler…") program kurar. Yerel kopyadan yazılan proje yoksa `ekYazi` verilmez.

Doğrulanmayanlar (PR #152): gerçek programda ve Windows'ta görünüm (F4-45'te bağlanır).

PR #151 (F4-P14, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, bacb24f; Denetleme, 29.12.2026 22:05). F4-32 `[x]`. İlk denetimdeki iki hata giderildi: var olan projede tuz adı ve GRLS "bulunamadı" yazısı dolu alanın yanına sorusuz ekleniyor; ad sorusunda seçilmeyen tuz adı API formu'na gidiyor.

Devir notu (PR #151; F4-43, KP). Uydurma örnekler PR #151 açıklamasında, türler `ortak/raporlar/src/aktarim/model.ts`:
- `AktarimNotu.yer` yoksa not bugünkü gibi notlara yazılır; varsa `metin` değil **`yer.yazi`** yazılır. Yeri bulunamazsa (ör. bölüm silinmiş) notlara `baslik: metin`.
- `yer.tur`: `kutu` (patent, etkinMaddeSiparisi), `etkinMadde` (Açıklama ya da Farmakope ve analitik metot; `etkinMadde` projedeki kartın kimliği, null ise aktarımın kartı), `degerlendirme` (DMF / CEP'te üreticinin adı).
- Aynı yere giden notlar `notlar`daki sırayla birleşir: kutuda ve uzun metinde yeni satır, Değerlendirme'de " · ". Kutuda "Excel'den: " bir kez, en başa. Hedefte aynı yazı varsa (kutuda önceki açıklamalarda da) yeniden eklenmez.
- `mevcut.etkinMaddeler` projedeki bütün kartlardır (kimlik, ad). Verilmezse proje tek kartlı sayılır.
- API formu ve GRLS › Durum / açıklama `proje`de son halleriyle gelir, ek iş istemez.
- `proje.zatenVar` yazılmaz; önizlemedeki bölümü hazır. "Programda yeri olmayan bilgiler"e yalnızca `yer`i olmayan notlar girer.

Doğrulanmayanlar (PR #151): Önizleme ekranına gözle bakılmadı. F4-43 birleşene kadar `main`'de önizleme yeni yeri gösterir ama not eski yerine yazılır; ikisi 0.4.0'da birlikte çıkar.

PR #150 (F4-P5, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, bed914c; Denetleme, 29.12.2026 20:59). F4-11, F4-12, F4-13, F4-14, F4-40, F4-19 `[x]`. İlk denetimdeki hata giderildi: bir proje ağdan okunamayınca öteki projelerin raporu artık eski kopyadan yazılmıyor.

Devir notu (PR #150):
- **F6-20 (KP):** Arşiv işareti gelince `useRaporlar.tsx` arşivdekileri `arsivde` ile vermeli, `raporIsi.ts` "butun" kapsamında çıkarmalı. F4-14'ün arşiv kuralı (arşivdeki proje "Bütün projeler"e girmez, tek tek seçilebilir) orada denenir.
- **F4-45 (KP):** Hangi projenin bilgisayardaki kopyadan yazıldığı `raporIsi.ts` › `okuyucu` içinde bilinir.
- **F5-35 (KP, Yedek bölümü):** `KisiselAyarlar.tsx` ekranına eklenir. Kişisel tercih eklenirse `tercihler.ts` → `GECERLI`.
- Yeni rapor kaynağı eklenirse `RAPOR_KAYNAKLARI` listesine yazılır; derleme ve testler oradan alır.
- Menüden ekran değişimi `Uygulama.tsx` → `ekranaGec` ile yapılır; yeni ekran `Menu.tsx` → `Ekran` türüne eklenir.
- **RAP:** Durum Raporu'nda adlar harf sırasıyla dizilir ("Uydurma 1, 10, 11, 2"); programın listesi sayıları sayı olarak sıralar.
- Testte ana sürecin yanıtı sabit süreyle değil `otursun` ve `yazildi` ile beklenir.

Doğrulanmayanlar (PR #150): Windows'ta ortak klasör değişince programın yeniden açılması (Linux'ta denendi); Windows'un klasör seçme penceresi; raporların gerçek Excel'de açılışı; şirket ağı. 0.3.0 denenirken bakılır.

PR #149 (F4-P10, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 7384433; Denetleme, 29.12.2026 18:20). F4-31 `[x]`. Üç örnek Excel LibreOffice'te yeniden hesaplatıldı (861 formül): hata ve fark yok; süre, durum, öncül, yeni görev ve yeni sipariş denemeleri doğru. PR #137 notundaki iki küçük nokta da giderildi.

Devir notu (PR #149):
- **F5-P8 (RAP):** Etkin maddenin iki metninin yeri `etkin_madde/etkinMaddeler/<kimlik>/<aciklama | farmakope_analitik_metot>`; "alanlar" altında değildir. Boş kutu ve boş metin dosyada bulunmaz; geri aktarırken bu "silindi" sayılmamalı.
- **F4-P5 (KP):** Rapor işlevlerinin girdisi değişmedi.

Doğrulanmayanlar (PR #149): Dosyalar gerçek Excel'de açılmadı; Durum Raporu'nun dört kutulu PDF görünüşüne gözle bakılmadı (sığması testli). 0.3.0 denenirken bakılır.

PR #148 (F4-P5b, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 5c81bfe; Denetleme, 29.12.2026 17:12). F4-11b `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-214 ile bildirildi. F4-11'in seçim satırında beklediği yer hazır.

Devir notu (PR #148; F4-11, KP): `<SecimSatiri … menu={<RaporAlMenusu onRapor={(rapor) => …} hazirlaniyor={…} />} />`. Menü sağdaki düğmelerin solunda çizilir; verilmezse satır eskisi gibidir. Çöp kutusu listesinde `menu` verilmez.

Doğrulanmayanlar (PR #148): gerçek programda ve Windows penceresinde görünüm (F4-11'de bağlanır); kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F4-P5'in PR'ında çalışacak).

PR #146 (F4-P9, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, cd5cd94; Denetleme, 29.12.2026 16:46). F4-29, F4-30 `[x]`. İlk denetimdeki hata giderildi: kullanıcının aynı adlı kendi alanı varken yeni kutuya yazınca pencere artık boşalmıyor (gerçek Chrome'da denendi).

Devir notu (PR #146):
- **F4-31, F4-32 (RAP):** Kutular `durumAciklamasiOku(genel, 'patent' | 'etkinMaddeSiparisi')`, etkin maddenin iki metni `KartEtkinMadde.metinler` (`ETKIN_MADDE_METINLERI`) ile okunur. Metinler kartın `alanlar` listesinde değildir; PR #135 notundaki "kendiliğinden yazılır" bunlar için geçerli değildir. Yazılmış yeni kutular `bilgiBolumleriniOku` sonucunda kendiliğinden çıkar.
- Yeni kutular bilgi bölümü şablonunda yoktur; yazılmamışsa kayıtta da yokturlar.
- Kullanıcının kutuyla aynı adlı kendi alanı olabilir: kutular adıyla değil kimliğiyle tanınır.
- Testte boş kutuyu açmak için `bosKutuyuAc(ad)` kullanılır.

Doğrulanmayanlar (PR #146): gerçek Windows penceresi ve şirket ağı; 0.2.1'in yeni kutulara yazmayı reddettiğinde gösterdiği uyarı pencerede denenmedi (koddan okundu). 0.3.0 denenirken bakılır.

PR #147 (F4-P5a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a91f93f; Denetleme, 29.12.2026 16:08). F4-11a `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-211 ile bildirildi. F4-11'in beklediği menü hazır.

Devir notu (PR #147; F4-11, KP):
- Kart ve seçim satırı: `<RaporAlMenusu onRapor={(rapor) => …} hazirlaniyor={…} />`. Kartta "⋯"nin soluna konur. `rapor`: 'proje' | 'milestone' | 'durum'.
- Kartın "⋯" menüsü: `<IslemMenusu islemler={['raporAl', …]} onRapor={(rapor) => …} kapali={hazirlaniyor ? ['raporAl'] : []} … />`.
- Listenin "⋯" menüsü (Arşiv dahil): `satirMenusu={{ islemler: ['raporAl', …], onRapor: (kimlik, rapor) => …, kapali: … }}`.
- `raporAl` için `onSec` çağrılmaz, yalnızca `onRapor` çağrılır. Çöpteki projede `raporAl` verilmez.

Doğrulanmayanlar (PR #147): gerçek programda ve Windows penceresinde görünüm (menü F4-11'de bağlanır); kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı, yalnızca Arayüz ajanının ortamında geçti (F4-P5'in PR'ında çalışacak).

PR #145 (F4-P12, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3e10786; Denetleme, 29.12.2026 14:25). F4-38, F4-39 `[x]`. Ortak klasörün yolu bilgisayarda da hatırlanıyor; seçilen klasörde proje yoksa yakınına bakılıp soruluyor, karar verilene kadar hiçbir yere yazılmıyor. Önceden yanlış kaydedilmiş yol açılışta yakalanıyor.

Devir notu (PR #145):
- **F4-40:** `klasorSec` hem seçimi hem soruları yürütür; dönen kararı `baglantiAyari.ts` saklar. Sorular `KlasorSoruKutusu` ile ekrana gider, bağlantıyı beklemez. Program çalışırken sorulacaksa sayfa numarası (`sayfaKapisi`) düşünülmelidir.
- `baglanti.json` içindeki `kal: true`, "bu klasörde proje yokken yakındakileri sorma" demektir; yalnızca o yol için geçerlidir. Eski sürümler bu alanı yok sayar.
- Testte `baglantiAyariniHazirla` artık yerel klasörü ve `KlasorSecici`yi alır.

Doğrulanmayanlar (PR #145): gerçek Windows penceresi, klasör seçme penceresi, şirket ağı ve gerçek sürüm geçişi. 0.3.0 ayrı bir klasöre açılırsa ortak klasör bu ilk geçişte bir kez daha sorulur (0.2.1 yolu yalnızca kendi klasöründe tutuyor); sonraki sürümlerde sorulmaz. **0.3.0'ı yayımlayan ajan bunu Barbaros'a yazar.**

PR #144 (F3-P12, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3a41dc5; Denetleme, 29.12.2026 13:01). F3-53, F3-54 `[x]`. F3-53'te neden testin zamanlamasıydı, program değişmedi. F3-54 gerçek hataydı: çakışma sorusu artık kayıt ağa yazılınca hemen çıkıyor. Ayrıca başkasının sorusuz birleşen değeri, kullanıcı görmeden aynı alana yazınca ezilmiyor, soruluyor.

Devir notu (PR #144):
- `ProgramDurumu.yazilanSayisi`: proje → bu çalışmada ağa yazılan kayıt sayısı. Açık kart bununla yenilenir.
- Testte aktarımın ekrandaki sonucu `kendiCizerek` ile beklenir; uzun `act` ara halleri çizmez.

Doğrulanmayanlar (PR #144): gerçek Windows penceresi ve şirket ağı; ARY-48'deki kalışın kendisi yeniden yakalanamadı, nedeni zorlanmış üretimden çıkarıldı. 0.3.0 denenirken bakılır.

PR #143 (F4-P8, KP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3f04417; Denetleme, 29.12.2026 10:20). F4-25, F4-26, F4-27, F4-28, F3-48, F4-42 `[x]`. Tür ürün adının altında, filtre satırı her zaman görünür, özet satırın altında açılıyor, EXE yeni simgeyi taşıyor, sayfanın sonunda tıklayınca birden çok proje seçilmesi düzeldi.

Devir notu (PR #143):
- **F4-40, F4-P12:** Yerel klasörün kökünde `tercihler.json` da vardır; klasör değişince taşınmaz, silinmez. Yeni kişisel tercihler `Tercihler` türüne ve `TercihDeposu`'na eklenir.
- **Listede yeni bir düzenleme parçası:** `AcikHucre` ile sarılır ya da `TurHucresi` gibi `duzenleniyor` çağırır; düzenlenen satır filtreden çıksa da kalkmaz.
- **Testlerde** özet satırı da `tbody tr`'dir: `:not([data-ayrinti])` kullanılır. Yerleşime bağlı davranış `yardimci/tarayici.ts` ile gerçek tarayıcıda denenir.
- Sayfa kaydırılamayacak kadar kısaysa (çok az proje) "1 proje seçili" satırı tabloyu biraz aşağı iter; yanlış seçim yapmaz.

Doğrulanmayanlar (PR #143): simgenin gerçek pencerede ve görev çubuğunda görünüşü; tıklama davranışı gerçek Windows program penceresinde. 0.3.0 denenirken bakılır.

PR #141 (F3-P11, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 43c5f05; Denetleme, 29.12.2026 08:27). F3-50, F3-51 `[x]`. Kutuda yazarken başkasının aynı alana yazdığı değer artık sorusuz ezilmiyor (fareyle çıkış dahil, gerçek Electron penceresinde denendi); program kapatılırken yarım yazı kaydediliyor, saklanıyor ya da soruluyor.

Devir notu (PR #141; yeni Kullanıcı programı sohbeti, ayrıntısı PR açıklamasında):
- **Komutlar:** `testler/veri`, `testler/raporlar`, `testler/arayuz`, `testler/kullanici_programi` içinde `npm test`; son klasörde ayrıca `npm run test:agir`. Hepsi yaklaşık 20 dakika: arka planda çalıştırılır, o sırada dosya değiştirilmez. "Failed to load url" hatasında o klasörde `npm ci`. Tek dosya: `npx vitest run test/<ad>.test.tsx -t "<ad>"`. Tip denetimi: `kullanici_programi` içinde `npm run typecheck`, testlerde `npx tsc --noEmit -p .`.
- **Gerçek pencere:** `npx electron-vite build --outDir <klasör>`, sonra `xvfb-run -a electron . --no-sandbox --remote-debugging-port=9333` ve Playwright. Sayfadaki `window.close()` kapanış sorularını atlar; pencere ana süreçten kapatılır.
- **Yeni kutu:** `aria-label` taşır, çıkınca değerini verir, değişikliği `useProjeKarti`'nin `degistir`'inden geçirir; F3-42, F3-50, F3-51 o zaman kendiliğinden kapsar. Listede yeni hücre `AcikHucre` ile sarılır (F4-25'te tür satır içinde düzenlenecekse de).
- **Kutudan çıkış testi:** Fareyle ya da Tab ile çıkış `kullaniciCikti` (`yardimci/program.tsx`) ile denenir; `kutu.blur()` tarayıcının sırasını taklit etmez ve hatayı gizleyebilir (ilk RET'in nedeni).
- **Yeni pencere:** `OnayPenceresi` kullanır. Kapanış sorusunun tanımadığı türden giriş `yarimYazi.tsx` › `GIRISLER`'e eklenir.
- **Testlerde `act`** çizimi sona bırakır; ara halleri sınayan test bunu kapatır (örnek: `yarimKalanYazi.test.tsx`). `fireEvent.change` "input" olayı üretmez.
- Ana sürece yeni bir dosya yazma yolu eklenirse kapanış onu beklemelidir (`kurulum.ts` › `kapat`).
- **F4-P9:** Yeni uzun metin kutularının kapanışta ve yenilemede kapsandığı testle doğrulanır.
- **F4-P12:** Yerel klasörün kökünde artık `yarim_yazilar.json` da vardır; klasör değişince taşınmaz, silinmez.

Doğrulanmayanlar (PR #141): Windows'ta oturum kapanışı (Linux'ta olay elle verilerek denendi; Windows programı erken sonlandırırsa son 2 saniyenin değişikliği kaybolabilir, geçerli yazı "kaydedilmedi" şeridinde görünebilir), gerçek Windows penceresi, şirket ağı. 0.3.0 denenirken bakılır.

PR #142 (F6-P2, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 0e384e1; Denetleme, 29.12.2026 08:30). F6-04, F6-05, F6-06 `[x]`. Yeni paket verilmedi (paket kuralı): Faz 6'da Arayüz ajanının başka paketi yok; F6-P3'ten sonrasını 0.4.0'dan sonra Mimar başlatır.

Devir notu (PR #142; F6-P8, F6-P11, F6-P12, KP):
- Kullanım örnekleri `testler/arayuz/test/yardimci/` içinde: `projeKartlariOrnegi.tsx`, `zamanCizelgesiOrnegi.tsx`, `dozOrnegi.tsx`.
- Kartlar: sütunlara ayırmayı ve sıralamayı bileşen yapar. Çöpteki ve salt okunur projede `kilitli` verilir.
- Zaman Çizelgesi: Proje ve grubun en erken ve en geç tarihlerini program verir; içinde süren iş varsa `gercekBitis` null olur, çubuk bugüne kadar çizilir. Görevleri okunmamış projede `altlar: null` ("Okunuyor…" yazar). Açılış görünümü `bugununGorunumu(bugun, 12)`. `gecikme` yalnızca geciken görevde verilir (0 verilmez).
- "Doz ekle": `onOnay` gelince program karşılaştırır; farklı değer varsa `farklar` verir, aynı pencerede ikinci adım açılır. Boş dizi verilmez, `onGeri` gelince kaldırılır.
- Tablo: açık ana proje için `vurguluSatir`, ana projenin düzenlenmeyen hücreleri için `saltOkunurSatir`.

Doğrulanmayanlar (PR #142): Gerçek programda ve Windows'ta görünüm; parçalar henüz programa bağlı değil. Kullanıcı programının testleri bu PR'da Actions'ta çalışmadı.

PR #140 (F6-P1, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 4bf4c15; Denetleme, 29.12.2026). F6-01, F6-02, F6-03 `[x]`.

Devir notu (PR #140; F6-P4, F6-P6, F6-P7, KP):
- Kullanım örnekleri `testler/arayuz/test/yardimci/` içinde: `genelBakisOrnegi.tsx`, `genelListeOrnegi.tsx`, `takvimOrnegi.tsx`.
- Genel Bakış bölümlerine listenin tamamı, sıralı verilir. Başlıktaki sayıları bileşen yazar, ekranda ilk 5 ya da 8 satırı gösterir. Gecikme ve kalan günü program hesaplar.
- `kimlik` listede tek olmalı: iki projede aynı görev kimliği varsa proje kimliğiyle birleştirilir.
- `Tablo` "hucre" işlevinin üçüncü değeri `etkin`, `IkiSatir`'a `sekmeDisi={!etkin}` olarak verilir. Etkin madde siparişi için `saltOkunurSatir`.
- Takvim'de `ay` ve açık `turler` programdadır; hedef satırının adı "Hedef bitiş" olarak verilir.
- Raporlar ve Kişisel Ayarlar ikonları hazır (F4-11, F4-40). Bildirimler ikonu Faz 7'ye bırakıldı.

Doğrulanmayanlar (PR #140): Gerçek programda ve Windows'ta görünüm; parçalar henüz programa bağlı değil.

PR #138 (F3-P10, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 8020a24; Denetleme, 28.12.2026 16:32). F3-42, F3-43 `[x]`. Ekran salt okunur olurken kutudaki yazı kaydediliyor ya da metniyle şeritte kalıyor; açık pencere kapanmıyor.

Devir notu (PR #138):
- **F4-P8, F4-P9 (KP):** Yeni kutular (tür, metin kutuları) `aria-label` taşıyıp kutudan çıkınca değerini veriyorsa kendiliğinden kapsanır; yeni listeli hücre `AcikHucre` ile sarılmalıdır. Yeni pencereler `OnayPenceresi` kullanırsa neden yazısı kendiliğinden gelir.
- **F3-P11 (KP), denetimde görülen iki küçük nokta (veri kaybı yok):** (1) "Kutu açılırken görülen hal" ilk kutudan kalabiliyor: kutu açıkken kart yenilenir, kutu değişmeden kapanır, ikinci kutuya yazılırken aktarım başlarsa, kullanıcının zaten gördüğü değer için de çakışma sorulur. (2) Sayı ve birimli kutuda geçersiz sayı bırakılıp birim kutusuna dönülmüşse aynı şerit iki kez çıkar.
- Proje bu bilgisayarda hiç okunmadıysa ve listede yazarken ortak klasör değiştiyse bekleyen kayıt oluşmaz; yazı "kaydedilmedi" şeridinde durur.
- Klasör kimliği kaybolup klasöre de yazılamıyorsa açık pencerenin düğmesi klasör düzelince açılmaz; pencere kapanınca ekran yenilenir (iki nadir durum).

Doğrulanmayanlar (PR #138): Windows'ta gerçek pencere ve şirket ağı. 0.3.0 denenirken bakılır.

PR #137 (F4-P2b, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 2f5b4fe; Denetleme, 28.12.2026 16:07). F4-35, F4-36, F4-37 `[x]`. Birleşmiş F4-34'teki bir hata da düzeltildi: emoji gibi karakterler dosyada bozulabiliyordu. Üç örnek Excel LibreOffice'te yeniden hesaplatıldı (861 formül): hata ve fark yok; süre, durum, öncül, yeni görev ve yeni sipariş denemeleri doğru. Yeni paket verilmedi.

Devir notu (PR #137):
- **F5-P8 (RAP):** Öncül numarasıyla, kategori adıyla yazılır (`program.ts` başında). Öncülü olmayan ve başlangıcı boş görevin başlangıç hücresinde boş sonuç veren bir formül durur; elle yazılmış sayılmamalı.
- **F5-P8 (RAP):** Excel'de eklenen görev satırının kimliği yoktur, numarası doludur; görev adı boşsa satır yok sayılır.
- **F4-P10 (RAP), isteğe bağlı iki küçük nokta:** Uygulanamaz ve bitişi geçmiş görevde "—" Excel'de kalın görünebilir (gecikme kuralı "Uygulanamaz"ı dışlamıyor; doğrulanmadı). Boş "Gerçekleşen" tarih hücrelerine tarih biçimi önceden verilebilir.

Doğrulanmayanlar (PR #137): Dosya gerçek Excel'de açılmadı. Tedarik tablosunun altına yazınca kendiliğinden uzaması, açılır listeler, tarih uyarısı, takvim ve gecikme renkleri 0.3.0 denenirken bakılır.

PR #136 (F5-P7, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 1f6f663; Denetleme, 28.12.2026 15:43). F3-47, F3-49, F5-42 `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-201 ile bildirildi.

Devir notu (PR #136; F3-43, F3-48 ve F5-P9, KP):
- **F3-43:** `<KapaliNedeni.Provider value={neden}>` ekranın en dışında verilir. Zorunlu girişi boş olduğu için kapalı düğmede de neden verilmişse yazar; bu yüzden neden yalnızca ekran salt okunurken verilir, ötekinde `null`. Yazının öğesi pencere açıkken hep durur (`role="status"`, yokken boş).
- **F3-48:** `<DosyaBaglantiPenceresi not={{ kopya: …, bağlantı: … }}>`; not çıkmayacak saklama verilmez. Not `uyari`dan ayrıdır.
- **F5-P9:** `RaporTablosu`: aynı projenin raporlarından biri seçilince ötekileri "Atla" yapmak programın işidir; çöp kutusundaki projede `islemler` boş verilir.
- **F5-P9:** `DegisecekBilgiler`e yalnızca değişikliği olan bölümler verilir, sorulan hücreler verilmez. Değerler ekranda göründüğü biçimde, boş değer `''` verilir. Hiç değişiklik yoksa kart görünmez.
- **F5-P9:** "N projeyi aktar" sayısından değişikliği olmayan projeyi çıkarmak programın işidir. Üçüncü kutu `DosyaBirakmaKutusu`, hesaplanan hücre uyarısı `UyariListesi`, "Yeni bilgi yoktu." `BosHal` ile yapılır.

Doğrulanmayanlar (PR #136): Gerçek Electron penceresinde görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P10'un PR'ında çalışacak).

PR #135 (F4-P2a, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 59ccb55; Denetleme, 28.12.2026 15:29). F4-04, F4-34, F4-04a, F4-04b `[x]`. Üç örnek Excel LibreOffice'te açılıp yeniden hesaplatıldı (481 formül): hata ve fark yok.

Devir notu (PR #135):
- **F4-P5 (KP):** `projeRaporu` girdisine `kimlik: { proje, klasorler }` verilir (`klasorler`: `klasorKimlikleri` sonucu). `veriler` içinde `dokumanlar` bölümü de verilmeli; yoksa doküman alanları "Doküman listeden kaldırılmış" görünür.
- **F4-P2b (RAP):** "Açıklama" sütunu, Görevler ve Tedarik formülleri ve gri zeminleri bu pakette değildi. Sütun eklenince `gorevAraligi` ve `TEDARIK_SUTUNU` güncellenir.
- **F4-P2b (RAP):** Planlanan bitiş formül olunca boş sonuç (`""`) Hesap sayfasındaki "En uzun gecikme" formülünde hataya yol açabilir; boş bitişli görevle denenmeli.
- **F4-P2b (RAP):** Bölünen tablonun ikinci parçasındaki yinelenen ilk sütun formül olduğu hâlde "metin" biçiminde (örnek 3, Proje Kartı A57, A58); metin biçimi kaldırılmalı.
- **F4-P10 (RAP):** `durum` bölümüne eklenen her "aciklama" alanı ve etkin madde kartındaki "uzun_metin" alanı kendiliğinden yazılır.
- **F5-P8 (RAP):** Gizli "Program" sayfasının düzeni `ortak/raporlar/src/proje/program.ts` başında yazılı. "Kayıt yok" satırının kimliği `bos:` ile başlar; bu yazı veri sayılmaz.
- 23 / 40 gibi tam yarım yüzdelerde rapor %58, program %57 gösterir; F4-14'te düzelir.

Doğrulanmayanlar (PR #135): Dosya gerçek Excel'de açılmadı, kaydedilip geri okunmadı. 0.3.0 denenirken bakılır.

PR #133 (F3-P8c, KP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 76e25a0; Denetleme, 28.12.2026 14:46). F3-30, F3-31, F3-31a, F3-44, F3-45, F3-46 `[x]`.

Devir notu (PR #133; F3-P10, F4-P8, KP; F4-P2a, RAP):
- Tabloda birden çok hücreye yapıştırma tek işlemdir (`satirYapistir`); Patent, GRLS ve Birim formül tablolarında da çalışır. Etkin Madde ve Tedarik tablolarında yoktur.
- Kopyala / yapıştır iki yerde de `useHucrePanosu` ile yapılır. Açık özet satırını (`data-ayrinti`) saymaz; F4-27'deki satır kayması notunun bu kısmı yapıldı.
- Önceki çalışmada bekletilmiş kayıtlar açılışta `bekleyenleriTani` ile tanınır; yalnızca okur, kayıtları olağan gönderim yazar.
- Listede yeni değer, özet onu 60 saniye boyunca yansıtmadan bırakılmaz (`YANSIMA_SURESI_MS`). Ara sıra kalan `tekKaynak` testinin nedeni buydu (ARY-39).
- Yerel klasörün taşınması kısa süre yeniden denenir (`yerineGecir`). `gunlukYedek` testinin Actions'ta bir kez kalmasının asıl nedeninin bu olduğu doğrulanmadı.
- Zip'teki ağ adresi denetimi yalın `DavWWWRoot` ve `@SSL` sözcüklerini adres saymaz; yol ya da sunucu adıyla birlikte yazılanı yakalar.

Doğrulanmayanlar (PR #133): Şirket ağında büyük dosyanın tarayıcıda açılması ve hesaplanan adresin doğruluğu; tarayıcının oturum isteyip istemediği; Windows'ta gerçek dosya seçme penceresi ve varsayılan tarayıcı. 0.2.1 şirkette denenirken bakılır.

PR #134 (F4-P7, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 75d7c59; Denetleme, 28.12.2026 14:14). F4-20 – F4-24 `[x]`. Yeni paket verilmedi (Güncel sıra 4); Kullanıcı programı ajanına DEN-197 ile bildirildi. F4-P8 artık yalnızca kendi sırasını (F3-P8c, sürüm 0.2.1, F3-P10) bekliyor.

Devir notu (PR #134; F4-P8 ve F4-P9, KP):
- **F4-27:** `ProjelerTablosu.tsx` › `seciliHucreler` satırları `tbody tr` ile sayıyor; açık özet satırı sıraları kaydırır ve yanlış projenin değeri kopyalanır ya da yanlış projeye yapıştırılır. `tbody tr:not([data-ayrinti])` olmalı.
- **F4-27:** Özetin açık olması `Tablo`da tutulur; ekran gizlenip gösterilince korunur, `Tablo` yeniden kurulursa (ör. `key` değişince) kapanır.
- **F4-25:** Tür hücresi `hucre: (s, _, etkin) => … <TurSecimi sekmeDisi={!etkin} />`. `onDegis` verilmezse tür yalnızca yazıdır (çöpteki, salt okunur). Boşaltma `''` olarak gelir.
- **F4-26:** Sayıları, "Türü yok" gibi satırları ve seçimin saklanmasını program yapar. `onTemizle` yalnızca seçim varken verilir. Çöp düğmesi: `<Dugme ikon={<CopIkonu />} tur={acik ? 'ana' : undefined}>`; "Çöp kutusu · 2 proje" ve "Projelere dön" satırı için `SekmeSatiri` yeter.
- **F4-P9:** `MetinEkleme`ye yalnızca boş alanlar verilir. `onEkle` söz döndürürse metin kayıt bitene kadar yerinde görünür. Sonradan boşaltılan kutu düğmeye döner; "Önceki açıklamalar" o sırada görünmez, kutu yeniden dolunca görünür.
- **F4-28:** Simge dosyaları `ortak/arayuz/logo/` klasöründe (`arge_simge.ico`, `arge_simge.svg`, `arge_simge_kucuk.svg`, `arge_simge_256.png`).

Doğrulanmayanlar (PR #134): Gerçek Electron penceresinde görünüm; simgenin EXE'de ve görev çubuğunda görünüşü (F4-28); kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı.

PR #132 (F5-P2, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a72ed39; Denetleme, 28.12.2026 12:45). F5-32, F5-33 `[x]`. `docs/YEDEKTEN_DONUS.md` hazır; açıklığına Barbaros okuyunca karar verir. Bütün klasör geri konunca eski yedeklerin eski klasörde kaldığını söyleyen cümleyi Denetleme ajanı ekledi.

Devir notu (PR #132; F5-P3 ve F5-P5, KP):
- Temizlenen kayıtların içeriği iki yerde okunur: `bolumuOku` ve `yerelKopya.ts` içindeki `esitle`. Okunamayan dosyada liste yenilenir, en çok 3 kez denenir. Yeni bir okuma yolu bunlardan geçmelidir.
- Silinmiş dosya bozuk sayılmaz; listede duran ama başka bir hatayla okunamayan dosya yine bozuktur. Yeni liste alınamazsa hata verilir, bilgisayardaki kopyaya dokunulmaz.
- Ağ listesi silineni göstermeyi sürdürürse günlük yedek o saat alınmaz, liste düzelince alınır.
- Gerçekten bozuk bir dosya varsa o bölüm her okunduğunda bir liste daha alınır.

Doğrulanmayanlar (PR #132): Şirket ağında klasör taşıma ve ad değiştirme; Windows'un "Tümünü ayıkla" komutu; silinmiş dosya için şirket ağının verdiği hata kodu; gerçek Electron penceresi. 0.3.0 şirkette denenirken, temizlik (F5-P3) açılmadan önce bakılır.

PR #131 (F5-P1, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, cad2cb6; Denetleme, 28.12.2026 11:58). F5-30, F5-31 `[x]`.

Devir notu (PR #131; F5-P2, KP; sonra F5-P3 ve F5-P5):
- Yedek `yedekler\` altında `yedek_<gün>_<ek>_<no>.zip` parçaları ve en son yazılan "tamamlandı" kaydıdır (`yedek_<gün>_r1_<ek>.dat`). Geri dönüşte bütün parçalar aynı klasöre açılır.
- Zip'te her bölümün yalnızca geçerli son kaydı vardır; birleştirilmemiş dal varsa dallar ve dayanakları da girer. Dokümanlar girmez.
- Proje özeti, klasördeki kayıtlardan daha yeni bir kaydı gösteriyorsa liste eksik sayılır ve yedek o an alınmaz; özet yenilenince alınır. Tek proje geri konunca da böyle olur.
- Dalları koruyan kural `dalKorumasi` işlevindedir; temizlik ve yedek aynı kuralı kullanır.

Doğrulanmayanlar (PR #131): Şirket ağında yedeğin süresi ve zip'in yazılması; Windows'un geri okurken sunucudaki dosya yerine bilgisayardaki geçici kopyayı verip vermediği; büyük zip yazılırken kapanışın gecikip gecikmediği. 0.3.0 şirkette denenirken bakılır.

PR #130 (F5-P4, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, b71eb09; Denetleme, 28.12.2026 11:10). F3-31c, F5-35 `[x]`; F5-36 iptal. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-194 ile bildirildi. F3-P8c artık yalnızca F5-P2'yi bekliyor.

Devir notu (PR #130; F3-31 ve F5-37, KP):
- `DosyaBaglantiPenceresi`: Bağlı doküman listeden kaldırılmışsa `mevcut` verilmez, `degistir` verilir; düğmede "Değiştir" yazar.
- `YedekBolumu`: Klasör penceresini program açar, yeri program dener ve kaydeder. Değiştirme onayını bölüm kendisi, klasör penceresinden önce sorar. `onSec` verilmezse (salt okunur) düğme görünmez.

Doğrulanmayanlar (PR #130): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı.

PR #129 (F3-P8b, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, cf46e2f; Denetleme, 28.12.2026 11:10). F3-28, F3-29 `[x]`. İlk denetimdeki iki bulgu (DEN-192) giderildi: yeni sütuna girilen değer, satırı başkası silince artık soruya çıkıyor; rastgele denemenin üreteci düzeltildi.

Devir notu (PR #129; F3-P8c, KP; F4-04, RAP):
- Tablo ve sütun işlemleri `kartIslemiUygula` ile yapılır. Tabloya sütun eklenip eklenemeyeceği `sutunEklenir`, silme onayındaki dolu hücre sayısı `doluHucre`, 10 sınırı `EN_COK_BILGI_SUTUNU` ile bulunur.
- "Yeni dosya" doküman kaydını ve bağı birlikte yazar (`dokumanEkle` → `bag`). Alanın gösterimi `bagliDosya`, dokümanın bağlı olduğu yerler `yerler` ile bulunur; ikisi de `ortak/veri` içindedir.
- İnternet adresinin yazılışı veri katmanında denetleniyor (`internetAdresiGecerli`); adresi tarayıcıda açma F3-P8c'dedir.
- Bağın kaydı doküman kaydından önce okunursa alan kısa süre "Doküman listeden kaldırılmış" görünür, ikinci kayıt gelince düzelir.

Doğrulanmayanlar (PR #129): Şirket ağında davranış; gerçek 0.1.x sürümüyle oluşturulmuş proje dosyası; yeni tablo, sütun ve dosya alanı olan projenin 0.2.0 ile açılması.

PR #127 (F4-P6, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, f238ad9; Denetleme, 28.12.2026 08:18). F4-16, F4-17, F4-17a, F4-18 `[x]`.

Devir notu (PR #127):
- Ortak klasörün kimliği `sistem\` altındaki `klasor_kimligi` kaydının adıdır. Bilgisayardaki bilgilerin hangi klasörün olduğu `C:\ARGE_Takip\klasor_kimligi.json` dosyasındadır; öteki klasörlerin bilgileri `onceki_klasorler\` altında durur.
- Ağa her yazmadan önce, bakım durumuyla birlikte kimliğe de bakılır. Yeni yazma yolları da bakım denetiminden geçmelidir (F3-P8b, F3-P8c, F3-P10, Faz 5).
- Ortak klasör program açıkken değişirse ekran baştan yüklenir; köprüdeki her istek sayfanın numarasını taşır.
- F4-15: Hazır klasör kendi kimliğiyle ya da kimliksiz verilebilir; kimlik yoksa ilk bağlanan program yazar.

Doğrulanmayanlar (PR #127): Windows'ta klasör taşıma (virüs programı dosyayı açık tutarsa sonraki denetimde yeniden denenir); şirket ağında kimlik denetiminin süresi. 0.1.3'ten sonraki ilk açılış ağ yokken yapılırsa liste, ağ gelene kadar boştur (tasarım böyle).

PR #126 (F4-P6a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 02aecd3; Denetleme, 28.12.2026 07:09). F4-17b `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-187 ile bildirildi. F4-17'nin beklediği parça hazır.

Devir notu (PR #126; F4-17, KP): `BilgiPenceresi` `genis` ile açılır. "Kopyala" → "Kopyalandı" için eylemin `ad` değeri değiştirilir; odak düğmede kalır. `BasitTablo` ortak bileşenlerden alınır; boş hücreyi "—" gösterir, bu yüzden "(boş)" ve "(silindi)" yazılarını program verir.

Doğrulanmayanlar (PR #126): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F4-P6'nın PR'ında çalışacak).

PR #114 (F4-P2, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 028418c; Denetleme, 24.12.2026 21:50). F4-03, F4-05, F4-06 `[x]`. Yeni paket verilmedi: F4-P2a F3-P8c'yi, F4-P5 (KP) Faz 3'ün bütün KP paketlerini bekliyor. F4-P1 – F4-P4 birleşti.

Devir notu (PR #114; F4-P5, KP): `projeRaporu({ veriler, tanim, simdi }, { logoPng })` bir projenin `.xlsx` içeriğini `Uint8Array` olarak döner; diske yazmak ve dosya adı çağıranındır. `logoPng`: `ortak/arayuz/logo/arge_logo_1200.png`. `veriler`: bölüm adı → bölüm verisi. Kart sayfası F4-P2a'da eklenecek, işlevin girdisi değişmeyecek.

Doğrulanmayanlar (PR #114): Dosya gerçek Excel'de açılmadı (yalnızca LibreOffice, Raporlama ajanı). Satır yükseklikleri tahminle hesaplanır; Excel'deki görünüme şirketteki denemede bakılır.

PR #113 (F4-P3, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 640ef4a; Denetleme, 24.12.2026 21:36). F4-07, F4-08, F4-09 `[x]`. Sıradaki RAP paketi F4-P2 (MIM-111). F4-P5 (KP), Faz 3'ün bütün KP paketleri ile F4-P2'yi bekliyor.

Devir notu (PR #113; F4-P5, KP): `durumRaporu(...)` çıktısındaki `html` geçici bir dosyaya yazılır, `javascript: false` olan gizli bir pencerede `loadFile` ile açılır (belge veri adresi için büyük), `printToPDF(yazdirma)` çağrılır ve geçici dosya silinir. `yazdirma` alt bilgiyi de içerir; başka ayar eklenmez. `kaynaklar`: `ortak/arayuz/logo/arge_logo.svg` metni ve `ortak/arayuz/yazi_tipi/` içindeki 400, 600 ve 700 ağırlıklı `latin` ve `latin-ext` woff2 dosyaları; eksik dosyada hata verir. `projeler`: her proje için bölüm adı → bölüm verisi; arşiv ve çöp kuralı çağıranındır. F4-13'ün testinde sayfa sayısına Electron'da mutlaka bakılır: sayfa bölünmesi Chrome'da değil yalnızca Electron'da görülmüştü.

Doğrulanmayanlar (PR #113): Windows'taki Electron ile basılan PDF (F4-13). "✔" işareti IBM Plex Sans'ta yok, bilgisayarın yazı tipinden gelir.

PR #112 (F4-P4, ARY, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, a02c073; Denetleme, 24.12.2026 21:45). F4-10 `[x]`. Yeni paket verilmedi (Faz 4 "Sıra"). F4-P5 (KP), Faz 3'ün bütün KP paketlerini ve F4-P2'yi bekliyor.

Devir notu (PR #112; F4-P5, KP):
- `RaporAlPenceresi`: karttan ve seçim satırından açılırken `projeler` seçili projelerdir. Raporlar ekranından açılırken `secilir` verilir ve arşivdekiler dahil bütün projeler gönderilir (çöptekiler gönderilmez).
- `butunSayisi`, dosya sayısı ve dosya adı programdan gelir (`dosya(secim)`). "Bütün projeler" seçiliyken `projeler` boş döner; listeyi program bulur.
- `RaporSonucu` açık olan ekranın en üstüne program tarafından konur. Hazırlanırken `RaporKartlari`'na `hazirlaniyor` verilir; karttaki ve seçim satırındaki "Rapor al" düğmesini program kapatır.
- İçerik değerlerini program çevirir: `sayfalar` → `ozet-ve-projeler`, `ozet` → `yalnizca-ozet`. Tek projede İçerik sorulmaz, değer hep `sayfalar` gelir.

Doğrulanmayanlar (PR #112): Electron penceresinde ve gerçek Windows'ta görünüm; bileşenler henüz bir ekrana bağlı değil.

PR #111 (F4-P1, RAP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 52f9b49; Denetleme, 24.12.2026 21:15). F4-01, F4-02 `[x]`. İlk denetimdeki bulgu (şablonun sayfa korumasındaki parola bilgisi) giderildi; `main` geçmişinde yok. Sıradaki paket F4-P3 (RAP, Basit, Ret 0; F4-07, F4-08, F4-09) DEN-159 ile RAP'a verildi. Dal: `adim/f4-07-durum-raporu`.

Devir notu (PR #111; F4-P5, KP): Program `ortak/raporlar/sablon/MILESTONE.xlsx` dosyasını kendi içinde taşır ve içeriğini `milestoneRaporu`'na verir. İşlev dosya yazmaz; dosya adı ve kayıt programdadır.

Doğrulanmayanlar (PR #111): Raporun gerçek Excel'de açılışı.

Açık nokta (PR #111): Şablonun parola bilgisi taşıyan ilk hali `adim/f4-01-milestone-raporu` dalının eski commit'lerinde duruyor. Raporlama ajanı dalın silinmesini istedi; Denetleme ajanı dal silmez. Barbaros'a bildirildi.

## Açık noktalar

- (Denetleme, 29.12.2026 23:31; PR #154) Excel hücresinin kendisi "Excel'den: " sözüyle başlıyorsa (ör. programdaki yazı Excel'e geri kopyalanmışsa) not her yeni aktarımda bir kez daha eklenir. Veri kaybı yok, ekranda görünür; nadir. Mimar'a bildirildi (DEN-224).
- (Baş tasarımcı, 28.12.2026 08:37) Kontrol Paneli kapsamdan çıktı; yerine TASARIM.md "Günlük yedek ve otomatik temizlik" (BT-077). Bekleyen tasarım: genel Tedarik ekranı ve öteki Faz 6 ekranları (Faz 6 öncesi).
- (Baş tasarımcı, 28.12.2026 13:25) Barbaros'un ilk izlenimlerinin tasarımı onaylandı ve TASARIM.md'ye yazıldı (BT-083, BT-084, BT-085).

- (Mimar, 25.12.2026 09:48) Barbaros 0.1.3'ü şirkette denedi: "bir sorun gözükmüyor". Tek tek hangi maddelere baktığını yazmadı.
- Büyük dosya: 0.2.1 şirkette denendi (Barbaros, 28.12.2026 15:40): 119 MB'lık dosya "Projeye kopyala" ile eklendi, adına tıklayınca tarayıcıdan indi ve indirilen dosya çalıştı. PR #133'ün bu konudaki doğrulanmayanı kapandı. Yedek için: F5-09 yerine F5-38.
- (Denetleme; DEN-161) Şirket ağında yeni dosyalar listede geç görünürse geçmiş klasöründe fazladan dosya birikebilir; veri kaybı yok. 0.1.3 denemesinden sonra bakılır.
- (Raporlama; PR #111) Şablonun sayfa parolası bilgisi taşıyan ilk hali `adim/f4-01-milestone-raporu` dalının eski commit'lerinde; ajanlar dal silemez, Barbaros'a soruldu.
- GitHub Actions kotası 1 Ocak'ta yenilenir. Repo herkese açıkken testler ücretsizdir; repo gizlenirse Mimar kotayı izler.
- Ortak ağ klasörüne yalnızca WebDAV ile erişiliyor. Yeni yazılan dosya listede 2–4 sn geç görünebiliyor (KP-132).
- Bekleyen tasarım: genel Tedarik ekranı ve Faz 6'nın öteki ekranları.

- (Mimar; ARY-51) Program testlerinin iki parçasından biri ajanın ortamında 9,7 dakika sürdü; komut sınırı 10 dakika. Sınır aşılırsa Mimar üç parçaya bölme adımı açar.

## Eklenecek testler

Denetleme ajanı yazar (DENETIM.md C2). Her satır: adım, eksik test, hangi ajan. Test eklenince satır silinir.

- Bekleyen yok.

## Zamanlama bulguları

İhmal sınırı içinde kalan ama veri kaybı ihtimali olan bulgular (DENETIM.md D14). Faz sonunda Mimar bir kez bakar.

- (Faz 3 bulgusuna bakıldı, 29.12.2026: `docs/arsiv/faz3_hedef_kontrolu.md`)
- F4-29 (PR #146): Dolu "Patent" ya da "Etkin madde siparişi" kutusunda yazarken başkası o anda kutunun ilk yazısını Ctrl+Z ile geri alırsa kutu kalkıyor, yarım yazı uyarısız kayboluyor. Kullanıcının kendi alanına yazarken başkası o alanı silince de aynısı oluyor (bu paketten önce de vardı). Kaydedilmiş bilgi etkilenmiyor.
