# Arşiv

Bu klasörü Mimar tutar. `docs/YOL_HARITASI.md` ve `docs/DEVIR.md` yalnızca güncel fazı içerir; ajanlar oturum başında arşivi okumaz.

## Kural

Bir faz bittiğinde, faz sonu hedef kontrolünün parçası olarak Mimar şunları yapar:

1. Fazın adımlarını, sorularını ve sonuçlarını `YOL_HARITASI.md` dosyasından `faz<n>_yol_haritasi.md` dosyasına taşır. Yol haritasında fazın yerine tek satırlık bir özet ve bu dosyanın yolu kalır.
2. Faza ait devir notlarını ve kapanmış açık noktaları `DEVIR.md` dosyasından `faz<n>_devir.md` dosyasına taşır. `DEVIR.md` dosyasında yalnızca güncel durum, sıradaki adım ve hâlâ açık olan noktalar kalır.
3. Hedef kontrolü raporunu `faz<n>_hedef_kontrolu.md` dosyasına yazar.

Arşivdeki dosyalar sonradan değiştirilmez. Bir bilgiye gerekirse arşivde arama yapılır; dosyanın tamamı okunmaz.
