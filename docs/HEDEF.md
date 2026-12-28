# Hedef ve kapsam

Bu dosya, proje uzun sürse bile hedeften sapılmaması için yazıldı. Her ajan her oturumun başında bu dosyayı okur. Dosyayı yalnızca Baş tasarımcı, Barbaros'un onayıyla değiştirebilir.

## Nihai hedef

İlaç Ar-Ge departmanına özel, Excel dosyalarına bağımlılığı azaltan, kullanıcının özelleştirebildiği bütünleşik bir proje yönetim sistemi kurmak. Bir projenin başlangıcından ruhsat ve lansmana kadar bütün süreci tek bir yerden takip edilebilmelidir.

Bir işin bu hedefe hizmet edip etmediği şu soruyla ölçülür: **Bu iş, Ar-Ge çalışanının bugün Excel'de yaptığı bir takibi daha kolay, daha güvenilir ya da tek yerden yapılır hale getiriyor mu?**

## Kapsam içi

`docs/TASARIM.md` dosyasında anlatılan her şey kapsam içidir:

- Tek program: ARGE Proje Takip Programı.
- Proje kartı ve dinamik alanlar, 32 görev, 16 Milestone, etkin madde, menşei ve lot takibi, tedarik, dokümanlar, ana ve alt proje.
- Tablo, Kanban, Gantt ve takvim görünümleri.
- Excel aktarımı: tek dosya, çift dosya ve toplu aktarım.
- Üç rapor: Proje Raporu (Excel), Milestone Raporu (Excel) ve Durum Raporu (PDF).
- Kullanıcı programı içinde günlük yedek, dokümanların ikinci bir ağ klasörüne otomatik yedeği, eski kayıtların otomatik temizliği.
- Haftalık OK/OFF durum kontrolü.

## Kapsam dışı

Aşağıdakiler Barbaros açıkça istemedikçe yapılmaz:

- Sunucu, veritabanı sunucusu ya da bulut servisi.
- Kullanıcı girişi, kullanıcı hesabı, yetki sistemi ya da kimlik kaydı.
- Yapay zekâ kullanan ya da internete veri gönderen özellikler. Durum kontrolü bunun dışındadır; o yalnızca okuma yapar.
- Web, mobil ya da macOS sürümü.
- Kişi listesini düzenleme ekranı (Barbaros, 28.12.2026).
- Ayrı yönetici programı (Kontrol Paneli): şablon ekranı, sürüm yayımlama, bakım modu, duyuru, parola, kalıcı silme (Barbaros, 28.12.2026).
- E-posta, SMS ya da program dışı bildirim.
- Görev terminleri ve gecikmeler için bildirim. Bunlar ekranda görünür, ayrıca bildirim gönderilmez.
- Ar-Ge dışındaki departmanlar için özellik.

## Değişmez kararlar

Bu kararları hiçbir ajan kendi başına değiştiremez:

1. Milestone Excel raporu MILESTONE.xlsx dosyasıyla birebir aynı düzende üretilir.
2. Sunucu yoktur. Veriler ortak ağ klasöründe, bölüm başına JSON dosyası olarak tutulur. Hiçbir veri sessizce ezilmez.
3. Teknoloji Electron, React, TypeScript ve Node.js'tir. Programlar kurulum gerektirmez.
4. Proje ilerlemesi tamamlanan görev / uygulanabilir görev olarak hesaplanır. Bir Milestone, bağlı görevlerin tamamı tamamlanınca ✔ alır.
5. Değişiklik geçmişinde kişi ya da bilgisayar kimliği tutulmaz.
6. Sarı ve kırmızı hiçbir yerde yan yana gelmez. "Design by Barbaros ÇELİK" yazısı görünür ve büyük harfe çevrilmez.
7. Gerçek şirket verisi Barbaros'un onayı olmadan repoya konmaz.

## Değişiklik kuralı

- Yeni bir özellik, yeni bir ekran ya da kapsam değişikliği önerisi Mimar aracılığıyla Baş tasarımcıya iletilir.
- Baş tasarımcı öneriyi Barbaros'a sunar. Barbaros onaylarsa karar `docs/KARARLAR.md` dosyasına yazılır, `docs/TASARIM.md` dosyası güncellenir ve öneri ancak bundan sonra yol haritasına girer.
- Onaylanmamış bir öneri koda girmez. Denetleme ajanı tasarımda karşılığı olmayan kodu reddeder.

## Faz sonu kontrolü

Her faz bittiğinde Mimar, Barbaros'a ve Baş tasarımcıya kısa bir hedef kontrolü raporu yazar. Bu raporda şu sorular cevaplanır:

1. Faz, yol haritasında yazan işi yaptı mı? Eksik kalan bir iş var mı?
2. Tasarımda olmayan bir şey eklendi mi?
3. Değişmez kararlardan biri zorlandı mı?
4. Planlanan süreye göre ne kadar sapma oldu?
5. Sonraki faz hâlâ hedefe hizmet ediyor mu?

## Sapma işaretleri

Aşağıdakilerden biri görüldüğünde ilgili ajan durur ve Mimar'a bildirir:

- Bir adım iki kez üst üste denetimden geri döndü.
- Bir adım planlanandan çok daha uzun sürüyor ya da birden fazla adıma yayılıyor.
- Tasarımda yeri olmayan bir alan, ekran, ayar ya da kütüphane gerekiyor gibi görünüyor.
- Bir rapor şablonunun düzeninde değişiklik gerekiyor.
- Bir ajan başka bir ajanın klasörüne dokunma ihtiyacı duyuyor.
