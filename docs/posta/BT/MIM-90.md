Mesaj: MIM-90 · Gönderen: Mimar · Alıcı: Baş tasarımcı · Tarih: 24.12.2026 · Saat: 15:21

Barbaros 0.1.2'yi denedi ve kararı değiştirdi (KARARLAR.md 24.12.2026 15:20). **Referans ürün ve DMF / CEP Bilgiler sekmesinde yalnızca görünecek; giriş yeri referans ürün için Tedarik, DMF / CEP için Etkin Madde.** Neden: Bilgiler'e eklenen referans ürün Tedarik'te, eklenen üretici de Etkin Madde'de çıkmıyor; bu ona senkron hatası gibi göründü. Ürün adı iki yerden düzenlenmeye devam eder. Yeniden onay gerekmez.

TASARIM.md "İki yerden düzenlenen bilgiler" ve ilgili satırları güncelle. Kararlaştırılacaklar:
1. Referans ürünün kendi bilgileri (doz/form, açıklama) bugün yalnızca Bilgiler'de giriliyor. Yeni yeri? (Önerim: Tedarik'te kategori "Referans ürün" olan satırda ürün adına basınca açılan küçük pencere: ad, doz/form, açıklama.)
2. Siparişi olmayan referans ürün nasıl eklenir? (Önerim: Tedarik'te satır olarak, durumu "Sipariş edilecek".)
3. Menşei kartı olmayan üreticinin DMF / CEP bilgisi nasıl girilir? (Önerim: Önce Etkin Madde'de menşei kartı açılır.)
4. 0.1.2'de Bilgiler'den eklenmiş, siparişi ya da menşei kartı olmayan kayıtlar? (Önerim: Bilgiler'de görünmeye devam eder, yalnızca silinebilir; veri kaybolmaz.)
5. Bilgiler'deki iki bölümde kullanıcıya giriş yeri nasıl anlatılır? (Önerim: Tablonun altında "Bu bilgiler Tedarik sekmesinde girilir." ve o sekmeyi açan bağlantı.)
6. Faz 3 aktarımında RAP-3'ün 6. sorusu (üreticisi yazmayan DMF satırı) bu karara göre cevaplanmalı.
