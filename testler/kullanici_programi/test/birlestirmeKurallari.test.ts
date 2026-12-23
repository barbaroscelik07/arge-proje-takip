import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bilgiBolumleriniOku, BILGI_DOSYALARI, bolumuOku, cakismalariBul, gecmisiOku, durumAciklamasiniDegistir, durumAciklamasiOku, klasorYapisiniKur, type BilgiDosyasiVerisi } from '@arge/veri'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { pencereYazilari } from '../../../kullanici_programi/src/renderer/src/cakismaYazilari'
import type { CakismaSorusu, KaydetSonucu } from '../../../kullanici_programi/src/kopru'

// F2-P11a: Birleştirme kurallarının programdaki hali: iki bilgisayar, gerçek proje verisi ve gerçek dosyalarla.

describe('birleştirme kuralları programda (F2-P11a)', () => {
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
})
