import { describe, it, expect } from 'vitest'
import { aktarimProjesiKur, bosAktarimProjesi, genelNotYeri, ikinciEtkinMaddeOlabilir, onizlemeHazirla, type AktarimProjesi, type Cevaplar, type HamDeger } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_SABLON_V1 } from '../../../ortak/veri/src/index.js'

// F4-32: Excel aktarımı notları yeni yerlerine yazar (TASARIM "'Excel'den aktarılan notlar'ın yerlerine taşınması" 6–9).
// Bütün adlar ve değerler uydurmadır.

interface Dosya {
  api?: string
  genelNotlar?: string[]
  dmf?: HamDeger[][] // A, Kaynağı, Versiyon No, Geliş Tarihi, Durum / Açıklama, başlıksız
  durum?: Record<string, string>
  lotlar?: HamDeger[][] // #, Etken, Üretici, Lot / geliş, Miktar
}

function dosya({ api = 'Etken A', genelNotlar = [], dmf = [], durum = {}, lotlar = [] }: Dosya): AktarimProjesi {
  return aktarimProjesiKur({
    ad: 'Uydurma Ürün', sablonGorevleri: VARSAYILAN_SABLON_V1.gorevler, kisiListesi: { kisiler: [] },
    timeline: {
      formBasligi: null, basSatirlari: [], hedefBitis: null, yeriOlmayan: [], gorevler: [],
      bolumler: [
        { baslik: 'GENEL PROJE BİLGİLERİ', satirlar: [['Etkin Madde', api]] },
        { baslik: 'DMF BİLGİLERİ', satirlar: [[null, 'Kaynağı', 'Versiyon No', 'Geliş Tarihi', 'Durum / Açıklama', null], ...dmf] },
        { baslik: 'GENEL NOTLAR / AÇIKLAMALAR', satirlar: genelNotlar.map((x) => x.split(' | ')) }
      ]
    },
    durum: { sayfaAdi: 'Ürün A', ustAlanlar: Object.entries(durum), lotlar, lotBasliklari: ['#', 'Etken', 'Etken Menşei / Üretici', 'Lot No / Geliş Bilgisi', 'Gelen Miktar'], projeDurumu: null }
  })
}

const onizle = (d: Dosya, mevcut: AktarimProjesi | null = null, cevaplar: Cevaplar = {}) => onizlemeHazirla(dosya(d), cevaplar, mevcut)
const yerler = (p: AktarimProjesi) => p.notlar.filter((n) => n.yer).map((n) => { const { yazi, ...yer } = n.yer!; return [Object.values(yer).join(' › '), yazi] })
const yersizler = (p: AktarimProjesi) => p.notlar.filter((n) => !n.yer).map((n) => n.metin)
const zatenVar = (p: AktarimProjesi) => (p.zatenVar ?? []).map((n) => n.metin)
const bolum = (o: ReturnType<typeof onizle>, ad: string) => o.bolumler.find((b) => b.ad.startsWith(ad))
const ACIKLAMA = 'etkinMadde › aciklama › '
const FARMAKOPE = 'etkinMadde › farmakope_analitik_metot › '

describe('F4-32 Taşıma tablosundaki türler', () => {
  it('etkin madde siparişinin ve patentin durumu kendi kutusuna; önizlemede "Excel\'den: " ile', () => {
    const o = onizle({ durum: { 'Etken Sipariş Durumu': 'Uydurma sipariş bekleniyor', 'Patent Bilgileri': 'Uydurma patent bitti' } })
    expect(yerler(o.proje)).toEqual([['kutu › etkinMaddeSiparisi', 'Uydurma sipariş bekleniyor'], ['kutu › patent', 'Uydurma patent bitti']])
    expect(yersizler(o.proje)).toEqual([])
    expect(bolum(o, 'Durum açıklaması')).toMatchObject({ ozet: 'Etkin madde siparişi, Patent kutularına', alanlar: [{ ad: 'Etkin madde siparişi', deger: "Excel'den: Uydurma sipariş bekleniyor" }, { ad: 'Patent', deger: "Excel'den: Uydurma patent bitti" }] })
  })

  it('hedef PSD metni Açıklama\'ya; içinden sayı ayıklanmaz; ayrışan PSD not olmaz', () => {
    const o = onizle({ durum: { 'PSD Hedefi': 'Uydurma kaynağa göre D90 < 60 µm (sayfa 2)' } })
    expect(yerler(o.proje)).toEqual([[ACIKLAMA, 'Hedef PSD: Uydurma kaynağa göre D90 < 60 µm (sayfa 2)']])
    expect(o.proje.etkinMadde.hedefPsd).toBeNull()
    expect(bolum(o, 'Etkin madde')!.alanlar).toContainEqual({ ad: 'Açıklama', deger: 'Hedef PSD: Uydurma kaynağa göre D90 < 60 µm (sayfa 2)' })
    expect(onizle({ durum: { 'PSD Hedefi': 'D90 < 60 µm' } }).proje).toMatchObject({ notlar: [], etkinMadde: { hedefPsd: { d90: '< 60' } } })
  })

  it('MSDS satırı Açıklama\'ya, farmakope ve metot satırı kendi alanına; analitik ilerleme, dissolüsyon ve hammadde kararı notlarda kalır', () => {
    const o = onizle({ genelNotlar: ['MSDS : Tehlikeli değildir.', 'EP monografı var.', 'Analitik metot validasyonu sürüyor.', 'Dissolüsyon f2 uygun çıktı.', 'Üretici A hammaddesi seçildi.', 'Metot çalışmadı.'] })
    expect(yerler(o.proje)).toEqual([[ACIKLAMA, 'MSDS : Tehlikeli değildir.'], [FARMAKOPE, 'EP monografı var.'], [FARMAKOPE, 'Analitik metot validasyonu sürüyor.']])
    expect(yersizler(o.proje)).toEqual(['Dissolüsyon f2 uygun çıktı.', 'Üretici A hammaddesi seçildi.', 'Metot çalışmadı.'])
    expect(bolum(o, 'Etkin madde')!.alanlar).toContainEqual({ ad: 'Farmakope ve analitik metot', deger: 'EP monografı var.\nAnalitik metot validasyonu sürüyor.' })
  })

  it('üretici satırının açıklaması, belge sürümü ve teklif numunesi o üreticinin Değerlendirme\'sine', () => {
    const o = onizle({ dmf: [
      ['DMF', 'Üretici A', 'V-1', null, 'Mevcut tedarikçi', 'Teklif Num Geldi'], ['DMF', 'Üretici A', 'V-2', new Date(2026, 5, 1), null, null],
      ['DMF', 'Üretici B', 'CEP 2099-1', null, 'CEP 2099-2', 'Teklif Num Gelmedi']
    ] })
    expect(yerler(o.proje)).toEqual([
      ['degerlendirme › Üretici A', 'Mevcut tedarikçi'], ['degerlendirme › Üretici A', 'Teklif Num Geldi'], ['degerlendirme › Üretici A', 'DMF: V-2'],
      ['degerlendirme › Üretici B', 'Versiyon No: CEP 2099-1'], ['degerlendirme › Üretici B', 'Teklif Num Gelmedi']
    ])
    const { sutunlar, satirlar } = bolum(o, 'DMF / CEP')!
    expect([sutunlar.at(-1), ...satirlar.map((s) => s.at(-1))]).toEqual(['Değerlendirme', 'Mevcut tedarikçi · Teklif Num Geldi · DMF: V-2', 'Versiyon No: CEP 2099-1 · Teklif Num Gelmedi'])
    expect(bolum(onizle({ dmf: [['DMF', 'Üretici A', 'V-1', null, null, null]] }), 'DMF / CEP')!.sutunlar).not.toContain('Değerlendirme')
  })

  it('tuz ya da baz adı API formuna, var olan yazının yanına; başka bir etken adı notlarda kalır', () => {
    const lot = (etken: string): HamDeger[] => [1, etken, 'Üretici A', 'L-1', '5 g']
    const formu = { 'Etken Formu (Tuz / Hidrat / Polimorf)': 'Form I', 'Etken Adı': 'Etken A' }
    const a = onizle({ durum: formu, lotlar: [lot('ETKEN A FUMARAT'), lot('Etken A fumarat')] }).proje
    expect([a.etkinMadde.formu, a.notlar]).toEqual(['Form I · ETKEN A FUMARAT', []])
    expect(onizle({ lotlar: [lot('Etken A baz')] }).proje.etkinMadde.formu).toBe('Etken A baz')
    const b = onizle({ durum: formu, lotlar: [lot('Etken B')] }).proje
    expect([b.etkinMadde.formu, yersizler(b)]).toEqual(['Form I', ['Etken B']])
    // İki dosyada farklı yazılmış ad: seçilmeyen uzun ad.
    const c = onizle({ api: 'Etken A propandiol', durum: formu }).proje
    expect([c.etkinMadde.api, c.etkinMadde.formu, c.notlar]).toEqual(['Etken A', 'Form I · Etken A propandiol', []])
  })

  it('GRLS\'de bulunamadı yazısı GRLS satırının Durum / açıklama\'sına; menşei yazısı menşeinde kalır', () => {
    const satir = (metin: string) => onizle({ durum: { 'GRLS Menşeileri': metin } }).proje.kaynaklar
    expect(satir('Etken A SİTEDE BULUNAMADI.')).toEqual([{ apiUreticisi: null, mensei: null, ilgiliUrun: null, kaynak: 'GRLS', durum: 'Etken A SİTEDE BULUNAMADI.' }])
    expect(satir('Kayıt bulunmamaktadır')[0]).toMatchObject({ mensei: null, durum: 'Kayıt bulunmamaktadır' })
    expect(satir('Ülke Z, Ülke T kaynakları bulunmaktadır')[0]).toMatchObject({ mensei: 'Ülke Z, Ülke T kaynakları bulunmaktadır', durum: null })
  })
})

describe('F4-32 programda zaten olan bilgi (9. madde)', () => {
  const gecikti = (planlananBitis: string | null) => {
    const p = bosAktarimProjesi('Uydurma')
    p.gorevler = [{ no: 4, ad: 'Uydurma görev', grup: 1, sorumlular: [], planlananBaslangic: null, planlananSure: null, planlananBitis, gerceklesenBaslangic: null, gerceklesenBitis: null, durum: 'Devam ediyor', yuzde: null, aciklama: null }]
    p.notlar = [{ baslik: 'Görev 4 · Uydurma görev · Durum', metin: 'Gecikti', kaynak: 'Süreç' }]
    return onizlemeHazirla(p).proje
  }

  it('"Gecikti" yalnızca görevin planlanan bitişi varsa alınmaz', () => {
    expect([yersizler(gecikti('2026-10-01')), zatenVar(gecikti('2026-10-01'))]).toEqual([[], ['Gecikti']])
    expect([yersizler(gecikti(null)), zatenVar(gecikti(null))]).toEqual([['Gecikti'], []])
  })

  it('yalnızca BCS sınıfını söyleyen satır, alandakiyle aynıysa alınmaz', () => {
    const p = (bcs: string, genelNotlar: string[]) => { const x = onizle({ durum: { BCS: bcs }, genelNotlar }).proje; return [zatenVar(x), yersizler(x)] }
    expect(p('Sınıf III', ['BCS CLASS 3 moleküldür.', 'Etken A : Class III moleküldür.'])).toEqual([['BCS CLASS 3 moleküldür.', 'Etken A : Class III moleküldür.'], []])
    expect(p('Sınıf II', ['BCS Class 3', 'Class II ama sınırda', 'Her iki etken de Class II.'])).toEqual([[], ['BCS Class 3', 'Class II ama sınırda', 'Her iki etken de Class II.']])
    expect(onizle({ genelNotlar: ['BCS Class 3'] }).proje.zatenVar).toBeUndefined()
  })

  it('lot yazısı ancak bütün lotları, miktarları ve tarihleri o üreticinin kaydındaysa alınmaz; değilse Değerlendirme\'ye', () => {
    const lotlar: HamDeger[][] = [[1, 'Etken A', 'Üretici A', 'L-10 / 12.03.2026', '75 g'], [2, 'Etken A', 'Üretici A', 'L-1', '100 g'], [3, 'Etken A', 'Üretici B', 'L-77', '5 g']]
    const p = (yazi: string) => { const x = onizle({ lotlar, dmf: [['DMF', 'Üretici A', 'V-1', null, null, yazi]] }).proje; return [zatenVar(x).length, yerler(x).length] }
    const [ALINMAZ, YAZILIR] = [[1, 0], [0, 1]]
    expect(p('75gr L-10 (12.03.2026) / 100 gr L-1')).toEqual(ALINMAZ)
    expect(p('75gr L-10 (13.03.2026)')).toEqual(YAZILIR) // tarih başka
    expect(p('80gr L-10')).toEqual(YAZILIR) // miktar başka
    expect(p('75 g L-10, uygun değil')).toEqual(YAZILIR) // başka yazı var
    expect(p('5 g L-77')).toEqual(YAZILIR) // başka üreticinin lotu
    expect(p('75 g L-100')).toEqual(YAZILIR)
  })

  it('önizlemede sayısıyla ayrı, kapalı bir bölüm; hiçbiri yoksa görünmez', () => {
    const o = onizle({ durum: { BCS: 'Sınıf I' }, genelNotlar: ['BCS Class 1', 'Class I'] })
    expect(o.bolumler.at(-1)).toEqual({ ad: 'Programda zaten olduğu için alınmayacak (2)', ozet: '', alanlar: [], sutunlar: ['Bilgi', 'Dosyadaki yazı'], satirlar: [['GENEL NOTLAR / AÇIKLAMALAR', 'BCS Class 1'], ['GENEL NOTLAR / AÇIKLAMALAR', 'Class I']] })
    expect(bolum(onizle({}), 'Programda zaten')).toBeUndefined()
  })
})

describe('F4-32 genel not satırları (7. madde)', () => {
  it.each([
    ['FARMAKOPE taraması yapıldı', 'farmakope_analitik_metot'], ['Farmakopi monoğrafı yok', 'farmakope_analitik_metot'], ['ANALİTİK METOT geldi', 'farmakope_analitik_metot'],
    ['USP de hammadde metodu var', 'farmakope_analitik_metot'], ["EP'ye göre sipariş verildi", 'farmakope_analitik_metot'], ['Ph. Eur. 11.0 uygulanacak', 'farmakope_analitik_metot'], ['USP 43 ve EP/BP', 'farmakope_analitik_metot'],
    ['Güvenlik Bilgi Formu geldi', 'aciklama'], ['SDS: göz tahrişi', 'aciklama'], ['Dissolüsyon ortamı %1 SDS', null], ['0,5% SDS denendi', null],
    ['EP 1234567 süresi doldu', null], ['EP1234567B1', null], ['USP 6,123,456 geçerli', null], ['EP patent no: 1 234 567', null], ['EP-1234567 ve USP 7654321', null],
    ['EP 1234567 patenti; ayrıca EP uygulanacak', 'farmakope_analitik_metot'], // ikinci EP patent değil
    ['ep ile usp', null], ['STEP 2 tamam', null], ['Metot çalışmadı', null], ['Hammadde beklemede', null],
    ['MSDS ve EP monografı geldi', null] // iki işaret birden
  ])('%s → %s', (satir, yer) => { expect(genelNotYeri(satir)).toBe(yer) })

  it('çok satırlı hücre satır satır yerleşir, satırlar değişmez; hiçbiri yerleşmezse not tek parça kalır', () => {
    const p = onizle({ genelNotlar: ['EP ile devam edilecek.\nSiparişler verildi.\n\nMSDS geldi.', 'Birinci satır\nİkinci satır', 'Farmakope | Uydurma etiketli satır'] }).proje
    expect(yerler(p)).toEqual([[FARMAKOPE, 'EP ile devam edilecek.'], [ACIKLAMA, 'MSDS geldi.'], [FARMAKOPE, 'Farmakope: Uydurma etiketli satır']])
    expect(yersizler(p)).toEqual(['Siparişler verildi.', 'Birinci satır\nİkinci satır'])
  })
})

describe('F4-32 birden çok etkin madde (8. madde)', () => {
  const satirlar = ['Etken A için EP monografı var.', 'Etken B için USP monografı var.', 'EP ve BP taraması yapıldı.', 'Etken A ve Etken B: MSDS geldi.']
  const mevcut = (...adlar: string[]): AktarimProjesi => ({ ...bosAktarimProjesi('Program'), etkinMadde: { api: 'Etken A', formu: null, bcs: null, hedefPsd: null }, etkinMaddeler: adlar.map((ad, i) => ({ kimlik: `e${i + 1}`, ad })) })

  it('projede birden çok kart varsa not adı geçen tek karta; hiçbiri ya da birden çoğu geçiyorsa notlarda; etiketi belli not da', () => {
    const o = onizle({ genelNotlar: satirlar, durum: { 'PSD Hedefi': 'Uydurma: 10-60 arası' } }, mevcut('Etken A', 'Etken B'))
    expect(yerler(o.proje)).toEqual([[`${FARMAKOPE}e1`, satirlar[0]], [`${FARMAKOPE}e2`, satirlar[1]]])
    expect(yersizler(o.proje)).toEqual([satirlar[2], satirlar[3], 'Uydurma: 10-60 arası'])
    expect(bolum(o, 'Etkin madde')!.alanlar.map((a) => a.ad)).toEqual(expect.arrayContaining(['Farmakope ve analitik metot (Etken A)', 'Farmakope ve analitik metot (Etken B)']))
  })

  it('BCS satırı birden çok kartta kimin olduğu bilinemediği için atılmaz', () => {
    const p = (m: AktarimProjesi) => { const x = onizle({ durum: { BCS: 'Sınıf III' }, genelNotlar: ['BCS Class 3'] }, m).proje; return [zatenVar(x), yersizler(x)] }
    expect([p(mevcut('Etken A')), p(mevcut('Etken A', 'Etken B'))]).toEqual([[['BCS Class 3'], []], [[], ['BCS Class 3']]])
  })

  it('dosyadaki etkin madde projede yoksa açılacak yeni kart (null) da sayılır', () => {
    const o = onizle({ api: 'Etken C', genelNotlar: ['Etken C için EP monografı var.', 'EP taraması yapıldı.'] }, { ...mevcut('Etken A', 'Etken B'), etkinMadde: { api: null, formu: null, bcs: null, hedefPsd: null } })
    expect([yerler(o.proje), yersizler(o.proje)]).toEqual([[[FARMAKOPE, 'Etken C için EP monografı var.']], ['EP taraması yapıldı.']])
  })

  it('tek kart varsa ada bakılmaz: dosyada iki etkin madde ("A + B") yan yana yazılmış olsa da', () => {
    for (const m of [null, mevcut('Etken A + Etken B')]) expect(yerler(onizle({ api: 'Etken A + Etken B', genelNotlar: satirlar }, m).proje).map(([y]) => y)).toEqual([FARMAKOPE, FARMAKOPE, FARMAKOPE, ACIKLAMA])
  })
})

describe('F4-32 var olan projede dolu hedef (9. madde)', () => {
  const FUMARAT = 'Etken A fumarat'
  const lotlar: HamDeger[][] = [[1, FUMARAT, 'Üretici A', 'L-1', '5 g']]
  const program = (etkinMadde: Partial<AktarimProjesi['etkinMadde']>, kaynaklar: AktarimProjesi['kaynaklar'] = []): AktarimProjesi =>
    ({ ...bosAktarimProjesi('Program'), etkinMadde: { api: 'Etken A', formu: null, bcs: null, hedefPsd: null, ...etkinMadde }, etkinMaddeler: [{ kimlik: 'e1', ad: 'Etken A' }], kaynaklar })
  const sorular = (o: ReturnType<typeof onizle>) => o.sorular.map((s) => s.kod)

  it.each([
    ['boş', null, FUMARAT], ['dolu', 'Form I', `Form I · ${FUMARAT}`], ['aynı yazı var', `Form I · ${FUMARAT}`, `Form I · ${FUMARAT}`], ['aynı yazı, başka harfle', 'ETKEN A FUMARAT', 'ETKEN A FUMARAT']
  ])('tuz adı API formunun yanına sorusuz eklenir: %s', (_, formu, sonuc) => {
    const o = onizle({ lotlar }, program({ formu }))
    expect([o.proje.etkinMadde.formu, sorular(o), o.proje.notlar]).toEqual([sonuc, [], []])
    expect(bolum(o, 'Etkin madde')!.alanlar).toContainEqual({ ad: 'API formu', deger: sonuc })
  })

  it('dosyanın kendi API formu yazısı: programdakinin parçasıysa soru yok; gerçekten farklıysa sorulur, tuz adı seçilenin yanına', () => {
    const dosyada: Dosya = { lotlar, durum: { 'Etken Adı': 'Etken A', 'Etken Formu (Tuz / Hidrat / Polimorf)': 'Form I' } }
    for (const formu of ['Form I', `Form I · ${FUMARAT}`, `Benim yazım · Form I · ${FUMARAT}`]) {
      const o = onizle(dosyada, program({ formu }))
      expect([o.proje.etkinMadde.formu, sorular(o), o.proje.notlar]).toEqual([formu.includes(FUMARAT) ? formu : `Form I · ${FUMARAT}`, [], []])
    }
    const KOD = 'programda-farkli:etkinMadde:formu'
    const farkli = (secenek: string) => onizle(dosyada, program({ formu: 'Form II' }), { [KOD]: { secenek } })
    expect(sorular(farkli('program'))).toEqual([KOD])
    expect([farkli('program').proje.etkinMadde.formu, yersizler(farkli('program').proje)]).toEqual([`Form II · ${FUMARAT}`, ['Dosyadaki: Form I']])
    expect([farkli('dosya').proje.etkinMadde.formu, yersizler(farkli('dosya').proje)]).toEqual([`Form I · ${FUMARAT}`, ['Programdaki: Form II']])
  })

  it.each([['boş', null, FUMARAT], ['dolu', 'Form I', `Form I · ${FUMARAT}`], ['aynı yazı var', `Form I · ${FUMARAT}`, `Form I · ${FUMARAT}`]])('etkin madde adı sorusunda seçilmeyen tuz adı API formuna: %s', (_, formu, sonuc) => {
    const KOD = 'programda-farkli:etkinMadde:api'
    const sec = (secenek: string) => onizle({ api: FUMARAT }, program({ formu }), { [KOD]: { secenek } })
    const o = sec('program')
    expect([o.proje.etkinMadde.api, o.proje.etkinMadde.formu, sorular(o), o.proje.notlar]).toEqual(['Etken A', sonuc, [KOD], []])
    // Dosyadaki uzun ad seçilirse kısa ad tuz adı değildir, notlarda kalır.
    const d = sec('dosya').proje
    expect([d.etkinMadde.api, d.etkinMadde.formu, yersizler(d)]).toEqual([FUMARAT, formu, ['Programdaki: Etken A']])
  })

  it('etkin madde bambaşkaysa ne adı ne tuz adı programdaki etkin maddenin formuna yazılır', () => {
    const o = onizle({ api: 'Etken C', lotlar: [[1, 'Etken C fumarat', 'Üretici A', 'L-1', '5 g']] }, program({ formu: 'Form I' }))
    expect([o.proje.etkinMadde, yersizler(o.proje)]).toEqual([expect.objectContaining({ api: 'Etken A', formu: 'Form I' }), ['Etken C fumarat', 'Dosyadaki: Etken C']])
  })

  it('"bulunamadı" yazısı GRLS satırının Durum / açıklama\'sına sorusuz eklenir: satır yok, boş, dolu, aynı yazı', () => {
    const YAZI = 'Sitede bulunamadı'
    const grls = (durum: string | null) => ({ apiUreticisi: null, mensei: null, ilgiliUrun: null, kaynak: 'GRLS', durum })
    const dene = (kaynaklar: AktarimProjesi['kaynaklar'], metin = YAZI) => onizle({ durum: { 'GRLS Menşeileri': metin } }, program({}, kaynaklar))
    for (const [programda, sonuc] of [[null, YAZI], ['Bakılacak', `Bakılacak · ${YAZI}`], [`Bakılacak · ${YAZI}`, `Bakılacak · ${YAZI}`], ['SİTEDE BULUNAMADI', 'SİTEDE BULUNAMADI']] as const) {
      const o = dene([grls(programda)])
      expect([o.proje.kaynaklar, sorular(o), o.proje.notlar]).toEqual([[grls(sonuc)], [], []])
    }
    expect(dene([]).proje.kaynaklar).toEqual([grls(YAZI)])
    // Menşei yazısı başkaysa soru eskisi gibi.
    expect(sorular(dene([{ ...grls('Bakılacak'), mensei: 'Ülke Z' }], 'Ülke T'))).toEqual([expect.stringMatching(/^programda-farkli:kaynaklar.*:mensei$/)])
  })

  it('aynı dosya ikinci kez eklenince hiçbir şey değişmez, soru çıkmaz', () => {
    const d: Dosya = { lotlar, durum: { 'Etken Adı': 'Etken A', 'Etken Formu (Tuz / Hidrat / Polimorf)': 'Form I', 'GRLS Menşeileri': 'Sitede bulunamadı' } }
    const bir = onizle(d, program({})).proje
    const iki = onizle(d, { ...bir, notlar: [], sorular: [], uyarilar: [] })
    expect([iki.proje.etkinMadde, iki.proje.kaynaklar, sorular(iki)]).toEqual([bir.etkinMadde, bir.kaynaklar, []])
    expect(bir.etkinMadde.formu).toBe(`Form I · ${FUMARAT}`)
  })
})

describe('F4-46 içinde ikinci etkin madde olabilecek ad', () => {
  it.each([
    ['Etken A + Etken B', true], ['Etken A/Etken B', true], ['Etken A ve Etken B', true], ['ETKEN A VE ETKEN B', true],
    ['Etken A fumarat', false], ['Etken A fumarat 1 mg/2 mL', false], ['1 mg/2 mL', false], ['Etken A + B', false], ['Etken A veren tuz', false]
  ])('%s → %s', (ad, sonuc) => { expect(ikinciEtkinMaddeOlabilir(ad)).toBe(sonuc) })

  const NOT = "Excel'deki etkin madde adı"
  const formu = { 'Etken Adı': 'Etken A', 'Etken Formu (Tuz / Hidrat / Polimorf)': 'Form I' }
  const lot = (etken: string): HamDeger[] => [1, etken, 'Üretici A', 'L-1', '5 g']
  const sonuc = (p: AktarimProjesi) => [p.etkinMadde.formu, p.notlar.map((n) => `${n.baslik}: ${n.metin}`)]
  const program = (api: string): AktarimProjesi => ({ ...bosAktarimProjesi('Program'), etkinMadde: { api, formu: 'Form I', bcs: null, hedefPsd: null } })

  it('lot tablosundaki, öteki dosyadaki ve programdakinden farklı ad notlarda kalır; tuz adı yine API formunda', () => {
    expect(sonuc(onizle({ durum: formu, lotlar: [lot('Etken A + Etken B'), lot('ETKEN A + ETKEN B'), lot('Etken A fumarat')] }).proje)).toEqual(['Form I · Etken A fumarat', [`${NOT}: Etken A + Etken B`]])
    expect(sonuc(onizle({ api: 'Etken A / Etken B', durum: formu }).proje)).toEqual(['Form I', [`${NOT}: Etken A / Etken B`]])
    expect(sonuc(onizle({ api: 'Etken A ve Etken B' }, program('Etken A')).proje)).toEqual(['Form I', [`${NOT}: Etken A ve Etken B`]])
    expect(sonuc(onizle({ durum: formu, lotlar: [lot('Etken A fumarat 1 mg/2 mL')] }).proje)).toEqual(['Form I · Etken A fumarat 1 mg/2 mL', []])
  })

  it('dosyadaki ad seçilince programdaki iki adlı yazı "Excel\'deki" diye yazılmaz, API formuna da girmez', () => {
    const o = onizle({ api: 'Etken A' }, program('Etken A + Etken B'), { 'programda-farkli:etkinMadde:api': { secenek: 'dosya' } })
    expect([o.proje.etkinMadde.api, ...sonuc(o.proje)]).toEqual(['Etken A', 'Form I', ['Etkin madde · API adı: Programdaki: Etken A + Etken B']])
  })
})

describe('F4-32 üretici adı değişince', () => {
  it('birleşen üreticilerin notu tek kartın adına, adı yazılan üreticininki yeni ada bağlanır', () => {
    const o = onizle({ dmf: [['DMF', 'Örnek', 'V-1', null, 'Kısa adlı not', null], ['DMF', 'Örnek Ltd', null, null, 'Uzun adlı not', null]] })
    expect(yerler(o.proje)).toEqual([['degerlendirme › Örnek Ltd', 'Kısa adlı not'], ['degerlendirme › Örnek Ltd', 'Uzun adlı not']])
    const bos: Dosya = { dmf: [['DMF', null, 'V-1', null, 'Adsız not', null]] }
    expect(yerler(onizle(bos).proje)).toEqual([['degerlendirme › Üretici belirtilmemiş', 'Adsız not']])
    expect(yerler(onizle(bos, null, { 'uretici-bos:0': { secenek: 'yazin', yazi: 'Üretici Z' } }).proje)).toEqual([['degerlendirme › Üretici Z', 'Adsız not']])
  })

  it('üreticisi boş iki satır varsa notun hangisinin olduğu bilinemez, notlarda kalır', () => {
    const iki: Dosya = { dmf: [['DMF', null, 'V-1', null, 'Adsız bir', null], ['DMF', null, 'V-2', null, 'Adsız iki', null]] }
    expect(yersizler(onizle(iki).proje)).toEqual(['Adsız bir', 'Adsız iki'])
    const p = onizle(iki, null, { 'uretici-bos:0': { secenek: 'yazin', yazi: 'Üretici Z' } }).proje
    expect([yerler(p), yersizler(p)]).toEqual([[], ['Adsız bir', 'Adsız iki']]) // öteki karta da yazılmaz
  })
})
