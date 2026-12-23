import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriListele, bolumuOku, cakismalariBul, gecmisiOku, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU } from '@arge/veri'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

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
    son?: Record<string, unknown> // verilmezse tek değişiklik (ara)
    gecmisMs?: number // geçmiş ve özet işlerinin her biri (varsayılan 60)
    gecmisYanitGec?: boolean // geçmiş yazmasının yanıtı geç (dosya ağa ulaşır, yanıt gelmez)
    yanitMs: number // ağdaki veri kaydının yanıt gecikmesi (dosya ağa ulaşır, yanıt geç gelir)
    kapanisAni?: number // ilk değişiklikten kaç ms sonra ikinci değişiklik ve kapanış (verilmezse: dosya ağa ulaşınca)
    yerelMs?: number // kapanıştaki yerel bekleyen yazmalarının her biri
    olum: boolean // kapanış biter bitmez program kesiliyor (klasörlerin o anki kopyası)
    bakimMs?: number // MIM-55: bakım açık; bakım denetiminin yanıtı bu kadar geç gelir (program yeniden açılınca bakım kapanır)
    sure?: number // kapanışın bekleme adımının süresi (varsayılan 5 sn; yazma adımının süresi 15 sn)
  }

  // Bir deneme; programın yeniden açıldıktan sonraki son durumunu döndürür.
  interface Sonuc {
    veri: unknown
    dalUclari: string[]
    araSayisi: number
    gecmisEksik: string[] // değişen alanı geçmişte olmayan kayıtlar (kayıt|alan)
    gecmisFazla: string[] // ağda olmayan bir kaydı anan geçmiş girişleri
    gecmisSayisi: number // değişikliklerin geçmiş girişleri (kurulum kaydı hariç)
    beklenenGecmis: number // ağdaki değişiklik kayıtlarının değişen alanlarının toplamı
  }

  async function dene(d: Deneme, no: number): Promise<Sonuc> {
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
    const bakim = d.bakimMs === undefined ? null : await bakimYaz(ag, true, [])
    if (d.bakimMs !== undefined) kurallar.push({ kalip: new RegExp(`^${k}.*ag.*sistem`), ms: d.bakimMs, sonra: true }) // bakım yanıtı geç
    kurallar.push({ kalip: new RegExp(`^${k}.*ag.*tedarik_r\\d+_`), ms: d.yanitMs, sonra: true }) // veri kaydının yanıtı geç
    kurallar.push({ kalip: new RegExp(`^${k}.*(gecmis_|ozetler)`), ms: d.gecmisMs ?? 60, sonra: d.gecmisYanitGec }) // geçmiş ve özet işleri yavaş
    if (d.yerelMs !== undefined) kurallar.push({ kalip: new RegExp(`^${k}.*yerel.*bekleyen_\\d`), ms: d.yerelMs })
    const agdakiler = (): number => readdirSync(klasor).filter((a) => a.startsWith('tedarik_r')).length
    const once = agdakiler()
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: d.onceki, veri: d.ara })
    if (d.kapanisAni !== undefined) await bekle(d.kapanisAni)
    else for (let i = 0; i < 300 && agdakiler() === once; i++) await bekle(2) // ara değerin dosyası ağa ulaştı
    if (d.son !== undefined) oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: d.ara, veri: d.son })
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto, ortam } satisfies Kurulum)
    await kapanistaKaydet(kurulum, ortam.yerelKok, d.sure ?? 5_000)
    let yeniden: VeriOrtami = ortam
    if (d.olum) {
      const kopya = join(tmp, `d${no}_kopya`) // program burada kesildi
      cpSync(kok, kopya, { recursive: true })
      yeniden = { ...ortam, agYolu: join(kopya, 'ag'), yerelKok: join(kopya, 'yerel') }
    } else {
      for (let i = 0; i < 400 && oto.bekleyenDegisiklikVar(); i++) await bekle(10)
      await bekle(d.yanitMs + 300) // süren geçmiş, özet ve sıra işleri bitsin
    }
    if (bakim !== null) {
      kurallar.length = 0
      const yeni = readdirSync(join(yeniden.agYolu, 'projeler', 'P-0001')).filter((a) => a.startsWith('tedarik_r')).length
      expect(yeni).toBe(once) // bakım sürerken ağa veri kaydı yazılmadı
      await bakimYaz(yeniden.agYolu, false, [bakim]) // bakım bitti
    }
    sonKayitlariUnut() // program yeniden açıldı
    await new ProgramDurumuIzleyici(yeniden, 'hazır').denetle()
    const bekleyen = join(yeniden.yerelKok, 'bekleyen')
    expect(existsSync(bekleyen) ? (await bekleyenleriListele(bekleyen)).bekleyenler : []).toEqual([])
    const proje = join(yeniden.agYolu, 'projeler', 'P-0001')
    const s = await bolumuOku(proje, 'tedarik')
    // Geçmiş (MIM-53): ağdaki her değişiklik kaydının (kurulumdan sonraki) değişen her alanı geçmişte tam bir kez durur;
    // geçmiş, ağda olmayan bir kaydı anmaz. gecmisiOku bütün dalların birleşimidir; aynı giriş bir kez sayılır.
    const g = await gecmisiOku(proje, 2026)
    const kurulumdan = new Set([e.ad, e0])
    const degisiklikler = [...s.kayitlar.values()].filter((x) => !kurulumdan.has(x.ad) && x.kayit.n > s.kayitlar.get(e.ad)!.kayit.n)
    const beklenen = degisiklikler.flatMap((x) => x.kayit.degisenAlanlar.map((alan) => `${x.ad}|${alan}`))
    const girisler = g.filter((x) => !kurulumdan.has(x.kayit) && x.secilmeyen !== true)
    const kimlikler = new Set(girisler.map((x) => x.kimlik))
    return {
      veri: s.esas!.kayit.veri,
      dalUclari: cakismalariBul(s).dalUclari,
      araSayisi: [...s.kayitlar.values()].filter((x) => isDeepStrictEqual(x.kayit.veri, d.ara)).length,
      gecmisEksik: beklenen.filter((x) => !kimlikler.has(x)),
      gecmisFazla: girisler.filter((x) => !s.kayitlar.has(x.kayit)).map((x) => x.kimlik),
      gecmisSayisi: girisler.length,
      beklenenGecmis: beklenen.length
    }
  }

  const bakimYaz = (ag: string, acik: boolean, dayanak: string[]): Promise<string> =>
    kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: dayanak.length + 1, dayanak, tarih: '2026-12-22T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] })

  const A = { a: 'A0' }
  const bos = { a: 'A0', satirSirasi: [], satirlar: {} }
  const satirli = { a: 'A0', satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
  // F2-16c: kullanıcı açıklamayı değiştirip eski metne döndü (kutunun geçmişi her adımda uzar)
  const h = (metin: string, gun: number) => ({ metin, tarih: `2026-12-0${gun}T09:00:00.000Z` })
  const kutu = (deger: unknown, ...gecmis: unknown[]) => ({ kutu: { tur: 'aciklama', deger, gecmis } })
  const gorevler = (...yeniler: string[]) => ({ gorevSirasi: ['1', ...yeniler], gorevler: Object.fromEntries([['1', { no: 1, ad: 'A', grup: 1 }], ...yeniler.map((k, i) => [k, { no: 33 + i, ad: k, grup: 9 }] as const)]) })
  const ORNEKLER: { ad: string; onceki: Record<string, unknown>; ara: Record<string, unknown>; son?: Record<string, unknown> }[] = [
    { ad: 'A0 → A1 → A0', onceki: A, ara: { a: 'A1' }, son: A },
    { ad: 'satır ekle → sil', onceki: bos, ara: satirli, son: bos },
    { ad: 'açıklama İlk → Ara → İlk', onceki: kutu(h('İlk', 1)), ara: kutu(h('Ara', 2), h('İlk', 1)), son: kutu(h('İlk', 3), h('İlk', 1), h('Ara', 2)) },
    { ad: 'satır değiştir → sil (F2-16e)', onceki: satirli, ara: { ...satirli, satirlar: { r1: { x: 2 } } }, son: bos },
    { ad: 'görev ekle → sil (F2-16d)', onceki: gorevler(), ara: gorevler('x'), son: gorevler() },
    { ad: 'A0 → A1 → A2', onceki: A, ara: { a: 'A1' }, son: { a: 'A2' } },
    { ad: 'tek değişiklik A0 → A1', onceki: A, ara: { a: 'A1' } }
  ]
  // Sonucun beklenen hali: son değer, çakışma yok, ara değer en fazla bir kayıtta, geçmiş tam (MIM-53).
  const dogruMu = (o: (typeof ORNEKLER)[number], r: Sonuc): boolean =>
    isDeepStrictEqual(r.veri, o.son ?? o.ara) && r.dalUclari.length === 0 && r.araSayisi <= 1 && r.gecmisEksik.length === 0 && r.gecmisFazla.length === 0 && r.gecmisSayisi === r.beklenenGecmis

  for (const o of ORNEKLER.filter((x) => x.son !== undefined)) {
    it(`MIM-52 (a) · ${o.ad}: ara değerin dosyası ağa ulaştı, yanıtı gelmeden program kapandı → son değer kalıyor, ikinci dal yok`, async () => {
      const r = await dene({ ...o, yanitMs: 300, olum: true }, 1)
      expect(r).toMatchObject({ veri: o.son, dalUclari: [], araSayisi: 1, gecmisEksik: [], gecmisFazla: [] })
      expect(r.gecmisSayisi).toBe(r.beklenenGecmis)
    }, 30_000)

    it(`MIM-52 (b) · ${o.ad}: yanıt, kapanıştaki yerel yazmalar sürerken geldi → son değer kalıyor, ikinci dal yok`, async () => {
      const r = await dene({ ...o, yanitMs: 200, yerelMs: 150, olum: false }, 1)
      expect(r).toMatchObject({ veri: o.son, dalUclari: [], araSayisi: 1, gecmisEksik: [], gecmisFazla: [] })
      expect(r.gecmisSayisi).toBe(r.beklenenGecmis)
    }, 30_000)
  }

  it('Tarama: kapanış anı ilk değişiklikten 0–200 ms sonra; program kesiliyor ya da kapanmayı bitiriyor; yedi örnek → her denemede son değer, çakışma yok, ara değer en fazla bir kayıtta, her değişiklik geçmişte tam bir kez', async () => {
    const sonuclar: string[] = []
    let no = 0
    for (const o of ORNEKLER) {
      for (const olum of [true, false]) {
        for (const kapanisAni of [0, 5, 15, 40, 90, 200]) {
          const r = await dene({ ...o, yanitMs: 50, yerelMs: 10, kapanisAni, olum }, ++no)
          if (!dogruMu(o, r)) sonuclar.push(`${o.ad} · ${olum ? 'kesildi' : 'kapandı'} · ${kapanisAni} ms → ${JSON.stringify(r)}`)
        }
      }
    }
    expect(sonuclar).toEqual([])
  }, 300_000)

  it('MIM-53 · Bitti: kapanış geçmiş yazmasının her aşamasına denk getiriliyor (geçmiş yanıtı geç; tek ve art arda değişiklik; program kesiliyor ya da kapanıyor) → her değişiklik geçmişte tam bir kez', async () => {
    const sonuclar: string[] = []
    let no = 100
    // Veri kaydının yanıtı hızlı (10 ms); geçmiş ve özet işleri yavaş (40 ms) ve yanıtları geç: kapanış anı veri
    // kaydından sonra geçmişin birleştirme okuması, hazırlanması, ağa ulaşması ve yanıtı ile özet işlerine denk gelir.
    for (const o of [ORNEKLER[3], ORNEKLER[0]]) {
      for (const olum of [true, false]) {
        for (const kapanisAni of [20, 35, 50, 70, 95, 125, 160]) {
          const r = await dene({ ...o, yanitMs: 10, gecmisMs: 40, gecmisYanitGec: true, yerelMs: 5, kapanisAni, olum }, ++no)
          if (!dogruMu(o, r)) sonuclar.push(`${o.ad} · ${olum ? 'kesildi' : 'kapandı'} · ${kapanisAni} ms → ${JSON.stringify(r)}`)
        }
      }
    }
    expect(sonuclar).toEqual([])
  }, 300_000)

  // MIM-55 (DEN-117 2. bulgu): Bakım açık; A0 → A1 kaydı sürerken (bakım denetiminin yanıtı bekleniyor) A0'a dönülüp
  // program kapanıyor ve "bakım" yanıtı kapanış sırasında geliyor. Bekleme süresi uzunsa yanıt bekleme adımında,
  // kısaysa (15 ms) yazma adımında gelir. Yerel yazmalar ayrıca geciktirilir.
  it('MIM-55 · Bitti: bakım açıkken A0 → A1 kaydı sürerken A0\'a dönülüp program kapanıyor, "bakım" yanıtı kapanış sırasında geliyor → A0 kalıyor; satır ekle → sil için de aynısı; bakım sürerken ağa veri kaydı yazılmıyor', async () => {
    const sonuclar: string[] = []
    let no = 300
    for (const o of [ORNEKLER[0], ORNEKLER[1]]) {
      for (const sure of [5_000, 15]) {
        for (const [bakimMs, kapanisAni, yerelMs] of [
          [40, 10, undefined],
          [40, 25, 5],
          [80, 30, 30],
          [120, 60, 5],
          [120, 100, 30]
        ] as const) {
          for (const olum of [true, false]) {
            const r = await dene({ ...o, yanitMs: 10, bakimMs, kapanisAni, yerelMs, sure, olum }, ++no)
            if (!dogruMu(o, r)) sonuclar.push(`${o.ad} · süre ${sure} · bakım ${bakimMs} · kapanış ${kapanisAni} · yerel ${yerelMs} · ${olum ? 'kesildi' : 'kapandı'} → ${JSON.stringify(r)}`)
          }
        }
      }
    }
    expect(sonuclar).toEqual([])
  }, 300_000)

  it('MIM-55: kapanış süren ağ kaydını, geçmişini ve özetini bekliyor (bekleme süresi içinde); sonra yazacak bir şey kalmıyor', async () => {
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    const ortam: VeriOrtami = { agYolu: ag, yerelKok: join(tmp, 'yerel') }
    await yeniProje(ortam)
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), gecikme: 5 })
    const p = (await veriIsleyicileri(ortam).projeOku!('P-0001')) as { bolumler: Record<string, { esas: { ad: string; veri: unknown } }> }
    const e = p.bolumler.tedarik.esas
    const k = kacis(tmp)
    kurallar.push({ kalip: new RegExp(`^${k}.*ag.*(tedarik_r\\d+_|gecmis_|ozetler)`), ms: 80 }) // veri, geçmiş ve özet işleri yavaş
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: e.veri, veri: { a: 'A1' } })
    await bekle(30) // kayıt sürüyor
    await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: oto, ortam } satisfies Kurulum), ortam.yerelKok)
    kurallar.length = 0
    const bekleyen = join(ortam.yerelKok, 'bekleyen')
    expect(existsSync(bekleyen) ? (await bekleyenleriListele(bekleyen)).bekleyenler : []).toEqual([]) // hepsi ağda
    const proje = join(ag, 'projeler', 'P-0001')
    expect((await bolumuOku(proje, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A1' })
    expect((await gecmisiOku(proje, 2026)).filter((x) => x.alan === 'a').map((x) => x.yeni)).toEqual(['A1'])
    expect(oto.bekleyenDegisiklikVar()).toBe(false)
  })

  it('MIM-53 · Bitti: kapanış başladıktan sonra ekranda değişiklik yapılamıyor (yeni değişiklik alınmıyor, "Kaydediliyor…")', async () => {
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    const ortam: VeriOrtami = { agYolu: ag, yerelKok: join(tmp, 'yerel') }
    await yeniProje(ortam)
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), gecikme: 10_000 })
    const p = (await veriIsleyicileri(ortam).projeOku!('P-0001')) as { bolumler: Record<string, { esas: { ad: string; veri: unknown } }> } // ekran projeyi okudu
    const e = p.bolumler.tedarik.esas
    expect(oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: e.veri, veri: { a: 'A1' } })).toEqual({ durum: 'alındı' })
    expect(izleyici.durum().kaydediliyor).toBe(false)
    const kapanis = kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: oto, ortam } satisfies Kurulum), ortam.yerelKok)
    await bekle(0)
    expect(izleyici.durum().kaydediliyor).toBe(true) // ekran düzenlemeye kapandı
    expect(oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, onceki: { a: 'A1' }, veri: { a: 'A2' } })).toEqual({ durum: 'geçersiz istek', hata: 'KAPANIS' })
    await kapanis
    const b = (await bekleyenleriListele(join(ortam.yerelKok, 'bekleyen'))).bekleyenler
    expect(b.map((x) => x.kayit.veri)).toEqual([{ a: 'A1' }]) // kapanıştan önceki değişiklik saklandı, sonraki alınmadı
  })
})
