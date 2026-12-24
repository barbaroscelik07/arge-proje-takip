import type { HamDeger, Sayfa } from './sayfa.js'

// durum dosyasının ham okunuşu. Her sayfa ayrı bir projedir (aynı düzen); sayfa adı ayrıca tutulur.
export interface HamDurumProje {
  sayfaAdi: string
  // Üst alanlar (1–8. satırlar): her satır A'dan J'ye ham değerler (sondaki boşluklar kırpılır).
  ustAlanlar: HamDeger[][]
  // Lot tablosu: "#" başlığının altındaki, A sütunu sayı olan satırlar (A'dan J'ye ham değerler).
  lotlar: HamDeger[][]
  // "Proje Durumu" etiketinin altındaki birleşik alanın ham metni (boşsa null).
  projeDurumu: HamDeger
}

const BOS = (v: HamDeger) => v === null || (typeof v === 'string' && v.trim() === '')

function satirKirp(sayfa: Sayfa, satir: number): HamDeger[] {
  const cikti: HamDeger[] = []
  for (let c = 1; c <= 10; c++) cikti.push(sayfa.deger(satir, c))
  while (cikti.length > 0 && BOS(cikti[cikti.length - 1]!)) cikti.pop()
  return cikti
}

export function okuDurumProjesi(sayfa: Sayfa): HamDurumProje {
  // Tablo başlığı: A sütununda "#" ve B'de "Etken"
  let baslikSatiri = -1
  for (let r = 1; r <= sayfa.satirSayisi; r++) {
    if (sayfa.deger(r, 1) === '#' && sayfa.deger(r, 2) === 'Etken') { baslikSatiri = r; break }
  }
  const sonUst = baslikSatiri > 0 ? baslikSatiri - 1 : Math.min(8, sayfa.satirSayisi)

  const ustAlanlar: HamDeger[][] = []
  for (let r = 1; r <= sonUst; r++) {
    const satir = satirKirp(sayfa, r)
    if (satir.length > 0) ustAlanlar.push(satir)
  }

  const lotlar: HamDeger[][] = []
  if (baslikSatiri > 0) {
    for (let r = baslikSatiri + 1; r <= sayfa.satirSayisi; r++) {
      if (typeof sayfa.deger(r, 1) !== 'number') break
      lotlar.push(satirKirp(sayfa, r))
    }
  }

  // "Proje Durumu" etiketi A sütununda; metin etiketin altındaki satırın A hücresinde (birleşik alan)
  let projeDurumu: HamDeger = null
  for (let r = 1; r <= sayfa.satirSayisi; r++) {
    if (sayfa.deger(r, 1) === 'Proje Durumu') {
      const v = sayfa.deger(r + 1, 1)
      projeDurumu = BOS(v) ? null : v
      break
    }
  }

  return { sayfaAdi: sayfa.ad, ustAlanlar, lotlar, projeDurumu }
}

// Her sayfa bir proje: iki sayfalı dosyadan iki proje çıkar.
export function okuDurum(sayfalar: Sayfa[]): HamDurumProje[] {
  return sayfalar.map(okuDurumProjesi)
}
