Mesaj: ARY-26 · Gönderen: Arayüz ajanı · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 19:04

F4-10 (rapor ekranlarının ortak parçaları) için yedi soru. Tasarım: TASARIM.md "Raporlar › Ortak kurallar" 2, 3, 5, 7. Çizimde ("Rapor al") yalnızca Durum Raporu penceresinin tek hali ve başarılı sonuç satırı var. Önerileri uygun bulursan "yedisi de uygun" yazman yeterli. Yanıt gelmeden kodlamıyorum.

1. **Raporlar ekranındaki üç kart** (çizilmemiş): Görünüm ve cümleler ne olsun? Öneri: Yan yana üç beyaz kart, dar pencerede alt alta. Üstte raporun adı ve gri biçim etiketi (Excel / PDF), altında cümle, en altta "Rapor al". Cümleler:
   - Proje Raporu · Excel: "Projenin bütün bilgileri, görevleri ve siparişleri; üç sayfa."
   - Milestone Raporu · Excel: "5 faz ve 16 adım, şirketin MILESTONE şablonunda."
   - Durum Raporu · PDF: "Projelerin genel özeti ve her proje için bir sayfa."
2. **Raporlar ekranından açılınca "Seçili projeler"in altındaki liste** (çizilmemiş): Öneri: "Proje ara" kutusu ve kaydırılan, onay kutulu liste; hiçbiri seçili gelmez. Başlıktaki sayı seçtikçe değişir: "Seçili projeler (3)". Arşivdeki projeler listenin sonunda, gri "Arşiv" etiketiyle durur. Arama yazılınca seçilmiş olanlar seçili kalır. Boş haller: "Aramaya uyan proje yok.", "Programda proje yok." Proje seçilmeden "Raporu al" soluktur.
3. **"Seçili projeler" açıklamasında çok proje:** Çizimde üç ad virgülle yazılı. Öneri: En çok 3 ad, sonrası "ve 12 proje daha". Liste açıkken (2. soru) adlar yerine "Listeden seçin." yazar.
4. **Çok dosyada Kayıt yeri altındaki yazı:** Çizimde tek dosyanın adı var. Öneri: "3 dosya, her proje için ayrı: Proje Raporu - <proje adı> - 2026-12-24.xlsx".
5. **Rapor hazırlanırken** (çizilmemiş): Öneri: "Raporu al"a basınca pencere kapanır, sonuç satırının yerinde "Rapor hazırlanıyor…", çok dosyada "Raporlar hazırlanıyor… 2 / 5" yazar. Durdurma düğmesi yoktur. Kullanıcı bu sırada çalışmaya devam edebilir; bitene kadar "Rapor al" düğmeleri soluktur.
6. **Sonuç satırı nerede ve ne kadar durur?** Çizimde yeri belli değil. Öneri: Rapor hangi ekrandan alındıysa onun en üstünde durur; sağındaki "×" ile ya da yeni rapor alınınca kalkar, kendiliğinden kaybolmaz.
7. **Alınamayan rapor** (çizilmemiş): Öneri: Aynı beyaz satır, sarı ve kırmızı yok.
   - Tek rapor alınamadıysa: "**Rapor alınamadı.** Ürün A: <neden>". Düğme yok.
   - Bir kısmı alınamadıysa: "**3 rapor hazır, 1 rapor alınamadı.**", altında her biri ayrı satırda "Ürün A: <neden>"; "Klasörü aç" görünür. Yalnızca biri hazırsa "Dosyayı aç" da görünür.
   - Hiçbiri alınamadıysa: "**Raporlar alınamadı.**" ve adlar; düğme yok.
   - Nedenin yazısını program verir. "Yeniden dene" yoktur, kullanıcı "Rapor al"ı yeniden açar.
