import type ExcelJS from 'exceljs'
import { BILGI_DOSYALARI } from '../../../veri/src/index.js'
import type { DuzenlenenHucre, HucreTuru } from './deger.js'
import { yazi } from './gorunum.js'

// F4-34: Proje Raporu'nun programa geri aktarılabilmesi için gizli "Program" sayfası (E 9, 21): dosya biçimi sürümü,
// ortak klasörün ve projenin kimliği, projenin alan yapısı ve düzenlenebilen her hücrenin raporun alındığı andaki değeri.
// Hücre, satırının gizli kimlik sütunundaki kimliği ve sütunuyla bulunur; satırlar sıralansa, araya satır girse de yeri
// kaybolmaz. Ağ yolu, dokümanlar, Geçmiş ve önceki açıklamalar yazılmaz (E 18).
//
// Sayfanın düzeni (değişirse BICIM_SURUMU artar; yeni alan eklemek sürümü değiştirmez):
//   1–5. satır: A = ad, B… = değer. "Alan yapısı", bölüm adı → bölümün verisi JSON'udur; uzunsa C, D… ile sürer.
//   7. satır: tablo başlığı. 8. satırdan sonra hücre başına bir satır: sayfa, satır kimliği, sütun no, başlığı (ya da
//   etiketi), türü, programdaki yeri, "evet" (değeri program hesaplıyor), ilk değer (JSON; uzunsa I, J… ile sürer).
//   Öncül görev kimliğiyle değil numarasıyla, tedarik kategorisi adıyla yazılır (hücrede görünen de budur).
//   Yerinde "*" olan "baslik:" satırları sütunun hangi bilgi olduğunu söyler: kimliksiz (Excel'de eklenen) satırlar için.

export const PROGRAM_SAYFASI = 'Program'
export const BICIM_SURUMU = 1
const YAPI_BOLUMLERI: readonly string[] = [...BILGI_DOSYALARI, 'etkin_madde', 'gorevler', 'tedarik']
const PARCA = 32_000 // hücreye sığan karakter (Excel sınırı 32.767)

export interface RaporKimligi {
  proje: string // ör. "P-0012"
  klasorler: readonly string[] // ortak klasörün kimlikleri (klasorKimlikleri); ağ yolu değildir
}

interface Kayit { sayfa: string; satir: string; sutun: number; baslik: string; tur: HucreTuru; yol: string; hesap: boolean; ilk: unknown }

export class ProgramBilgisi {
  private readonly kayitlar: Kayit[] = []

  ekle(sayfa: string, satir: string, sutun: number, baslik: string, { tur, yol, ilk }: Pick<DuzenlenenHucre, 'tur' | 'yol' | 'ilk'>, hesap = false): void {
    this.kayitlar.push({ sayfa, satir, sutun, baslik, tur, yol, hesap, ilk })
  }

  yaz(kitap: ExcelJS.Workbook, kimlik: RaporKimligi, veriler: Record<string, unknown>, simdi: Date): void {
    const ws = kitap.addWorksheet(PROGRAM_SAYFASI, { state: 'veryHidden' })
    const satirlar: Array<Array<string | number>> = [
      ['Biçim sürümü', BICIM_SURUMU],
      ['Ortak klasör', JSON.stringify(kimlik.klasorler)],
      ['Proje', kimlik.proje],
      ['Rapor zamanı', simdi.toISOString()],
      ['Alan yapısı', ...parcala(JSON.stringify(alanYapisi(veriler)))],
      [],
      ['Sayfa', 'Satır', 'Sütun', 'Başlık', 'Tür', 'Yer', 'Hesaplanan', 'İlk değer'],
      ...this.kayitlar.map((k) => [k.sayfa, k.satir, k.sutun, k.baslik, k.tur, k.yol, k.hesap ? 'evet' : '', ...parcala(JSON.stringify(k.ilk ?? null))])
    ]
    satirlar.forEach((satir, r) => satir.forEach((v, c) => {
      const h = ws.getCell(r + 1, c + 1)
      h.value = v
      h.font = yazi()
      if (typeof v === 'string') h.numFmt = '@'
    }))
  }
}

// Projenin bölümleri; önceki açıklamalar çıkarılır. Dosyadan yeni proje açılırken alan türleri, seçenekler ve kategoriler
// buradan gelir.
function alanYapisi(veriler: Record<string, unknown>): Record<string, unknown> {
  const yapi = structuredClone(Object.fromEntries(YAPI_BOLUMLERI.flatMap((b) => (veriler[b] === undefined ? [] : [[b, veriler[b]]])))) as Record<string, { bilgiBolumleri?: Record<string, { alanlar?: Record<string, { gecmis?: unknown }> }> }>
  for (const { bilgiBolumleri } of Object.values(yapi)) for (const b of Object.values(bilgiBolumleri ?? {})) for (const a of Object.values(b.alanlar ?? {})) delete a.gecmis
  return yapi
}

// Uzun metin hücrelere bölünür; iki kod birimli karakter (ör. emoji) ortadan bölünmez.
function parcala(metin: string): string[] {
  const parcalar: string[] = []
  for (let i = 0; i < metin.length;) {
    let son = Math.min(metin.length, i + PARCA)
    if (son < metin.length && /[\uD800-\uDBFF]/.test(metin[son - 1]!)) son--
    parcalar.push(metin.slice(i, son))
    i = son
  }
  return parcalar
}
