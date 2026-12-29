import { klasordekiProjeSayisi } from '@arge/veri'
import type { KlasorDegistirmeSonucu } from '../kopru'
import { klasorSec, type KlasorKarari, type KlasorSecici } from './klasorSecimi'
import { yolAnahtari } from './yerelBilgi'

// F4-40: Kişisel Ayarlar'dan ortak klasörü değiştirme (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 6). Seçilen
// klasör açılıştaki denetimden geçer (F4-39), sonra onay istenir. Onaylanınca yol saklanır ve program yeniden açılır: eski klasörün
// gönderilememiş değişiklikleri, açılışta kimliği farklı klasöre bağlanınca ayrılır (F4-16). Klasörlerin içindekilere dokunulmaz.
export interface KlasorDegistirmeAyari {
  simdiki: string | null // kullanılan yol
  secici: KlasorSecici
  bekleyenSayisi: () => Promise<number> // göndermeyi dener; eski klasöre yine de yazılamamış değişikliklerin sayısı döner
  sakla: (karar: KlasorKarari) => Promise<void>
  yenidenAc: () => void
}

export async function klasoruDegistir({ simdiki, secici, bekleyenSayisi, sakla, yenidenAc }: KlasorDegistirmeAyari): Promise<KlasorDegistirmeSonucu> {
  const karar = await klasorSec(secici)
  if (karar === null || (simdiki !== null && yolAnahtari(karar.agYolu) === yolAnahtari(simdiki))) return 'değişmedi'
  const kapatildi = secici.kutu.sor({ tur: 'bakiliyor', yol: karar.agYolu }).then(() => null)
  const sayilar = await Promise.race([Promise.all([klasordekiProjeSayisi(karar.agYolu).catch(() => 0), bekleyenSayisi()]), kapatildi])
  if (sayilar === null) return 'değişmedi'
  const yanit = await secici.kutu.sor({ tur: 'degistir', yol: karar.agYolu, projeSayisi: sayilar[0], bekleyen: sayilar[1] })
  if (yanit.tur !== 'degistir') return 'değişmedi'
  try {
    await sakla(karar)
  } catch {
    return 'yazılamadı'
  }
  yenidenAc()
  return 'değişti'
}
