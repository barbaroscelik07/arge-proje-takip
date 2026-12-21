import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { kayitAdiCoz, kayitIceriginiCoz } from './kayitDosyasi'

// F1-20: Yerel kopya ve değişiklik bulma (TASARIM.md "Faz 0 sonrası kararlar" 4 ve 7). Ağdan okunan kayıt dosyaları
// yerel bir klasörde saklanır. Sonraki okumada ağ klasörünün listesi alınır ve yalnızca adı yerelde olmayan (yeni)
// dosyalar ağdan okunur; değişme tarihine bakılmaz. Kayıt dosyaları yazıldıktan sonra hiç değişmediği ve adı
// değişmediği için (kilitsiz kayıt yöntemi) adı bilinen bir dosyayı yeniden okumaya gerek yoktur.
// - Yerel kopya bozuksa (dosya okunamıyor ya da geçerli bir kayıt değil) o dosya ağdan yeniden okunur; eksikse (yerelde
//   yok) ağdan okunur. Yerel klasör hiç yoksa bütün dosyalar ağdan okunur. Dosyalar birbirinden bağımsız ve
//   değişmez olduğu için bozuk ya da eksik dosyayı ağdan okumak, o dosyayı baştan okumakla aynı sonucu verir.
// - Ağ listesinde artık olmayan (ör. ağda temizlikle silinmiş) dosyaların yerel kopyası silinir; yerel kopya ağın
//   aynası kalır. Yerel kopya yalnızca hız içindir; asıl veri ağdaki dosyalardır. Ağdaki hiçbir dosyaya yazılmaz.
// - Ağdan okunamayan yeni bir dosya yerele yazılmaz; okuma sonucunda bozuk sayılır (F1-16) ve sonraki okumada yeniden
//   denenir.

export interface EsitlemeSonucu {
  agdanOkunanlar: string[] // bu eşitlemede ağdan okunan dosyalar (yeni, eksik ya da yerelde bozuk olanlar)
  yereldeBozuklar: string[] // yerel kopyası bozuk bulunup ağdan yeniden okunanlar
  silinenler: string[] // ağda artık olmadığı için yerel kopyası silinenler
  agdanOkunamayanlar: string[] // ağda listelenip okunamayanlar (yerele yazılmadı)
}

export interface EsitlemeAyarlari {
  bolum?: string // yalnızca bu bölümün dosyaları (verilmezse klasördeki bütün kayıt dosyaları)
}

const kayitAdiMi = (ad: string, bolum?: string): boolean => {
  const c = kayitAdiCoz(ad)
  return c !== null && (bolum === undefined || c.bolum === bolum)
}

async function yerelGecerliMi(yol: string, ad: string): Promise<boolean> {
  try {
    return kayitIceriginiCoz(ad, await readFile(yol, 'utf8')) !== null
  } catch {
    return false
  }
}

// Ağ klasörünü yerel klasöre eşitler. Ağ klasörü listelenemezse hata fırlatılır (yerel kopyaya dokunulmaz).
export async function yerelKopyayiEsitle(agKlasoru: string, yerelKlasor: string, ayar: EsitlemeAyarlari = {}): Promise<EsitlemeSonucu> {
  const agAdlari = (await readdir(agKlasoru)).filter((ad) => kayitAdiMi(ad, ayar.bolum))
  await mkdir(yerelKlasor, { recursive: true })
  const yerelAdlari = new Set((await readdir(yerelKlasor)).filter((ad) => kayitAdiMi(ad, ayar.bolum)))
  const sonuc: EsitlemeSonucu = { agdanOkunanlar: [], yereldeBozuklar: [], silinenler: [], agdanOkunamayanlar: [] }
  const agKumesi = new Set(agAdlari)

  for (const ad of [...yerelAdlari].sort()) {
    if (agKumesi.has(ad)) continue
    await rm(join(yerelKlasor, ad), { force: true, recursive: true })
    sonuc.silinenler.push(ad)
  }

  for (const ad of [...agAdlari].sort()) {
    const yerelYol = join(yerelKlasor, ad)
    if (yerelAdlari.has(ad)) {
      if (await yerelGecerliMi(yerelYol, ad)) continue
      sonuc.yereldeBozuklar.push(ad)
    }
    let metin: string
    try {
      metin = await readFile(join(agKlasoru, ad), 'utf8')
    } catch {
      sonuc.agdanOkunamayanlar.push(ad)
      if (yerelAdlari.has(ad)) await rm(yerelYol, { force: true, recursive: true }) // bozuk yerel kopya kalmasın
      continue
    }
    sonuc.agdanOkunanlar.push(ad)
    await rm(yerelYol, { force: true, recursive: true }) // bozuk yerel kopya (ör. aynı adda klasör) yerine yazılır
    await writeFile(yerelYol, metin, 'utf8')
  }
  return sonuc
}

export interface YerelBolumOkumaSonucu extends BolumOkumaSonucu {
  esitleme: EsitlemeSonucu
}

// Bölümü yerel kopya üzerinden okur: önce eşitler (yalnızca o bölümün dosyaları), sonra yerel klasörden okur.
// Ağdan okunamayan dosyalar bölümün bozuk dosyalarına eklenir (F1-16).
export async function bolumuYereldenOku(agKlasoru: string, yerelKlasor: string, bolum: string): Promise<YerelBolumOkumaSonucu> {
  const esitleme = await yerelKopyayiEsitle(agKlasoru, yerelKlasor, { bolum })
  const s = await bolumuOku(yerelKlasor, bolum)
  const bozuklar = [...new Set([...s.bozuklar, ...esitleme.agdanOkunamayanlar])].sort()
  return { ...s, bozuklar, bozukDosyaVar: bozuklar.length > 0, esitleme }
}
