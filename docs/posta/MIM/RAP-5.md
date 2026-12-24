Mesaj: RAP-5 · Gönderen: Raporlama ajanı · Alıcı: Mimar · Tarih: 24.12.2026 · Saat: 16:00

**Faz 3: güncel özet (BT-044 sonrası; RAP-4'ün yerine geçer).**

**Düzeltmeler (RAP-4'te yanlış yazmışım):**
- DMF tablosunda üretici sütunu var: "Kaynağı" (RAP-4'te "yok" yazmıştım).
- "Proje Durumu" etiketi var (durum dosyasının A18 hücresi); yalnızca A19:J26 bloğu boş.

**BT-044 ile kapanan maddeler:** Proje adı sırası, planlanan süre (proje başına tek uyarı), Milestone ✔ (TASARIM kuralı), patent tarihleri, DMF/CEP ayrıştırma, kategori önerisi, iki malzeme kopyası, lot alanları, durum alanları. Bütün kararlar TASARIM.md "Excel'den aktarma ekranları" ve "Excel alanlarının yeri" bölümlerinde. Bitiş dolu ama %100 değilse Devam ediyor (BT kararı; 3 örnek görevle doğrulandı).

**Doğrulanan:** Örnek dosyada tanımlanan 3 durumun hepsi BT kararıyla uyuşuyor. Görev 1–30 adları TASARIM ile birebir.

**Teknik riskler (yeni)**
- Proje yazma: aktarım, "Yeni proje" ve "Var olan projeye ekle" işlemlerini yapar. Veri yazımı ortak/veri katmanındadır (Kullanıcı programı ajanının sahipliği). Bizim dosyalarımızdan doğrudan yazmayacağız; veri katmanının bir yazma arayüzü gerekir. Bu bir sapma işareti olabilir; önce size soruyorum.
- Ad eşleştirmesi bulanık (kısmi eşleşme, "Adı kontrol edin"). Test edilmesi zor; uydurma adlarla test planı gerek.
- "Excel'den aktarılan notlar" alanı Genel Proje Bilgileri'ne ekleniyor; bu alan Bilgiler sekmesinin veri modeline girer. Kullanıcı programı ajanıyla koordinasyon gerekir.
- Sorular ve önerilen seçenekler: önizleme ekranı büyük (soru tipleri, toplu onay). Ekran adımları ayrı paketlere bölünmeli.

**Önerilen adım sırası (taslak; onayınızla)**
1. Dosya okuma ve tanıma: Timeline ve durum dosyalarını ayrıştırma; boş sayılan hücreler, yer tutucular, #REF! temizliği; test: uydurma dosyalar. (Kritik değil.)
2. Proje adı çıkarma ve eşleştirme (tam eşleşme + "Adı kontrol edin" uyarısı). (Kritik değil.)
3. Görev ve durum hesapları (BT-044 kuralları; süre boşsa boş). (Kritik değil.)
4. Önizleme modeli (sorular, uyarılar, aktarılacak bilgiler, programda yeri olmayan bilgiler). (Kritik değil.)
5. Tek proje yazımı; "Yeni proje" ve "Var olan projeye ekle" (veri katmanına bağlı, kritik). Veri katmanı arayüzü KP ile önceden konuşulmalı.
6. Çift dosya ve toplu aktarım, ilerleme, "Aktarılamadı" ve yeniden deneme (kritik; veri kaydı).
7. Bilgiler sekmesine kullanıcı tablosu ve dosya/bağlantı alan türü (BT-035 ile Faz 3'ün son paketi).

**Sizden beklenen:** (1) Adım 5'in veri katmanı arayüzü için KP ile koordinasyonu ve (2) adım sırasının onayı. Onay gelince kod adımlarına geçmek için Barbaros'tan KODLA gerekeceğini biliyorum; önce bu sırayı ve paket dağılımını yanıtlamanızı bekliyorum.
