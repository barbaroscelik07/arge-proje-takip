import { kisiListesiniOku, milestoneTanimiOku, PROJE_TURLERI, projeAyrintisi, VARSAYILAN_KISI_LISTESI } from '@arge/veri'
import type { ArayuzProjeAyrintisi, FiltreSecenekleri } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeOku, type VeriOrtami } from './veriIsleyicileri'

// F2-27: Projeler ekranının ana süreçte hazırlanan verileri: seçilen projenin özeti ve filtre seçenekleri.

const yerelGun = (t: Date): string => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`

// Seçilen projenin özeti. Proje, proje kartındaki gibi okunur (ağ yoksa yerel kopyadan; programın bekleyen kaydı dahil).
// Tabloda az önce düzenlenmiş, kaydı henüz yapılmamış değerler de görünür (F2-29).
// Milestone tanımı okunamazsa (ör. ağ yok) faz ve adım blokları null döner.
export async function projeAyrintisiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit): Promise<ArayuzProjeAyrintisi> {
  const p = await projeOku(o, kimlik)
  if (p.hata !== undefined) return { hata: p.hata }
  const tanim = await milestoneTanimiOku(o.agYolu).catch(() => null)
  return projeAyrintisi(Object.fromEntries(Object.entries(p.bolumler).map(([bolum, b]) => [bolum, oto?.tutulanVeri(kimlik, bolum) ?? b.esas?.veri])), tanim, yerelGun(o.simdi?.() ?? new Date()))
}

export const varsayilanFiltreSecenekleri = (): FiltreSecenekleri => ({ turler: [...PROJE_TURLERI], kisiler: VARSAYILAN_KISI_LISTESI.kisiler.map((k) => k.ad) })

// Kişi listesi okunamazsa (ör. ağ yok) varsayılan liste kullanılır.
export async function filtreSecenekleri(o: VeriOrtami): Promise<FiltreSecenekleri> {
  const varsayilan = varsayilanFiltreSecenekleri()
  const kisiler = await kisiListesiniOku(o.agYolu).then(
    (l) => l.kisiler.map((k) => k.ad),
    () => varsayilan.kisiler
  )
  return { ...varsayilan, kisiler }
}
