import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { kayitAdiCoz } from './kayitDosyasi'

// F1-16: Hata yalıtımı (TASARIM.md "Ek kararlar" → Hata yalıtımı; "Faz 1 öncesi kararlar" 6). Okunamayan ya da JSON'u
// bozuk bir kayıt dosyası atlanır ve bir önceki geçerli kayıt kullanılır (bolumuOku, F1-05); bölüm "bozuk dosya var"
// diye işaretlenir (bozukDosyaVar). Bozuk dosyaya yazılmaz (kayıtlar her zaman yeni ada yazılır, F1-04) ve otomatik
// silinmez (temizlik bozuk dosyaya dokunmaz, F1-10).
// Bir bölüm hiç okunamazsa yalnızca o bölüm hatalı sayılır; projenin diğer bölümleri okunur. Bir proje klasörü hiç
// okunamazsa yalnızca o proje hatalı sayılır; öteki projeler okunur.

export interface ProjeOkumaSonucu {
  kimlik: string // proje klasörünün adı (ör. P-0001)
  bolumler: Map<string, BolumOkumaSonucu> // okunan bölümler
  bozukBolumler: string[] // "bozuk dosya var" işaretli bölümler
  okunamayanBolumler: { bolum: string; hata: string }[] // hiç okunamayan bölümler
  hata?: string // proje klasörü hiç okunamadıysa
}

function hataMetni(e: unknown): string {
  const kod = (e as NodeJS.ErrnoException).code
  const mesaj = e instanceof Error ? e.message : String(e)
  return kod && !mesaj.startsWith(kod) ? `${kod}: ${mesaj}` : mesaj
}

// Klasördeki kayıt dosyası adlarından bölüm adlarını çıkarır (biçime uymayan adlar ve alt klasörler sayılmaz).
export function bolumAdlari(dosyaAdlari: string[]): string[] {
  const adlar = new Set<string>()
  for (const ad of dosyaAdlari) {
    const c = kayitAdiCoz(ad)
    if (c !== null) adlar.add(c.bolum)
  }
  return [...adlar].sort()
}

export async function projeyiOku(klasor: string, kimlik: string): Promise<ProjeOkumaSonucu> {
  const sonuc: ProjeOkumaSonucu = { kimlik, bolumler: new Map(), bozukBolumler: [], okunamayanBolumler: [] }
  let adlar: string[]
  try {
    adlar = bolumAdlari(await readdir(klasor))
  } catch (e) {
    sonuc.hata = hataMetni(e)
    return sonuc
  }
  for (const bolum of adlar) {
    try {
      const b = await bolumuOku(klasor, bolum)
      sonuc.bolumler.set(bolum, b)
      if (b.bozukDosyaVar) sonuc.bozukBolumler.push(bolum)
    } catch (e) {
      sonuc.okunamayanBolumler.push({ bolum, hata: hataMetni(e) })
    }
  }
  return sonuc
}

// projeler\ klasöründeki her alt klasörü bir proje olarak okur. Bir projenin hatası öteki projeleri etkilemez.
// projeler\ klasörünün kendisi okunamazsa hata fırlatılır (o durumda hiçbir proje listelenemez).
export async function projeleriOku(projelerKlasoru: string): Promise<ProjeOkumaSonucu[]> {
  const girdiler = await readdir(projelerKlasoru, { withFileTypes: true })
  const sonuclar: ProjeOkumaSonucu[] = []
  for (const g of girdiler.filter((x) => x.isDirectory()).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    sonuclar.push(await projeyiOku(join(projelerKlasoru, g.name), g.name))
  }
  return sonuclar
}
