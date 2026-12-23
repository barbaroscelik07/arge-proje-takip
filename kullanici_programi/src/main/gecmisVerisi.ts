import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { bolumAdlari, bolumunGirisleri, gecmisSatirlari, projeNumarasi } from '@arge/veri'
import type { ArayuzGecmisi } from '../kopru'
import { bolumuBul, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F2-43: Projenin bir yıllık geçmişi, en yeni üstte. yil verilmezse içinde bulunulan yıl okunur. Ağa ulaşılamıyorsa yerel
// kopyadan okunur. Salt okunurdur.
export async function gecmisiGetir(o: VeriOrtami, kimlik: string, istenenYil?: number): Promise<ArayuzGecmisi> {
  if (typeof kimlik !== 'string' || projeNumarasi(kimlik) === null) return { hata: 'GECERSIZ_PROJE' }
  const yil = istenenYil ?? (o.simdi?.() ?? new Date()).getFullYear()
  let adlar: string[]
  try {
    adlar = await readdir(join(o.agYolu, 'projeler', kimlik)).catch(() => readdir(join(yerelKopyaKlasoru(o), 'projeler', kimlik)))
  } catch {
    return { hata: 'OKUNAMADI' }
  }
  const yillar = bolumAdlari(adlar).flatMap((b) => {
    const y = /^gecmis_(\d{4})$/.exec(b)?.[1]
    return y === undefined ? [] : [Number(y)]
  })
  const eskiler = yillar.filter((y) => y < yil)
  const sonuc = { yil, eskiYil: eskiler.length === 0 ? null : Math.max(...eskiler) }
  if (!yillar.includes(yil)) return { ...sonuc, satirlar: [] }
  const s = await bolumuBul(o, kimlik, `gecmis_${yil}`)
  if (s === null) return { hata: 'OKUNAMADI' }
  const satirlar = gecmisSatirlari(bolumunGirisleri(s))
  return { ...sonuc, satirlar: satirlar.sort((a, b) => (a.tarih === b.tarih ? 0 : a.tarih < b.tarih ? 1 : -1)) }
}
