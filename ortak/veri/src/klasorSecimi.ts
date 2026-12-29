import { dirname, join } from 'node:path'
import { listele, turluListele } from './agIslemi'
import { klasorKimlikleri } from './klasorKimligi'
import { adinProjeNumarasi } from './projeNumarasi'

// F4-39: Ortak klasör olarak seçilen klasörün denetlenmesi (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 2 ve 3).
// Yalnızca okunur; hiçbir klasöre bir şey yazılmaz. Ağ koptuğunda olmayan klasör hatası da geldiği için, klasörün olup olmadığına
// üst klasörün listesinden bakılır; listede olan bir klasör okunamıyorsa klasör boş sayılmaz.
export interface BulunanKlasor {
  yol: string
  projeSayisi: number
}
export type KlasorBulgusu =
  | { durum: 'proje var'; projeSayisi: number }
  | { durum: 'yakında'; adaylar: BulunanKlasor[] } // seçilende proje yok; en çok iki üstünde ya da hemen altında var
  | { durum: 'hazırlanmış' } // yakınında da proje yok, ama klasörde kimlik kaydı var
  | { durum: 'boş' }
  | { durum: 'okunamadı' }

// Klasördeki projelerin sayısı (çöptekiler dahil). Klasör okunamadıysa hata fırlatılır.
export async function klasordekiProjeSayisi(klasor: string): Promise<number> {
  const numaralar = new Set<number>()
  for (const ad of await listele(klasor)) {
    if (!['projeler', 'cop_kutusu'].includes(ad.toLowerCase())) continue
    for (const proje of await listele(join(klasor, ad))) {
      const no = adinProjeNumarasi(proje)
      if (no !== null) numaralar.add(no)
    }
  }
  return numaralar.size
}

const erisimYok = (e: unknown): boolean => ['EACCES', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? '')
const AYNI_ANDA = 8

// Klasörün en çok iki üstünde ve hemen altındaki, içinde proje olan klasörler. Okunamayan üst klasör (ör. ağdaki paylaşımın üstü)
// ve kullanıcının açma izni olmayan alt klasör atlanır; başka bir nedenle okunamayan alt klasör varsa hata fırlatılır.
export async function yakindakiProjeler(klasor: string): Promise<BulunanKlasor[]> {
  const bulunan: BulunanKlasor[] = []
  const bak = async (yol: string, atla: (e: unknown) => boolean): Promise<void> => {
    const projeSayisi = await klasordekiProjeSayisi(yol).catch((e) => (atla(e) ? 0 : Promise.reject(e)))
    if (projeSayisi > 0) bulunan.push({ yol, projeSayisi })
  }
  for (let ust = dirname(klasor), alt = klasor, i = 0; i < 2 && ust !== alt; alt = ust, ust = dirname(ust), i++) await bak(ust, () => true)
  const altlar = (await turluListele(klasor)).filter((g) => g.klasorMu).map((g) => join(klasor, g.ad))
  while (altlar.length > 0) await Promise.all(altlar.splice(0, AYNI_ANDA).map((yol) => bak(yol, erisimYok)))
  return bulunan.sort((a, b) => b.projeSayisi - a.projeSayisi || (a.yol < b.yol ? -1 : 1))
}

// Önce projelere, sonra kimliğe bakılır: yanlış seçimden kalan boş klasörde de kimlik kaydı olabilir.
export async function klasoruIncele(klasor: string): Promise<KlasorBulgusu> {
  try {
    const projeSayisi = await klasordekiProjeSayisi(klasor)
    if (projeSayisi > 0) return { durum: 'proje var', projeSayisi }
    const adaylar = await yakindakiProjeler(klasor)
    if (adaylar.length > 0) return { durum: 'yakında', adaylar }
    return { durum: (await klasorKimlikleri(klasor)).length > 0 ? 'hazırlanmış' : 'boş' }
  } catch {
    return { durum: 'okunamadı' }
  }
}
