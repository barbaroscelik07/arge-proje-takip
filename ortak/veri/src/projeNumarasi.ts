import { join } from 'node:path'
import { hataKodu, klasorListesi } from './agIslemi'
import { bolumuOku } from './bolumOkuma'
import { bolumAdlari } from './projeOkuma'

// F1-18a: Proje numarası kuralı (TASARIM.md "Proje numarası kuralı", BT-014, BT-015). Numara yeniden kullanılmaz:
// yeni numara projeler\, cop_kutusu\ ve ozetler\ içindeki numaralar ile sistem\ altındaki son_proje_no kaydının en
// büyüğünün bir fazlasıdır. Henüz olmayan kaynak 0 sayılır (olmayanlar'da da döner; F2-48). Var olduğu halde okunamayan bir kaynak varsa numara verilmez.
// Kullanıcı programı son_proje_no kaydını yalnızca okur (kaydı Kontrol Paneli kalıcı silmeden önce yazar).

const PROJE_KALIBI = /^P-(\d+)$/
// Klasör ve dosya adlarının başındaki numara (ör. çöp kutusunda adın sonuna ek gelirse de numara okunur). Numara
// yeniden kullanılmadığı için fazla saymak zararsızdır; eksik saymak zararlıdır.
const AD_BASI_KALIBI = /^P-(\d+)(?!\d)/

export const SON_PROJE_NO_BOLUMU = 'son_proje_no'
export interface SonProjeNoVerisi {
  no: number // kalıcı silmeden önceki en büyük proje numarası
}

export type NumaraKaynagi = 'projeler' | 'cop_kutusu' | 'ozetler' | 'son_proje_no'

export type ProjeNumarasiSonucu =
  | { durum: 'bulundu'; no: number; enBuyukler: Record<NumaraKaynagi, number>; olmayanlar?: string[] } // olmayanlar: ortak klasörde bulunmayan klasörler
  | { durum: 'okunamadı'; kaynaklar: { kaynak: NumaraKaynagi; hata: string }[] } // hata: yalnızca kod, yol yok (DENETIM F6)

// Numara en az 4 haneli yazılır (P-0001); 9999'dan sonra hane sayısı artar.
export function projeKimligi(no: number): string {
  return `P-${String(no).padStart(4, '0')}`
}

const numara = (e: RegExpExecArray | null): number | null => {
  if (e === null) return null
  const no = Number(e[1])
  return Number.isSafeInteger(no) && no > 0 ? no : null
}

// Tam olarak P-<no> biçimindeki ad (proje klasörü, özet bölümü).
export function projeNumarasi(ad: string): number | null {
  return numara(PROJE_KALIBI.exec(ad))
}

// Adın başındaki P-<no> (projeler\ ve cop_kutusu\ girdileri için).
export function adinProjeNumarasi(ad: string): number | null {
  return numara(AD_BASI_KALIBI.exec(ad))
}

export function sonProjeNoGecerli(veri: unknown): veri is SonProjeNoVerisi {
  const no = (veri as Partial<SonProjeNoVerisi> | null)?.no
  return typeof no === 'number' && Number.isSafeInteger(no) && no >= 0
}

// son_proje_no bölümünün en büyük değeri. Kayıt çakışmasında büyük olan alınır (kural 4): bütün geçerli kayıtların
// en büyüğü. Okunamayan kayıt (bozuk dosya ya da geçersiz değer), okunan en yeni kayıt kadar ya da ondan daha yeni
// (n'i eşit ya da daha büyük) ise bölüm okunamadı sayılır; çünkü o kayıt daha büyük bir numara taşıyor olabilir (aynı
// n'deki kayıtlar çakışan kayıtlardır, kural 4: büyük olan alınır; 1. ret, DEN-70). Kontrol Paneli daha yeni geçerli
// bir kayıt yazınca bu durum kendiliğinden kalkar (bozuk dosya silinmez, F1-16). Daha eski okunamayan kayıt engellemez.
async function sonProjeNo(sistem: string, adlar: string[] | null): Promise<number> {
  if (adlar === null || !bolumAdlari(adlar).includes(SON_PROJE_NO_BOLUMU)) return 0
  const s = await bolumuOku(sistem, SON_PROJE_NO_BOLUMU)
  let enBuyuk = 0
  let okunanEnYeniN = 0
  let okunamayanEnYeniN = 0
  for (const o of s.kayitlar.values()) {
    if (sonProjeNoGecerli(o.kayit.veri)) {
      enBuyuk = Math.max(enBuyuk, o.kayit.veri.no)
      okunanEnYeniN = Math.max(okunanEnYeniN, o.kayit.n)
    } else okunamayanEnYeniN = Math.max(okunamayanEnYeniN, o.kayit.n)
  }
  for (const ad of s.bozuklar) {
    const n = Number(/_r([1-9][0-9]*)_[0-9a-f]{8}\.dat$/.exec(ad)?.[1] ?? Infinity)
    okunamayanEnYeniN = Math.max(okunamayanEnYeniN, n)
  }
  if (okunamayanEnYeniN > 0 && okunamayanEnYeniN >= okunanEnYeniN) {
    throw Object.assign(new Error('son_proje_no okunamadı'), { code: okunanEnYeniN === 0 ? 'KAYIT_OKUNAMADI' : 'EN_YENI_KAYIT_OKUNAMADI' })
  }
  return enBuyuk
}

export async function siradakiProjeNumarasi(kok: string): Promise<ProjeNumarasiSonucu> {
  const enBuyukler: Record<NumaraKaynagi, number> = { projeler: 0, cop_kutusu: 0, ozetler: 0, son_proje_no: 0 }
  const kaynaklar: { kaynak: NumaraKaynagi; hata: string }[] = []
  const oku = async (kaynak: NumaraKaynagi, f: () => Promise<number>): Promise<void> => {
    try {
      enBuyukler[kaynak] = await f()
    } catch (e) {
      kaynaklar.push({ kaynak, hata: hataKodu(e) })
    }
  }
  const enBuyukAd = (adlar: string[] | null, cozumle: (ad: string) => number | null): number =>
    Math.max(0, ...(adlar ?? []).map((ad) => cozumle(ad) ?? 0))
  const olmayanlar: string[] = []
  const listele = async (klasor: string): Promise<string[] | null> => {
    const adlar = await klasorListesi(kok, [klasor])
    if (adlar === null) olmayanlar.push(klasor)
    return adlar
  }
  await Promise.all([
    oku('projeler', async () => enBuyukAd(await listele('projeler'), adinProjeNumarasi)),
    oku('cop_kutusu', async () => enBuyukAd(await listele('cop_kutusu'), adinProjeNumarasi)),
    oku('ozetler', async () => {
      const adlar = await listele('ozetler')
      return enBuyukAd(adlar === null ? null : bolumAdlari(adlar), projeNumarasi)
    }),
    oku('son_proje_no', async () => sonProjeNo(join(kok, 'sistem'), await listele('sistem')))
  ])
  const sira: readonly NumaraKaynagi[] = ['projeler', 'cop_kutusu', 'ozetler', 'son_proje_no']
  if (kaynaklar.length > 0) return { durum: 'okunamadı', kaynaklar: kaynaklar.sort((a, b) => sira.indexOf(a.kaynak) - sira.indexOf(b.kaynak)) }
  return { durum: 'bulundu', no: Math.max(...Object.values(enBuyukler)) + 1, enBuyukler, ...(olmayanlar.length === 0 ? {} : { olmayanlar: olmayanlar.sort() }) }
}
