import { bakimDenetimi, type BakimAyari } from './bakimModu'
import { mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

// F1-17: Ortak ağ klasörünün kökünde (TASARIM.md "Klasör yapısı") bu klasörleri, yoksa oluşturur.
// Var olan klasörlere dokunulmaz (içerikleri ve ayarları değişmez). Kökün kendisi oluşturulmaz: kök, ayarlarda seçilen
// ortak klasördür; yoksa her klasör için sorun döner. Aynı adda bir dosya varsa ona dokunulmaz, sorun olarak döner.
// ozetler\ F1-19'da eklendi (KARARLAR.md, 21.12.2026 08:40); sıra TASARIM.md "Klasör yapısı" ile aynı.
export const KLASORLER = ['sistem', 'projeler', 'ozetler', 'cop_kutusu', 'yedekler', 'hata_kayitlari'] as const

export interface KlasorYapisiSonucu {
  olusturulanlar: string[]
  varOlanlar: string[]
  // hata: yalnızca hata kodu (ör. ENOENT) ya da "klasör değil"; dosya yolu içermez (DENETIM F6)
  sorunlar: { klasor: string; hata: string }[]
  bakimModu?: true // F1-22: bakım açık (bakimKoku verildiyse); hiçbir klasör oluşturulmadı
}

function hataKodu(e: unknown): string {
  return (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
}

export async function klasorYapisiniKur(kok: string, ayar: BakimAyari = {}): Promise<KlasorYapisiSonucu> {
  const sonuc: KlasorYapisiSonucu = { olusturulanlar: [], varOlanlar: [], sorunlar: [] }
  if ((await bakimDenetimi(ayar)) !== null) return { ...sonuc, bakimModu: true }
  for (const klasor of KLASORLER) {
    const yol = join(kok, klasor)
    try {
      await mkdir(yol) // recursive değil: kök yoksa oluşturulmaz; varsa EEXIST
      sonuc.olusturulanlar.push(klasor)
    } catch (e) {
      if (hataKodu(e) !== 'EEXIST') {
        sonuc.sorunlar.push({ klasor, hata: hataKodu(e) })
        continue
      }
      try {
        if ((await stat(yol)).isDirectory()) sonuc.varOlanlar.push(klasor)
        else sonuc.sorunlar.push({ klasor, hata: 'klasör değil' })
      } catch (e2) {
        sonuc.sorunlar.push({ klasor, hata: hataKodu(e2) })
      }
    }
  }
  return sonuc
}
