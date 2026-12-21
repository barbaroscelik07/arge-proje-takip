// Bir rengi (#RRGGBB) ton, doygunluk ve açıklığına göre sınıflar. Testler renk adına değil, çizilen renge bakar.
export type RenkSinifi = 'sarı' | 'kırmızı' | 'lacivert' | 'diğer'

export function renkSinifi(renk: string): RenkSinifi {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16) / 255)
  const enCok = Math.max(r, g, b)
  const fark = enCok - Math.min(r, g, b)
  if (fark === 0) return 'diğer'
  const aciklik = enCok - fark / 2
  const doygunluk = fark / (1 - Math.abs(2 * aciklik - 1))
  const ton = 60 * (enCok === r ? ((g - b) / fark + 6) % 6 : enCok === g ? (b - r) / fark + 2 : (r - g) / fark + 4)
  if (doygunluk < 0.4) return 'diğer'
  if (ton >= 38 && ton <= 68) return 'sarı'
  if (ton <= 20 || ton >= 340) return 'kırmızı'
  if (ton >= 205 && ton <= 245 && aciklik < 0.3) return 'lacivert'
  return 'diğer'
}

// Çizilmiş HTML'deki bütün renklerin sınıfları.
export function renkSiniflari(html: string): Set<RenkSinifi> {
  return new Set((html.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).map(renkSinifi))
}
