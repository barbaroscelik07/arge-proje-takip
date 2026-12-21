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

## Faz 2 – Kullanıcı programının çekirdeği `[ ]`
Bu fazda proje oluşturma, tablo görünümü, proje kartı, görevler, ilerleme ve Milestone hesabı yapılır.

**Plan öncesi kapı** (BT-018): Mimar Faz 2'yi adımlara bölmeden önce Barbaros'a hatırlatır: "Proje kartının Bilgiler ve Etkin Madde sekmeleri tasarlanmalı." Barbaros Baş tasarımcıyı başlatır. Tasarım bitmeden Faz 2 adımlara bölünmez.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Milestone ara durumları: Başlamadı, Devam ediyor, Tamamlandı, Uygulanamaz, Eşleştirilmemiş (Excel çıktısı MILESTONE.xlsx ile aynı kalır).
- İlerlemede kenar durumlar: uygulanabilir görev yoksa "—"; Milestone'a bağlı görev silinirken uyarı; grup başlıkları sayılmaz.
- Geri alma kuralı: Ctrl+Z yalnızca kullanıcının kendi değişikliğini geri alır.
- Toplu işlem onayı: birden fazla projenin durumu ya da önceliği toplu değişirken önce onay.
- Ağa yazılamıyor uyarısı (PR #63 denetim notu): `sistem\` klasörüne kalıcı olarak yazılamıyorsa programlar ağa hiçbir şey yazmaz, bütün kayıtlar bekler. Veri kaybolmaz; kullanıcıya gösterilmesi gerekir.
- Yerel disk dolu uyarısı (DEN-78): Bekleyen kayıtların gönderimi yerel diske yazılamadığı için durursa program kullanıcıya bunu söyler.
- Genel bakış ekranının okuma yöntemi kararlaştırıldı (TASARIM.md "Genel bakış ekranının okuma yöntemi", BT-019): Yerel kopya hemen gösterilir. Düzenli yenileme yalnızca `ozetler\` klasörünün tek listesiyle yapılır ve yalnızca yeni adlı özetler okunur. F1-19a güncellik kontrolü her yenilemede yapılmaz; program açılışında bir kez arkada ve sırayla, bir de kullanıcının açtığı proje için hemen yapılır. Proje başına liste süresi doğrulanmadı; Faz 2 sürümünde gözlenecek.
- İlk şirket denemesine kısa kontrol (BT-015): WebDAV'da var olan bir klasörü yeniden oluşturmaya çalışmak hata veriyor mu? F1-18/F1-18a'daki eşzamanlı proje oluşturma bu hataya dayanıyor; doğrulanmadı. Barbaros'tan ayrı test istenmez, sürüm denemesinin içinde yapılır.

## Faz 3 – Excel aktarımı `[ ]`
Bu fazda tek dosya, çift dosya ve toplu aktarım yapılır.

## Faz 4 – Raporlar `[ ]`
Bu fazda raporlar şu sırayla yapılır: Milestone (birebir), Proje Raporu ve Durum PDF'i.

**Plan öncesi kapı** (BT-018): Mimar Faz 4'ü adımlara bölmeden önce Barbaros'a hatırlatır: "Üç raporun (Proje, Milestone, Durum) içeriği ve görünümü belirlenmeli." Barbaros Baş tasarımcıyı başlatır. Rapor çıktıları belirlenmeden Faz 4 adımlara bölünmez.

## Faz 5 – Kontrol Paneli `[ ]`
Bu fazda şablon, ayarlar, sürüm, bakım, yedek, çöp kutusu, sağlık kontrolü, duyurular, hata kayıtları ve parola yapılır.

**Plan öncesi kapı** (BT-018): Mimar Faz 5'i adımlara bölmeden önce Barbaros'a hatırlatır: "Kontrol Paneli ekranları tasarlanmalı." Barbaros Baş tasarımcıyı başlatır. Aşağıdaki açık soru (en yeni `son_proje_no` kaydı okunamazsa) da bu sırada cevaplanır. Ekranlar tasarlanmadan Faz 5 adımlara bölünmez.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Ağ yolunun sürümle dağıtılması: yol Kontrol Paneli'nde belirlenir, sürümle bağlantı ayarı dosyası olarak dağıtılır; kullanıcı programı yolu sormaz, ağ taraması yapmaz, ulaşamazsa uyarır.
- Yarı otomatik güncelleme (TASARIM.md "WebDAV kararları", 14.12.2026): Kontrol Paneli yeni sürümü ağa bir zip dosyası ve bir sürüm dosyası olarak yükler. Kullanıcı programı açılışta sürüm dosyasını okur ve "Yeni sürüm var" bildirimi gösterir; "İndir" düğmesi zip'i tarayıcıda açar, kullanıcı zip'i `C:\ARGE_Takip\` klasörüne açar. Program kendini otomatik güncellemez; çalışan EXE'nin yerini değiştirme yöntemi kullanılmaz. Eski sürüm yeni şemalı veriye yazmaz ve güncelleme ister.
- Son geçerli yedek otomatik olarak hiçbir zaman silinmez.
- Yedek konumu ağ klasöründen ayrı bir yer olarak seçilebilir.
- Kalıcı silme: Kontrol Paneli, çöp kutusundan kalıcı silmeden hemen önce `sistem\son_proje_no` kaydını o andaki en büyük numarayla yazar; yazamazsa silmez (TASARIM.md "Proje numarası kuralı").
- Açık soru (DEN-72, Baş tasarımcıya Faz 5'ten önce sorulacak): En yeni `son_proje_no` kaydı okunamıyorsa proje oluşturma durur. Kontrol Paneli yeni geçerli kaydı hangi değerle yazacak? Okunamayan kayıttaki numara bilinmediği için dört kaynağın en büyüğü kesin hesaplanamaz.

## Faz 6 – Görünümler `[ ]`
Bu fazda genel bakış, Kanban, Gantt, takvim, tedarik ekranı ile ana ve alt proje yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- Görevler, Takvim, Dokümanlar ve Raporlar: bütün projeleri kapsayan ayrı menü modülleri. Kaynaklar, Patent ve DMF/CEP ayrı modül değildir, proje kartındadır.
- Ana ve alt proje arşivi: alt projeler tek tek arşivlenebilir; aktif alt projesi olan ana proje arşivlenirken uyarı çıkar; arşivlenen proje taşınmaz.

## Faz 7 – Tamamlama `[ ]`
Bu fazda bildirimler, durum kontrolü, kişiselleştirme ve son testler yapılır.

Dikkat (TASARIM.md "Ek kararlar", 14.12.2026; Mimar bu fazı adımlara bölerken kullanır):

- İsteğe bağlı projeler arası bilgi kopyalama: seçilen alanlar önizleme ve onayla kopyalanır; dolu alanlar onaysız ezilmez.
