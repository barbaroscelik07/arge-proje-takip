import { join } from 'node:path'
import { kisiListesiniOku, kisiyiBul, milestoneTanimKaydiniOku, type KisiListesi, type KisiRolu, type MilestoneTanimi, PROJE_TURLERI, projeAyrintisi, type ProjeOzeti, VARSAYILAN_KISI_LISTESI, yerelKopyayaEkle } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeAyrintisi, FiltreSecenekleri } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { yerelOzetListesi } from './ozetOkuyucu'
import { projeOku, projeyiHizliOku, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F2-27: Projeler ekranının ana süreçte hazırlanan verileri: seçilen projenin özeti ve filtre seçenekleri.

export const yerelGun = (t: Date): string => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`

// Projenin bölüm verileri. Proje ağ yoksa yerel kopyadan okunur; programın bekleyen kaydı ve kullanıcının az önce
// düzenlediği, kaydı henüz yapılmamış değerler de görünür (F2-29).
// Milestone tanımı okunamazsa (ör. ağ yok) null döner.
export interface ProjeVerileri {
  bolumler: Record<string, { dayanak: string; veri: unknown }> // dayanak: verinin dayandığı kaydın adı
  veriler: Record<string, unknown>
  okunamayanVar: boolean
  cakismaVar: boolean
  tanim: MilestoneTanimi | null
  bugun: string
}
export async function projeVerileri(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<ProjeVerileri | { hata: string }> {
  const tanim = agdanTanim(o) // F2-52: projeyle birlikte okunur
  const p = await projeOku(o, kimlik)
  okundu?.(p)
  return verileriKur(o, p, tanim, oto)
}

// F2-52: Kartın ilk gösterimi (projeyiHizliOku). Yerelden okunduysa Milestone tanımı da ağ beklenmeden gelir: bu oturumda
// bilinen tanım, yoksa yerel kopyası (o da yoksa varsayılan tanım).
export async function projeVerileriniHizliOku(o: VeriOrtami, kimlik: string, oto: OtomatikKayit | undefined, bilinenTanim: MilestoneTanimi | null): Promise<ProjeVerileri | { hata: string }> {
  const p = await projeyiHizliOku(o, kimlik)
  const yerelTanim = async (): Promise<MilestoneTanimi | null> => bilinenTanim ?? (await milestoneTanimKaydiniOku(yerelKopyaKlasoru(o)))?.tanim ?? null
  return verileriKur(o, p, p.yereldenOkundu ? yerelTanim() : agdanTanim(o), oto)
}

async function verileriKur(o: VeriOrtami, p: ArayuzProje, tanimOkumasi: Promise<MilestoneTanimi | null>, oto?: OtomatikKayit): Promise<ProjeVerileri | { hata: string }> {
  if (p.hata !== undefined) return { hata: p.hata }
  // Tutulan değişiklik hemen alınır: Milestone tanımı okunurken kaydı bitebilir.
  const bolumler: ProjeVerileri['bolumler'] = {}
  for (const [bolum, { esas }] of Object.entries(p.bolumler)) {
    const t = oto?.tutulan(p.kimlik, bolum)
    if (typeof t?.dayanak === 'string') bolumler[bolum] = { dayanak: t.dayanak, veri: t.veri }
    else if (esas !== null) bolumler[bolum] = { dayanak: esas.ad, veri: esas.veri }
  }
  const tanim = await tanimOkumasi
  const veriler = Object.fromEntries(Object.entries(bolumler).map(([bolum, b]) => [bolum, b.veri]))
  return { bolumler, veriler, okunamayanVar: p.okunamayanBolumler.length > 0, cakismaVar: Object.values(p.bolumler).some((b) => b.cakismaVar), tanim, bugun: yerelGun(o.simdi?.() ?? new Date()) }
}

// Ağdaki Milestone tanımı; okunan kaydın yerel kopyası da saklanır (kart sonraki açılışta ağı beklemesin; F2-52).
const saklananTanimlar = new WeakMap<VeriOrtami, string>()
async function agdanTanim(o: VeriOrtami): Promise<MilestoneTanimi | null> {
  const t = await milestoneTanimKaydiniOku(o.agYolu)
  if (t?.kayit !== undefined && saklananTanimlar.get(o) !== t.ad) {
    saklananTanimlar.set(o, t.ad)
    void yerelKopyayaEkle(join(yerelKopyaKlasoru(o), 'sistem'), t.ad, t.kayit)
  }
  return t?.tanim ?? null
}

// Seçilen projenin özeti.
export async function projeAyrintisiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit): Promise<ArayuzProjeAyrintisi> {
  const p = await projeVerileri(o, kimlik, oto)
  return 'hata' in p ? p : projeAyrintisi(p.veriler, p.tanim, p.bugun)
}

// F2-51: Listedeki kişi yalnızca kendi rolünün alanında önerilir (TASARIM.md "Kişi listesi"). Analist alanında ayrıca
// projelerde analist olarak yazılmış adlar önerilir; listede başka rolü olan kişi orada önerilmez.
function secenekleriKur(liste: KisiListesi, yazilmisAnalistler: readonly string[]): FiltreSecenekleri {
  const roldekiler = (rol: KisiRolu): string[] => liste.kisiler.filter((k) => k.rol === rol).map((k) => k.ad)
  const listedeOlmayanlar = yazilmisAnalistler.filter((ad) => ad !== '' && kisiyiBul(ad, liste) === null)
  return {
    turler: [...PROJE_TURLERI],
    kisiler: liste.kisiler.map((k) => k.ad),
    roller: {
      formulasyon_sorumlusu: roldekiler('Formülasyon sorumlusu'),
      analitik_sorumlusu: roldekiler('Analitik sorumlusu'),
      analist: [...new Set([...roldekiler('Analist'), ...listedeOlmayanlar])].sort((a, b) => a.localeCompare(b, 'tr-TR'))
    }
  }
}

export const varsayilanFiltreSecenekleri = (): FiltreSecenekleri => secenekleriKur(VARSAYILAN_KISI_LISTESI, [])

// Kişi listesi okunamazsa (ör. ağ yok) varsayılan liste kullanılır.
export async function filtreSecenekleri(o: VeriOrtami): Promise<FiltreSecenekleri> {
  const [liste, ozetler] = await Promise.all([kisiListesiniOku(o.agYolu).catch(() => VARSAYILAN_KISI_LISTESI), yerelOzetListesi(o.yerelKok)])
  return secenekleriKur(
    liste,
    ozetler.map(({ ozet }) => (ozet as Partial<ProjeOzeti> | null)?.analist).map((ad) => (typeof ad === 'string' ? ad.trim() : ''))
  )
}
