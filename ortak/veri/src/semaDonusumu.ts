import { bakimDenetimi, type BakimModu } from './bakimModu'
import type { BolumOkumaSonucu } from './bolumOkuma'
import { farkliAlanlar } from './birlestirme'
import { cakismalariBul } from './cakismaBulma'
import { VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'

// F1-14: Şema dönüşümü (TASARIM.md "Ek kararlar" → Veri sürümü; "Faz 1 öncesi kararlar" 4). Eski şemalı esas kayıt,
// dönüştürülmüş yeni bir kayıt olarak yazılır (esasın üzerine, program şemasıyla). Eski dosyalara dokunulmaz.
// Dönüşüm adım adımdır: her dönüştürücü veriyi bir şema sürümünden bir sonrakine taşır (1→2, 2→3 …). Herhangi bir
// adım hata verirse, bir sonuç döndürmezse ya da gereken dönüştürücü yoksa yeni kayıt yazılmaz; eski veri kalır.
// Bölümde birleştirilmemiş dal varsa dönüşüm yapılmaz (önce birleştirme gerekir), yoksa eski şemalı dallar yeni
// şemalı kayıtlarla karışırdı. Dönüşümden önceki son kayıt (yedek) F1-15'te temizlikten korunur; adı sonuçta döner.

export interface Donusturucu {
  kaynak: number // bu şema sürümündeki veriyi
  donustur: (veri: unknown, bolum: string) => unknown // kaynak + 1 sürümüne taşır
}

export type DonusumSonucu =
  | { durum: 'dönüştürüldü'; ad: string; kayit: Kayit; oncekiKayit: string } // oncekiKayit: dönüşümden önceki son kayıt
  | { durum: 'gerek yok' } // esas zaten program şemasında ya da bölüm boş
  | { durum: 'önce birleştirme gerekiyor'; dalUclari: string[] }
  | { durum: 'dönüştürücü yok'; kaynak: number }
  | { durum: 'dönüşüm başarısız'; kaynak: number; hata: string }
  | GuncellemeGerekiyor
  | BakimModu // F1-22: bakım açık; hiçbir şey yazılmaz

export interface DonusumAyarlari extends KayitYazmaAyarlari {
  tarih?: Date
  programSemasi?: number // varsayılan VERI_SEMA_SURUMU (testte uydurma şemalar için değiştirilir)
}

export async function semaDonustur(
  klasor: string,
  sonuc: BolumOkumaSonucu,
  donusturuculer: Donusturucu[],
  ayar: DonusumAyarlari = {}
): Promise<DonusumSonucu> {
  const bakim = await bakimDenetimi(ayar)
  if (bakim !== null) return bakim
  const programSemasi = ayar.programSemasi ?? VERI_SEMA_SURUMU
  const guncelleme = semaDenetimi(sonuc, programSemasi)
  if (guncelleme !== null) return guncelleme
  const esas = sonuc.esas
  if (esas === null || esas.kayit.sema === programSemasi) return { durum: 'gerek yok' }
  const c = cakismalariBul(sonuc)
  if (c.dalUclari.length > 0) return { durum: 'önce birleştirme gerekiyor', dalUclari: c.dalUclari }

  // Dönüştürücü eski veriyi değiştirse bile okunan kayıt etkilenmesin diye kopya üzerinde çalışılır.
  let veri: unknown = structuredClone(esas.kayit.veri)
  for (let sema = esas.kayit.sema; sema < programSemasi; sema++) {
    const d = donusturuculer.find((x) => x.kaynak === sema)
    if (d === undefined) return { durum: 'dönüştürücü yok', kaynak: sema }
    try {
      veri = d.donustur(veri, sonuc.bolum)
    } catch (e) {
      return { durum: 'dönüşüm başarısız', kaynak: sema, hata: e instanceof Error ? e.message : String(e) }
    }
    if (veri === undefined) return { durum: 'dönüşüm başarısız', kaynak: sema, hata: 'Dönüştürücü sonuç döndürmedi.' }
  }

  const n = Math.max(...[...sonuc.kayitlar.values()].map((o) => o.kayit.n)) + 1
  const kayit: Kayit = {
    sema: programSemasi,
    bolum: sonuc.bolum,
    n,
    dayanak: [esas.ad],
    tarih: (ayar.tarih ?? new Date()).toISOString(),
    veri,
    degisenAlanlar: farkliAlanlar(esas.kayit.veri, veri)
  }
  const ad = await kayitYaz(klasor, kayit, ayar)
  return { durum: 'dönüştürüldü', ad, kayit, oncekiKayit: esas.ad }
}
