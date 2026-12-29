import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bekleyenleriListele, birimKayitlari, gecmisGirisleriUret, gecmisSatirlari, type BekleyenKayit, type GecmisGirisi, type GecmisSatiri, type GecmisVerisi, type ProjeOzeti } from '@arge/veri'
import type { AyrilanKayit } from '../kopru'
import { yerelOzetler } from './canliOzet'
import { ayniKlasor, jsonYaz, oncekiler, type Etiket } from './yerelBilgi'

// F4-17: Önceki ortak klasöre yazılamadığı için bu bilgisayarda saklanan değişiklikler (TASARIM.md "Ortak klasörün kimliği ve
// yerel bilgiler" 5 ve 6). Değişen her alan, son değeriyle bir satırdır. Adlar ve değerler, değişiklikle birlikte saklanan geçmiş
// girişlerindendir. "Bir daha gösterme" denenlerin adları gizlenen_kayitlar.json dosyasındadır; kayıtlara dokunulmaz.
export const GIZLENENLER_DOSYASI = 'gizlenen_kayitlar.json'

interface Birim {
  no: string // gizlenenler listesindeki adı
  klasor: string
  b: BekleyenKayit
}

async function gizlenenler(kok: string): Promise<string[]> {
  try {
    const v: unknown = JSON.parse(await readFile(join(kok, GIZLENENLER_DOSYASI), 'utf8'))
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

async function birimler(kok: string, etiket: Etiket): Promise<Birim[]> {
  const gizli = new Set(await gizlenenler(kok))
  const liste: Birim[] = []
  for (const o of await oncekiler(kok)) {
    if (ayniKlasor(o.etiket, etiket.kimlikler)) continue
    for (const b of (await bekleyenleriListele(join(o.klasor, 'bekleyen'))).bekleyenler) liste.push({ no: `${b.hedef}|${b.ad}`, klasor: o.klasor, b })
  }
  return liste.filter((x) => !gizli.has(x.no))
}

const metin = (v: unknown): string => (typeof v === 'string' ? v : '')
const alanAdi = (s: GecmisSatiri): string => [s.sekme, s.satir, s.alan].filter(Boolean).join(' › ') || '—'
const degeri = (s: GecmisSatiri): string => s.yeni || (s.tur === 'silindi' ? '(silindi)' : '(boş)')

export const ayrilanKayitlar = async (kok: string, etiket: Etiket): Promise<AyrilanKayit[]> => satirlariKur(await birimler(kok, etiket))

// F4-40: Bağlı olunan klasöre henüz yazılamamış değişikliklerin sayısı.
export const bekleyenSayisi = async (kok: string): Promise<number> =>
  (await satirlariKur((await bekleyenleriListele(join(kok, 'bekleyen'))).bekleyenler.map((b) => ({ no: `${b.hedef}|${b.ad}`, klasor: kok, b })))).length

async function satirlariKur(hepsi: readonly Birim[]): Promise<AyrilanKayit[]> {
  const satirlar = new Map<string, AyrilanKayit & { hedef: string }>()
  for (const klasor of new Set(hepsi.map((x) => x.klasor))) {
    const adlar = new Map((await yerelOzetler(klasor)).map((s) => [s.kimlik, metin((s.ozet as Partial<ProjeOzeti> | null)?.urun_adi)]))
    const buradakiler = hepsi.filter((x) => x.klasor === klasor)
    for (const hedef of new Set(buradakiler.map((x) => x.b.hedef))) {
      const kayitlar = buradakiler.filter((x) => x.b.hedef === hedef).flatMap((x) => birimKayitlari(x.b))
      const bekleyenAdlar = new Set(kayitlar.map((x) => x.ad))
      // Geçmiş kaydı, ağdaki eski girişleri de taşır; yalnızca bekleyen kayıtlarınkiler alınır. Bölümün ilk kaydının geçmişi yoktur.
      const girisler = new Map<string, GecmisGirisi>()
      for (const { ad, kayit } of kayitlar) {
        const g = (kayit.veri as Partial<GecmisVerisi> | null)?.girisler
        if (/^gecmis_\d+$/.test(kayit.bolum)) for (const x of Array.isArray(g) ? g : []) if (bekleyenAdlar.has(x.kayit)) girisler.set(x.kimlik, x)
        if (!/^gecmis_\d+$/.test(kayit.bolum) && kayit.dayanak.length === 0 && kayit.degisenAlanlar.length === 0 && typeof kayit.veri === 'object' && kayit.veri !== null)
          for (const x of gecmisGirisleriUret(ad, { ...kayit, degisenAlanlar: Object.keys(kayit.veri) }, {})) girisler.set(x.kimlik, x)
      }
      const proje = hedef.split('/').at(-1)!
      for (const g of [...girisler.values()].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0))) {
        gecmisSatirlari([g]).forEach((s, i) => {
          const no = `${klasor}|${hedef}|${g.bolum}|${g.alan}|${i}`
          satirlar.delete(no) // aynı alanın son değeri kalır
          satirlar.set(no, { hedef: `${klasor}|${hedef}`, kimlik: no, proje: adlar.get(proje) || proje, alan: alanAdi(s), deger: degeri(s), tarih: s.tarih })
        })
      }
    }
  }
  const sira = [...satirlar.values()]
  const projeler = [...new Set(sira.map((s) => s.hedef))]
  // kimlik: ekrana yerel klasörün yolu gitmez
  return sira.sort((a, b) => projeler.indexOf(a.hedef) - projeler.indexOf(b.hedef) || (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0)).map(({ hedef: _, ...s }, i) => ({ ...s, kimlik: String(i) }))
}

export async function ayrilanlariGizle(kok: string, etiket: Etiket): Promise<void> {
  const yeni = (await birimler(kok, etiket)).map((x) => x.no)
  if (yeni.length > 0) await jsonYaz(kok, GIZLENENLER_DOSYASI, [...(await gizlenenler(kok)), ...yeni])
}
