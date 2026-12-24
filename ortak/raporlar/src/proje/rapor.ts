import ExcelJS from 'exceljs'
import { ozetAlanlari, type MilestoneTanimi, type OzetIlerlemesi } from '../../../veri/src/index.js'
import { isoGun, KAPANMIS } from '../durum/veri.js'
import { gorevlerSayfasi } from './gorevler.js'
import { tedarikSayfasi } from './tedarik.js'

// F4-03: Proje Raporu (Excel). Dosya baştan üretilir (H1); hücrelerde formül yoktur, raporun alındığı andaki değerler
// durur. Dosyayı diske yazmak çağıranın işidir.

export interface ProjeRaporuGirdisi {
  veriler: Record<string, unknown> // projenin bölümleri: bölüm → verisi
  tanim: MilestoneTanimi | null // okunamadıysa null: Milestone ilerlemesi "—"
  simdi: Date
}

export interface ProjeRaporuKaynaklari {
  logoPng: Uint8Array // ortak/arayuz/logo/arge_logo_1200.png
}

// Sayfaların ortak verisi.
export interface ProjeRaporuVerisi {
  veriler: Record<string, unknown>
  ad: string
  simdi: Date
  bugun: string
  logo: number // kitaptaki resmin numarası
  genel: OzetIlerlemesi
  milestone: OzetIlerlemesi | null
  kapanmis: boolean // Tamamlandı ya da İptal edildi: geciken tarih kırmızı yazılmaz
}

export async function projeRaporu(girdi: ProjeRaporuGirdisi, kaynaklar: ProjeRaporuKaynaklari): Promise<Uint8Array> {
  const kitap = new ExcelJS.Workbook()
  kitap.created = kitap.modified = girdi.simdi
  const o = ozetAlanlari(girdi.veriler, girdi.tanim)
  const ad = typeof o.urun_adi === 'string' && o.urun_adi.trim() !== '' ? o.urun_adi.trim() : '—'
  const p: ProjeRaporuVerisi = {
    veriler: girdi.veriler, ad, simdi: girdi.simdi, bugun: isoGun(girdi.simdi),
    logo: kitap.addImage({ base64: Buffer.from(kaynaklar.logoPng).toString('base64'), extension: 'png' }),
    genel: o.genel_ilerleme, milestone: o.pm_ilerlemesi, kapanmis: typeof o.durum === 'string' && KAPANMIS.includes(o.durum)
  }
  gorevlerSayfasi(kitap, p)
  tedarikSayfasi(kitap, p)
  return new Uint8Array(await kitap.xlsx.writeBuffer())
}
