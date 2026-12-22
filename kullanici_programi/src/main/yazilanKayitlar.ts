import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { kayitAdiCoz } from '@arge/veri'

// F2-25: Bu bilgisayarda yazılan kayıtların adları (TASARIM.md "Çakışma sorusunun etiketleri" 1). Yalnızca bilgisayarda,
// yerel özet kopyasıyla aynı yerde (C:\ARGE_Takip\yerel_kopya\yazilan_kayitlar\<proje>\) kalıcı tutulur; ortak klasöre
// kişi ya da bilgisayar bilgisi yazılmaz (S5). Her ad, içi boş bir dosyanın adıdır (dosya yalnızca yoksa oluşturulur;
// hiçbir dosyanın üzerine yazılmaz). Yerel diske yazılamazsa ad bu oturum boyunca bellekte tutulur. Yerel bilgi
// silinirse program o dalları bilemez; soru tarafsız etiketlerle sorulur.
// Tutulan adlar: bu programın ağa yazdığı kayıtlar, ağa gönderdiği bekleyen kayıtların ağdaki adları ve kullanıcının
// seçimiyle yazılan birleştirme kayıtları. Otomatik birleştirme kayıtları tutulmaz (kullanıcının değeri değildir).
export const yazilanKayitlarKlasoru = (yerelKok: string, kimlik: string): string => join(yerelKok, 'yerel_kopya', 'yazilan_kayitlar', kimlik)

const oturumda = new Map<string, Set<string>>() // yerel klasör → adlar (yerel diske yazılamazsa da bilinsin)

export async function yazilanKayitEkle(yerelKok: string, kimlik: string, ad: string): Promise<void> {
  if (kayitAdiCoz(ad) === null || !/^P-\d+$/.test(kimlik)) return
  const klasor = yazilanKayitlarKlasoru(yerelKok, kimlik)
  if (!oturumda.has(klasor)) oturumda.set(klasor, new Set())
  oturumda.get(klasor)!.add(ad)
  try {
    await mkdir(klasor, { recursive: true })
    await writeFile(join(klasor, ad), '', { flag: 'wx' })
  } catch {
    // zaten var ya da yerel diske yazılamadı: ad bu oturumda bellekte
  }
}

export async function yazilanKayitlar(yerelKok: string, kimlik: string): Promise<Set<string>> {
  const klasor = yazilanKayitlarKlasoru(yerelKok, kimlik)
  const adlar = new Set(oturumda.get(klasor) ?? [])
  try {
    for (const ad of await readdir(klasor)) if (kayitAdiCoz(ad) !== null) adlar.add(ad)
  } catch {
    // klasör yok ya da okunamadı
  }
  return adlar
}

// Testte: programın yeniden açılmasının taklidi (oturumdaki adlar unutulur; yereldekiler kalır).
export function oturumdaYazilanlariUnut(): void {
  oturumda.clear()
}
