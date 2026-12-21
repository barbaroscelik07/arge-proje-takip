# Faz 1 — Hedef kontrolü (F1-26)

Mimar, 21.12.2026. Baş tasarımcıya MIM-26 ile gönderildi, Barbaros'a özet olarak verildi. Kaynak: `docs/arsiv/faz1_yol_haritasi.md`, Denetleme raporları (PR #37 – #65), `docs/KARARLAR.md`.

1. **Faz işini yaptı mı?** Evet. Veri katmanı `ortak/veri/` klasöründe yazıldı ve hepsi testli:
   - Kilitsiz kayıt: yeni adla yazma, dayanak zinciri, çakışma bulma, ortak dayanak, alan düzeyinde ve ortak değeri bilinmeyen alanlarda birleştirme, eski kayıt temizliği.
   - Yıl başına değişiklik geçmişi, şema sürümü ve dönüşümü, dönüşüm yedeği, hata yalıtımı.
   - Klasör yapısı, yeni proje ve proje numarası kuralı, özetler ve özetin güncel kalması.
   - Yerel kopya ve değişiklik bulma, bekleyen kayıtlar, bakım modu.
   - Durum açıklaması geçmişi, Milestone tanımı ve şablon v1.

   Eksik kalanlar (doğrulanmadı): Testlerin hepsi yerel diskte ve ağ taklidiyle çalıştı. WebDAV'daki gerçek davranış (yeni dosyanın listede görünme süresi, var olan klasörü oluşturmanın hata vermesi, Windows hata kodları, iki bilgisayardan gerçek eşzamanlı yazma) henüz görülmedi. Bunlar Faz 2'nin ilk şirket sürümüyle görülecek.
2. **Tasarımda olmayan bir şey eklendi mi?** Hayır. Plan dışı 7 adım eklendi (F1-09a, F1-13a, F1-13b, F1-18a, F1-19a, F1-20a, F1-20b). Hepsi denetimde bulunan boşlukları kapatmak ya da derleme kotasını çözmek içindi ve Barbaros'un onayıyla eklendi. İkisi Baş tasarımcının kararına dayanıyor (ortak değeri bilinmeyen alanlar, proje numarası kuralı).
3. **Değişmez kararlardan biri zorlandı mı?** Hayır. S2 (hiçbir veri sessizce ezilmez) bütün denetimlerde korundu; hiçbir denetimde veri kaybı görülmedi. Bulunan sorunlar gereksiz çakışma ya da geçici eski bilgi türündendi.
4. **Süre sapması:** Plan 26 adımdı, faz 33 adımla bitti (7 ek adım). 15.12.2026 10:58'deki KODLA ile başladı, 21.12.2026 13:57'de kodlama bitti; arada birkaç günlük ara var. 5 adım ve 1 paket birer kez, 1 paket (F1-P1) iki kez reddedildi. İki sapma oldu (derleme kotası, F1-P1 ikinci ret); ikisi de aynı gün çözüldü. 21.12.2026'dan sonra paket denetimine geçildi; son dört paket 1–2 denetimde geçti.
5. **Sonraki faz hedefe hizmet ediyor mu?** Evet. Faz 2, Ar-Ge çalışanlarının ilk kullanacağı programı (proje oluşturma, tablo, proje kartı, görevler, ilerleme, Milestone) bu veri katmanının üzerine kurar. Veri katmanının WebDAV'daki gerçek sınavı da Faz 2 sürümü olacak. Plan öncesi kapı: Proje kartının Bilgiler ve Etkin Madde sekmeleri ile genel bakış okuma yöntemi tasarlanmadan Faz 2 adımlara bölünmez.

F1-26'da verilen iki karar:
- Yerel kopyadaki bir dosya, yazılması ile okunması arasında başka bir program tarafından silinir ya da bozulursa ağa dönülmemesi (PR #65 notu) kabul edildi. Sonraki okuma kendini düzeltiyor, ağdaki veri değişmiyor. Faz 2 sürümünde gerçek kullanımda gözlenecek.
- Varsayılan şablon v1'in yeri: Kod `ortak/veri/` klasöründe kalır. Baş tasarımcıdan TASARIM.md'deki repo klasör listesini buna göre düzeltmesi istendi (MIM-26).
