import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriListele, bolumuOku, cakismalariBul, gecmisiOku, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU, type Kayit } from '@arge/veri'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { kapanisDenetimi, kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, kapanisBasladi, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { CakismaSorusu, KaydetIstegi, KaydetSonucu } from '../../../kullanici_programi/src/kopru'

// F2-24, F2-25 (MIM-54, MIM-55; DENETIM D13): Ağa ya da bekleyen\ klasörüne yazan yollar merkezi yazma işlevinden
// geçer. Bu dosya, otomatik kaydın kaydetme işlevini (doğrudan çağrı; köprüde doğrudan kaydetme yolu yok) ve otomatik
// kayıt dışındaki yolları (çakışma yanıtı, sorusuz birleştirme, yeni proje) altı durum ve kapanış işareti için dener;
// otomatik kayıt: otomatikKayit.test.ts, kapanisYavasAg.test.ts, kapanisTaramasi.test.ts. Dosya işlemleri yol kalıplarına göre geciktirilir ya da hata verir ("sonra": işlem yapılır,
// yanıt geç gelir). Programın kesilmesi, kapanış biter bitmez klasörlerin kopyası alınarak taklit edilir.

const { kurallar } = vi.hoisted(() => ({ kurallar: [] as { kalip: RegExp; ms: number; sonra?: boolean; hata?: string }[] }))
vi.mock('node:fs/promises', async (orijinal) => {
  const m = await orijinal<typeof import('node:fs/promises')>()
  const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
  const sar =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>, yazma: boolean) =>
    async (...a: A): Promise<R> => {
      const k = kurallar.find((x) => x.kalip.test(String(a[0])) && (x.hata === undefined || yazma))
      if (k?.hata !== undefined) throw Object.assign(new Error(`${k.hata} (test)`), { code: k.hata })
      if (k !== undefined && k.sonra !== true) await bekle(k.ms)
      const r = await f(...a)
      if (k !== undefined && k.sonra === true) await bekle(k.ms)
      return r
    }
  const sarili = { ...m, readdir: sar(m.readdir, false), readFile: sar(m.readFile, false), writeFile: sar(m.writeFile, true), open: sar(m.open, true), mkdir: sar(m.mkdir, true), rm: sar(m.rm, true) }
  return { ...sarili, default: sarili }
})

const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))
const kacis = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const AYIRAC = '[\\\\/]' // yol ayıracı: Windows'ta \, Linux'ta /
const adi = (s: KaydetSonucu): string => (s as { ad: string }).ad

describe('yazma yolları (MIM-54, D13)', () => {
  let tmp: string
  let no = 0

  beforeEach(() => {
    sonKayitlariUnut()
    kurallar.length = 0
    tmp = mkdtempSync(join(tmpdir(), 'arge-yollar-'))
  })

  afterEach(async () => {
    kurallar.length = 0
    await bekle(300) // süren işler bitsin
    rmSync(tmp, { recursive: true, force: true })
  })

  interface Proje {
    kok: string
    ortam: VeriOrtami
    klasor: string
    esas: string // başlangıç değerleri olan kayıt
  }

  // Bilgisayar: aynı ortak klasör, ayrı yerel klasör.
  async function proje(baslangic: unknown = { a: 'A0', b: 'B0' }): Promise<Proje & { bilgisayar: (ad: string) => VeriOrtami }> {
    const kok = join(tmp, `p${++no}`)
    const ag = join(kok, 'ag')
    mkdirSync(ag, { recursive: true })
    await klasorYapisiniKur(ag)
    let saat = Date.parse('2026-12-22T09:00:00.000Z')
    const bilgisayar = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(kok, ad), simdi: () => new Date((saat += 1000)) })
    const ortam = bilgisayar('A')
    await yeniProje(ortam)
    const klasor = join(ag, 'projeler', 'P-0001')
    const esas = adi(await izlenenKayit(ortam).kaydet(istek((await bolumuOku(klasor, 'tedarik')).esas!.ad, baslangic)))
    await veriIsleyicileri(ortam).projeOku!('P-0001') // ekran projeyi okudu (yerel kopya)
    return { kok, ortam, klasor, esas, bilgisayar }
  }

  const istek = (dayanak: string | null, veri: unknown, onceki?: unknown): KaydetIstegi => ({ kimlik: 'P-0001', bolum: 'tedarik', dayanak, veri, ...(onceki === undefined ? {} : { onceki }) })
  const kaydet = (o: VeriOrtami, i: KaydetIstegi): Promise<KaydetSonucu> => izlenenKayit(o).kaydet(i) // otomatik kaydın kaydetme işlevi (doğrudan çağrı)

  // Kapanış: kapanistaKaydet; olum ise kapanış biter bitmez program kesilir (klasörlerin kopyası). Yeniden açılan
  // programın ortamını döndürür (bekleyenler gönderilmiş).
  async function kapan(p: Proje, olum: boolean, suren?: Promise<unknown>): Promise<VeriOrtami> {
    await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(p.ortam, 'hazır'), otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok, 5_000)
    let yeniden = p.ortam
    if (olum) {
      const kopya = join(tmp, `kopya${++no}`)
      cpSync(p.kok, kopya, { recursive: true })
      yeniden = { ...p.ortam, agYolu: join(kopya, 'ag'), yerelKok: join(kopya, 'A') }
    } else {
      await suren?.catch(() => undefined)
      await bekle(400)
    }
    kurallar.length = 0
    sonKayitlariUnut() // program yeniden açıldı
    await new ProgramDurumuIzleyici(yeniden, 'hazır').denetle()
    const b = join(yeniden.yerelKok, 'bekleyen')
    expect(existsSync(b) ? (await bekleyenleriListele(b)).bekleyenler : []).toEqual([])
    return yeniden
  }

  // Geçmiş tam mı: kurulumdan sonraki her kaydın değişen her alanı geçmişte tam bir kez; ağda olmayan kaydı anan giriş yok.
  async function gecmisDurumu(o: VeriOrtami, haric: string[]): Promise<{ eksik: string[]; fazla: string[]; fark: number; secilmeyen: unknown[] }> {
    const proje = join(o.agYolu, 'projeler', 'P-0001')
    const s = await bolumuOku(proje, 'tedarik')
    const g = await gecmisiOku(proje, 2026)
    const h = new Set(haric)
    const kayitlar = [...s.kayitlar.values()].filter((x) => !h.has(x.ad) && x.kayit.n > 1)
    const beklenen = kayitlar.flatMap((x) => x.kayit.degisenAlanlar.map((alan) => `${x.ad}|${alan}`))
    const girisler = g.filter((x) => !h.has(x.kayit) && x.secilmeyen !== true)
    const kimlikler = new Set(girisler.map((x) => x.kimlik))
    return {
      eksik: beklenen.filter((x) => !kimlikler.has(x)),
      fazla: g.filter((x) => !h.has(x.kayit) && !s.kayitlar.has(x.kayit)).map((x) => x.kimlik),
      fark: girisler.length - beklenen.length,
      secilmeyen: g.filter((x) => x.secilmeyen === true).map((x) => x.yeni)
    }
  }
  const TAM = { eksik: [], fazla: [], fark: 0 }

  // Ağdaki veri kaydının yanıtı geç (dosya ağa ulaşır), geçmiş ve özet işleri yavaş.
  function yavasAg(p: Proje, veriMs: number, gecmisMs: number): void {
    const k = kacis(p.kok)
    kurallar.push({ kalip: new RegExp(`^${k}${AYIRAC}ag${AYIRAC}.*tedarik_r\\d+_`), ms: veriMs, sonra: true })
    kurallar.push({ kalip: new RegExp(`^${k}${AYIRAC}ag${AYIRAC}.*(gecmis_|ozetler)`), ms: gecmisMs, sonra: true })
  }
  const bakimAc = async (p: Proje, acik: boolean, dayanak: string[] = []): Promise<string> =>
    kayitYaz(join(p.ortam.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: dayanak.length + 1, dayanak, tarih: '2026-12-22T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] } satisfies Kayit)
  const agDosyalari = (p: Proje): string[] => readdirSync(p.ortam.agYolu, { recursive: true }).map(String).sort()

  // ─── Otomatik kaydın kaydetme işlevi ────────────────────────────────────────────────────────────────────────────────────────
  describe('otomatik kaydın kaydetme işlevi (doğrudan çağrı)', () => {
    for (const olum of [true, false]) {
      for (const kapanisAni of [5, 30, 60, 110]) {
        it(`(1)(2) kapanış kaydın ${kapanisAni} ms sonrasında; program ${olum ? 'kesiliyor' : 'kapanıyor'} → değer duruyor, ikinci dal yok, geçmiş tam bir kez`, async () => {
          const p = await proje()
          yavasAg(p, 20, 30)
          const suren = kaydet(p.ortam, istek(p.esas, { a: 'A1', b: 'B0' }, { a: 'A0', b: 'B0' }))
          await bekle(kapanisAni)
          const o = await kapan(p, olum, suren)
          const s = await bolumuOku(join(o.agYolu, 'projeler', 'P-0001'), 'tedarik')
          expect(s.esas!.kayit.veri).toEqual({ a: 'A1', b: 'B0' })
          expect(cakismalariBul(s).dalUclari).toEqual([])
          expect([...s.kayitlar.values()].filter((x) => x.kayit.veri !== null && (x.kayit.veri as { a?: string }).a === 'A1')).toHaveLength(1)
          expect(await gecmisDurumu(o, [p.esas])).toMatchObject(TAM)
        }, 30_000)
      }
    }

    it('(3) ekran yeniden okumadan A0 → A1 → A0 ve satır ekle → sil', async () => {
      const p = await proje()
      await kaydet(p.ortam, istek(p.esas, { a: 'A1', b: 'B0' }, { a: 'A0', b: 'B0' }))
      await kaydet(p.ortam, istek(p.esas, { a: 'A0', b: 'B0' }, { a: 'A1', b: 'B0' }))
      expect((await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A0', b: 'B0' })
      const satirli = { a: 'A0', b: 'B0', satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
      const bos = { a: 'A0', b: 'B0', satirSirasi: [], satirlar: {} }
      await kaydet(p.ortam, istek(p.esas, bos, { a: 'A0', b: 'B0' }))
      await kaydet(p.ortam, istek(p.esas, satirli, bos))
      await kaydet(p.ortam, istek(p.esas, bos, satirli))
      const s = await bolumuOku(p.klasor, 'tedarik')
      expect(s.esas!.kayit.veri).toEqual(bos)
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(await gecmisDurumu(p.ortam, [p.esas])).toMatchObject(TAM)
    })

    it('(4) ağ yok, bekleyen\\ klasörü yazılamıyor: kayıt bellekte (veri ve geçmişi), uyarı açık; disk düzelince kayıpsız', async () => {
      const p = await proje()
      const izleyici = new ProgramDurumuIzleyici(p.ortam, 'hazır')
      const bekleyen = join(p.ortam.yerelKok, 'bekleyen')
      renameSync(p.ortam.agYolu, `${p.ortam.agYolu}_x`)
      writeFileSync(bekleyen, 'klasör değil')
      const r = await izlenenKayit(p.ortam, izleyici).kaydet(istek(p.esas, { a: 'A1', b: 'B0' }, { a: 'A0', b: 'B0' }))
      expect(r.durum).toBe('bellekte')
      expect(izleyici.durum().yerelDiskHatasi).not.toBeNull()
      rmSync(bekleyen)
      renameSync(`${p.ortam.agYolu}_x`, p.ortam.agYolu)
      await izleyici.denetle()
      expect(izleyici.durum().yerelDiskHatasi).toBeNull()
      expect((await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A1', b: 'B0' })
      expect(await gecmisDurumu(p.ortam, [p.esas])).toMatchObject(TAM)
    })

    it('(5) bakım açıkken: "bakım modu", hiçbir yere yazılmıyor (otomatik kayıt değişikliği tutar ve yeniden dener: otomatikKayit.test.ts MIM-48; kapanış: kapanisTaramasi.test.ts MIM-55)', async () => {
      const p = await proje()
      await bakimAc(p, true)
      const once = agDosyalari(p)
      expect((await kaydet(p.ortam, istek(p.esas, { a: 'A1', b: 'B0' }, { a: 'A0', b: 'B0' }))).durum).toBe('bakım modu')
      expect(agDosyalari(p)).toEqual(once)
      expect(existsSync(join(p.ortam.yerelKok, 'bekleyen')) ? readdirSync(join(p.ortam.yerelKok, 'bekleyen')).filter((d) => d.startsWith('bekleyen_')) : []).toEqual([])
    })

    it('(6) yeni dosya listede geç görünüyor, eski okumayla kaydetme: önceki değişiklik geri alınmıyor; iki yazar: çakışma ve soru', async () => {
      const p = await proje()
      const x = adi(await kaydet(p.ortam, istek(p.esas, { a: 'A1', b: 'B0' }, { a: 'A0', b: 'B0' })))
      const sakli = join(tmp, `sakli${++no}`)
      mkdirSync(sakli)
      renameSync(join(p.klasor, x), join(sakli, x))
      await kaydet(p.ortam, istek(p.esas, { a: 'A0', b: 'B1' }, { a: 'A0', b: 'B0' })) // eski okumayla
      renameSync(join(sakli, x), join(p.klasor, x))
      expect((await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A1', b: 'B1' })
      // İki yazar aynı alanı değiştirdi: soru
      const y = (await bolumuOku(p.klasor, 'tedarik')).esas!.ad
      await kaydet(p.ortam, istek(y, { a: 'A-A', b: 'B1' }, { a: 'A1', b: 'B1' }))
      await kaydet(p.bilgisayar('B'), istek(y, { a: 'A-B', b: 'B1' }))
      const sorular = await cakismalariGetir(p.ortam, 'P-0001')
      expect(sorular.map((q) => q.alanlar.map((a) => a.alan))).toEqual([['a']])
    })

    it('kapanış işareti: kapanış başladıktan sonra kaydetme kabul edilmiyor, hiçbir şey yazılmıyor', async () => {
      const p = await proje()
      await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(p.ortam, 'hazır'), otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok)
      expect(kapanisBasladi(p.ortam)).toBe(true)
      const once = agDosyalari(p)
      expect(await kaydet(p.ortam, istek(p.esas, { a: 'A1', b: 'B0' }))).toEqual({ durum: 'geçersiz istek', hata: 'KAPANIS' })
      expect(agDosyalari(p)).toEqual(once)
    })
  })

  // ─── Çakışma yanıtı ──────────────────────────────────────────────────────────────────────────────────────────
  // Her içerik için ayrı denenir. bir ve iki: aynı kayda (temel) dayanan iki yazarın verisi; sonuc: seçilen taraf → birleşik
  // veri; secilmeyen: "bir" seçilince değişiklik geçmişine yazılan seçilmeyen değer.
  const aciklama = (metin: string, gun: number) => ({ metin, tarih: `2026-12-0${gun}T09:00:00.000Z` })
  const kutu = (deger: unknown, ...gecmis: unknown[]) => ({ kutu: { ad: 'Formülasyon', tur: 'aciklama', deger, gecmis } })
  // F2-16d: görevler (kimlik → numara); sıra listesi verilen sırayla
  const gorevler = (g: Record<string, number>, degisen: Record<string, unknown> = {}) => ({
    gorevSirasi: Object.keys(g),
    gorevler: Object.fromEntries(Object.entries(g).map(([k, no]) => [k, { no, ad: k, grup: 9, ...(degisen[k] === undefined ? {} : { durum: degisen[k] }) }]))
  })
  const YANIT_ORNEKLERI = [
    { ad: 'düz alan', temel: { a: 'A0', b: 'B0' }, bir: { a: 'BIR', b: 'B0' }, iki: { a: 'IKI', b: 'B0' }, alan: 'a', birDeger: 'BIR', sonuc: { bir: { a: 'BIR', b: 'B0' }, iki: { a: 'IKI', b: 'B0' } }, secilmeyen: 'IKI' },
    {
      ad: 'açıklama kutusu (F2-16c)',
      temel: kutu(aciklama('İlk', 1)),
      bir: kutu(aciklama('Bir', 2), aciklama('İlk', 1)),
      iki: kutu(aciklama('İki', 3), aciklama('İlk', 1)),
      alan: 'kutu.deger',
      birDeger: aciklama('Bir', 2),
      sonuc: { bir: kutu(aciklama('Bir', 2), aciklama('İlk', 1), aciklama('İki', 3)), iki: kutu(aciklama('İki', 3), aciklama('İlk', 1), aciklama('Bir', 2)) },
      secilmeyen: aciklama('İki', 3)
    },
    {
      // A satırı değiştirdi; B sildi ve aynı yere yeni satır ekledi
      ad: 'silinen ve değiştirilen satır (F2-16e)',
      temel: { satirSirasi: ['x', 'y', 'z'], satirlar: { x: { v: 1 }, y: { v: 2 }, z: { v: 3 } } },
      bir: { satirSirasi: ['x', 'y', 'z'], satirlar: { x: { v: 1 }, y: { v: 20 }, z: { v: 3 } } },
      iki: { satirSirasi: ['x', 'n', 'z'], satirlar: { x: { v: 1 }, n: { v: 9 }, z: { v: 3 } } },
      alan: 'satirlar.y',
      birDeger: { v: 20 },
      sonuc: {
        bir: { satirSirasi: ['x', 'y', 'n', 'z'], satirlar: { x: { v: 1 }, y: { v: 20 }, n: { v: 9 }, z: { v: 3 } } },
        iki: { satirSirasi: ['x', 'n', 'z'], satirlar: { x: { v: 1 }, n: { v: 9 }, z: { v: 3 } } }
      },
      secilmeyen: undefined // seçilmeyen: silinmiş hali
    },
    {
      // A 33 numaralı görevi değiştirdi; B sildi, eklediği yeni görev de 33 aldı. Tutulan görev numarasını korur.
      ad: 'silinen görevin numarasını almış yeni görev (F2-16d)',
      temel: gorevler({ gorev1: 1, eski: 33 }),
      bir: gorevler({ gorev1: 1, eski: 33 }, { eski: 'Devam ediyor' }),
      iki: gorevler({ gorev1: 1, yeni: 33 }),
      alan: 'gorevler.eski',
      birDeger: { no: 33, ad: 'eski', grup: 9, durum: 'Devam ediyor' },
      sonuc: { bir: gorevler({ gorev1: 1, eski: 33, yeni: 34 }, { eski: 'Devam ediyor' }), iki: gorevler({ gorev1: 1, yeni: 33 }) },
      secilmeyen: undefined
    }
  ]
  describe.each(YANIT_ORNEKLERI)('çakışma yanıtı · $ad', ({ temel, bir, iki, alan, birDeger, sonuc, secilmeyen }) => {
    // A ve B aynı alanı farklı yazdı; A'nın sorusu.
    async function cakisma(): Promise<{ p: Awaited<ReturnType<typeof proje>>; q: CakismaSorusu }> {
      const p = await proje(temel)
      await kaydet(p.ortam, istek(p.esas, bir))
      await kaydet(p.bilgisayar('B'), istek(p.esas, iki))
      const [q] = await cakismalariGetir(p.ortam, 'P-0001')
      return { p, q }
    }
    const sec = (q: CakismaSorusu, hangi: 'bir' | 'iki'): Record<string, 'esas' | 'dal'> => ({ [alan]: isDeepStrictEqual(q.alanlar[0].esasDeger, birDeger) === (hangi === 'bir') ? 'esas' : 'dal' })

    for (const olum of [true, false]) {
      for (const kapanisAni of [5, 30, 60, 110]) {
        it(`(1)(2) kapanış yanıtın ${kapanisAni} ms sonrasında; program ${olum ? 'kesiliyor' : 'kapanıyor'} → seçilen değer duruyor, çakışma yok, seçilmeyen değer geçmişte tam bir kez`, async () => {
          const { p, q } = await cakisma()
          yavasAg(p, 20, 30)
          const suren = cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'bir') })
          await bekle(kapanisAni)
          const o = await kapan(p, olum, suren)
          const s = await bolumuOku(join(o.agYolu, 'projeler', 'P-0001'), 'tedarik')
          expect(cakismalariBul(s).dalUclari).toEqual([])
          expect(s.esas!.kayit.veri).toEqual(sonuc.bir)
          const g = await gecmisDurumu(o, [p.esas])
          expect(g).toMatchObject(TAM)
          expect(g.secilmeyen).toEqual([secilmeyen])
          expect(await cakismalariGetir(o, 'P-0001')).toEqual([])
        }, 30_000)
      }
    }

    it('(1) kapanış yanıttan önce başladı: yanıt kabul edilmiyor, hiçbir şey yazılmıyor, soru yeniden soruluyor', async () => {
      const { p, q } = await cakisma()
      const once = agDosyalari(p)
      await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(p.ortam, 'hazır'), otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok)
      expect(await cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'bir') })).toEqual({ durum: 'geçersiz istek', hata: 'KAPANIS' })
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([]) // kapanışta soru dönmüyor
      expect(agDosyalari(p)).toEqual(once)
      sonKayitlariUnut() // program yeniden açıldı
      expect((await cakismalariGetir(p.ortam, 'P-0001')).map((x) => x.alanlar.map((a) => a.alan))).toEqual([[alan]])
    })

    it('(3) seçimden sonra ekran yeniden okumadan değeri eski haline döndürüyor: son değer kalıyor, geçmiş tam', async () => {
      const { p, q } = await cakisma()
      const r = await cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'iki') })
      expect(r.durum).toBe('birleştirildi')
      await kaydet(p.ortam, istek((r as { ad: string }).ad, sonuc.bir, sonuc.iki))
      const s = await bolumuOku(p.klasor, 'tedarik')
      expect(s.esas!.kayit.veri).toEqual(sonuc.bir)
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(await gecmisDurumu(p.ortam, [p.esas])).toMatchObject(TAM)
    })

    it('(4) ağa yazılamıyor ve bekleyen\\ klasörü yazılamıyor: birleşik kayıt ve geçmişi bellekte, uyarı açık; düzelince çakışma kalmıyor, seçilmeyen değer geçmişte', async () => {
      const { p, q } = await cakisma()
      const izleyici = new ProgramDurumuIzleyici(p.ortam, 'hazır')
      const bekleyen = join(p.ortam.yerelKok, 'bekleyen')
      kurallar.push({ kalip: new RegExp(`^${kacis(p.kok)}${AYIRAC}ag${AYIRAC}projeler${AYIRAC}`), ms: 0, hata: 'EIO' }) // ağa yazma hata veriyor (okuma çalışıyor)
      writeFileSync(bekleyen, 'klasör değil')
      const r = await cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'bir') })
      expect(r.durum).toBe('birleştirildi') // bellekte saklandı
      izleyici.yerelDiskDurumunuGuncelle()
      expect(izleyici.durum().yerelDiskHatasi).not.toBeNull()
      kurallar.length = 0
      rmSync(bekleyen)
      await izleyici.denetle()
      expect(izleyici.durum().yerelDiskHatasi).toBeNull()
      const s = await bolumuOku(p.klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual(sonuc.bir)
      expect((await gecmisDurumu(p.ortam, [p.esas])).secilmeyen).toEqual([secilmeyen])
    })

    it('(5) bakım açıkken yanıt: "bakım modu", hiçbir şey yazılmıyor, soru bakım bitince yeniden soruluyor', async () => {
      const { p, q } = await cakisma()
      const b = await bakimAc(p, true)
      const once = agDosyalari(p)
      expect((await cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'bir') })).durum).toBe('bakım modu')
      expect(agDosyalari(p)).toEqual(once)
      await bakimAc(p, false, [b])
      expect((await cakismalariGetir(p.ortam, 'P-0001')).map((x) => x.alanlar.map((a) => a.alan))).toEqual([[alan]])
    })

    it('(6) yanıt verilirken öteki dal üstüne yeni kayıt geldi (geç görülen dosya): "soru değişti", hiçbir şey yazılmıyor', async () => {
      const { p, q } = await cakisma()
      await kaydet(p.bilgisayar('C'), istek(q.dal, { ...temel, yeni: 'UC' })) // dal ucu değişti
      const once = agDosyalari(p)
      expect(await cakismaYanitla(p.ortam, { kimlik: 'P-0001', bolum: 'tedarik', esas: q.esas, dal: q.dal, secimler: sec(q, 'bir') })).toEqual({ durum: 'soru değişti' })
      expect(agDosyalari(p)).toEqual(once)
    })
  })

  // ─── Sorusuz birleştirme ─────────────────────────────────────────────────────────────────────────────────────
  const SORUSUZ_ORNEKLER = [
    {
      ad: 'iki yazar aynı anda görev ekledi, numara aynı (F2-16d)',
      temel: gorevler({ gorev1: 1 }),
      bir: gorevler({ gorev1: 1, once: 33 }),
      iki: gorevler({ gorev1: 1, sonra: 33 }),
      sonuc: gorevler({ gorev1: 1, once: 33, sonra: 34 })
    },
    { ad: 'farklı alanlar', temel: { a: 'A0', b: 'B0' }, bir: { a: 'A1', b: 'B0' }, iki: { a: 'A0', b: 'B1' }, sonuc: { a: 'A1', b: 'B1' } },
    {
      ad: 'açıklama kutusu: aynı metin, farklı tarih ve farklı geçmiş (F2-16c)',
      temel: kutu(aciklama('İlk', 1)),
      bir: kutu(aciklama('Aynı', 5), aciklama('İlk', 1), aciklama('A ara', 2)),
      iki: kutu(aciklama('Aynı', 6), aciklama('İlk', 1), aciklama('B ara', 3)),
      sonuc: kutu(aciklama('Aynı', 6), aciklama('İlk', 1), aciklama('A ara', 2), aciklama('B ara', 3))
    }
  ]
  describe.each(SORUSUZ_ORNEKLER)('sorusuz birleştirme (proje açılınca) · $ad', ({ temel, bir, iki, sonuc }) => {
    async function dallar(): Promise<Awaited<ReturnType<typeof proje>>> {
      const p = await proje(temel)
      await kaydet(p.ortam, istek(p.esas, bir))
      await kaydet(p.bilgisayar('B'), istek(p.esas, iki))
      return p
    }

    for (const olum of [true, false]) {
      for (const kapanisAni of [5, 30, 60, 110]) {
        it(`(1)(2) kapanış birleştirmenin ${kapanisAni} ms sonrasında; program ${olum ? 'kesiliyor' : 'kapanıyor'} → iki değişiklik de duruyor, çakışma yok, geçmiş tam`, async () => {
          const p = await dallar()
          yavasAg(p, 20, 30)
          const suren = cakismalariGetir(p.ortam, 'P-0001')
          await bekle(kapanisAni)
          const o = await kapan(p, olum, suren)
          expect(await cakismalariGetir(o, 'P-0001')).toEqual([]) // yarım kaldıysa yeniden açılışta birleşiyor
          const s = await bolumuOku(join(o.agYolu, 'projeler', 'P-0001'), 'tedarik')
          expect(cakismalariBul(s).dalUclari).toEqual([])
          expect(s.esas!.kayit.veri).toEqual(sonuc)
          expect(await gecmisDurumu(o, [p.esas])).toMatchObject(TAM)
        }, 30_000)
      }
    }

    it('(4) bekleyen\\ klasörü okunamıyor: birleştirme yapılmıyor (iki dal duruyor); ağa yazılamıyor: birleşik kayıt bekletiliyor, ikinci kez birleştirilmiyor; düzelince tek birleşik kayıt, geçmiş tam', async () => {
      const p = await dallar()
      const izleyici = new ProgramDurumuIzleyici(p.ortam, 'hazır')
      const bekleyen = join(p.ortam.yerelKok, 'bekleyen')
      writeFileSync(bekleyen, 'klasör değil') // yerel disk: bekleyen kayıt olup olmadığı bilinemiyor
      const once = agDosyalari(p)
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([])
      expect(agDosyalari(p)).toEqual(once) // hiçbir şey yazılmadı, iki dal duruyor
      rmSync(bekleyen)
      kurallar.push({ kalip: new RegExp(`^${kacis(p.kok)}${AYIRAC}ag${AYIRAC}projeler${AYIRAC}`), ms: 0, hata: 'EIO' }) // ağa yazma hata veriyor (okuma çalışıyor)
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([])
      expect((await bekleyenleriListele(bekleyen)).bekleyenler.map((b) => [b.kayit.dayanak.length, (b.ekler ?? []).map((e) => e.kayit.bolum)])).toEqual([[2, ['gecmis_2026']]]) // birleşik kayıt ve geçmişi tek birimde
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([]) // bölümün bekleyen kaydı var: ikinci birleştirme yok
      expect((await bekleyenleriListele(bekleyen)).bekleyenler).toHaveLength(1)
      kurallar.length = 0
      await izleyici.denetle()
      const s = await bolumuOku(p.klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual(sonuc)
      expect([...s.kayitlar.values()].filter((x) => x.kayit.dayanak.length === 2)).toHaveLength(1) // tek birleşik kayıt
      expect(await gecmisDurumu(p.ortam, [p.esas])).toMatchObject(TAM)
    })

    it('(5) bakım açıkken: birleştirme yazılmıyor; bakım bitince birleşiyor', async () => {
      const p = await dallar()
      const b = await bakimAc(p, true)
      const once = agDosyalari(p)
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([])
      expect(agDosyalari(p)).toEqual(once)
      await bakimAc(p, false, [b])
      await cakismalariGetir(p.ortam, 'P-0001')
      expect((await bolumuOku(p.klasor, 'tedarik')).esas!.kayit.veri).toEqual(sonuc)
    })

    it('(6) iki bilgisayar aynı anda birleştiriyor: iki birleşik kayıt aynı içerikle soru sormadan birleşiyor', async () => {
      const p = await dallar()
      const B = p.bilgisayar('B')
      await Promise.all([cakismalariGetir(p.ortam, 'P-0001'), cakismalariGetir(B, 'P-0001')])
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([])
      const s = await bolumuOku(p.klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual(sonuc)
    })

    it('kapanış kilidi: kapanış başladıktan sonra proje açılınca birleştirme yapılmıyor, soru dönmüyor', async () => {
      const p = await dallar()
      await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(p.ortam, 'hazır'), otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok)
      const once = agDosyalari(p)
      expect(await cakismalariGetir(p.ortam, 'P-0001')).toEqual([])
      expect(agDosyalari(p)).toEqual(once)
    })
  })

  // ─── Yeni proje ──────────────────────────────────────────────────────────────────────────────────────────────
  describe('yeni proje', () => {
    it('(1) yeni proje oluşturulurken program kesiliyor (kapanış yok): yarım proje okunabiliyor, eksik bölüme kayıt yazılabiliyor, numarası yeniden verilmiyor', async () => {
      const p = await proje()
      kurallar.push({ kalip: new RegExp(`^${kacis(p.kok)}${AYIRAC}ag${AYIRAC}projeler${AYIRAC}P-0002${AYIRAC}(tedarik|genel)_`), ms: 600 }) // F2-48: bölümler birlikte yazılır, genel en son
      const suren = yeniProje(p.ortam)
      await bekle(150) // tedarik ve genel dışındakiler yazıldı
      const kopya = join(tmp, `kopya${++no}`) // program burada kesildi
      cpSync(p.kok, kopya, { recursive: true })
      kurallar.length = 0
      await suren.catch(() => undefined)
      sonKayitlariUnut() // program yeniden açıldı
      const o: VeriOrtami = { ...p.ortam, agYolu: join(kopya, 'ag'), yerelKok: join(kopya, 'A') }
      const yarim = readdirSync(join(o.agYolu, 'projeler', 'P-0002')).filter((d) => d.endsWith('.dat'))
      expect(yarim).toHaveLength(8)
      expect(yarim.filter((d) => /^(tedarik|genel)_/.test(d))).toEqual([])
      const okunan = (await veriIsleyicileri(o).projeOku!('P-0002')) as { hata?: string; bolumler: Record<string, unknown> }
      expect(okunan.hata).toBeUndefined()
      expect((await kaydet(o, { kimlik: 'P-0002', bolum: 'gorevler', dayanak: okunan.bolumler.gorevler === undefined ? null : (okunan.bolumler.gorevler as { esas: { ad: string } }).esas.ad, veri: { x: 1 } })).durum).toBe('yazıldı')
      expect(await yeniProje(o)).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0003' })
    }, 30_000)

    it('(2) kapanış, yeni proje oluşturulurken başlıyor (MIM-55): kapanış oluşturmanın bitmesini bekliyor; proje tam, özeti var', async () => {
      const p = await proje()
      kurallar.push({ kalip: new RegExp(`^${kacis(p.kok)}${AYIRAC}ag${AYIRAC}projeler${AYIRAC}P-0002${AYIRAC}`), ms: 40 })
      const suren = yeniProje(p.ortam)
      await bekle(150) // birkaç bölüm yazıldı
      const o = await kapan(p, true, suren) // kapanış biter bitmez program kesiliyor
      expect(await suren).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0002' })
      expect(readdirSync(join(o.agYolu, 'projeler', 'P-0002')).filter((d) => d.endsWith('.dat'))).toHaveLength(10)
      expect(readdirSync(join(o.agYolu, 'ozetler')).some((d) => d.startsWith('P-0002_'))).toBe(true)
      expect(await yeniProje(o)).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0003' })
    }, 30_000)

    it('(4) ağ yok: proje oluşturulmuyor, yerel diske de bir şey yazılmıyor (yeni proje bekletilmez)', async () => {
      const p = await proje()
      renameSync(p.ortam.agYolu, `${p.ortam.agYolu}_x`)
      await expect(yeniProje(p.ortam)).rejects.toThrow()
      expect(existsSync(join(p.ortam.yerelKok, 'bekleyen')) ? readdirSync(join(p.ortam.yerelKok, 'bekleyen')) : []).toEqual([])
      renameSync(`${p.ortam.agYolu}_x`, p.ortam.agYolu)
    })

    it('(5) bakım açıkken: "bakım modu", hiçbir şey yazılmıyor', async () => {
      const p = await proje()
      await bakimAc(p, true)
      const once = agDosyalari(p)
      expect(await yeniProje(p.ortam)).toEqual({ durum: 'bakım modu' })
      expect(agDosyalari(p)).toEqual(once)
    })

    it('(6) iki bilgisayar aynı anda yeni proje: farklı numaralar', async () => {
      const p = await proje()
      const [a, b] = await Promise.all([yeniProje(p.ortam), yeniProje(p.bilgisayar('B'))])
      expect(new Set([(a as { kimlik: string }).kimlik, (b as { kimlik: string }).kimlik]).size).toBe(2)
    })

    it('kapanış kilidi: kapanış başladıktan sonra yeni proje oluşturulmuyor', async () => {
      const p = await proje()
      await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(p.ortam, 'hazır'), otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok)
      const once = agDosyalari(p)
      expect(await yeniProje(p.ortam)).toEqual({ durum: 'geçersiz istek', hata: 'KAPANIS' })
      expect(agDosyalari(p)).toEqual(once)
    })
  })

  // ─── Pencerenin çarpıyla kapatılması ─────────────────────────────────────────────────────────────────────────
  describe('pencerenin çarpıyla kapatılması', () => {
    it('ilk kapanma isteği durduruluyor, pencere kayıt bitene kadar açık ve "Kaydediliyor…"; bitince program kapanıyor; sonraki istekler durdurulmuyor', async () => {
      const p = await proje()
      const izleyici = new ProgramDurumuIzleyici(p.ortam, 'hazır')
      let birak: () => void = () => undefined
      const engel = new Promise<void>((r) => (birak = r))
      let cikildi = 0
      const istekte = kapanisDenetimi(
        async () => {
          await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: null, ortam: p.ortam } satisfies Kurulum), p.ortam.yerelKok)
          await engel // kayıt sürüyor
        },
        () => cikildi++
      )
      const olay = (): { preventDefault: () => void; durduruldu: boolean } => {
        const o = { durduruldu: false, preventDefault: () => (o.durduruldu = true) }
        return o
      }
      const ilk = olay()
      istekte(ilk) // çarpı
      expect(ilk.durduruldu).toBe(true) // pencere açık kalıyor
      await bekle(20)
      expect(izleyici.durum().kaydediliyor).toBe(true) // "Kaydediliyor…"
      const ikinci = olay()
      istekte(ikinci) // kayıt sürerken yeniden çarpı
      expect(ikinci.durduruldu).toBe(true)
      expect(cikildi).toBe(0)
      birak()
      await bekle(20)
      expect(cikildi).toBe(1) // program kapanıyor
      const son = olay()
      istekte(son) // program kapanırken pencerenin kapanması
      expect(son.durduruldu).toBe(false)
      expect(cikildi).toBe(1)
    })
  })
})
