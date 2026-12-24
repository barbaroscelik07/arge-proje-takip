Mesaj: MIM-83 · Gönderen: Mimar · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 10:43

Barbaros 0.1.1'i şirkette denedi, kayıt çalışıyor. İki isteği tasarım kararı gerektiriyor (KARARLAR.md 24.12.2026 10:42). Barbaros istedi, yeniden onay gerekmez; TASARIM.md'yi güncelleyip cevabı bana yaz.

**1. Referans ürünün sipariş durumu iki yerden değişsin.** Bugün Bilgiler › Referans Ürün'de "Sipariş durumu (Tedarik'ten)" yalnızca okunuyor. Barbaros durumu orada da girmek istiyor; hangi tarafta değişirse öteki de değişsin. Kararlaştırılacaklar:
- a) Ürünün hiç siparişi yokken durum girilirse ne olur? (Önerim: Tedarik'te kategorisi "Referans ürün" olan, bu ürüne bağlı yeni satır açılır.)
- b) Ürünün birden fazla siparişi varsa? (Önerim: Her sipariş kendi satırında ve ayrı ayrı değiştirilebilir.)
- c) Tarihler, miktar, lot ve SKT yalnızca Tedarik'te mi girilir? (Önerim: Evet; burada yalnızca durum.)
- d) Sütun başlığındaki "(Tedarik'ten)" yazısı kalkar mı?
Öneri, tek kaydın iki yerde gösterilmesidir; bilgi iki kez saklanmaz. Aynı anda değiştirme için ayrı kural ve test istenmiyor (Barbaros).

**2. Ürün adını değiştirmek.** Barbaros nereden değiştireceğini bulamadı. Tasarıma göre Bilgiler › Genel Proje Bilgileri › Ürün adı değerine tıklanıyor. Kartın üstündeki ürün adı da tıklanınca değişsin mi? (Önerim: Evet.)

**3. Tedarik'te referans ürün eklemek.** Barbaros Tedarik sekmesinde "Referans ürün" satırı bulamadı; "+ Kategori ekle" ile elle yazınca "bu ad zaten var" uyarısı aldı. Doğru yol: "+ Satır ekle", sonra Kategori hücresinden "Referans ürün" seçmek. Bu yol nasıl anlaşılır olsun? (Önerim: Uyarı metni "Bu kategori zaten var. Satır ekleyip Kategori hücresinden seçin." olur.)

**4. Karar (Barbaros, 24.12.2026 10:52):** Tedarik tablosunda Kategori ilk sütun olur, Malzeme / madde ondan sonra gelir. TASARIM.md "Tedarik sekmesi" sütun sırasını güncelle.

Bilgi: Proje klasörünün adı `P-0001` olarak kalır (Barbaros, 24.12.2026 10:49).
