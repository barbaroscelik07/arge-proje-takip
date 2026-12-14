import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'
// F0-19 işlevi (Raporlama ajanının klasörü); kopyalanmaz, göreli yolla kullanılır (DENETIM B3).
import { xlsxHucreYaz, type HucreYazimlari } from '../../../faz0_milestone/src/xlsxHucreYazma'

// F0-20: MILESTONE testi. Kullanıcının seçtiği MILESTONE.xlsx dosyasının "PM Şablon" sayfasına
// B3 = "ÜRÜN ADI:" ve birkaç değer hücresine deneme değeri yazılır; çıktı C:\ARGE_Takip\faz0_cikti\
// klasörüne kaydedilir. Seçilen dosyaya dokunulmaz (KARARLAR 13.12.2026). Faz oklarının korunup
// korunmadığına Barbaros çıktıyı Excel'de açarak bakar (F0-29).
export const MILESTONE_TESTI_ADI = 'MILESTONE testi'
export const MILESTONE_SAYFA_ADI = 'PM Şablon'
export const CIKTI_KLASOR_ADI = 'faz0_cikti'

// C9 ve C10 tarih hücreleri olarak varsayıldı (TASARIM: =IF(C9<TODAY(),"✔","")); gerçek dosyanın
// düzeni doğrulanmadı. Deneme değerleri metindir.
export const MILESTONE_YAZIMLARI: HucreYazimlari = {
  B3: 'ÜRÜN ADI:',
  C9: 'Faz 0 deneme 1',
  C10: 'Faz 0 deneme 2'
}

async function ozet(yol: string): Promise<string> {
  return createHash('sha256').update(await readFile(yol)).digest('hex')
}

// Çıktı adı: <seçilen dosyanın adı>_faz0_<yerel tarih>_<yerel saat>.xlsx (her denemede yeni dosya).
export function ciktiAdi(kaynakYolu: string, zaman: Date): string {
  const ad = basename(kaynakYolu, extname(kaynakYolu))
  const iki = (n: number): string => String(n).padStart(2, '0')
  const tarih = `${zaman.getFullYear()}${iki(zaman.getMonth() + 1)}${iki(zaman.getDate())}`
  const saat = `${iki(zaman.getHours())}${iki(zaman.getMinutes())}${iki(zaman.getSeconds())}`
  return `${ad}_faz0_${tarih}_${saat}.xlsx`
}

export async function milestoneTesti(kaynakYolu: string, kurulumKoku: string, zaman: Date = new Date()): Promise<TestSonucu> {
  const baslangic = performance.now()
  const sonuc = (gecti: boolean, bilgi: string, hata?: string): TestSonucu => {
    const s: TestSonucu = { ad: MILESTONE_TESTI_ADI, gecti, sureMs: performance.now() - baslangic, bilgi }
    if (hata !== undefined) s.hata = hata
    return s
  }
  try {
    const ciktiKlasoru = join(kurulumKoku, CIKTI_KLASOR_ADI)
    await mkdir(ciktiKlasoru, { recursive: true })
    const hedef = join(ciktiKlasoru, ciktiAdi(kaynakYolu, zaman))
    const onceki = await ozet(kaynakYolu)
    await xlsxHucreYaz(kaynakYolu, hedef, MILESTONE_SAYFA_ADI, MILESTONE_YAZIMLARI)
    if ((await ozet(kaynakYolu)) !== onceki) {
      return sonuc(false, `çıktı: ${hedef}`, 'Seçilen dosya değişti.')
    }
    return sonuc(true, `çıktı: ${hedef}; seçilen dosya değişmedi`)
  } catch (e) {
    return sonuc(false, 'çıktı üretilemedi', e instanceof Error ? e.message : String(e))
  }
}
