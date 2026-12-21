import { readdir } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import { farkliAlanlar } from './birlestirme'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { VERI_SEMA_SURUMU } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { bolumAdlari, projeyiOku, type ProjeOkumaSonucu } from './projeOkuma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'
import { projeNumarasi } from './projeNumarasi'

// F1-19: Proje özetleri (TASARIM.md "Faz 1 öncesi kararlar" 2 ve 6). Bütün özetler ozetler\ klasöründe, proje başına
// bir bölüm olarak (bölüm adı P-<no>) aynı kilitsiz yöntemle yazılır ve okunur. Özet proje verisinden üretildiği için
// çakışmada soru sorulmaz: özet proje verisinden yeniden üretilir ve esas ile dal ucuna dayanan yeni kayıt olarak yazılır.
// Özetin hangi alanları taşıdığı tasarımda henüz yazılı değil; özeti üreten işlev (uretici) çağıran tarafından verilir.

export type OzetUretici = (proje: ProjeOkumaSonucu) => unknown

export interface OzetAyarlari extends KayitYazmaAyarlari {
  tarih?: Date
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
}

export type OzetGuncellemeSonucu =
  | { durum: 'yazıldı'; ozet: unknown; yazilanlar: string[] } // yazilanlar: sırayla yazılan özet kayıtları
  | { durum: 'aynı'; ozet: unknown } // çakışma yok ve esas özet zaten güncel; yazılmadı
  | { durum: 'proje okunamadı'; hata: string } // proje klasörü okunamadı; yazılmadı
  | GuncellemeGerekiyor // F1-13: özet bölümü programdan yeni şemalı; yazılmadı

export interface OzetOkumaSonucu {
  kimlik: string
  ozet: unknown | null // esas kaydın verisi; geçerli kayıt yoksa null
  cakismaVar: boolean // birleştirilmemiş dal ucu var: ozetiGuncelle ile yeniden üretilmeli
  bozukDosyaVar: boolean // F1-16
}

// Projenin özetini proje verisinden üretir ve ozetler\<kimlik> bölümüne yazar.
// - Çakışma yoksa: esas özet zaten güncelse yazılmaz ("aynı"); değilse esasa dayanan yeni bir kayıt yazılır.
// - Çakışma varsa: okumada görülen her dal ucu için yeni bir kayıt yazılır; ilki esas ile ilk dal ucuna, sonrakiler
//   bir önceki yazılan kayıt ile sıradaki dal ucuna dayanır (dayanak en çok iki ad taşır). Hepsi yeniden üretilmiş özeti
//   taşır. Yazdıktan sonra yeniden okuyup tekrar denenmez: aynı anda çalışan iki yazar birbirini sonsuza dek kovalamasın
//   diye. Özet bölümü projeden önce okunduğu için, bu çağrının okumalarından sonra başka bir yazarın yazdığı özet bu
//   çağrının kaydıyla aynı dayanağı taşır; okuma bunu "cakismaVar" olarak gösterir ve bir sonraki çağrı çözer.
export async function ozetiGuncelle(
  ozetlerKlasoru: string,
  projeKlasoru: string,
  kimlik: string,
  uretici: OzetUretici,
  ayar: OzetAyarlari = {}
): Promise<OzetGuncellemeSonucu> {
  // Özet bölümü projeden ÖNCE okunur ve yeni kaydın dayanağı bu okumadan alınır (1. ret, DEN-67). Böylece iki okuma
  // arasında başka bir yazar projeyi değiştirip özeti yazarsa, bu çağrının kaydı o özetin devamı sayılmaz: iki kayıt
  // aynı dayanağa dayandığı için çakışma olarak görünür ve sonraki çağrı özeti proje verisinden yeniden üretir.
  const s = await bolumuOku(ozetlerKlasoru, kimlik)
  const guncelleme = semaDenetimi(s, ayar.programSemasi)
  if (guncelleme !== null) return guncelleme
  const proje = await projeyiOku(projeKlasoru, kimlik)
  if (proje.hata !== undefined) return { durum: 'proje okunamadı', hata: proje.hata }
  const ozet = uretici(proje)
  const c = cakismalariBul(s)
  const esas = s.esas
  if (c.dalUclari.length === 0 && esas !== null && isDeepStrictEqual(esas.kayit.veri, ozet)) return { durum: 'aynı', ozet }
  const tarih = (ayar.tarih ?? new Date()).toISOString()
  let n = Math.max(0, ...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
  const dayanaklar: string[][] = []
  if (esas === null) dayanaklar.push([])
  else if (c.dalUclari.length === 0) dayanaklar.push([esas.ad])
  const yazilanlar: string[] = []
  const yaz = async (dayanak: string[]): Promise<string> => {
    const ad = await kayitYaz(
      ozetlerKlasoru,
      {
        sema: VERI_SEMA_SURUMU,
        bolum: kimlik,
        n: n++,
        dayanak,
        tarih,
        veri: ozet,
        degisenAlanlar: esas === null ? [] : farkliAlanlar(esas.kayit.veri, ozet)
      },
      ayar
    )
    yazilanlar.push(ad)
    return ad
  }
  for (const d of dayanaklar) await yaz(d)
  let onceki = esas?.ad
  for (const uc of c.dalUclari) onceki = await yaz([onceki!, uc])
  return { durum: 'yazıldı', ozet, yazilanlar }
}

function okumaSonucu(kimlik: string, s: BolumOkumaSonucu): OzetOkumaSonucu {
  return { kimlik, ozet: s.esas?.kayit.veri ?? null, cakismaVar: cakismalariBul(s).dalUclari.length > 0, bozukDosyaVar: s.bozukDosyaVar }
}

export async function ozetiOku(ozetlerKlasoru: string, kimlik: string): Promise<OzetOkumaSonucu> {
  return okumaSonucu(kimlik, await bolumuOku(ozetlerKlasoru, kimlik))
}

// ozetler\ klasöründeki bütün proje özetlerini okur (bölüm adı P-<no> biçiminde olanlar). Bir bölümün okunamaması
// ötekileri etkilemez (F1-16); okunamayanlar ayrı listede döner. Klasörün kendisi okunamazsa hata fırlatılır.
export async function ozetleriOku(ozetlerKlasoru: string): Promise<{ ozetler: OzetOkumaSonucu[]; okunamayanlar: { kimlik: string; hata: string }[] }> {
  const kimlikler = bolumAdlari(await readdir(ozetlerKlasoru)).filter((ad) => projeNumarasi(ad) !== null)
  const ozetler: OzetOkumaSonucu[] = []
  const okunamayanlar: { kimlik: string; hata: string }[] = []
  for (const kimlik of kimlikler) {
    try {
      ozetler.push(await ozetiOku(ozetlerKlasoru, kimlik))
    } catch (e) {
      okunamayanlar.push({ kimlik, hata: (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata' })
    }
  }
  return { ozetler, okunamayanlar }
}
