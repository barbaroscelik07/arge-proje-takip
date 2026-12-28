import { join } from 'node:path'
import { hataKodu, listele, metinOku } from './agIslemi'
import { kayitAdiCoz, kayitIceriginiCoz, type Kayit } from './kayitDosyasi'

// F1-05: Bölüm okuma (TASARIM.md "Kilitsiz kayıt yöntemi" 3–4; DENETIM D2). Bölümün kayıt dosyaları listelenir,
// her dosya okunur, dayanak zinciri (ağaç) kurulur ve en yüksek n'li geçerli kayıt esas alınır.
// Okunamayan ya da biçimi geçersiz dosya bozuk sayılır ve atlanır; esas, bir önceki geçerli kayıt olur (D2).
// Aynı en yüksek n'de birden çok kayıt varsa esas, ada göre ilk olandır (her seferinde aynı sonuç). Böyle bir
// durum çakışmadır; çakışmayı bulma F1-06'dadır.

export interface OkunanKayit<V = unknown> {
  ad: string
  kayit: Kayit<V>
}

export interface BolumOkumaSonucu<V = unknown> {
  bolum: string
  esas: OkunanKayit<V> | null // en yüksek n'li geçerli kayıt; hiç geçerli kayıt yoksa null
  kayitlar: Map<string, OkunanKayit<V>> // geçerli kayıtlar (ad → kayıt)
  cocuklar: Map<string, string[]> // ağaç: kayıt adı → onu dayanak alan kayıtların adları
  kokler: string[] // dayanağı olmayan ya da dayanakları listede bulunmayan kayıtlar
  eksikDayanaklar: string[] // kayıtların andığı ama klasörde geçerli olarak bulunmayan adlar
  bozuklar: string[] // bölüme ait adı olan ama okunamayan ya da biçimi geçersiz dosyalar
  bozukDosyaVar: boolean // F1-16: bölüm "bozuk dosya var" diye işaretlenir (bozuklar boş değilse)
}

// n'e göre büyükten küçüğe, eşitse ada göre sıralar.
function nSirasi(a: { ad: string; n: number }, b: { ad: string; n: number }): number {
  return b.n - a.n || (a.ad < b.ad ? -1 : a.ad > b.ad ? 1 : 0)
}

// klasorunAdlari: klasörün listesi az önce alındıysa verilir; yeniden alınmaz.
// ekler (F2-61): programın klasöre yazdığı ama listede henüz görünmeyebilen kayıtlar; listede yoksa bellekten eklenir.
// F5-33: Listede görünen dosya okunurken yoksa başka bir bilgisayar onu temizlemiştir (TASARIM.md "Otomatik temizlik" 6). Hata ya da
// "bozuk dosya" sayılmaz: liste yenilenir ve bölüm baştan okunur (en çok SILINMIS_DENEMESI kez; önceden okunan bir kayıt da bu arada
// silinmiş olabilir). Yeni liste de silinen dosyayı gösteriyorsa (ağ listesi geç yenileniyor) dosya yok sayılır. Yeni liste
// alınamazsa hata fırlatılır: dosyalar silinmemiş, ağ kopmuştur. Ağ, olmayan dosya için başka bir kod da verebilir; bu yüzden
// her okuma hatasında listeye yeniden bakılır.
export const SILINMIS_DENEMESI = 3

export async function bolumuOku<V = unknown>(klasor: string, bolum: string, klasorunAdlari?: readonly string[], ekler?: ReadonlyMap<string, Kayit>): Promise<BolumOkumaSonucu<V>> {
  const bolumun = (liste: readonly string[]): string[] => liste.filter((ad) => kayitAdiCoz(ad)?.bolum === bolum)
  let adlar = bolumun(klasorunAdlari ?? (await listele(klasor)))
  let bakilan = adlar
  let okunanlar: { ad: string; kayit: Kayit<V> | null }[] = []
  for (let deneme = 1; ; deneme++) {
    bakilan = adlar
    const hepsi = await Promise.all(
      adlar.map(async (ad) => {
        try {
          return { ad, kayit: kayitIceriginiCoz<V>(ad, await metinOku(join(klasor, ad))) }
        } catch (e) {
          return { ad, kayit: null, hata: hataKodu(e) } // okunamadı (ör. aynı adda klasör, ağ hatası, silinmiş dosya)
        }
      })
    )
    okunanlar = hepsi.filter((o) => o.hata !== 'ENOENT').map(({ ad, kayit }) => ({ ad, kayit }))
    const okunamayanlar = hepsi.filter((o) => o.hata !== undefined)
    if (okunamayanlar.length === 0) break
    adlar = bolumun(await listele(klasor))
    if (deneme === SILINMIS_DENEMESI || okunamayanlar.every((o) => o.hata !== 'ENOENT' && adlar.includes(o.ad))) break
  }

  for (const [ad, kayit] of ekler ?? []) if (kayit.bolum === bolum && !bakilan.includes(ad)) okunanlar.push({ ad, kayit: kayit as Kayit<V> })

  const kayitlar = new Map<string, OkunanKayit<V>>()
  const bozuklar: string[] = []
  for (const o of okunanlar) {
    if (o.kayit === null) bozuklar.push(o.ad)
    else kayitlar.set(o.ad, { ad: o.ad, kayit: o.kayit })
  }

  const cocuklar = new Map<string, string[]>()
  const kokler: string[] = []
  const eksik = new Set<string>()
  for (const { ad, kayit } of kayitlar.values()) {
    const bulunanDayanaklar = kayit.dayanak.filter((d) => kayitlar.has(d))
    for (const d of kayit.dayanak) {
      if (!kayitlar.has(d)) eksik.add(d)
    }
    if (bulunanDayanaklar.length === 0) kokler.push(ad)
    for (const d of bulunanDayanaklar) cocuklar.set(d, [...(cocuklar.get(d) ?? []), ad])
  }

  const sirali = [...kayitlar.values()].map((o) => ({ ad: o.ad, n: o.kayit.n })).sort(nSirasi)
  const adSirasi = (x: string, y: string): number => nSirasi({ ad: x, n: kayitlar.get(x)!.kayit.n }, { ad: y, n: kayitlar.get(y)!.kayit.n })
  for (const liste of cocuklar.values()) liste.sort(adSirasi)

  return {
    bolum,
    esas: sirali.length > 0 ? kayitlar.get(sirali[0].ad)! : null,
    kayitlar,
    cocuklar,
    kokler: kokler.sort(adSirasi),
    eksikDayanaklar: [...eksik].sort(),
    bozuklar: bozuklar.sort(),
    bozukDosyaVar: bozuklar.length > 0
  }
}

// Bir kaydın dayanak zinciriyle ulaşılabilen bütün ataları (n'e göre büyükten küçüğe). Birleştirme kaydında iki
// dayanağın da ataları dahildir. Klasörde bulunmayan dayanaklarda zincir durur.
export function atalar(sonuc: BolumOkumaSonucu, ad: string): string[] {
  const goruldu = new Set<string>()
  const sira = [...(sonuc.kayitlar.get(ad)?.kayit.dayanak ?? [])]
  while (sira.length > 0) {
    const d = sira.pop()!
    const o = sonuc.kayitlar.get(d)
    if (o === undefined || goruldu.has(d)) continue
    goruldu.add(d)
    sira.push(...o.kayit.dayanak)
  }
  return [...goruldu].map((x) => ({ ad: x, n: sonuc.kayitlar.get(x)!.kayit.n })).sort(nSirasi).map((x) => x.ad)
}
