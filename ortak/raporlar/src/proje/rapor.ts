import ExcelJS from 'exceljs'
import { ozetAlanlari, type MilestoneTanimi, type OzetIlerlemesi } from '../../../veri/src/index.js'
import { isoGun, KAPANMIS } from '../durum/veri.js'
import { genisleriCevir, genisleriGeriKoy } from './genisKarakter.js'
import { gorevlerSayfasi } from './gorevler.js'
import { hesapPlani } from './hesap.js'
import { kartSayfasi } from './kart.js'
import { ProgramBilgisi, type HucreKaydi, type RaporKimligi } from './program.js'
import { tedarikSayfasi } from './tedarik.js'

// F4-03: Proje Raporu (Excel). Dosya baştan üretilir (H1) ve Excel'de kendi başına çalışır (TASARIM.md "Proje Raporu'nun
// Excel'de çalışması ve geri aktarılması"; kodda E): hesaplanan hücreler formüldür, raporun alındığı andaki sonuçlarıyla
// yazılır. Makro, sayfa koruması ve parola yoktur. Dosyayı diske yazmak çağıranın işidir.

export interface ProjeRaporuGirdisi {
  veriler: Record<string, unknown> // projenin bölümleri: bölüm → verisi
  tanim: MilestoneTanimi | null // okunamadıysa null: Milestone ilerlemesi "—"
  simdi: Date
  kimlik: RaporKimligi // F4-34: geri aktarma için gizli sayfaya yazılır
}

export interface ProjeRaporuKaynaklari {
  logoPng: Uint8Array // ortak/arayuz/logo/arge_logo_1200.png
}

// Sayfaların ortak verisi.
export interface ProjeRaporuVerisi {
  veriler: Record<string, unknown>
  tanim: MilestoneTanimi | null
  ad: string
  simdi: Date
  bugun: string
  logo: number // kitaptaki resmin numarası
  genel: OzetIlerlemesi
  milestone: OzetIlerlemesi | null
  program: ProgramBilgisi // düzenlenebilen hücreler (F4-34)
  kapanmis: boolean // Tamamlandı ya da İptal edildi: geciken tarih kırmızı yazılmaz
}

// Raporun düzenlenebilen hücreleri, programdaki yerleri ve değerleriyle; dosya üretilmez. Geri aktarırken programdaki değer
// buradan okunur, böylece dosyadaki ilk değerle aynı biçimdedir (F5-44).
export function raporHucreleri(veriler: Record<string, unknown>): HucreKaydi[] {
  return kitapKur({ veriler, tanim: null, simdi: new Date(), kimlik: { proje: '', klasorler: [] } }, new Uint8Array()).p.program.kayitlar
}

export async function projeRaporu(asil: ProjeRaporuGirdisi, kaynaklar: ProjeRaporuKaynaklari): Promise<Uint8Array> {
  const { veri: veriler, cevrildi } = genisleriCevir(asil.veriler)
  const girdi = { ...asil, veriler }
  const { kitap, p } = kitapKur(girdi, kaynaklar.logoPng)
  p.program.yaz(kitap, girdi.kimlik, girdi.veriler, girdi.simdi)
  const dosya = await kitap.xlsx.writeBuffer()
  return new Uint8Array(cevrildi ? genisleriGeriKoy(Buffer.from(dosya)) : dosya)
}

function kitapKur(girdi: ProjeRaporuGirdisi, logoPng: Uint8Array): { kitap: ExcelJS.Workbook; p: ProjeRaporuVerisi } {
  const kitap = new ExcelJS.Workbook()
  kitap.created = kitap.modified = girdi.simdi
  const o = ozetAlanlari(girdi.veriler, girdi.tanim)
  const ad = typeof o.urun_adi === 'string' && o.urun_adi.trim() !== '' ? o.urun_adi.trim() : '—'
  const p: ProjeRaporuVerisi = {
    veriler: girdi.veriler, tanim: girdi.tanim, ad, simdi: girdi.simdi, bugun: isoGun(girdi.simdi),
    logo: kitap.addImage({ base64: Buffer.from(logoPng).toString('base64'), extension: 'png' }),
    genel: o.genel_ilerleme, milestone: o.pm_ilerlemesi, program: new ProgramBilgisi(), kapanmis: typeof o.durum === 'string' && KAPANMIS.includes(o.durum)
  }
  const hesap = hesapPlani(p)
  const kart = kartSayfasi(kitap, p, hesap)
  gorevlerSayfasi(kitap, p, kart)
  tedarikSayfasi(kitap, p, kart)
  hesap.yaz(kitap, kart.durum)
  return { kitap, p }
}
