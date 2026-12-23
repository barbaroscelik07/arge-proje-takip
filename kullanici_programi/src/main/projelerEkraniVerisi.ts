import { kartUstBolumu, kisiListesiniOku, milestoneTanimiOku, type MilestoneTanimi, PROJE_TURLERI, projeAyrintisi, VARSAYILAN_KISI_LISTESI } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeAyrintisi, ArayuzProjeKarti, FiltreSecenekleri } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeOku, type VeriOrtami } from './veriIsleyicileri'

// F2-27: Projeler ekranının ana süreçte hazırlanan verileri: seçilen projenin özeti ve filtre seçenekleri. F2-33: proje kartı.

const yerelGun = (t: Date): string => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`

// Projenin bölüm verileri. Proje ağ yoksa yerel kopyadan okunur; programın bekleyen kaydı ve kullanıcının az önce
// düzenlediği, kaydı henüz yapılmamış değerler de görünür (F2-29).
// Milestone tanımı okunamazsa (ör. ağ yok) null döner.
async function projeVerileri(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<{ veriler: Record<string, unknown>; tanim: MilestoneTanimi | null; bugun: string } | { hata: string }> {
  const p = await projeOku(o, kimlik)
  okundu?.(p)
  if (p.hata !== undefined) return { hata: p.hata }
  const tanim = await milestoneTanimiOku(o.agYolu).catch(() => null)
  const veriler = Object.fromEntries(Object.entries(p.bolumler).map(([bolum, b]) => [bolum, oto?.tutulanVeri(kimlik, bolum) ?? b.esas?.veri]))
  return { veriler, tanim, bugun: yerelGun(o.simdi?.() ?? new Date()) }
}

// Seçilen projenin özeti.
export async function projeAyrintisiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit): Promise<ArayuzProjeAyrintisi> {
  const p = await projeVerileri(o, kimlik, oto)
  return 'hata' in p ? p : projeAyrintisi(p.veriler, p.tanim, p.bugun)
}

// F2-33: Açılan proje kartı. okundu: okunan proje (bozuk dosya uyarısı için; F2-23).
export async function projeKartiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<ArayuzProjeKarti> {
  const p = await projeVerileri(o, kimlik, oto, okundu)
  return 'hata' in p ? p : { ust: kartUstBolumu(p.veriler, p.tanim, p.bugun) }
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
