import ExcelJS from 'exceljs'
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { gorevlerSekmesi, projeIlerlemesi, VARSAYILAN_MILESTONE_TANIMI, type MilestoneTanimi } from '../../../ortak/veri/src/index.js'
import { dosyadaki, formulu, Hesap } from './yardimci/hesapla.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { bosProje, ekliProje, ORNEKLER, uygulanamazliProje } from './yardimci/ornekProjeler.js'
import { uydurProje } from './yardimci/uydurProje.js'

const SIMDI = new Date(2026, 11, 28, 15, 5)
beforeAll(() => { vi.useFakeTimers({ now: SIMDI, toFake: ['Date'] }) }) // TODAY()
afterAll(() => { vi.useRealTimers() })

async function rapor(veriler: Record<string, unknown>, tanim: MilestoneTanimi | null = VARSAYILAN_MILESTONE_TANIMI): Promise<ExcelJS.Workbook> {
  const kitap = new ExcelJS.Workbook()
  await kitap.xlsx.load((await projeRaporu({ veriler, tanim, simdi: SIMDI, kimlik: KIMLIKLER }, KAYNAKLAR)).buffer as ArrayBuffer)
  return kitap
}
const kart = async (veriler: Record<string, unknown>) => (await rapor(veriler)).getWorksheet('Proje Kartı')!

const dolgu = (h: ExcelJS.Cell): string | undefined => (h.fill as ExcelJS.FillPattern | undefined)?.fgColor?.argb?.slice(2)
const KIMLIK = 51
// Satırın görünen hücreleri (birleşik hücre bir kez), soldan sağa.
const hucreler = (ws: ExcelJS.Worksheet, r: number): ExcelJS.Cell[] => Array.from({ length: KIMLIK - 1 }, (_, i) => ws.getCell(r, i + 1)).filter((h) => h.isMerged && h.master === h)
const yazilar = (ws: ExcelJS.Worksheet, r: number): unknown[] => hucreler(ws, r).map((h) => dosyadaki(h))
const satirlar = (ws: ExcelJS.Worksheet): number[] => Array.from({ length: ws.rowCount - 3 }, (_, i) => i + 4)
const bolumler = (ws: ExcelJS.Worksheet): string[] => satirlar(ws).filter((r) => dolgu(ws.getCell(r, 1)) === '1F2933').map((r) => ws.getCell(r, 1).text)
const bul = (ws: ExcelJS.Worksheet, kimlik: string): number => {
  const r = satirlar(ws).find((x) => ws.getCell(x, KIMLIK).value === kimlik)
  if (r === undefined) throw new Error(`Satır yok: ${kimlik}`)
  return r
}
// Etiketin sağındaki değer hücresi.
const alan = (ws: ExcelJS.Worksheet, etiket: string): ExcelJS.Cell => {
  for (const r of satirlar(ws)) {
    const h = hucreler(ws, r)
    const i = h.findIndex((x) => x.value === etiket && dolgu(x) === 'E8F6F9')
    if (i >= 0) return h[i + 1]!
  }
  throw new Error(`Alan yok: ${etiket}`)
}
const seri = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000 + 25_569

describe('F4-04 Proje Kartı sayfası', () => {
  it('bölümler tasarımdaki sırada; kullanıcının bölümü bütün hazır bölümlerden sonra', async () => {
    const [ilk, durum, ...sonra] = ['Genel proje bilgileri', 'Proje durumu ve açıklamalar', 'Etkin madde', 'DMF / CEP', 'Referans ürün', 'Patent', 'GRLS ve alternatif kaynaklar', 'Formülasyon ve üretim']
    expect(bolumler(await kart(bosProje()))).toEqual([ilk, ...sonra, 'Dokümanlar']) // açıklama kutularının hepsi boş
    expect(bolumler(await kart(ekliProje()))).toEqual([ilk, durum, ...sonra, 'Uydurma bölüm', 'Dokümanlar'])
  })

  it('F4-31: yalnızca dolu açıklama kutuları yazılır, programdaki sırayla; kullanıcının aynı adlı alanı kutu sayılmaz', async () => {
    const satirlari = async (v: Record<string, unknown>) => {
      const ws = await kart(v)
      return satirlar(ws).filter((r) => String(ws.getCell(r, KIMLIK).value).startsWith('alan:durum:')).map((r) => yazilar(ws, r))
    }
    const v = uydurProje({ aciklama: { patent: 'Patent yazısı', etkinMaddeSiparisi: 'Sipariş yazısı', analitik: 'Analitik yazısı', formulasyon: 'Formülasyon yazısı' } }) as Record<string, any>
    const gun = seri('2026-12-18')
    const [formulasyon, analitik, siparis, patent] = [['Formülasyon', 'Formülasyon yazısı', gun], ['Analitik', 'Analitik yazısı', gun], ['Etkin madde siparişi', 'Sipariş yazısı', gun], ['Patent', 'Patent yazısı', gun]]
    expect(await satirlari(v)).toEqual([formulasyon, analitik, siparis, patent])
    // Boşaltılmış kutu (alanı durur, yazısı boş), hiç yazılmamış kutu ve yalnızca boşluk.
    const durum = v['genel'].bilgiBolumleri.durum
    durum.alanlar.formulasyon_aciklamasi.deger.metin = ''
    durum.alanlar.patent_aciklamasi.deger.metin = ' \n '
    durum.alanlar.analitik_aciklamasi.deger = null
    expect(await satirlari(v)).toEqual([siparis])
    durum.alanlar.kendi = { ad: 'Patent', tur: 'metin', sablondan: false, deger: null }
    durum.alanSirasi.push('kendi')
    expect(await satirlari(v)).toEqual([siparis, ['Patent', '']])
  })

  it('F4-31: etkin maddenin iki uzun metni bölümün sonunda; boş olan yer kaplamaz; geri aktarımdaki yeri kartın kendisi', async () => {
    const v = uygulanamazliProje()
    const kitap = await rapor(v)
    const ws = kitap.getWorksheet('Proje Kartı')!
    const r = bul(ws, 'em:e1/metin:1')
    expect([yazilar(ws, r), yazilar(ws, r + 1)]).toEqual([['Açıklama', 'Hedef PSD uydurma bir kaynaktan alındı.\nSeçilen kaynak: Üretici A'], ['Farmakope ve analitik metot', 'Uydurma farmakope monografı var; analitik metot firma içi.']])
    expect(r).toBeGreaterThan(bul(ws, 'mensei:e1/m3'))
    expect(r).toBeLessThan(bul(ws, 'baslik:dmf_cep/ureticiler'))
    expect([dolgu(hucreler(ws, r)[1]!), ws.getRow(r).height > 18]).toEqual([undefined, true])
    const program = kitap.getWorksheet('Program')!
    const yerler = Array.from({ length: program.rowCount }, (_, i) => program.getCell(i + 1, 6).value)
    expect(yerler).toEqual(expect.arrayContaining(['etkin_madde/etkinMaddeler/e1/aciklama', 'etkin_madde/etkinMaddeler/e1/farmakope_analitik_metot']))
    const em = v['etkin_madde'].etkinMaddeler.e1
    em.aciklama = ''
    const yeni = await kart(v)
    expect(yazilar(yeni, bul(yeni, 'em:e1/metin:1'))[0]).toBe('Farmakope ve analitik metot')
    delete em.farmakope_analitik_metot
    const bos = await kart(v)
    expect(() => bul(bos, 'em:e1/metin:1')).toThrow()
  })

  it('F4-31: boş tarih ve SKT hücresi de tarih biçiminde; Excel\'de yazılan tarih programdaki gibi görünür', async () => {
    const kitap = await rapor(bosProje())
    const ws = kitap.getWorksheet('Proje Kartı')!
    expect([alan(ws, 'Başlangıç').numFmt, hucreler(ws, bul(ws, 'bos:patent/patentler'))[2]!.numFmt]).toEqual(['dd.mm.yyyy', 'dd.mm.yyyy'])
    const g = kitap.getWorksheet('Görevler')!
    const r = Array.from({ length: g.rowCount }, (_, i) => i + 1).find((x) => x > 6 && g.getCell(x, 1).value === 1)!
    expect([9, 10].map((c) => [g.getCell(r, c).value, g.getCell(r, c).numFmt])).toEqual([[null, 'dd.mm.yyyy'], [null, 'dd.mm.yyyy']])
  })

  it('genel bilgiler çizimdeki sırada; ilerlemeler ve geciken görev çizimdeki yazıyla', async () => {
    const ws = await kart(uygulanamazliProje())
    const r = bul(ws, 'alan:genel:1')
    expect([0, 1, 2, 3, 4].map((i) => yazilar(ws, r + i))).toEqual([
      ['Durum', 'Devam ediyor', 'Öncelik', 1, 'Tür', 'Jenerik'], ['Proje kodu', 'UYD-001', 'Doz', '10 mg', 'Farmasötik form', 'Film kaplı tablet'],
      ['Başlangıç', seri('2026-05-04'), 'Hedef bitiş', seri('2027-09-30'), 'Ana proje', ''], ['Formülasyon', 'Ayşe Örnek', 'Analitik', 'Veli Deneme', 'Analist', ''],
      ['Genel ilerleme', '%14 · 4 / 28 görev', 'Milestone ilerleme', '%21 · 3 / 14', 'Geciken görev', '2 (en uzun 14 gün)']
    ])
  })

  it('boş tabloda "Kayıt yok"; satırı düzenlenebilir (beyaz), hesaplanan sütunu gri', async () => {
    const ws = await kart(bosProje())
    for (const t of ['dmf_cep/ureticiler', 'referans/referans_urunler', 'patent/patentler', 'grls/alternatif_kaynaklar', 'formulasyon/birim_formul', 'dokumanlar']) {
      const r = bul(ws, `bos:${t}`)
      expect(yazilar(ws, r)[0]).toBe('Kayıt yok')
      expect(yazilar(ws, r).slice(1).every((x) => x === '')).toBe(true)
      expect(dolgu(ws.getCell(r, 1))).toBe(t === 'dokumanlar' ? 'F1F4F8' : undefined)
    }
    expect(hucreler(ws, bul(ws, 'bos:referans/referans_urunler')).map(dolgu)).toEqual([undefined, undefined, 'F1F4F8', undefined])
  })

  it('iki bilgi tek hücrede birleşmez: belge no, versiyon, ülke, hedef PSD ve açıklama tarihi ayrı', async () => {
    const ws = await kart(uygulanamazliProje())
    expect(yazilar(ws, bul(ws, 'baslik:dmf_cep/ureticiler'))).toEqual(['Üretici', 'DMF', 'DMF belge no', 'DMF versiyon', 'CEP', 'CEP belge no', 'Geliş tarihi', 'Değerlendirme'])
    // "Yok" iken saklı kalan belge no görünmez.
    expect(yazilar(ws, bul(ws, 'bilgi:dmf_cep/ureticiler/u1'))).toEqual(['Üretici A Farma', 'Var', 'A-DMF-07', 'v2', 'Yok', '', seri('2026-06-26'), 'Uygun'])
    expect(yazilar(ws, bul(ws, 'em:e1:2'))).toEqual(['Hedef D10 (µm)', '≤ 5', 'Hedef D50 (µm)', '10–20', 'Hedef D90 (µm)', '≤ 45'])
    expect(yazilar(ws, bul(ws, 'alan:durum:2'))).toEqual(['Analitik', 'Metot validasyonu sürüyor.', seri('2026-12-18')])
    expect(yazilar(ws, bul(ws, 'lot:e1/m1/l1')).slice(0, 3)).toEqual(['Üretici A Farma', 'Hindistan', 'L001'])
  })

  it('lot tablosu: sipariş ve lot bilgisi gri formül, ölçümler düzenlenir; siparişi olmayan menşei de var; bağlı üreticinin adı DMF / CEP tablosundan', async () => {
    const ws = await kart(uygulanamazliProje())
    const gri = (k: string) => hucreler(ws, bul(ws, k)).map((h) => dolgu(h) === 'F1F4F8')
    const [E, H] = [true, false]
    expect(gri('lot:e1/m1/l1')).toEqual([E, H, E, E, E, E, E, H, H, H, H])
    expect(gri('lot:e1/m1/l2')).toEqual([E, E, E, E, E, E, E, H, H, H, H]) // ülke menşeinin ilk satırında düzenlenir
    expect(yazilar(ws, bul(ws, 'lot:e1/m1/l2'))).toEqual(['Üretici A Farma', 'Hindistan', 'L002', 'Temin edildi', 5, seri('2026-09-03'), seri('2029-06-01'), 2.1, 14.8, 40.1, 'Uygun'])
    expect(yazilar(ws, bul(ws, 'mensei:e1/m3')).slice(0, 4)).toEqual(['Siparişsiz Üretici', '', '', ''])
    expect(yazilar(ws, bul(ws, 'lot:e1/m2/l1')).slice(0, 5)).toEqual(['Bağsız Üretici', 'Çin', '', 'Sipariş edildi', ''])
  })

  it('kullanıcının alanı, sütunu ve tablosu bölümünün sonunda; silinen alan ve tablo yok; yeniden adlandırılan bölüm kendi adıyla', async () => {
    const v = ekliProje()
    const formul = v['formulasyon'].bilgiBolumleri.formulasyon
    delete formul.alanlar.uretim_formati
    formul.alanSirasi = formul.alanSirasi.filter((k: string) => k !== 'uretim_formati')
    delete v['grls'].bilgiBolumleri.grls
    v['patent'].bilgiBolumleri.patent.ad = 'Patentler ve haklar'
    const ws = await kart(v)
    expect(bolumler(ws)).toEqual(expect.arrayContaining(['Patentler ve haklar']))
    expect(bolumler(ws)).not.toContain('GRLS ve alternatif kaynaklar')
    expect(() => alan(ws, 'Üretim formatı')).toThrow()
    const r = bul(ws, 'alan:formulasyon:1')
    expect([yazilar(ws, r), yazilar(ws, r + 1).slice(0, 2)]).toEqual([['Üretim yöntemi', 'Yaş granülasyon', 'Tablet sertliği', 95.5, 'Kaplama', 'Evet'], ['Kullanılan ekipman', 'Mikser; Fırın']])
    expect(alan(ws, 'Tablet sertliği').numFmt).toBe('General" N"')
    expect(yazilar(ws, bul(ws, 'baslik:patent/patentler')).at(-1)).toBe('Ülke')
    expect(bul(ws, 'baslik:formulasyon/t1')).toBeGreaterThan(bul(ws, 'baslik:formulasyon/birim_formul'))
    expect(ws.getCell(bul(ws, 'baslik:formulasyon/t1') - 1, 1).value).toBe('Stabilite sonuçları')
  })

  it('sayfaya sığmayan tablo sütunları bölünerek yazılır, hiçbir sütun kaybolmaz; ikinci parçanın ilk sütunu gri', async () => {
    const ws = await kart(ekliProje())
    const basliklar = [yazilar(ws, bul(ws, 'baslik:formulasyon/t1')), yazilar(ws, bul(ws, 'baslik:formulasyon/t1#2'))]
    expect([...basliklar[0]!, ...basliklar[1]!.slice(1)]).toEqual(['Zaman', 'Tarih', 'Görünüş', 'Miktar tayini', 'Safsızlık', 'Çözünme', 'Sertlik', 'Su', 'Uygun mu', 'Not'])
    expect(basliklar[1]![0]).toBe('Zaman')
    const r = bul(ws, 'bilgi:formulasyon/t1/s1#2')
    expect([yazilar(ws, r), hucreler(ws, r).map(dolgu)]).toEqual([['0. ay', 'Uydurma not'], ['F1F4F8', undefined]])
    expect(yazilar(ws, bul(ws, 'bilgi:formulasyon/t1/s2')).at(-1)).toBe('') // işaretsiz onay kutusu
  })

  it('doküman alanı gri adla, internet adresi bağlantıyla; Dokümanlar tablosunda ağ adresi yok', async () => {
    const ws = await kart(ekliProje())
    expect([alan(ws, 'Üretim kaydı').value, dolgu(alan(ws, 'Üretim kaydı'))]).toEqual(['Uydurma üretim kaydı.docx', 'F1F4F8'])
    expect([alan(ws, 'Kaynak sayfa').value, dolgu(alan(ws, 'Kaynak sayfa'))]).toEqual([expect.objectContaining({ text: 'Örnek belge', hyperlink: 'https://example.com/belge' }), undefined])
    expect(yazilar(ws, bul(ws, 'dok:d1'))).toEqual(['Uydurma üretim kaydı.docx', '4 · Referans ürün siparişi', 'Taslak', seri('2026-12-01')])
  })

  it('sayfa ayarları: dikey A4, bir sayfa genişliği, bant yinelenir; kimlik sütunu gizli; en altta not; koruma yok', async () => {
    const kitap = await rapor(bosProje())
    const ws = kitap.getWorksheet('Proje Kartı')!
    expect(ws.pageSetup).toMatchObject({ paperSize: 9, orientation: 'portrait', fitToWidth: 1, fitToHeight: 0, printTitlesRow: '1:3' })
    expect(ws.getColumn(KIMLIK).hidden).toBe(true)
    expect(ws.getCell(ws.rowCount, 1).value).toBe('Bu dosya Excel\'de düzenlenip programa geri aktarılabilir. Gri hücreler kendiliğinden hesaplanır, üzerine yazmayın.')
    expect(kitap.getWorksheet('Hesap')!.state).toBe('hidden')
    for (const s of kitap.worksheets) expect((s as unknown as { sheetProtection: unknown }).sheetProtection ?? null).toBeNull()
  })

  it('F4-37: proje durumunda açılır liste, bütün tarih hücrelerinde denetim; boş tablonun satırında da', async () => {
    const ws = await kart(ekliProje())
    expect(alan(ws, 'Öncelik').dataValidation).toMatchObject({ type: 'list', showErrorMessage: true, errorStyle: 'stop', error: 'Lütfen listeden seçin.', formulae: ['"1,2,3,4,5"'] })
    expect(alan(ws, 'Durum').dataValidation).toMatchObject({ type: 'list', showErrorMessage: true, errorStyle: 'stop', error: 'Lütfen listeden seçin.', formulae: ['"Devam ediyor,Tamamlandı,Başlamadı,Beklemede,Yarım kaldı,İptal edildi"'] })
    const denetimli = (h: ExcelJS.Cell) => h.dataValidation?.type === 'date'
    expect(['Başlangıç', 'Hedef bitiş', 'Proje kodu'].map((e) => denetimli(alan(ws, e)))).toEqual([true, true, false])
    expect(hucreler(ws, bul(ws, 'bilgi:patent/patentler/a1')).map(denetimli)).toEqual([false, false, true, true, false, false])
    expect(hucreler(ws, bul(ws, 'bos:kb/bt')).map(denetimli)).toEqual([false, true])
    expect(hucreler(ws, bul(ws, 'lot:e1/m1/l1')).some(denetimli)).toBe(false) // gri geliş tarihi
  })

  it('kısa yazı hücresi metin biçiminde: "10-12" tarihe dönmez', async () => {
    const kitap = await rapor(uygulanamazliProje())
    expect(alan(kitap.getWorksheet('Proje Kartı')!, 'Proje kodu').numFmt).toBe('@')
  })
})

describe('F4-04 formüller', () => {
  it.each(ORNEKLER)('%s: her formülün yeniden hesaplanan sonucu dosyadakiyle aynı, hata yok', async (_, veri) => {
    const kitap = await rapor(veri())
    const h = new Hesap(kitap)
    let sayi = 0
    for (const ws of kitap.worksheets) ws.eachRow((satir) => satir.eachCell((c) => {
      if (formulu(c) === undefined) return
      sayi++
      expect([ws.name, c.address, h.deger(ws.name, c.address)]).toEqual([ws.name, c.address, dosyadaki(c)])
    }))
    expect(sayi).toBeGreaterThan(100)
  })

  it('görev Excel\'de tamamlanınca iki ilerleme ve geciken görev programın hesabıyla aynı değişir', async () => {
    const v = uygulanamazliProje()
    const kitap = await rapor(v)
    const [ws, g, h] = [kitap.getWorksheet('Proje Kartı')!, kitap.getWorksheet('Görevler')!, new Hesap(kitap)]
    const adres = (e: string) => alan(ws, e).address
    const satir = (no: number) => Array.from({ length: g.rowCount }, (_, i) => i + 1).find((r) => r > 6 && g.getCell(r, 1).value === no)!
    h.yaz('Görevler', `C${satir(4)}`, 'Tamamlandı')
    h.yaz('Görevler', `C${satir(7)}`, 'Uygulanamaz')
    v['gorevler'].gorevler['4'].durum = 'Tamamlandı'
    v['gorevler'].gorevler['7'].durum = 'Uygulanamaz'
    const yeni = await kart(v)
    for (const e of ['Genel ilerleme', 'Milestone ilerleme', 'Geciken görev']) expect(h.deger('Proje Kartı', adres(e))).toBe(dosyadaki(alan(yeni, e)))
    expect(h.deger('Proje Kartı', adres('Geciken görev'))).toBe('1 (en uzun 4 gün)')
    h.yaz('Proje Kartı', adres('Durum'), 'Tamamlandı') // kapanmış projede gecikme sayılmaz
    expect(h.deger('Proje Kartı', adres('Geciken görev'))).toBe('0')
  })

  it('yüzde programdaki gibi: hepsi bitmeden 100 olmaz; uygulanabilir görev yoksa "—"', async () => {
    const v = bosProje()
    const gorevler = Object.values(v['gorevler'].gorevler as Record<string, { durum?: string }>)
    const kitap = await rapor(v)
    const [ws, g] = [kitap.getWorksheet('Proje Kartı')!, kitap.getWorksheet('Görevler')!]
    const satirNo = Array.from({ length: g.rowCount }, (_, i) => i + 1).filter((r) => r > 7 && typeof g.getCell(r, 1).value === 'number' && g.getCell(r, 2).value !== null)
    const h = new Hesap(kitap)
    satirNo.forEach((r, i) => {
      h.yaz('Görevler', `C${r}`, 'Tamamlandı')
      gorevler[i]!.durum = 'Tamamlandı'
      const p = projeIlerlemesi(v['gorevler'])
      expect(h.deger('Proje Kartı', alan(ws, 'Genel ilerleme').address)).toBe(`%${p.yuzde} · ${p.tamamlanan} / ${p.uygulanabilir} görev`)
    })
    expect(h.deger('Proje Kartı', alan(ws, 'Milestone ilerleme').address)).toBe('%100 · 16 / 16')
    for (const r of satirNo) h.yaz('Görevler', `C${r}`, 'Uygulanamaz')
    expect(['Genel ilerleme', 'Milestone ilerleme'].map((e) => h.deger('Proje Kartı', alan(ws, e).address))).toEqual(['—', '—'])
  })

  it('Tedarik\'te değişen lot ve durum karta yansır; satırlar sıralansa da doğru lot gelir; ad yalnızca kendi yerinde düzenlenir', async () => {
    const kitap = await rapor(uygulanamazliProje())
    const [ws, h] = [kitap.getWorksheet('Proje Kartı')!, new Hesap(kitap)]
    const lotlar = () => ['l1', 'l2'].map((l) => h.deger('Proje Kartı', hucreler(ws, bul(ws, `lot:e1/m1/${l}`))[2]!.address))
    h.satirlariDegistir('Tedarik', 6, 7)
    expect(h.deger('Tedarik', 'H6')).toBe('L002')
    expect(lotlar()).toEqual(['L001', 'L002'])
    h.yaz('Tedarik', 'H6', 'L002-yeni')
    expect(lotlar()).toEqual(['L001', 'L002-yeni'])
    const durum = hucreler(ws, bul(ws, 'bilgi:referans/referans_urunler/r1'))[2]!.address
    expect(h.deger('Proje Kartı', durum)).toBe('Temin edildi · 01.10.2026\nSipariş edildi · tahmini 30.12.2026')
    h.yaz('Tedarik', 'G13', new Date(Date.UTC(2026, 11, 27)))
    h.yaz('Tedarik', 'J13', 'Temin edildi')
    expect(h.deger('Proje Kartı', durum)).toBe('Temin edildi · 01.10.2026\nTemin edildi · 27.12.2026')
    h.yaz('Proje Kartı', alan(ws, 'API adı').address, 'Yeni API adı')
    h.yaz('Proje Kartı', hucreler(ws, bul(ws, 'bilgi:dmf_cep/ureticiler/u1'))[0]!.address, 'Yeni üretici')
    expect([h.deger('Tedarik', 'B6'), h.deger('Tedarik', 'K6'), h.deger('Proje Kartı', hucreler(ws, bul(ws, 'lot:e1/m1/l1'))[0]!.address)]).toEqual(['Yeni API adı', 'Yeni üretici', 'Yeni üretici'])
  })

  it('Milestone tanımı okunamadıysa "—"; görevler kaç gecikmeliyse o yazar', async () => {
    const v = uygulanamazliProje()
    const ws = (await rapor(v, null)).getWorksheet('Proje Kartı')!
    expect(alan(ws, 'Milestone ilerleme').value).toBe('—')
    const geciken = gorevlerSekmesi(v['gorevler'], null, '2026-12-28').gruplar.flatMap((g) => g.gorevler).filter((g) => g.gecikmeli)
    expect(dosyadaki(alan(ws, 'Geciken görev'))).toMatch(new RegExp(`^${geciken.length} \\(`))
  })
})
