import type { HamDeger, Sayfa } from './sayfa.js'

// durum dosyasının ham okunuşu. Her sayfa ayrı bir projedir (aynı düzen); sayfa adı ayrıca tutulur.
export interface HamDurumProje {
  sayfaAdi: string
  // Üst alanlar (1–8. satırlar): her satır A'dan J'ye ham değerler (sondaki boşluklar kırpılır).
  ustAlanlar: HamDeger[][]
  // Lot tablosu: "#" başlığının altındaki, A sütunu sayı olan satırlar (A'dan J'ye ham değerler).
  lotlar: HamDeger[][]
  // Lot tablosunun sütun başlıkları (bilinmeyen sütunların notlardaki adı için).
  lotBasliklari?: HamDeger[]
  // "Proje Durumu" etiketinin altındaki birleşik alanın ham metni (boşsa null).
  projeDurumu: HamDeger
  // Lot tablosunun altında, Proje Durumu metni dışında kalan dolu satırlar (notlara gider).
  digerSatirlar?: HamDeger[][]
}

const BOS = (v: HamDeger) => v === null || (typeof v === 'string' && v.trim() === '')

function satirKirp(sayfa: Sayfa, satir: number): HamDeger[] {
  const cikti: HamDeger[] = []
  for (let c = 1; c <= sayfa.sutunSayisi; c++) cikti.push(sayfa.deger(satir, c))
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
  let sonLotSatiri = sonUst
  if (baslikSatiri > 0) {
    sonLotSatiri = baslikSatiri
    for (let r = baslikSatiri + 1; r <= sayfa.satirSayisi; r++) {
      if (typeof sayfa.deger(r, 1) !== 'number') break
      lotlar.push(satirKirp(sayfa, r))
      sonLotSatiri = r
    }
  }

  // "Proje Durumu" etiketi A sütununda; metin etiketin altındaki satırın A hücresinde (birleşik alan)
  let projeDurumu: HamDeger = null
  const digerSatirlar: HamDeger[][] = []
  let etiketGoruldu = false
  for (let r = sonLotSatiri + 1; r <= sayfa.satirSayisi; r++) {
    const satir = satirKirp(sayfa, r)
    if (!etiketGoruldu && satir[0] === 'Proje Durumu') {
      etiketGoruldu = true
      projeDurumu = BOS(sayfa.deger(r + 1, 1)) ? null : sayfa.deger(r + 1, 1)
      satir[0] = null
    } else if (etiketGoruldu && projeDurumu !== null && r > 1 && sayfa.deger(r - 1, 1) === 'Proje Durumu') satir[0] = null
    if (satir.some((v) => !BOS(v))) digerSatirlar.push(satir)
  }

  return { sayfaAdi: sayfa.ad, ustAlanlar, lotlar, projeDurumu, digerSatirlar, lotBasliklari: baslikSatiri > 0 ? satirKirp(sayfa, baslikSatiri) : [] }
}

// Her sayfa bir proje: iki sayfalı dosyadan iki proje çıkar.
export function okuDurum(sayfalar: Sayfa[]): HamDurumProje[] {
  return sayfalar.map(okuDurumProjesi)
}
