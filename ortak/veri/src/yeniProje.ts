import { mkdir, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { VERI_SEMA_SURUMU } from './kayitDosyasi'
import { kayitYaz } from './kayitYazma'

// F1-18: Yeni proje. projeler\P-<no>\ klasörü, dokumanlar\ alt klasörü ve her bölümün ilk kaydı (n=1, dayanaksız)
// oluşturulur (TASARIM.md "Klasör yapısı"). Kilit kullanılmaz: proje klasörü recursive olmayan mkdir ile oluşturulur;
// klasör zaten varsa (başka bir yazar aynı numarayı almışsa) bir sonraki numara denenir.
export const PROJE_BOLUMLERI = ['genel', 'etkin_madde', 'referans', 'patent', 'dmf_cep', 'grls', 'formulasyon', 'tedarik', 'gorevler'] as const
export type ProjeBolumu = (typeof PROJE_BOLUMLERI)[number]

export const PROJE_NUMARASI_DENEME_SAYISI = 100
const PROJE_KALIBI = /^P-(\d+)$/

// Numara en az 4 haneli yazılır (P-0001); 9999'dan sonra hane sayısı artar.
export function projeKimligi(no: number): string {
  return `P-${String(no).padStart(4, '0')}`
}

export function projeNumarasi(ad: string): number | null {
  const e = PROJE_KALIBI.exec(ad)
  if (e === null) return null
  const no = Number(e[1])
  return Number.isSafeInteger(no) && no > 0 ? no : null
}

export interface YeniProjeAyarlari {
  veriler?: Partial<Record<ProjeBolumu, unknown>> // bölümlerin ilk kayıt verisi; verilmezse {}
  tarih?: Date
  denemeSayisi?: number
}

export interface YeniProjeSonucu {
  kimlik: string
  klasor: string
  kayitlar: Record<ProjeBolumu, string> // bölüm → ilk kaydın dosya adı
}

function hataKodu(e: unknown): string | undefined {
  return (e as NodeJS.ErrnoException).code
}

// En büyük P-<no> klasör numarasının bir fazlası. Biçime uymayan girdiler sayılmaz.
async function siradakiNumara(projelerKlasoru: string): Promise<number> {
  let enBuyuk = 0
  for (const ad of await readdir(projelerKlasoru)) enBuyuk = Math.max(enBuyuk, projeNumarasi(ad) ?? 0)
  return enBuyuk + 1
}

export async function yeniProjeOlustur(projelerKlasoru: string, ayar: YeniProjeAyarlari = {}): Promise<YeniProjeSonucu> {
  const denemeSayisi = ayar.denemeSayisi ?? PROJE_NUMARASI_DENEME_SAYISI
  let no = await siradakiNumara(projelerKlasoru)
  for (let deneme = 1; deneme <= denemeSayisi; deneme++) {
    const kimlik = projeKimligi(no)
    const klasor = join(projelerKlasoru, kimlik)
    try {
      await mkdir(klasor) // recursive değil: numara alınmışsa EEXIST
    } catch (e) {
      if (hataKodu(e) !== 'EEXIST') throw e
      // Numara çakıştı: klasörü yeniden okuyup en büyük numaranın bir fazlasını dene (en az no + 1)
      no = Math.max(no + 1, await siradakiNumara(projelerKlasoru))
      continue
    }
    await mkdir(join(klasor, 'dokumanlar'))
    const tarih = (ayar.tarih ?? new Date()).toISOString()
    const kayitlar = {} as Record<ProjeBolumu, string>
    for (const bolum of PROJE_BOLUMLERI) {
      kayitlar[bolum] = await kayitYaz(klasor, {
        sema: VERI_SEMA_SURUMU,
        bolum,
        n: 1,
        dayanak: [],
        tarih,
        veri: ayar.veriler?.[bolum] ?? {},
        degisenAlanlar: []
      })
    }
    return { kimlik, klasor, kayitlar }
  }
  throw new Error(`Yeni proje numarası ${denemeSayisi} denemede alınamadı`)
}
