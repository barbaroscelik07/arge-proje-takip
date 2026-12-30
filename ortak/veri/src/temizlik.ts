import type { BolumOkumaSonucu } from './bolumOkuma'
import { BILGI_DOSYALARI } from './bilgiBolumleri'
import { cakismalariBul } from './cakismaBulma'
import { COP_BOLUMU } from './copKutusu'
import { ortakDayanak } from './ortakDayanak'
import { projeNumarasi } from './projeNumarasi'
import { donusumYedekleri, semaDenetimi } from './semaSurumu'

// F1-10, F5-34: Hangi eski kayıtlar silinir (TASARIM.md "Otomatik temizlik" 2–4; "Kilitsiz kayıt yöntemi" 6; DENETIM D4). Burada
// hiçbir dosya silinmez; silme otomatikTemizlik.ts'tedir.
export interface TemizlikKurali {
  revizyon: number // bölümün son bu kadar revizyonu kalır (esas dahil)
  gun: number // son bu kadar günün kayıtları kalır (kaydın içindeki tarihe göre)
}
const SIK_YAZILAN: TemizlikKurali = { revizyon: 5, gun: 2 } // özetler ve geçmiş
const OTEKI: TemizlikKurali = { revizyon: 10, gun: 30 }
const PROJE_BOLUMU = new Set<string>([...BILGI_DOSYALARI, 'etkin_madde', 'tedarik', 'gorevler', 'dokumanlar', COP_BOLUMU])

// Bölümün kuralı; programın tanımadığı bölümde null (hiçbir dosyasına dokunulmaz).
export function temizlikKurali(klasor: 'ozetler' | 'projeler', bolum: string): TemizlikKurali | null {
  if (klasor === 'ozetler') return projeNumarasi(bolum) === null ? null : SIK_YAZILAN
  if (/^gecmis_\d{4}$/.test(bolum)) return SIK_YAZILAN
  return PROJE_BOLUMU.has(bolum) ? OTEKI : null
}

// Birleştirilmemiş dallar yüzünden korunacak kayıtlar: dalların bütün kayıtları, ortak dayanak adayları ve en alttaki adayın
// n'inden (altSinirN) yukarıdaki her kayıt. Dal yoksa altSinirN 0'dır. Ortak dayanağı bulunamayan dal varsa kopukDal döner.
export function dalKorumasi(sonuc: BolumOkumaSonucu): { korunan: Set<string>; altSinirN: number } | { kopukDal: string } {
  const korunan = new Set<string>()
  let altSinirN = 0
  const c = cakismalariBul(sonuc)
  for (const ad of c.cakisanlar) korunan.add(ad)
  for (const uc of c.dalUclari) {
    const o = ortakDayanak(sonuc, sonuc.esas!.ad, uc)
    if (o.adaylar.length === 0) return { kopukDal: uc }
    for (const a of o.adaylar) {
      korunan.add(a)
      const n = sonuc.kayitlar.get(a)!.kayit.n
      altSinirN = altSinirN === 0 ? n : Math.min(altSinirN, n)
    }
  }
  return { korunan, altSinirN }
}

// Silinecek kayıtlar, silinme sırasıyla (en eskiden yeniye). İki koşul birlikte aranır: kayıt son "revizyon" revizyondan değildir ve
// "gun" günden eskidir. Kalan en eski kaydın altındakiler silinir; ondan yeni olanlar koşulları dolsa da kalır. Böylece kalan her kaydın
// esasa giden zinciri tamdır ve hiçbir kayıt kopup çakışma gibi görünmez. Şunlar silinmez:
// - esas; birleştirilmemiş dallar, ortak dayanak adayları (F1-07) ve bunlardan esasa kadar her kayıt (dalKorumasi),
// - dönüşüm yedekleri (F1-15); bunların altında ve üstünde kalanlar silinebilir (kopuk kalan yedek çakışma sayılmaz),
// - bozuk kayıtlar: geçerli kayıt sayılmadıkları için listeye hiç girmezler.
// Bölüm programdan yeni şemalıysa (F1-13) ya da bir dalın ortak dayanağı bulunamıyorsa hiçbir şey silinmez (atlandi: nedeni).
export function silinecekKayitlar(s: BolumOkumaSonucu, kural: TemizlikKurali, simdi: Date, programSemasi?: number): { silinecekler: string[]; atlandi?: string } {
  if (s.esas === null) return { silinecekler: [] }
  if (semaDenetimi(s, programSemasi) !== null) return { silinecekler: [], atlandi: 'YENI_SEMA' }
  const dallar = dalKorumasi(s)
  if ('kopukDal' in dallar) return { silinecekler: [], atlandi: 'KOPUK_DAL' }
  const enYeniN = s.esas.kayit.n
  const enEski = simdi.getTime() - kural.gun * 86_400_000
  const yedekler = new Set(donusumYedekleri(s))
  let kalanN = enYeniN
  for (const { ad, kayit } of s.kayitlar.values()) {
    const kalir = enYeniN - kayit.n < kural.revizyon || !(Date.parse(kayit.tarih) < enEski) || dallar.korunan.has(ad)
    if (kalir && !yedekler.has(ad)) kalanN = Math.min(kalanN, kayit.n)
  }
  const silinecekler = [...s.kayitlar.values()].filter(({ ad, kayit }) => kayit.n < kalanN && !yedekler.has(ad))
  return { silinecekler: silinecekler.sort((a, b) => a.kayit.n - b.kayit.n || (a.ad < b.ad ? -1 : 1)).map((x) => x.ad) }
}
