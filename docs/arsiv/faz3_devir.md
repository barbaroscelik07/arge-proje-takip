# Faz 3 — Devir notları (arşiv)

Mimar, 29.12.2026 13:40. `docs/DEVIR.md` dosyasından taşındı; değiştirilmez. Süren paketlere gereken Faz 3 notları (PR #129, #133, #138, #141, #144) `docs/DEVIR.md` dosyasında kaldı.

PR #139 (F3-P11a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 6164f31; Denetleme, 28.12.2026 17:04). F3-52 `[x]`. Yeni paket verilmedi (paket kuralı); F3-51'in beklediği düğme adı hazır, Kullanıcı programı ajanına DEN-203 ile bildirildi.

Devir notu (PR #139; F3-51, KP): `<OnayPenceresi vazgecAdi="Geri dön" onayAdi="Kapat" …>`. Ad verilmezse "Vazgeç" yazar; odak, Enter ve Esc değişmedi.

Doğrulanmayanlar (PR #139): Gerçek pencerede görünüm. Kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P11'in PR'ında çalışacak).

PR #128 (F3-P8d, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, d2c48da; Denetleme, 28.12.2026 08:36). F3-31b `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-190 ile bildirildi. F3-31'in beklediği parça hazır.

Devir notu (PR #128; F3-31, KP): Bağlı doküman listeden kaldırılmışsa alana `{ tur: 'kaldirilmis' }` verilir. Bu halde pencere `mevcut` verilmeden açılır; düğmede "Ekle" yazar (aşağıda "Açık noktalar").

Doğrulanmayanlar (PR #128): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P8c'nin PR'ında çalışacak).

PR #125 (F3-P9, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 59a6884; Denetleme, 28.12.2026 05:00). F3-23, F3-24 `[x]`. İlk denetimdeki iki bulgu (DEN-184) giderildi: Ctrl+Z süren taşımayı da geri alıyor, geri alınan taşımanın "taşındı" şeridi kalmıyor.

Devir notu (PR #125; F4-P5, KP):
- Çöp bilgisi projenin `cop_kutusu` bölümündedir; özetteki karşılığı `copte` alanıdır (doluysa taşındığı zaman). Özet sürümü 4 oldu.
- Raporlar ve genel ekranlar çöpteki projeleri almaz; ayıklamayı Faz 4 ve sonrasının ekranları kendisi yapar. Kalıcı silme yapılmayacak (28.12.2026).
- Ana proje seçiminde çöptekilerin görünmemesi ve "(çöp kutusunda)" yazısı Faz 6'dadır (yol haritasında not var).

Doğrulanmayanlar (PR #125): Windows'un kendi penceresinde görünüm; şirket ağında toplu taşımanın süresi ve gerçek eşzamanlı yazma.

PR #124 (F3-P3d, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 16bd33e; Denetleme, 27.12.2026 23:54). F3-39, F3-39a `[x]`. İlk denetimdeki iki hata (DEN-181) giderildi. Yeni paket verilmedi (paket kuralı); RAP'ın süren işi F4-15.

Devir notu (PR #124; F4-17a, KP): Tarihi yazmayan "Temin edildi" yalnızca modelde ve önizlemede var; `ortak/veri/src/aktarim.ts` projeye yazmıyor. Var olan projede elle seçilmiş durum farklıysa artık soru çıkıyor; "Dosyadaki" yanıtı da F4-17a'ya kadar projeye yazılmaz.

Doğrulanmayanlar (PR #124): 14 gerçek dosyanın sayıları Raporlama ajanının ortamındandır; denetimde yeniden sayılmadı.

PR #123 (F3-P9a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 5e3db27; Denetleme, 25.12.2026 10:30). F3-24a `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-180 ile bildirildi.

Devir notu (PR #123; F3-24, KP): Çöpteki projenin "⋯" menüsü `islemler: ['geriYukle']` ile açılır; seçim `onSec` ile bildirilir.

Doğrulanmayanlar (PR #123): Electron penceresinde ve gerçek Windows'ta görünüm; kullanıcı programının testleri bu değişiklikle Actions'ta çalışmadı (F3-P9'un PR'ında çalışacak).

PR #122 (F3-P7, KP, Kritik, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, d79e4ae; Denetleme, 25.12.2026 09:51). F3-21, F3-22, F3-22a `[x]`.

Devir notu (PR #122; F3-P9, KP; F3-33, RAP):
- Aktarımı `aktarimIsi.ts` ana süreçte sırayla yürütür; sonuç "Projelere dön"e basılana kadar durur. Aktarılamama nedenleri `NEDENLER` listesindedir; F3-24'ün "Proje çöp kutusunda." nedeni oraya eklenir.
- Yeni oluşan projenin ilk kayıtları yerel kopyaya da eklenir; proje, ağ listesi gecikse de dolu açılır.
- Program aktarım sürerken kapatılırsa önce sorulur, yazılmakta olan proje en fazla 2 dakika beklenir.
- `ortak/raporlar` değişince artık kullanıcı programının testleri de çalışır.

Doğrulanmayanlar (PR #122): Windows'un kendi penceresinde görünüm; şirket ağı ve aktarımın gerçek süresi; gerçek dosyalar (F3-33). Aktarımdan hemen sonra kapatılıp açılan programda yeni proje ilk 15 saniye listede görünmeyebilir; o arada aynı dosya yeniden aktarılırsa ikinci proje açılır (veri kaybı yok).

PR #121 (F3-P3c, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 275b542; Denetleme, 25.12.2026 10:07). F3-34, F3-35, F3-36, F3-37 `[x]`. İlk denetimdeki iki bilgi kaybı (DEN-177) giderildi. Sıradaki RAP paketi F3-P3d (Basit, Ret 0; F3-39), DEN-179 ile RAP'ta. Dal: `adim/f3-39-bos-sayilanlar`. RAP-25'teki yeni bulgular Mimar'ın kararını bekliyor; karar F3-39'un metnini değiştirebilir.

Doğrulanmayanlar (PR #121): Gerçek dosyaların sayıları (14 proje, kaybolan hücre 0) Raporlama ajanının ortamındandır; denetimde yeniden sayılmadı.

PR #120 (F3-P6a, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 477e71e; Denetleme, 25.12.2026 09:01). F3-20b, F3-20c, F3-20d `[x]`. İlk denetimdeki iki bulgu (DEN-175) giderildi: öncüllü görevde elle yazılan bitiş kayıtta duruyor.

Devir notu (PR #120; F4-P2a, RAP): Bekleyen sipariş `siparisBekliyor`, süre ve sapma `gorevTarihHesaplari` (`planlananSure`, `sapma`) ile bulunur; üçü de `ortak/veri` içindedir. Durum Raporu bekleyen siparişi, Proje Raporu süre ve sapmayı hâlâ kendi hesabıyla buluyor (F4-04a).

Doğrulanmayanlar (PR #120): "Planlanan bitiş, başlangıçtan önce olamaz." yazısının Windows penceresindeki görünüşü; şirketteki gerçek kayıtlar. Ağır taramalar son düzeltmeden sonra yeniden çalıştırılmadı (düzeltme kayıt kodunu değiştirmedi).

PR #119 (F3-P6, KP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, c047489; Denetleme, 25.12.2026 07:55). F3-19, F3-20, F3-20a `[x]`. İlk denetimdeki üç bulgu (DEN-172) giderildi.

Devir notu (PR #119; F3-P7, KP):
- "N projeyi aktar" düğmesi programda kapalıdır; `AktarimEkrani`'na `onAktar` verilince açılır ve okunabilen satırların kimliklerini alır. Onay penceresi hazırdır.
- Dosyalar, eşleştirme ve cevaplar ana süreçteki `AktarimOturumu`'ndadır. Önizlenen işlem ve proje, kullanıcı satırı değiştirene kadar sabit kalır; yeni yazılan proje satırı "Atla" yapmaz.
- Aktarım yazılırken kartta "Excel'den aktarılıyor…" çıkar ve kart salt okunurdur (hazır).

Doğrulanmayanlar (PR #119): Windows'un kendi penceresinde sürükleme ve klasör seçme; şirket ağı; gerçek dosyalar; çok sayıda var olan projede önizlemenin hazırlanma süresi.

PR #118 (F3-P4b, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, a7c406e; Denetleme, 25.12.2026 06:37). F3-16e `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-171 ile bildirildi. F3-P6'nın PR'ı artık açılabilir.

Devir notu (PR #118; F3-P6, KP): `eslesmemis` listesinde satırın kendi dosyası da bulunabilir; o satırda bir kez görünür. Özelliklerin adı ve biçimi değişmedi.

Doğrulanmayanlar (PR #118): Electron penceresinde ve gerçek Windows'ta görünüm.

PR #115 (F3-P5, KP, Kritik, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 6c5d949; Denetleme, 25.12.2026 01:43). F3-17, F3-18 `[x]`. İlk denetimdeki veri kaybı giderildi: aktarım yazılırken proje o bilgisayarda salt okunurdur.

Devir notu (PR #115; F3-P6 ve F3-P7, KP):
- Önizleme: var olan projede `aktarimTabani(o, oto, kimlik, dosyadaki)` çağrılır (`dosyadaki`: dosyadan kurulan proje); `taban.hedef.mevcut`, `onizlemeHazirla`'nın üçüncü bağımsız değişkenidir. Taban, önizlemeden aktarıma kadar saklanır.
- Aktarım: proje başına bir `yeniDeneme()`; "Yeniden dene"de aynı nesne verilir. Yeni proje `aktarilanYeniProje`, var olan `aktarimiEkle`. `cakisma: true` dönerse proje açılınca soru çıkar.
- `aktarimiEkle` "yazılmadı" dönerse yazılmış bölümler durur, kalanlar yalnızca "Yeniden dene" ile yazılır (kendiliğinden denenmez). Kullanıcı yeniden denemezse proje yarım aktarılmış kalır; aynı dosya sonradan yeniden eklenerek tamamlanır. Kapanışta kalanlar bekleyen klasörüne yazılır.
- Aktarım sürerken o projede kart, tablo, geri alma ve çakışma yanıtı `AKTARILIYOR` ile geri çevrilir. "Excel'den aktarılıyor…" yazısı F3-P6'da eklenir.
- F3-20c (süre–bitiş bağı): dosyadaki bitiş hesaplanandan farklıysa elle girilmiş bitiş olarak yazılır; süresi boş görevde bitiş yine yazılır.
- (Denetleme; F3-P6) Dosyalar okunurken görevler ortak klasördeki en son şablonla eşlenmelidir; yeni proje de o şablonla yazılır, numaralar aynı görevleri göstermelidir.

Doğrulanmayanlar (PR #115): Şirket ağında denenmedi. İki bilgisayardan gerçek eşzamanlı yazma, yeni dosyanın listede görünme süresi ve aktarımın gerçek süresi bilinmiyor. Yeni proje aktarımı yarıda kalıp program kapatılırsa o proje tamamlanamaz: listede görünmeden kalır, sonraki aktarım yeni numara alır.

PR #117 (F3-P3b, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, 3ace294; Denetleme, 24.12.2026 23:07). F3-13b `[x]`; DEN-167 kapandı. Yeni paket verilmedi (paket kuralı). RAP'ın sıradaki işi F3-32 Barbaros'un dosyalarını bekliyor.

Devir notu (PR #117; F3-P5, KP): Karşılaştırma, "Referans ürün" seçilen malzemelerin dosyadaki referans ürünlerden önce yazıldığına dayanır (PR #115'te şu an böyle). PR #115 düzeltilirken bu sıra değişmemelidir.

Doğrulanmayanlar (PR #117): Uçtan uca durum F3-33'te görülecek. Programda "Referans ürün" kategorisi sonradan değiştirilirse ikinci eklemenin davranışı denenmedi.

PR #116 (F3-P4a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, b46ab2b; Denetleme, 24.12.2026 23:07). F3-16b, F3-16c, F3-16d `[x]`. Yeni paket verilmedi (paket kuralı); Kullanıcı programı ajanına DEN-168 ile bildirildi. F3-P6, F3-P5 (PR #115) birleşince verilir.

Devir notu (PR #116; F3-P6, KP):
- `EslestirmeTablosu`: satırda `proje` ve `projeUyarisi`; tabloda zorunlu `projeler` ve `onProje(satir, proje)`. Projenin adı ve numarası tek yazıdır ("Ürün A · P-0012"). Arşiv ve çöp süzmesi, kendiliğinden seçme, çift seçim denetimi ve programda proje yokken "Var olan projeye ekle"nin çıkmaması programdadır.
- `TaninmayanDosyalar`: `adlar` yerine `dosyalar` (`ad`, `neden`: `duzen` ya da `acilamadi`).
- `AktarilacakProje.okunamadi`: soru etiketinin yerinde "Okunamadı". Sağdaki yazı ve "Yeniden dene" için `UyariSeridi` (`eylem`) yeterlidir.

Doğrulanmayanlar (PR #116): Electron penceresinde ve gerçek Windows'ta görünüm; bileşenler henüz bir ekrana bağlı değil.

PR #110 (F3-P3a, RAP, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, fc92751; Denetleme, 24.12.2026 19:05). F3-13a `[x]`. Var olan projeye eklerken görevin dolu sorumlusu, süresi ve planlanan tarihleri her durumda sorulur; sorumlu, kişinin rolüne bakılmadan tek alan olarak karşılaştırılır. Yeni paket verilmedi (paket "birleşince yeni paket verme" kuralıyla bitti). Devir notu ve doğrulanmayan: yok.

Devir notu (PR #108): Bilgiler'deki iki salt okunur bölüm `KaynakTablosu.tsx` dosyasındadır; hangi bölümün hangi sekmede girildiği `KAYNAK_SEKMELERI` listesindedir. Geçmişi aynı anda birleştiren iki iş artık birbirini kovalamaz (`gecmis.ts`); kalan dal sonraki yazmada ya da proje açılınca birleşir.

Doğrulanmayanlar (PR #108): Şirket ağında denenmedi. Denetleme denemesinde veri kaybı görülmedi; ancak yeni dosyalar ağ listesinde geç görünüyorsa her açılışta yalnızca bir geçmiş dalı birleşir, geçmiş klasöründe fazladan dosya birikebilir. Gerçek ağdaki gecikme bilinmiyor.

PR #109 (F3-P3, RAP, Basit, Ret 1) yeniden denetimde ONAY aldı ve birleşti (squash, 65747a7; Denetleme, 24.12.2026 18:57). F3-10, F3-11, F3-12, F3-13 `[x]`. Yeni paket verilmedi: F3-P5 (KP) için F2-P21 (PR #108) de birleşmeli; F3-P5'i PR #108'i birleştiren Denetleme sohbeti, Kullanıcı programı ajanının yeni sohbetine verir (KARARLAR.md 24.12.2026 18:26).

Devir notu (PR #109; F3-P5 ve F3-P6, KP):
- Sorular ortak bileşen `SoruListesi`'nin alanlarını taşır (`kod` → `kimlik`); cevap, seçeneğin `kimlik` değeridir. Ekran her cevapta `onizlemeHazirla(dosyadaki, cevaplar, mevcut)` çağırır; dönen `proje` yazılacak son haldir. `mevcut`, programdaki projenin aynı modele çevrilmiş halidir ve satırlarında `kimlik` taşır; kimliği olmayan satır yenidir.
- Tedarik kategorisi önizlemede seçilince dönen `proje.siparisler` satırına yazılır. `aktarimOnayi` yalnızca açılıp bakılmamış projelerin sorularını sayar. Notlar `proje.notlar` listesindedir.
- (Denetleme) Ad dosya adından geldiyse onaylı çizim "Adı kontrol edin · Dosyada ürün adı yok; dosya adından önerildi." gösterir; `projeAdiBul` bunu `kaynak: 'dosya-adi'` ile bildirir, `dosyalariEsle` sonucunda yoktur (F3-P6).
- (Denetleme) Bir durum dosyasında birden çok proje sayfası olabilir; `dosyalariEsle` yalnızca dosya adını taşır, sayfayı ekran ayırt etmelidir (F3-P6).

Doğrulanmayanlar (PR #109): Gerçek dosyalarla yalnızca Raporlama ajanının ortamında, bir Timeline ve bir durum örneğiyle denendi.

PR #106 (F3-P2, RAP, Ret 1) ONAY aldı ve birleşti (squash, 2c84942; Denetleme, 24.12.2026 17:16). F3-05, F3-06, F3-07, F3-08, F3-09 `[x]`. Sıradaki paket F3-P3 (RAP, Basit, Ret 0; F3-10, F3-11, F3-12, F3-13) DEN-154 ile RAP'a verildi. Dal: `adim/f3-10-eslestirme`.

Devir notu (PR #106): referans ürün satırları okunuyor, ama "Referans Ürünlerin Durumu" notu ve referans ürün testi yok. Eksik test "Eklenecek testler" listesinde; F3-P3 ile eklenecek.

PR #107 (F3-P8a, ARY, Basit, Ret 0) ilk denetimde ONAY aldı ve birleşti (squash, aabc203; Denetleme, 24.12.2026 17:40). F3-25, F3-26, F3-27 `[x]`. Yeni paket verilmedi (paket "birleşince yeni paket verme" kuralıyla bitti). Sıradaki paketler değişmedi: F3-P3 (RAP) sürüyor.

Devir notu (PR #107): Bileşenler henüz bir ekrana bağlı değil; F3-P8b (F3-28, F3-29, KP) bunları kullanacak. Sütun menüsünde soluk olacakları program verir (ilk sütunda "Sola taşı", son sütunda "Sağa taşı", tek sütunda "Sil"). Dosya penceresi adresi açmaz; ana süreçte `http` / `https` kontrolü F3-29'da yapılacak.

Doğrulanmayanlar (PR #107): Electron penceresinde ve gerçek Windows'ta görünüm.

PR #104 (F3-P4, ARY) yeniden denetimde ONAY aldı ve birleşti (squash, 26055b1; Denetleme, 24.12.2026 16:55). İlk denetimdeki RET (DEN-150) Mimar'ın MIM-101 kararıyla geçersiz sayıldı; A3 çizime bakma kuralıyla güncellendi (KARARLAR.md 24.12.2026 16:45). F3-14, F3-15, F3-16, F3-16a `[x]`.

Devir notu (PR #104): Bırakılan klasör `File` olarak gelir; yolunu ve dosya mı klasör mü olduğunu program bulur (F3-P6, KP). Eşleşmemiş dosyaların listesi ve yüzde program tarafından verilir; "Dosya yok" seçilince `onDosya` null verir (F3-P6, KP). `TopluDegistirme` içindeki satır yerine `SecimSatiri` kullanılabilir (F3-P9, KP).

Doğrulanamayanlar (PR #104): Dokuman.tsx (SecenekKartlari) ve ParcaliGirisler.tsx değişikliklerinin mevcut ekranlardaki görünümü çizimle karşılaştırılmadı; kullanıcı programı testleri geçti.
