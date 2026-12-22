import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bekleyenleriListele, bolumuOku, cakismalariBul, klasorYapisiniKur } from '@arge/veri'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-24 (MIM-52; DEN-114): Kapanış, ağa yazılmakta olan bir kaydın her aşamasına denk gelirken en son değişiklik kalıyor
// ve ikinci dal oluşmuyor. Dosya işlemleri yol kalıplarına göre geciktirilir: "sonra" kuralı işlemi yapar, yanıtı geç
// verir (dosya ağa ulaştı, yanıt gelmedi). Programın kapanıp kesilmesi, kapanış biter bitmez klasörlerin kopyası
// alınarak taklit edilir; program kopyadan yeniden açılır.

interface Kural {
  kalip: RegExp
  ms: number
  sonra?: boolean // işlem yapılır, yanıt geç gelir
}
const { kurallar } = vi.hoisted(() => ({ kurallar: [] as { kalip: RegExp; ms: number; sonra?: boolean }[] }))
vi.mock('node:fs/promises', async (orijinal) => {
  const m = await orijinal<typeof import('node:fs/promises')>()
  const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
  const sar =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    async (...a: A): Promise<R> => {
      const k = kurallar.find((x) => x.kalip.test(String(a[0])))
      if (k !== undefined && k.sonra !== true) await bekle(k.ms)
      const r = await f(...a)
      if (k !== undefined && k.sonra === true) await bekle(k.ms)
      return r
    }
  const sarili = { ...m, readdir: sar(m.readdir), readFile: sar(m.readFile), writeFile: sar(m.writeFile), open: sar(m.open), mkdir: sar(m.mkdir), rm: sar(m.rm) }
  return { ...sarili, default: sarili }
})

const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const kacis = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

describe('kapanış taraması (F2-24, MIM-52)', () => {
  let tmp: string

  beforeEach(() => {
    sonKayitlariUnut()
    kurallar.length = 0
    tmp = mkdtempSync(join(tmpdir(), 'arge-tarama-'))
  })

  afterEach(async () => {
    kurallar.length = 0
    await bekle(400) // süren işler bitsin
    rmSync(tmp, { recursive: true, force: true })
  })

  interface Deneme {
    onceki: Record<string, unknown>
    ara: Record<string, unknown>
    son: Record<string, unknown>
    yanitMs: number // ağdaki veri kaydının yanıt gecikmesi (dosya ağa ulaşır, yanıt geç gelir)
    kapanisAni?: number // ilk değişiklikten kaç ms sonra ikinci değişiklik ve kapanış (verilmezse: dosya ağa ulaşınca)
    yerelMs?: number // kapanıştaki yerel bekleyen yazmalarının her biri
    olum: boolean // kapanış biter bitmez program kesiliyor (klasörlerin o anki kopyası)
  }

  // Bir deneme; programın yeniden açıldıktan sonraki son durumunu döndürür.
  async function dene(d: Deneme, no: number): Promise<{ veri: unknown; dalUclari: string[]; araSayisi: number }> {
    const kok = join(tmp, `d${no}`)
    const ag = join(kok, 'ag')
    mkdirSync(ag, { recursive: true })
    await klasorYapisiniKur(ag)
    let saat = Date.parse('2026-12-22T09:00:00.000Z')
    const ortam: VeriOrtami = { agYolu: ag, yerelKok: join(kok, 'yerel'), simdi: () => new Date((saat += 1000)) }
    await yeniProje(ortam)
    const klasor = join(ag, 'projeler', 'P-0001')
    const kayit = izlenenKayit(ortam)
    const e0 = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    const e = (await kayit.kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e0, veri: d.onceki })) as { ad: string }
    const oto = new OtomatikKayit({ ...kayit, gecikme: 5, yenidenDeneme: 60_000 })
    const k = kacis(kok)
    kurallar.push({ kalip: new RegExp(`^${k}.*ag.*tedarik_r\\d+_`), ms: d.yanitMs, sonra: true }) // veri kaydının yanıtı geç
    kurallar.push({ kalip: new RegExp(`^${k}.*(gecmis_|ozetler)`), ms: 60 }) // geçmiş ve özet işleri yavaş
    if (d.yerelMs !== undefined) kurallar.push({ kalip: new RegExp(`^${k}.*yerel.*bekleyen_\\d`), ms: d.yerelMs })
    const agdakiler = (): number => readdirSync(klasor).filter((a) => a.startsWith('tedarik_r')).length
    const once = agdakiler()
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: d.onceki, veri: d.ara })
    if (d.kapanisAni !== undefined) await bekle(d.kapanisAni)
    else for (let i = 0; i < 300 && agdakiler() === once; i++) await bekle(2) // ara değerin dosyası ağa ulaştı
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: d.ara, veri: d.son })
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto } satisfies Kurulum)
    await kapanistaKaydet(kurulum, ortam.yerelKok, 5_000)
    let yeniden: VeriOrtami = ortam
    if (d.olum) {
      const kopya = join(tmp, `d${no}_kopya`) // program burada kesildi
      cpSync(kok, kopya, { recursive: true })
      yeniden = { ...ortam, agYolu: join(kopya, 'ag'), yerelKok: join(kopya, 'yerel') }
    } else {
      for (let i = 0; i < 400 && oto.bekleyenDegisiklikVar(); i++) await bekle(10)
      await bekle(d.yanitMs + 300) // süren geçmiş, özet ve sıra işleri bitsin
    }
    sonKayitlariUnut() // program yeniden açıldı
    await new ProgramDurumuIzleyici(yeniden, 'hazır').denetle()
    const bekleyen = join(yeniden.yerelKok, 'bekleyen')
    expect(existsSync(bekleyen) ? (await bekleyenleriListele(bekleyen)).bekleyenler : []).toEqual([])
    const s = await bolumuOku(join(yeniden.agYolu, 'projeler', 'P-0001'), 'tedarik')
    return {
      veri: s.esas!.kayit.veri,
      dalUclari: cakismalariBul(s).dalUclari,
      araSayisi: [...s.kayitlar.values()].filter((x) => isDeepStrictEqual(x.kayit.veri, d.ara)).length
    }
  }

  const A = { a: 'A0' }
  const bos = { a: 'A0', satirSirasi: [], satirlar: {} }
  const satirli = { a: 'A0', satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
  const ORNEKLER: { ad: string; onceki: Record<string, unknown>; ara: Record<string, unknown>; son: Record<string, unknown> }[] = [
    { ad: 'A0 → A1 → A0', onceki: A, ara: { a: 'A1' }, son: A },
    { ad: 'satır ekle → sil', onceki: bos, ara: satirli, son: bos },
    { ad: 'A0 → A1 → A2', onceki: A, ara: { a: 'A1' }, son: { a: 'A2' } }
  ]

  for (const o of ORNEKLER) {
    it(`MIM-52 (a) · ${o.ad}: ara değerin dosyası ağa ulaştı, yanıtı gelmeden program kapandı → son değer kalıyor, ikinci dal yok`, async () => {
      const r = await dene({ ...o, yanitMs: 300, olum: true }, 1)
      expect(r).toEqual({ veri: o.son, dalUclari: [], araSayisi: 1 })
    }, 30_000)

    it(`MIM-52 (b) · ${o.ad}: yanıt, kapanıştaki yerel yazmalar sürerken geldi → son değer kalıyor, ikinci dal yok`, async () => {
      const r = await dene({ ...o, yanitMs: 200, yerelMs: 150, olum: false }, 1)
      expect(r).toEqual({ veri: o.son, dalUclari: [], araSayisi: 1 })
    }, 30_000)
  }

  it('Tarama: kapanış anı ilk değişiklikten 0–200 ms sonra; program kesiliyor ya da kapanmayı bitiriyor; üç örnek → her denemede son değer, çakışma yok, ara değer en fazla bir kayıtta', async () => {
    const sonuclar: string[] = []
    let no = 0
    for (const o of ORNEKLER) {
      for (const olum of [true, false]) {
        for (const kapanisAni of [0, 5, 15, 40, 90, 200]) {
          const r = await dene({ ...o, yanitMs: 50, yerelMs: 10, kapanisAni, olum }, ++no)
          if (!isDeepStrictEqual(r.veri, o.son) || r.dalUclari.length > 0 || r.araSayisi > 1) sonuclar.push(`${o.ad} · ${olum ? 'kesildi' : 'kapandı'} · ${kapanisAni} ms → ${JSON.stringify(r)}`)
        }
      }
    }
    expect(sonuclar).toEqual([])
  }, 300_000)
})
