import { bilgiAlaniDegeri } from './bilgiBolumleri'
import { fazIlerlemeleri, milestoneHesabi, siradakiAdimlar, type FazIlerlemesi, type SiradakiAdim } from './milestoneHesabi'
import type { MilestoneTanimi } from './milestoneTanimi'
import { etkinMaddeAdlari } from './ozetIcerigi'
import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-27: Projeler ekranında seçilen projenin özeti (A4; BT-030): Genel bilgiler (Bilgiler › Genel Proje Bilgileri ve
// Etkin Madde sekmesinden), Milestone fazları (faz başına tamamlanan / uygulanabilir) ve Sıradaki adımlar (ilk 3
// tamamlanmamış adım). Milestone sonuçları F2-19 hesabından gelir; ekran hesap yapmaz.
export const AYRINTI_ADIM_SAYISI = 3

export interface ProjeAyrintisi {
  etkinMaddeler: string[]
  doz: unknown
  farmasotikForm: unknown
  baslangicTarihi: unknown
  hedefBitisTarihi: unknown
  oncelik: unknown
  fazlar: FazIlerlemesi[] | null // Milestone tanımı okunamadıysa null
  siradakiAdimlar: SiradakiAdim[] | null
}

// veriler: bölüm adı → bölümün esas verisi. bugun: "YYYY-AA-GG".
export function projeAyrintisi(veriler: Partial<Record<string, unknown>>, milestone: MilestoneTanimi | null, bugun: string): ProjeAyrintisi {
  const genel = (alan: string): unknown => bilgiAlaniDegeri(veriler.genel, 'genel', alan)
  const hesap = milestone === null ? null : milestoneHesabi(milestone, veriler.gorevler as Partial<ProjeGorevleriVerisi> | undefined, bugun)
  return {
    etkinMaddeler: etkinMaddeAdlari(veriler.etkin_madde),
    doz: genel('doz'),
    farmasotikForm: genel('farmasotik_form'),
    baslangicTarihi: genel('baslangic_tarihi'),
    hedefBitisTarihi: genel('hedef_bitis_tarihi'),
    oncelik: genel('oncelik'),
    fazlar: hesap === null ? null : fazIlerlemeleri(milestone!, hesap),
    siradakiAdimlar: hesap === null ? null : siradakiAdimlar(hesap.adimlar).slice(0, AYRINTI_ADIM_SAYISI)
  }
}
