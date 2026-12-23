import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, bilgiBolumleriniOku, BILGI_DOSYALARI, bolumuOku, cakismalariBul, gecmisiOku, durumAciklamasiniDegistir, durumAciklamasiOku, gorevEkle, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU, type BilgiDosyasiVerisi, type ProjeGorevleriVerisi } from '@arge/veri'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { pencereYazilari } from '../../../kullanici_programi/src/renderer/src/cakismaYazilari'
import type { CakismaSorusu, KaydetSonucu } from '../../../kullanici_programi/src/kopru'

// F2-P11a, F2-P11b: Birleştirme kurallarının programdaki hali: iki bilgisayar, gerçek proje verisi ve gerçek dosyalarla.

describe('birleştirme kuralları programda (F2-P11a, F2-P11b)', () => {
  let tmp: string
  let klasor: string
  let A: VeriOrtami
  let B: VeriOrtami
  let saat: number

  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-kural-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-22T09:00:00.000Z')
    const bilgisayar = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, ad), simdi: () => new Date((saat += 1000)) })
    A = bilgisayar('A')
    B = bilgisayar('B')
    await yeniProje(A, 'Ürün X')
    klasor = join(ag, 'projeler', 'P-0001')
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  const kaydet = async (o: VeriOrtami, bolum: string, dayanak: string, veri: unknown): Promise<string> =>
    ((await izlenenKayit(o).kaydet({ kimlik: 'P-0001', bolum, dayanak, veri })) as KaydetSonucu & { ad: string }).ad
  const esas = async (bolum: string) => (await bolumuOku(klasor, bolum)).esas!
  const yanitla = (o: VeriOrtami, q: CakismaSorusu, secimler: Record<string, 'esas' | 'dal'>) => cakismaYanitla(o, { kimlik: q.kimlik, bolum: q.bolum, esas: q.esas, dal: q.dal, secimler })
  const g = (gun: number): Date => new Date(Date.UTC(2026, 11, gun, 9))
  const h = (metin: string, gun: number) => ({ metin, tarih: g(gun).toISOString() })
  const KUTU = 'bilgiBolumleri.durum.alanlar.formulasyon_aciklamasi.deger'

  it('F2-16c: iki bilgisayar aynı kutuya farklı metin yazdı → tek alanlık soru, metin tarihiyle gösteriliyor; ikisi aynı anda farklı seçerse soru yeniden çıkıyor ve hiçbir açıklama kaybolmuyor', async () => {
    const ilk = await esas('genel')
    const ad1 = await kaydet(A, 'genel', ilk.ad, durumAciklamasiniDegistir(ilk.kayit.veri, 'formulasyon', 'İlk', g(1)))
    const temel = (await esas('genel')).kayit.veri
    await kaydet(A, 'genel', ad1, durumAciklamasiniDegistir(temel, 'formulasyon', 'A yazdı', g(5)))
    await kaydet(B, 'genel', ad1, durumAciklamasiniDegistir(temel, 'formulasyon', 'B yazdı', g(6)))
    const [qa] = await cakismalariGetir(A, 'P-0001')
    const [qb] = await cakismalariGetir(B, 'P-0001')
    expect(qa.alanlar.map((x) => x.alan)).toEqual([KUTU])
    const p = pencereYazilari(qa, 0)
    expect(p.sizinDegeriniz).toMatch(/^A yazdı\nSon güncelleme: 05\.12\.2026 /)
    expect(p.digerDeger).toMatch(/^B yazdı\nSon güncelleme: 06\.12\.2026 /)
    // Her bilgisayar kendi metnini seçti, öteki yanıtı görmeden
    const kendi = (q: CakismaSorusu): Record<string, 'esas' | 'dal'> => ({ [KUTU]: q.alanlar[0].sizinTaraf! })
    const r = await Promise.all([yanitla(A, qa, kendi(qa)), yanitla(B, qb, kendi(qb))])
    expect(r.map((x) => x.durum)).toContain('birleştirildi')
    if (r.every((x) => x.durum === 'birleştirildi')) {
      const [q2] = await cakismalariGetir(A, 'P-0001')
      expect(q2.alanlar.map((x) => x.alan)).toEqual([KUTU])
      expect((await yanitla(A, q2, kendi(q2))).durum).toBe('birleştirildi')
    }
    const s = await bolumuOku(klasor, 'genel')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    const o = durumAciklamasiOku(s.esas!.kayit.veri, 'formulasyon')
    expect([...o.gecmis, o.guncel!].sort((x, y) => (x.tarih < y.tarih ? -1 : 1))).toEqual([h('İlk', 1), h('A yazdı', 5), h('B yazdı', 6)])
  })

  it('F2-16c: ekran yeniden okumadan art arda yazılan açıklamalar (biri kaydedildikten sonra) otomatik kayıtta çakışmıyor, hepsi kutunun geçmişinde', async () => {
    const ilk = await esas('genel')
    const oto = new OtomatikKayit({ ...izlenenKayit(A), gecikme: 20, yenidenDeneme: 20 })
    let onceki: unknown = ilk.kayit.veri
    for (const [i, metin] of ['Bir', 'İki', 'Bir'].entries()) {
      const veri = durumAciklamasiniDegistir(onceki, 'formulasyon', metin, g(i + 1))
      oto.degisiklik({ kimlik: 'P-0001', bolum: 'genel', dayanak: ilk.ad, onceki, veri })
      onceki = veri
      if (i === 0) for (let j = 0; j < 300 && oto.bekleyenDegisiklikVar(); j++) await new Promise((r) => setTimeout(r, 10))
    }
    for (let j = 0; j < 300 && oto.bekleyenDegisiklikVar(); j++) await new Promise((r) => setTimeout(r, 10))
    const s = await bolumuOku(klasor, 'genel')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(durumAciklamasiOku(s.esas!.kayit.veri, 'formulasyon')).toEqual({ guncel: h('Bir', 3), gecmis: [h('Bir', 1), h('İki', 2)] })
  })

  // Bilgiler sekmesinin görünümü (bütün dosyalardan).
  const gorunum = async () => bilgiBolumleriniOku(Object.fromEntries(await Promise.all(BILGI_DOSYALARI.map(async (d) => [d, (await esas(d)).kayit.veri] as const))))

  it('F2-16e · Bitti: bölüm silme–değiştirme sorusunda "tut" → bölüm Bilgiler sekmesinde eski sırasında, içeriği tam; "sil" → bölüm yok, içeriği geçmişte', async () => {
    const once = (await gorunum()).map((b) => b.kimlik)
    const p = await esas('patent')
    const degisen = structuredClone(p.kayit.veri) as BilgiDosyasiVerisi
    const t = degisen.bilgiBolumleri.patent.tablolar.patentler
    t.satirlar.r1 = { patent_no: 'TR 2026/01' }
    t.satirSirasi.push('r1')
    for (const secim of ['tut', 'sil'] as const) {
      const e = await esas('patent')
      await kaydet(A, 'patent', e.ad, { ...(e.kayit.veri as object), bilgiBolumleri: {} }) // A bölümü sildi
      await kaydet(B, 'patent', e.ad, degisen) // B satır ekledi
      const [q] = await cakismalariGetir(A, 'P-0001')
      expect(q.alanlar.map((x) => x.alan)).toEqual(['bilgiBolumleri.patent'])
      const tutan = q.alanlar[0].esasDeger === undefined ? 'dal' : 'esas'
      const r = await yanitla(A, q, { 'bilgiBolumleri.patent': secim === 'tut' ? tutan : tutan === 'esas' ? 'dal' : 'esas' })
      if (r.durum !== 'birleştirildi') throw new Error(r.durum)
      const b = await gorunum()
      if (secim === 'tut') {
        expect(b.map((x) => x.kimlik)).toEqual(once)
        expect(b.find((x) => x.kimlik === 'patent')!.tablolar[0].satirlar).toEqual([{ kimlik: 'r1', patent_no: 'TR 2026/01' }])
        t.satirlar.r1.patent_no = 'TR 2026/02' // ikinci turda B'nin değişikliği
      } else {
        expect(b.map((x) => x.kimlik)).toEqual(once.filter((x) => x !== 'patent'))
        const g = (await gecmisiOku(klasor, 2026)).filter((x) => x.kayit === r.ad)
        expect(JSON.stringify(g)).toContain('TR 2026/02') // silinen içerik geçmişte
      }
    }
  })

  it('F2-16e · Bitti: alan silme–değiştirme sorusunda "tut" → alan eski sırasında, değeri tam', async () => {
    const e = await esas('genel')
    const silen = structuredClone(e.kayit.veri) as BilgiDosyasiVerisi
    delete silen.bilgiBolumleri.genel.alanlar.doz
    silen.bilgiBolumleri.genel.alanSirasi = silen.bilgiBolumleri.genel.alanSirasi.filter((k) => k !== 'doz')
    const degistiren = structuredClone(e.kayit.veri) as BilgiDosyasiVerisi
    degistiren.bilgiBolumleri.genel.alanlar.doz.deger = '5 mg'
    await kaydet(A, 'genel', e.ad, silen)
    await kaydet(B, 'genel', e.ad, degistiren)
    const [q] = await cakismalariGetir(B, 'P-0001')
    expect(q.alanlar.map((x) => x.alan)).toEqual(['bilgiBolumleri.genel.alanlar.doz'])
    expect((await yanitla(B, q, { 'bilgiBolumleri.genel.alanlar.doz': q.alanlar[0].sizinTaraf! })).durum).toBe('birleştirildi')
    expect((await esas('genel')).kayit.veri).toEqual(degistiren) // sıra ve içerik: silme hiç olmamış gibi
  })

  // ─── F2-16d: görev numaraları ───
  const bitene = async (oto: OtomatikKayit): Promise<void> => {
    for (let j = 0; j < 400 && oto.bekleyenDegisiklikVar(); j++) await new Promise((r) => setTimeout(r, 10))
  }
  const ekle = (v: ProjeGorevleriVerisi, ad: string): ProjeGorevleriVerisi => gorevEkle(v, { ad, grup: 9 }).veri
  const eklenenler = async (): Promise<Record<string, number>> =>
    Object.fromEntries(Object.values(((await esas('gorevler')).kayit.veri as ProjeGorevleriVerisi).gorevler).filter((x) => x.no > 32).map((x) => [x.ad, x.no]))

  it('F2-16d · Bitti: iki bilgisayar aynı anda görev ekliyor → proje açılınca soru yok, numaralar tekil; ikisi aynı anda birleştirse de aynı numaralar', async () => {
    const e = await esas('gorevler')
    const v = e.kayit.veri as ProjeGorevleriVerisi
    await kaydet(A, 'gorevler', e.ad, ekle(v, 'A görevi'))
    await kaydet(B, 'gorevler', e.ad, ekle(ekle(v, 'B görevi'), 'B görevi 2'))
    expect(await Promise.all([cakismalariGetir(A, 'P-0001'), cakismalariGetir(B, 'P-0001')])).toEqual([[], []])
    expect(await cakismalariGetir(A, 'P-0001')).toEqual([])
    expect(await eklenenler()).toEqual({ 'A görevi': 33, 'B görevi 2': 34, 'B görevi': 35 })
    expect(cakismalariBul(await bolumuOku(klasor, 'gorevler')).dalUclari).toEqual([])
  })

  // Kullanıcı ekranı yeniden okumadan iki görev ekler: ikincisi, birincisini görmeyen ekrandan (iki numara da 33).
  async function ikiGorev(oto: OtomatikKayit, arada: () => Promise<void>): Promise<void> {
    const e = await esas('gorevler')
    const v = e.kayit.veri as ProjeGorevleriVerisi
    const degis = (veri: unknown) => oto.degisiklik({ kimlik: 'P-0001', bolum: 'gorevler', dayanak: e.ad, onceki: v, veri })
    expect(degis(ekle(v, 'Birinci'))).toEqual({ durum: 'alındı' })
    await arada()
    expect(degis(ekle(v, 'İkinci'))).toEqual({ durum: 'alındı' })
  }
  const sonuc = { Birinci: 33, İkinci: 34 }

  it('F2-16d (4) otomatik kayıt: ağ yok ve bekleyen\\ klasörü yazılamıyor; kayıt bellekte beklerken ikinci görev ekleniyor → düzelince ikisi de tekil numarayla, geçmişte', async () => {
    const izleyici = new ProgramDurumuIzleyici(A, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(A, izleyici), gecikme: 10, yenidenDeneme: 20 })
    const bekleyen = join(A.yerelKok, 'bekleyen')
    await kaydet(A, 'tedarik', (await esas('tedarik')).ad, {}) // yerel kopya klasörü oluşsun
    await izlenenKayit(A).kaydet({ kimlik: 'P-0001', bolum: 'gorevler', dayanak: (await esas('gorevler')).ad, veri: (await esas('gorevler')).kayit.veri })
    await ikiGorev(oto, async () => {
      renameSync(A.agYolu, `${A.agYolu}_x`)
      rmSync(bekleyen, { recursive: true, force: true })
      writeFileSync(bekleyen, 'klasör değil')
      await bitene(oto)
      izleyici.yerelDiskDurumunuGuncelle()
      expect(izleyici.durum().yerelDiskHatasi).not.toBeNull()
    })
    await bitene(oto)
    rmSync(bekleyen)
    renameSync(`${A.agYolu}_x`, A.agYolu)
    await izleyici.denetle()
    await bitene(oto)
    await izleyici.denetle()
    expect(await eklenenler()).toEqual(sonuc)
    expect(cakismalariBul(await bolumuOku(klasor, 'gorevler')).dalUclari).toEqual([])
    expect(JSON.stringify(await gecmisiOku(klasor, 2026))).toMatch(/Birinci.*İkinci/)
  })

  it('F2-16d (5) otomatik kayıt: bakım açıkken iki görev ekleniyor → ağa yazılmıyor; bakım bitince ikisi de tekil numarayla', async () => {
    const sistem = join(A.agYolu, 'sistem')
    const bakim = (acik: boolean, dayanak: string[]) => kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: dayanak.length + 1, dayanak, tarih: '2026-12-22T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] })
    const oto = new OtomatikKayit({ ...izlenenKayit(A), gecikme: 10, yenidenDeneme: 20 })
    const ad = await bakim(true, [])
    await ikiGorev(oto, () => new Promise((r) => setTimeout(r, 100)))
    await new Promise((r) => setTimeout(r, 100))
    expect(await eklenenler()).toEqual({})
    await bakim(false, [ad])
    await bitene(oto)
    expect(await eklenenler()).toEqual(sonuc)
  })

  it('F2-16d (6) otomatik kayıt: iki bilgisayar yeni dosyaları geç görüyor; B, A\'nın kaydını görmeden görev ekliyor → proje açılınca numaralar tekil', async () => {
    const [otoA, otoB] = [A, B].map((o) => new OtomatikKayit({ ...izlenenKayit(o), gecikme: 10, yenidenDeneme: 20 }))
    const e = await esas('gorevler')
    const v = e.kayit.veri as ProjeGorevleriVerisi
    otoA.degisiklik({ kimlik: 'P-0001', bolum: 'gorevler', dayanak: e.ad, onceki: v, veri: ekle(v, 'A 1') })
    await bitene(otoA)
    otoB.degisiklik({ kimlik: 'P-0001', bolum: 'gorevler', dayanak: e.ad, onceki: v, veri: ekle(v, 'B 1') }) // eski okuma
    await bitene(otoB)
    expect(cakismalariBul(await bolumuOku(klasor, 'gorevler')).dalUclari).toHaveLength(1)
    expect(await cakismalariGetir(B, 'P-0001')).toEqual([])
    expect(await eklenenler()).toEqual({ 'A 1': 33, 'B 1': 34 })
  })
})
