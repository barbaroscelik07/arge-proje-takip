import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, durumAciklamasiniDegistir, durumAciklamasiOku, klasorYapisiniKur } from '@arge/veri'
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
})
