import { bilgiAlaniDegeri } from './bilgiBolumleri'
import { projeIlerlemesi, type IlerlemeSayilari } from './ilerleme'
import { milestoneHesabi, type MilestoneHesabi } from './milestoneHesabi'
import type { MilestoneTanimi } from './milestoneTanimi'
import { etkinMaddeAdlari, type OzetIlerlemesi } from './ozetIcerigi'
import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-33: Proje kartının üst bölümü (A4). İlerlemeler F2-18'in, Milestone sonuçları F2-19'un işlevinden gelir; ekran
// hesap yapmaz (E6).
export interface KartGenelBilgisi {
  urunAdi: unknown
  durum: unknown
  oncelik: unknown
  doz: unknown
  farmasotikForm: unknown
  baslangicTarihi: unknown
  hedefBitisTarihi: unknown
}

export interface KartUstBolumu extends KartGenelBilgisi {
  etkinMaddeler: string[]
  genelIlerleme: Pick<IlerlemeSayilari, 'tamamlanan' | 'uygulanabilir' | 'uygulanamaz' | 'yuzde'>
  // Milestone tanımı okunamadıysa ikisi de null. eslestirilmemis: bağlı görevi olmayan adım sayısı (BT-027).
  pmIlerlemesi: (OzetIlerlemesi & { eslestirilmemis: number }) | null
  siradakiAdim: MilestoneHesabi['siradakiAdim']
}

export function kartGenelBilgisi(genelVerisi: unknown): KartGenelBilgisi {
  const genel = (alan: string): unknown => bilgiAlaniDegeri(genelVerisi, 'genel', alan)
  return {
    urunAdi: genel('urun_adi'),
    durum: genel('durum'),
    oncelik: genel('oncelik'),
    doz: genel('doz'),
    farmasotikForm: genel('farmasotik_form'),
    baslangicTarihi: genel('baslangic_tarihi'),
    hedefBitisTarihi: genel('hedef_bitis_tarihi')
  }
}

// veriler: bölüm adı → bölümün esas verisi. bugun: "YYYY-AA-GG".
export function kartUstBolumu(veriler: Partial<Record<string, unknown>>, milestone: MilestoneTanimi | null, bugun: string): KartUstBolumu {
  const gorevler = veriler.gorevler as Partial<ProjeGorevleriVerisi> | undefined
  const { tamamlanan, uygulanabilir, uygulanamaz, yuzde } = projeIlerlemesi(gorevler)
  const pm = milestone === null ? null : milestoneHesabi(milestone, gorevler, bugun)
  return {
    ...kartGenelBilgisi(veriler.genel),
    etkinMaddeler: etkinMaddeAdlari(veriler.etkin_madde),
    genelIlerleme: { tamamlanan, uygulanabilir, uygulanamaz, yuzde },
    pmIlerlemesi: pm === null ? null : { tamamlanan: pm.tamamlanan, uygulanabilir: pm.uygulanabilir, yuzde: pm.yuzde, eslestirilmemis: pm.adimlar.filter((a) => a.durum === 'Eşleştirilmemiş').length },
    siradakiAdim: pm?.siradakiAdim ?? null
  }
}
