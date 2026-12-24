// F4-09: Proje sayfası tek sayfaya sığar. Yazdırılan sayfada betik çalışmadığı için yükseklikler burada hesaplanır: satır
// sayısı, IBM Plex Sans'ın yaklaşık harf genişliklerinden bulunur (payı fazladan tutulur). Ölçü birimi px'tir (96 dpi).

// Harf genişliği / yazı boyutu. Büyük harf ve geniş harfler ayrı; ötekiler ortalamanın biraz üstünde.
function harfGenisligi(h: string): number {
  if (/[ .,:;'’|!()[\]/-]/.test(h)) return 0.34
  if (/[iıljtfrI]/.test(h)) return 0.4
  if (/[mwMW@%—]/.test(h)) return 0.95
  if (/\p{Lu}/u.test(h)) return 0.7
  return 0.6
}

export const yaziGenisligi = (metin: string, boyut: number): number => [...metin].reduce((t, h) => t + harfGenisligi(h), 0) * boyut

// Metnin verilen genişlikte kaç satır tuttuğu (sözcük bölünmez; satıra sığmayan sözcük bölünür).
export function satirSayisi(metin: string, genislik: number, boyut: number): number {
  return metin.split('\n').reduce((toplam, parca) => {
    let satir = 1
    let dolu = 0
    for (const sozcuk of parca.split(/\s+/)) {
      const g = yaziGenisligi(sozcuk, boyut)
      const bosluk = dolu === 0 ? 0 : harfGenisligi(' ') * boyut
      if (dolu > 0 && dolu + bosluk + g > genislik) { satir++; dolu = 0 }
      if (g > genislik) { satir += Math.ceil(g / genislik) - 1; dolu = g % genislik } else dolu += (dolu === 0 ? 0 : bosluk) + g
    }
    return toplam + satir
  }, 0)
}
