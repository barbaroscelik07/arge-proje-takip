import { fazIlerlemeleri, milestoneHesabi, type MilestoneAdimHesabi, type MilestoneTanimi, type ProjeGorevleriVerisi } from '../../../veri/src/index.js'
import { xlsxHucreYaz, type HucreYazimi } from './hucreYazma.js'

// F4-02: Milestone Raporu (TASARIM.md "Milestone Raporu (Excel)"). Şablon (ortak/raporlar/sablon/MILESTONE.xlsx) birebir
// kalır; yalnızca değer hücreleri yazılır. Hesaplar ortak/veri'dedir. Alt projelerin ayrı sayfası (8. madde) Faz 6'da.

export interface MilestoneRaporuGirdisi {
  urunAdi: string
  tanim: MilestoneTanimi
  gorevler: Partial<ProjeGorevleriVerisi> | null | undefined
  bugun: string // "YYYY-AA-GG"
}

const SAYFA = 'Milestone'
// Şablondaki yerler: adım no → tarih hücresi ve işaret hücresi; faz no → başlık hücresi.
const ADIM_HUCRELERI: Readonly<Record<number, readonly [tarih: string, isaret: string]>> = {
  1: ['C9', 'D9'], 2: ['C10', 'D10'], 3: ['C11', 'D11'], 4: ['C12', 'D12'],
  5: ['G9', 'H9'], 6: ['G10', 'H10'], 7: ['G11', 'H11'],
  8: ['K9', 'L9'], 9: ['K10', 'L10'], 10: ['K11', 'L11'], 11: ['K12', 'L12'],
  12: ['O9', 'P9'], 13: ['O10', 'P10'], 14: ['O11', 'P11'],
  15: ['S9', 'T9'], 16: ['S10', 'T10']
}
const FAZ_HUCRELERI: Readonly<Record<number, string>> = { 1: 'B7', 2: 'F7', 3: 'J7', 4: 'N7', 5: 'R7' }
// Şablondaki hücre biçimleri (styles.xml): tarih hücresi siyah ve kırmızı yazıyla.
const SIYAH = 17
const KIRMIZI = 26

// Excel'in gün sayısı (1899-12-30'dan bu yana).
const excelGunu = (tarih: string): number => (Date.parse(`${tarih}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86_400_000

function adimDegeri(a: MilestoneAdimHesabi): { tarih: HucreYazimi; isaret: string } {
  const siyah = (deger: string | number, isaret = ''): { tarih: HucreYazimi; isaret: string } => ({ tarih: { deger, bicim: SIYAH }, isaret })
  if (a.durum === 'Tamamlandı') return siyah(a.tamamlanmaTarihi === null ? 'Tarih yok' : excelGunu(a.tamamlanmaTarihi), '✔')
  if (a.durum === 'Uygulanamaz') return siyah('U.Y.')
  if (a.planlananBitis === null) return siyah('—') // plan yok ya da eşleştirilmemiş
  return { tarih: { deger: excelGunu(a.planlananBitis), bicim: KIRMIZI }, isaret: '' }
}

// "%67  ·  2 / 3" (boşluklar şablondaki gibi).
const oranYazisi = (i: { yuzde: number | null; tamamlanan: number; uygulanabilir: number }) => `%${i.yuzde}  ·  ${i.tamamlanan} / ${i.uygulanabilir}`

export function milestoneRaporuHucreleri({ urunAdi, tanim, gorevler, bugun }: MilestoneRaporuGirdisi): Record<string, HucreYazimi> {
  const hesap = milestoneHesabi(tanim, gorevler, bugun)
  const hucreler: Record<string, HucreYazimi> = {
    C3: { deger: urunAdi.trim() === '' ? '—' : urunAdi.trim() },
    N3: { deger: hesap.yuzde === null ? 'GENEL İLERLEME: U.Y.' : `GENEL İLERLEME: ${oranYazisi(hesap)} adım` },
    O14: { deger: hesap.tamamlanan },
    O15: { deger: hesap.uygulanabilir }
  }
  for (const f of fazIlerlemeleri(tanim, hesap)) {
    const hucre = FAZ_HUCRELERI[f.no]
    if (hucre) hucreler[hucre] = { deger: f.yuzde === null ? 'U.Y.' : f.tamamlanan === f.uygulanabilir ? '✔  TAMAMLANDI' : oranYazisi(f) }
  }
  for (const a of hesap.adimlar) {
    const yer = ADIM_HUCRELERI[a.no]
    if (!yer) continue
    const { tarih, isaret } = adimDegeri(a)
    hucreler[yer[0]] = tarih
    if (isaret !== '') hucreler[yer[1]] = { deger: isaret }
  }
  return hucreler
}

// sablon: ortak/raporlar/sablon/MILESTONE.xlsx dosyasının içeriği (program dosyayı kendi içinde taşır). Yeni dosyanın
// içeriği döner; kaydetmek programın işidir.
export function milestoneRaporu(sablon: Buffer, girdi: MilestoneRaporuGirdisi): Buffer {
  return xlsxHucreYaz(sablon, SAYFA, milestoneRaporuHucreleri(girdi))
}
