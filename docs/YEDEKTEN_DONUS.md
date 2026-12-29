# Yedekten dönüş

Yedekteki kayıtları elle geri koyma adımlarıdır. Bu adımlar uydurma verili bir klasörde, ağ taklit edilerek denendi (F5-32). Şirket ağında denenmedi.

**Önce bakın, yedek gerekmeyebilir:**

- Yanlış girilen bir değer: önceki değeri proje kartının **Geçmiş** sekmesindedir.
- Yanlışlıkla silinen proje: Projeler listesinde **Çöp kutusu** filtresinden geri yüklenir.

**Bilmeniz gerekenler:**

- Geri konan proje, yedeğin alındığı andaki haline döner. Sonra girilenler yalnızca kenara aldığınız eski klasörde kalır.
- Dokümanlar yedekte yoktur; aşağıdaki adımlarda eski klasörden kopyalanır.
- Hiçbir şeyi silmeyin. Eski klasörü, her şeyin yerinde olduğundan emin olana kadar saklayın.

## 1. Hazırlık (her iki durumda)

1. Herkes programı kapatsın. Dönüş bitene kadar kimse açmasın.
2. Ortak klasördeki `yedekler` klasörünü açın ve döneceğiniz günü seçin. Bir yedeğin dosyaları şöyle görünür:
   - `yedek_2026-12-28_a1b2c3d4_1.zip` (varsa `_2.zip`, `_3.zip` …)
   - `yedek_2026-12-28_r1_a1b2c3d4.dat`
3. Aynı kodu (örnekte `a1b2c3d4`) taşıyan `.dat` dosyası yoksa o yedek yarım kalmıştır, kullanmayın. Başka bir yedek seçin.
4. O kodu taşıyan bütün zip dosyalarını bilgisayarınızda `C:\Donus` klasörüne kopyalayın.
5. Her zip'e sağ tıklayıp **Tümünü ayıkla** deyin; hedef olarak hepsinde `C:\Donus\yedek` yazın.
6. `C:\Donus\yedek` içinde `projeler`, `ozetler` ve `sistem` klasörlerini görmelisiniz.

Tek proje bozulduysa **2**, bütün klasör bozulduysa ya da silindiyse **3** ile devam edin.

## 2. Tek projeyi geri koyma

Proje numarası örnekte `P-0012`.

1. Bilgisayarınızda `C:\Donus\eski` adında bir klasör açın. Ortak klasördeki `projeler\P-0012` klasörünü olduğu gibi onun içine **taşıyın** (kes, yapıştır). Üstüne kopyalamak işe yaramaz; program yeni kayıtları göstermeyi sürdürür.
2. `C:\Donus\yedek\projeler\P-0012` klasörünü ortak klasördeki `projeler` içine kopyalayın.
3. `C:\Donus\eski\P-0012\dokumanlar` klasörünü ortak klasördeki `projeler\P-0012` içine kopyalayın.
4. Başka hiçbir klasöre dokunmayın. **4. bölüme** geçin.

## 3. Bütün klasörü geri koyma

Örnekte ortak klasörün adı `ARGE_Takip_Veri`.

1. Ortak klasörün adını değiştirin: `ARGE_Takip_Veri_eski`.
2. Aynı yerde, eski adla yeni ve boş bir klasör açın: `ARGE_Takip_Veri`.
3. `C:\Donus\yedek` içindeki **her şeyi** yeni klasöre kopyalayın.
4. Eski klasördeki her projenin `dokumanlar` klasörünü, yeni klasörde aynı numaralı projenin içine kopyalayın.
5. **4. bölüme** geçin.

Eski günlerin yedekleri eski klasörün `yedekler` klasöründe kalır, yeni klasöre gelmez. İleride eski klasörü silecekseniz önce bu klasörü başka bir yere kopyalayın.

Klasörün adı değiştirilemiyorsa yeni klasörü başka bir adla açın ve 3. ile 4. adımları yapın. Sonra her bilgisayarda program kapalıyken `baglanti.json` dosyasını iki yerden de silin: `C:\ARGE_Takip` klasöründen ve programın (EXE'nin) bulunduğu klasörden. Yalnızca birini silmek yetmez; program yolu ötekinden alır. Program açılınca klasörü sorar; yeni klasörü seçin.

## 4. Kontrol

1. Programı önce tek bir bilgisayarda açın. Projeler listesinin ve geri konan projelerin doğru olduğuna bakın. Listenin yenilenmesi biraz sürebilir.
2. Bir dokümanı açmayı deneyin.
3. Doğruysa herkes programı açabilir.
4. Program "hangi değer kalsın" diye sorabilir. Bu, bir bilgisayarda dönüşten önce gönderilememiş değişiklik bulunduğunu gösterir. İki değer de yan yana gösterilir; doğru olanı seçin.

## Bu yolla geri alınamayanlar

`yedekler` klasörü de ortak klasörün içindedir. Ortak klasörün tamamı silinirse yedekler de gider; o zaman bilgi işlem birimine klasörün ayrıca yedeklenip yedeklenmediğini sorun.
