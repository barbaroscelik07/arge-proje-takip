import { bakimDenetimi, type BakimAyari } from './bakimModu'
import { join } from 'node:path'
import { hataKodu, klasorAcVeyaVar, klasorMu } from './agIslemi'

// F1-17: Ortak ağ klasörünün kökünde (TASARIM.md "Klasör yapısı") bu klasörleri, yoksa oluşturur.
// Var olan klasörlere dokunulmaz (içerikleri ve ayarları değişmez). Kökün kendisi oluşturulmaz: kök, ayarlarda seçilen
// ortak klasördür; yoksa her klasör için sorun döner. Aynı adda bir dosya varsa ona dokunulmaz, sorun olarak döner.
// ozetler\ F1-19'da eklendi (KARARLAR.md, 21.12.2026 08:40). hata_kayitlari\ artık oluşturulmaz (F5-30; BT-079). Sıra TASARIM.md "Klasör yapısı" ile aynı.
export const KLASORLER = ['sistem', 'projeler', 'ozetler', 'cop_kutusu', 'yedekler'] as const

export interface KlasorYapisiSonucu {
  olusturulanlar: string[]
  varOlanlar: string[]
  // hata: yalnızca hata kodu (ör. ENOENT) ya da "klasör değil"; dosya yolu içermez (DENETIM F6)
  sorunlar: { klasor: string; hata: string }[]
  bakimModu?: true // F1-22: bakım açık (bakimKoku verildiyse); hiçbir klasör oluşturulmadı
}

export async function klasorYapisiniKur(kok: string, ayar: BakimAyari = {}): Promise<KlasorYapisiSonucu> {
  const sonuc: KlasorYapisiSonucu = { olusturulanlar: [], varOlanlar: [], sorunlar: [] }
  if ((await bakimDenetimi(ayar)) !== null) return { ...sonuc, bakimModu: true }
  // F2-48: Klasörler birbirini beklemez.
  await Promise.all(
    KLASORLER.map(async (klasor) => {
      const yol = join(kok, klasor)
      try {
        if ((await klasorAcVeyaVar(yol)) === 'açıldı') sonuc.olusturulanlar.push(klasor)
        else if (await klasorMu(yol)) sonuc.varOlanlar.push(klasor)
        else sonuc.sorunlar.push({ klasor, hata: 'klasör değil' })
      } catch (e) {
        sonuc.sorunlar.push({ klasor, hata: hataKodu(e) })
      }
    })
  )
  const sira = (ad: string): number => (KLASORLER as readonly string[]).indexOf(ad)
  sonuc.olusturulanlar.sort((a, b) => sira(a) - sira(b))
  sonuc.varOlanlar.sort((a, b) => sira(a) - sira(b))
  sonuc.sorunlar.sort((a, b) => sira(a.klasor) - sira(b.klasor))
  return sonuc
}
