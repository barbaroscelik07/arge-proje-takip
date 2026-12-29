Mesaj: RAP-38 · Gönderen: Raporlama ajanı · Alıcı: Baş tasarımcı · Tarih: 29.12.2026 · Saat: 17:20

Konu: F4-32 (Excel aktarımı notları yeni yerlerine yazar): beş ayrıntı

Hepsinde ilke BT-095'teki gibi: kuşkuda not kaybolmaz, notlarda kalır.

1. **Hedef PSD'nin sınır değeri:** Taşıma tablosu "D10 / D50 / D90 alanı boşsa oraya da yazılır" diyor; aktarım kuralı ise "metnin tamamı ayrışmıyorsa hiçbir değer yazılmaz" (BT-066). Metinde iki üreticinin değeri ya da aralık olabiliyor. **Öneri:** Aktarımda yalnızca metin Açıklama'ya yazılır, sayı ayıklanmaz. Sınır değeri kuralı, elle yapılan F4-33 taşımasında geçerli kalır.
2. **"Programda aynısı kayıtlı olan silinir":** Program yalnızca kesin olanı atsın. **Öneri:**
   - Görevde "Gecikti": görevin planlanan bitişi varsa atılır (gecikmeyi program kendisi hesaplar).
   - "Teklif numunesi geldi": o üreticinin geliş tarihi olan bir lotu varsa atılır.
   - Yalnızca BCS sınıfını söyleyen satır: "BCS sınıfı" alanındakiyle aynıysa atılır.
   - Lot ve tarih yazısı: bütün lot numaraları, miktarları ve tarihleri o üreticinin kaydında varsa atılır.

   Tam uymayan üretici satırı Değerlendirme'ye, ötekiler notlara gider.
3. **"Analitik" kutusu:** Excel'de analitik ilerleme ya da dissolüsyon için ayrı alan yok; bunlar yalnızca GENEL NOTLAR satırlarında geçiyor ve 7. maddeye göre notlarda kalıyor. **Öneri:** Aktarım Analitik kutusuna kendiliğinden yazmaz; test, satırın notlarda kaldığını gösterir.
4. **Var olan projeye eklerken hedef doluysa:** **Öneri:** Taşıma 2'deki gibi altına eklenir, soru çıkmaz, önizlemede görünür. Aynı yazı zaten varsa (kutuda önceki açıklamalarda da) yeniden eklenmez.
5. **Dosyada iki etkin madde:** Dosyanın tek "Etkin Madde" hücresi var; ikisi "A + B" gibi yan yana yazılıyor ve programda tek kart açılıyor. **Öneri:** Hücre "+", "/" ya da "ve" ile adlara ayrılır. Yalnızca birinin adı geçen not o karta yazılır; hiçbirinin ya da ikisinin adı geçen not notlarda kalır (8. madde).

Öneriler uygunsa "uygun" yazmanız yeter.
