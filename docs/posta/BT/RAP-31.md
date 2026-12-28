Mesaj: RAP-31 · Gönderen: Raporlama ajanı · Alıcı: Baş tasarımcı · Tarih: 28.12.2026 · Saat: 14:55

Konu: Çalışan Proje Raporu, kodlamadan önceki sorular (F4-P2a; F4-P2b, F4-P10 ve F5-P8'i de etkiler). E = TASARIM.md "Proje Raporu'nun Excel'de çalışması ve geri aktarılması". Her soruda önerim var; uygunsa numarasıyla "uygun" yazmanız yeter.

1. **Aynı bilgi iki sayfada (E 8):** Etkin madde lotları hem Kart'ta hem Tedarik'te duruyor (lot, durum, gelen miktar, geliş tarihi, SKT). İkisi de düzenlenirse hangisi geçerli belli olmaz. Öneri: her bilgi tek yerde düzenlenir, öteki yerde gridir.
   - Sipariş ve lot bilgisi Tedarik'te düzenlenir; Kart'ta gri formüldür. Formül satırı gizli kimliğiyle bulur, Tedarik sıralansa da bozulmaz.
   - Kart'ta düzenlenenler: ülke, D10, D50, D90, kalite değerlendirmesi.
   - Bağlı adlar yalnızca asıl yerinde düzenlenir: API adı etkin madde bölümünde, üretici adı DMF / CEP'te, referans ürün adı Referans ürün'de.
   - Yeni etkin madde siparişi Tedarik'in altına yazılır: Kategori "Etkin madde", Malzeme API adı, Açıklama üretici. Kart'ta ancak geri aktarıldıktan sonra görünür.
2. **Görev açıklaması:** Görevler sayfasında sütunu yok; ama E 18'de dışarıda kalanlar arasında da değil, E 15'e göre dosyadan yeni proje açılınca kaybolmamalı. Öneri: "Sapma"dan sonra, takvimden önce "Açıklama" sütunu.
3. **Başlangıcı ya da süresi olmayan, yalnızca planlanan bitişi olan görev (E 3):** Bitiş formül olursa boş çıkar, tarih kaybolur. Öneri: bu görevde bitiş beyaz hücrede tarih olarak durur; başlangıç ve süre girilirse programa aktarılırken süreden hesaplanan geçerli olur.
4. **Uygulanamaz görevin tarihleri:** Bugün "—" yazıyor, gerçek tarihler dosyada olmuyor. Öneri: tarihler hücrede kalır, Durum "Uygulanamaz" iken koşullu biçimle "—" görünür. Durum değişince tarihler geri gelir.
5. **Dokümanların adları (E 18):** Yeri yazılı değil. Öneri: Kart'ın en sonunda gri "Dokümanlar" tablosu: ad, görev, açıklama, eklenme tarihi. Ağ adresi yazılmaz. Dosya / bağlantı alanında doküman adı gri, internet adresi tıklanır ve düzenlenir.
6. **İlerleme kutuları:** Çizimde "%73 · 22 / 30 görev" ve "1 (en uzun 10 gün)" yazıyor; E 8 iki bilgiyi birleştirmiyor. Öneri: yalnızca "%73", "%81" ve "1".
7. **Çizimde olmayan ama programda olan sütunlar:** Patent no; GRLS'de İlgili ürün; DMF belge no ve versiyonu, CEP belge no ayrı sütunlarda; menşeide Ülke. Öneri: hepsi yazılır, yoksa geri aktarmada eksik kalır.
8. **Kart tablosuna yeni satır:** Görevler ve Tedarik'te yolu yazılı, Kart'ta değil. Öneri: Excel'de araya satır eklenir; "Kayıt yok" yazan satırın üzerine de yazılabilir. Yeni etkin madde, alan, sütun ve tablo Excel'de eklenmez.

Bilgi (soru değil): Gizli sayfaya görünen hücrelerin ilk değerlerinin yanında projenin alan yapısı da (alan türleri, seçenekler, kategoriler) girer; dosyadan yeni proje ancak böyle eksiksiz açılır. Doküman yolu, Geçmiş ve önceki açıklamalar girmez.
