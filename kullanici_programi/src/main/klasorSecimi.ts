import { klasoruIncele } from '@arge/veri'
import type { KlasorSorusu, KlasorYaniti } from '../kopru'

// F4-39: Ortak klasörün seçilmesi (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 2–4). Karar verilene kadar seçilen
// klasöre ve bağlantı ayarına hiçbir şey yazılmaz; burada yalnızca okunur ve sorulur, kararı baglantiAyari.ts saklar.
export interface KlasorKarari {
  agYolu: string
  kal?: true // yakınında projeler bulunduğu halde kullanıcı bu klasörü seçti: açılışta yeniden sorulmaz
}
type Soru = Exclude<KlasorSorusuIcerigi, { tur: 'bakiliyor' | 'degistir' }>
type KlasorSorusuIcerigi = KlasorSorusu extends infer S ? (S extends { no: number } ? Omit<S, 'no'> : never) : never

// Ekranda görünen soru. Ekran sorunun numarasıyla yanıtlar; önceki sorunun geç gelen yanıtı kullanılmaz.
export class KlasorSoruKutusu {
  private no = 0
  private acik: { soru: KlasorSorusu; yanitla: (y: KlasorYaniti) => void } | null = null
  constructor(private readonly degisti: () => void = () => undefined) {}

  soru(): KlasorSorusu | null {
    return this.acik?.soru ?? null
  }

  sor(icerik: KlasorSorusuIcerigi): Promise<KlasorYaniti> {
    return new Promise((r) => {
      this.acik = { soru: { ...icerik, no: ++this.no } as KlasorSorusu, yanitla: r }
      this.degisti()
    })
  }

  birak(): void {
    this.acik = null
    this.degisti()
  }

  yanitla(no: number, yanit: KlasorYaniti): void {
    const { acik } = this
    if (acik?.soru.no !== no) return
    if (yanit.tur === 'degistir' && acik.soru.tur !== 'degistir') return // F4-40
    if (yanit.tur === 'kullan' && !(acik.soru.tur === 'yakinda' && acik.soru.adaylar.some((a) => a.yol === yanit.yol))) return
    this.birak()
    acik.yanitla(yanit)
  }
}

export interface KlasorSecici {
  yoluSor: () => Promise<string | null> // klasör seçme penceresi
  kutu: Pick<KlasorSoruKutusu, 'sor' | 'birak'>
}

// Klasörü sorar, seçileni denetler, gerekirse sorar. null: kullanıcı vazgeçti ya da pencereyi kapattı; hiçbir şey değişmez.
// ilk: ilk gösterilecek soru (açılışta); yoksa klasör seçme penceresiyle başlanır.
export async function klasorSec({ yoluSor, kutu }: KlasorSecici, ilk: Soru | null = null): Promise<KlasorKarari | null> {
  let soru = ilk
  let yakindaVar = false // boş klasör sorusuna yakındaki projelerin penceresinden gelindi
  for (;;) {
    const y: KlasorYaniti = soru === null ? { tur: 'baska' } : await kutu.sor(soru)
    if (y.tur === 'kapat') return null
    if (y.tur === 'kullan') return { agYolu: y.yol }
    if (soru !== null && (y.tur === 'kal' || (y.tur === 'bos' && soru.tur === 'bos'))) return { agYolu: soru.yol, ...(y.tur === 'kal' || yakindaVar ? { kal: true } : {}) }
    if (soru !== null && y.tur === 'bos') {
      soru = { tur: 'bos', yol: soru.yol }
      yakindaVar = true
      continue
    }
    const yol: string | undefined = y.tur === 'yeniden' ? soru?.yol : (await yoluSor())?.trim()
    if (!yol) {
      if (soru === null) return null
      continue // klasör seçilmedi: soru yeniden gösterilir
    }
    const kapatildi = kutu.sor({ tur: 'bakiliyor', yol }).then(() => null)
    const bulgu = await Promise.race([klasoruIncele(yol), kapatildi])
    if (bulgu === null) return null
    kutu.birak()
    yakindaVar = false
    if (bulgu.durum === 'proje var' || bulgu.durum === 'hazırlanmış') return { agYolu: yol }
    if (bulgu.durum === 'yakında') soru = { tur: 'yakinda', yol, adaylar: bulgu.adaylar }
    else soru = { tur: bulgu.durum === 'boş' ? 'bos' : 'okunamadi', yol }
  }
}
