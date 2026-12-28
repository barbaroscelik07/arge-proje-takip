import { join } from 'node:path'
import { bekleyenEslesmeAnahtari, bekleyenEslesmeleri, bekleyenleriListele, birimKayitlari, bolumuOku, etkilenenOzetAlanlari, ozetAlanlari, projeNumarasi, type EkKayit, type ProjeOzeti } from '@arge/veri'

// F3-44: Önceki çalışmada bekletilmiş kayıtlar (KP-157, DEN-189). Ağ yokken yapılan değişiklik, program yeniden açılınca da
// ekranda görünür ve üstüne yapılan yeni değişiklik ona dayanır; yoksa aynı alanın kullanıcının kendi iki değeri çakışma
// sorusu çıkarırdı. Buradan yalnızca okunur; kayıtları olağan gönderim yazar (programDurumu.ts). bekleyen\ klasörü hep bağlı
// olunan ortak klasörün bilgisidir (yerelBilgi.ts): önceki klasörün kayıtları burada yoktur.
export interface BekleyenZinciri {
  kimlik: string
  bolum: string
  kayitlar: EkKayit[] // eskiden yeniye; her biri bölümün bilgisayardaki son halinin devamı
}

// Bilgisayardaki son halin devamı olmayan kayıt (ör. çakışma dalı) gösterilmez: çalışma sırasında da böyledir.
export async function bekleyenZincirleri(yerelKok: string): Promise<BekleyenZinciri[]> {
  const klasor = join(yerelKok, 'bekleyen')
  const { bekleyenler } = await bekleyenleriListele(klasor)
  const bolumler = new Map<string, EkKayit[]>()
  for (const b of bekleyenler) for (const x of birimKayitlari(b)) bolumler.set(`${b.hedef}|${x.kayit.bolum}`, [...(bolumler.get(`${b.hedef}|${x.kayit.bolum}`) ?? []), x])
  if (bolumler.size === 0) return []
  const eslesmeler = await bekleyenEslesmeleri(klasor)
  const sonuc: BekleyenZinciri[] = []
  for (const [k, kayitlar] of bolumler) {
    const [hedef, bolum] = k.split('|')
    const [ust, kimlik] = hedef.split('/')
    if (ust !== 'projeler' || projeNumarasi(kimlik) === null) continue
    const esas = (await bolumuOku(join(yerelKok, 'yerel_kopya', ust, kimlik), bolum).catch(() => null))?.esas ?? null
    const zincir: EkKayit[] = []
    const devami = (ad: string): boolean => ad === esas?.ad || eslesmeler.get(bekleyenEslesmeAnahtari(hedef, ad)) === esas?.ad || zincir.some((x) => x.ad === ad)
    for (const x of kayitlar) if (x.kayit.dayanak.length === 0 ? esas === null && zincir.length === 0 : x.kayit.dayanak.some(devami)) zincir.push(x)
    if (zincir.length > 0) sonuc.push({ kimlik, bolum, kayitlar: zincir })
  }
  return sonuc
}

// Zincirin özetteki karşılığı: değişen özet alanlarının son değerleri. Milestone ilerlemesi tanım bilinmeden hesaplanmaz.
export function bekleyenOzetDegerleri({ bolum, kayitlar }: BekleyenZinciri): Partial<ProjeOzeti> {
  const alanlar = new Set(kayitlar.flatMap((x) => x.kayit.degisenAlanlar).flatMap((yol) => etkilenenOzetAlanlari(bolum, yol)))
  const degerler = ozetAlanlari({ [bolum]: kayitlar.at(-1)!.kayit.veri }, null)
  return Object.fromEntries([...alanlar].filter((a) => a !== 'pm_ilerlemesi').map((a) => [a, degerler[a]]))
}
