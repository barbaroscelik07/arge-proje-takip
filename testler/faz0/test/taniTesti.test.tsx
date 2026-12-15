import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  taniAdDegistirme,
  taniIcerigi,
  taniKucukDosyaIcerigi,
  taniKucukDosyaOkuma,
  taniKucukDosyaYolu,
  taniOkuyupKarsilastirma,
  taniPlani,
  taniRevizyon,
  taniRevizyonIcerigi,
  taniRevizyonYolu,
  taniSilme,
  taniTesti,
  taniTmpAdDegistirme,
  taniTmpIcerigi,
  taniUzerineYazma,
  taniUzerineYazmaIcerigi,
  taniYeniDosyaYazma
} from '../src/main/taniTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import { TestEkrani } from '../src/renderer/src/Uygulama'

const KIMLIK = '20261214_173000_abc123'
const KIMLIK2 = '20261214_173300_bbb222'
// tani klasöründe ve alt klasörlerinde kalan dosyalar (klasörler sayılmaz)
const kalanDosyalar = (klasor: string): string[] =>
  readdirSync(klasor, { recursive: true, withFileTypes: true })
    .filter((g) => g.isFile())
    .map((g) => g.name)
const adlar = (islem: string): string[] =>
  ['kök', 'yeni alt klasör'].flatMap((konum) => ['.json', '.dat', '.txt', '.bin', '.lock', 'uzantısız'].map((u) => `Tanı · ${konum} · ${u} · ${islem}`))
const BEKLENEN_ADLAR = adlar('yeni dosya yazma')

// Tam tanı testi 81 satır ve 300 küçük dosya içerir; Windows'ta 5 sn'lik varsayılan sınıra yaklaştığı için
// (F0-45 derlemesinde bir kez aştı) bu dosyadaki testlerin süre sınırı 30 sn.
describe('tanı testi · yeni dosya yazma (yerel klasörle)', { timeout: 30_000 }, () => {
  let secilen: string
  let testKlasoru: string

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('12 satır (6 uzantı × 2 konum) listede görünür ve geçer', async () => {
    const satirlar = (await taniTesti(testKlasoru, KIMLIK)).slice(0, 12)
    expect(satirlar.map((s) => s.ad)).toEqual(BEKLENEN_ADLAR)
    expect(satirlar.every((s) => s.gecti && s.hata === undefined)).toBe(true)

    const metin = sonucMetni(satirlar).split('\n')
    expect(metin).toHaveLength(12)
    expect(metin[0]).toMatch(/^Tanı · kök · \.json · yeni dosya yazma \| Geçti \| \d+ ms$/)
    expect(metin[11]).toMatch(/^Tanı · yeni alt klasör · uzantısız · yeni dosya yazma \| Geçti \| \d+ ms$/)
  })

  it('dosyalar faz0_test\\tani\\ ve her çalıştırmada yeni açılan alt klasöre yazılır; içerik doğru', async () => {
    const plan = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(plan)
    expect(plan.taniKlasoru).toBe(join(testKlasoru, 'tani'))
    expect(readdirSync(plan.altKlasor)).toHaveLength(6)
    for (const dosya of plan.dosyalar) {
      expect(readFileSync(dosya.yol, 'utf8')).toBe(taniIcerigi(dosya, KIMLIK))
    }
    expect(existsSync(join(plan.taniKlasoru, `tani_${KIMLIK}`))).toBe(true) // uzantısız dosya

    // İkinci çalıştırma kendi yeni alt klasörünü açar.
    await taniTesti(testKlasoru, '20261214_173100_def456')
    expect(readdirSync(plan.taniKlasoru).filter((a) => a.startsWith('alt_'))).toHaveLength(2)
  })

  it('bir deneme başarısız olsa da test sonraki satıra geçer', async () => {
    // .dat dosyasının yerinde bir klasör var: yalnızca o satır kalır.
    mkdirSync(join(testKlasoru, 'tani', `tani_${KIMLIK}.dat`), { recursive: true })
    const satirlar = await taniYeniDosyaYazma(taniPlani(testKlasoru, KIMLIK))
    expect(satirlar).toHaveLength(12)
    expect(satirlar.filter((s) => !s.gecti).map((s) => s.ad)).toEqual(['Tanı · kök · .dat · yeni dosya yazma'])
    expect(sonucMetni([satirlar[1]])).toMatch(/^Tanı · kök · \.dat · yeni dosya yazma \| Kaldı \| \d+ ms \| .+/)
  })

  it('yeni alt klasör açılamazsa o konumun 6 satırı kalır, kök satırları geçer', async () => {
    mkdirSync(join(testKlasoru, 'tani'))
    writeFileSync(join(testKlasoru, 'tani', `alt_${KIMLIK}`), 'klasör değil')
    const satirlar = await taniYeniDosyaYazma(taniPlani(testKlasoru, KIMLIK))
    expect(satirlar.slice(0, 6).every((s) => s.gecti)).toBe(true)
    expect(satirlar.slice(6).every((s) => !s.gecti && s.hata?.startsWith('Yeni alt klasör açılamadı: EEXIST'))).toBe(true)
  })

  it('tani klasörü açılamazsa bütün satırlar kalır; hata fırlatılmaz', async () => {
    writeFileSync(join(testKlasoru, 'tani'), 'klasör değil')
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar).toHaveLength(81)
    expect(satirlar.slice(0, 12).every((s) => !s.gecti && s.hata?.startsWith('tani klasörü açılamadı'))).toBe(true)
    expect(satirlar.slice(12).every((s) => !s.gecti && s.hata)).toBe(true) // sonraki işlemlerin satırları da kalır
  })

  it('F0-33: okuyup karşılaştırma 12 satır; yazmadan sonra gelir ve geçer', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar).toHaveLength(81)
    expect(satirlar.slice(12, 24).map((s) => s.ad)).toEqual(adlar('okuyup karşılaştırma'))
    expect(satirlar.every((s) => s.gecti)).toBe(true)
    expect(sonucMetni([satirlar[12]])).toMatch(/^Tanı · kök · \.json · okuyup karşılaştırma \| Geçti \| \d+ ms$/)
  })

  it('F0-33: içerik farklıysa satır "Kaldı" olur; diğerleri geçer', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    writeFileSync(calisma.dosyalar[8].yol, 'değiştirildi') // yeni alt klasör · .txt
    const satirlar = await taniOkuyupKarsilastirma(calisma)
    expect(satirlar.filter((s) => !s.gecti).map((s) => s.ad)).toEqual(['Tanı · yeni alt klasör · .txt · okuyup karşılaştırma'])
    expect(satirlar[8].hata).toMatch(/^İçerik farklı \(yazılan \d+ bayt, okunan 14 bayt\)\.$/) // "değiştirildi" UTF-8'de 14 bayt
    expect(sonucMetni([satirlar[8]])).toMatch(/^Tanı · yeni alt klasör · \.txt · okuyup karşılaştırma \| Kaldı \| \d+ ms \| İçerik farklı/)
  })

  it('F0-33: dosya yazılamamışsa okuma satırı kalır (dosya yok)', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    rmSync(calisma.dosyalar[0].yol) // kök · .json
    const satirlar = await taniOkuyupKarsilastirma(calisma)
    expect(satirlar[0]).toMatchObject({ gecti: false })
    expect(satirlar[0].hata).toMatch(/^ENOENT/)
    expect(satirlar.slice(1).every((s) => s.gecti)).toBe(true)
  })

  it('F0-34: üzerine yazma 12 satır; okumadan sonra gelir ve geçer; dosyada yeni içerik var', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar.slice(24, 36).map((s) => s.ad)).toEqual(adlar('üzerine yazma'))
    expect(satirlar.slice(24, 36).every((s) => s.gecti && s.hata === undefined)).toBe(true)
    expect(sonucMetni([satirlar[24]])).toMatch(/^Tanı · kök · \.json · üzerine yazma \| Geçti \| \d+ ms$/)
    // Ad değiştirmeden önceki duruma bakmak için yalnızca yazma ve üzerine yazma ayrı bir kimlikle çalıştırılır.
    const calisma = taniPlani(testKlasoru, '20261214_173200_aaa111')
    await taniYeniDosyaYazma(calisma)
    await taniUzerineYazma(calisma)
    for (const dosya of calisma.dosyalar) {
      const okunan = readFileSync(dosya.yol, 'utf8')
      expect(okunan).toBe(taniUzerineYazmaIcerigi(dosya, calisma.kimlik))
      expect(okunan).not.toBe(taniIcerigi(dosya, calisma.kimlik))
    }
  })

  it('F0-34: dosya yazılamazsa (klasör yoksa) üzerine yazma satırı kalır, sonrakiler sürer', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    rmSync(calisma.altKlasor, { recursive: true })
    const satirlar = await taniUzerineYazma(calisma)
    expect(satirlar.slice(0, 6).every((s) => s.gecti)).toBe(true)
    expect(satirlar.slice(6).every((s) => !s.gecti && s.hata?.startsWith('ENOENT'))).toBe(true)
  })

  it('F0-35: ad değiştirme 12 + .tmp\'den ad değiştirme 12 satır; üzerine yazmadan sonra gelir ve geçer', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar).toHaveLength(81)
    expect(satirlar.slice(36, 48).map((s) => s.ad)).toEqual(adlar('ad değiştirme'))
    expect(satirlar.slice(48, 60).map((s) => s.ad)).toEqual(adlar(".tmp'den ad değiştirme"))
    expect(satirlar.slice(36, 60).every((s) => s.gecti && s.hata === undefined)).toBe(true)
    expect(sonucMetni([satirlar[48]])).toMatch(/^Tanı · kök · \.json · \.tmp'den ad değiştirme \| Geçti \| \d+ ms$/)

    // Silmeden önceki duruma bakmak için işlemler silme olmadan ayrı bir kimlikle çalıştırılır.
    const calisma = taniPlani(testKlasoru, KIMLIK2)
    await taniYeniDosyaYazma(calisma)
    await taniUzerineYazma(calisma)
    await taniAdDegistirme(calisma)
    await taniTmpAdDegistirme(calisma)
    for (const dosya of calisma.dosyalar) {
      expect(existsSync(dosya.yol)).toBe(false) // eski ad gitti
      expect(readFileSync(dosya.yeniAdYol, 'utf8')).toBe(taniUzerineYazmaIcerigi(dosya, KIMLIK2))
      expect(existsSync(dosya.tmpYol)).toBe(false) // .tmp kalmadı
      expect(readFileSync(dosya.hedefYol, 'utf8')).toBe(taniTmpIcerigi(dosya, KIMLIK2))
    }
    expect(calisma.dosyalar[5].tmpYol).toBe(join(calisma.taniKlasoru, `tani_${KIMLIK2}_hedef.tmp`)) // uzantısız hedef
    expect(calisma.dosyalar[5].hedefYol).toBe(join(calisma.taniKlasoru, `tani_${KIMLIK2}_hedef`))
    const kalanTmp = [calisma.taniKlasoru, calisma.altKlasor].flatMap((k) => readdirSync(k)).filter((a) => a.endsWith('.tmp'))
    expect(kalanTmp).toEqual([])
  })

  it('F0-35: dosya yoksa ad değiştirme satırı kalır; klasör yoksa .tmp satırı yazma hatasıyla kalır; diğerleri geçer', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    await taniUzerineYazma(calisma)
    rmSync(calisma.dosyalar[2].yol) // kök · .txt
    rmSync(calisma.altKlasor, { recursive: true })
    const ad = await taniAdDegistirme(calisma)
    expect(ad.filter((s) => !s.gecti).map((s) => s.ad)).toEqual([
      'Tanı · kök · .txt · ad değiştirme',
      ...adlar('ad değiştirme').slice(6)
    ])
    expect(ad.filter((s) => !s.gecti).every((s) => s.hata?.startsWith('ENOENT'))).toBe(true)
    const tmp = await taniTmpAdDegistirme(calisma)
    expect(tmp.slice(0, 6).every((s) => s.gecti)).toBe(true)
    expect(tmp.slice(6).every((s) => !s.gecti && s.hata?.startsWith('.tmp dosyası yazılamadı: ENOENT'))).toBe(true)
  })

  it('F0-36: silme 12 satır; en sonda gelir ve geçer; tani klasöründe tanı dosyası kalmaz', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar).toHaveLength(81)
    expect(satirlar.slice(69).map((s) => s.ad)).toEqual(adlar('silme'))
    expect(satirlar.every((s) => s.gecti && s.hata === undefined)).toBe(true)
    expect(sonucMetni([satirlar[80]])).toMatch(/^Tanı · yeni alt klasör · uzantısız · silme \| Geçti \| \d+ ms$/)
    expect(kalanDosyalar(join(testKlasoru, 'tani'))).toEqual([])
  })

  it('F0-36: ad değiştirme yapılmadıysa eski ad ve .tmp de silinir', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma) // dosyalar eski adla duruyor
    writeFileSync(calisma.dosyalar[0].tmpYol, 'kalmış .tmp')
    writeFileSync(calisma.dosyalar[7].yeniAdYol, 'yeni ad da var')
    const satirlar = await taniSilme(calisma)
    expect(satirlar.every((s) => s.gecti)).toBe(true)
    expect(kalanDosyalar(calisma.taniKlasoru)).toEqual([])
  })

  it('F0-36: silinecek dosya yoksa satır kalır; diğerleri geçer', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    rmSync(calisma.dosyalar[3].yol) // kök · .bin
    const satirlar = await taniSilme(calisma)
    expect(satirlar.filter((s) => !s.gecti).map((s) => s.ad)).toEqual(['Tanı · kök · .bin · silme'])
    expect(satirlar[3].hata).toBe('Silinecek dosya bulunamadı.')
    expect(sonucMetni([satirlar[3]])).toMatch(/^Tanı · kök · \.bin · silme \| Kaldı \| \d+ ms \| Silinecek dosya bulunamadı\.$/)
  })

  it('F0-36: bir yol silinemezse hata satıra yazılır', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    mkdirSync(calisma.dosyalar[1].hedefYol) // kök · .dat: hedef yolunda klasör var, unlink başarısız
    const satirlar = await taniSilme(calisma)
    expect(satirlar.filter((s) => !s.gecti).map((s) => s.ad)).toEqual(['Tanı · kök · .dat · silme'])
    expect(satirlar[1].hata).toMatch(/^E[A-Z]+/) // Linux EISDIR, Windows'ta farklı olabilir (doğrulanmadı)
  })

  it('F0-37: revizyon 6 satır (yeni alt klasör, her uzantı); .tmp satırlarından sonra, silmeden önce gelir ve geçer', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar.slice(60, 66).map((s) => s.ad)).toEqual(adlar('revizyon numaralı dosya').slice(6))
    expect(satirlar.slice(60, 66).every((s) => s.gecti && s.hata === undefined)).toBe(true)
    expect(sonucMetni([satirlar[60]])).toMatch(/^Tanı · yeni alt klasör · \.json · revizyon numaralı dosya \| Geçti \| \d+ ms$/)
  })

  it('F0-37: sonunda her uzantı için yalnızca r3 kalır ve içeriği r3', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma) // alt klasörü açar
    const satirlar = await taniRevizyon(calisma)
    expect(satirlar.every((s) => s.gecti)).toBe(true)
    const revler = readdirSync(calisma.altKlasor).filter((a) => a.includes('_rev_')).sort()
    expect(revler).toEqual(['.bin', '.dat', '.json', '.lock', '.txt', ''].map((u) => `tani_${KIMLIK}_rev_r3${u}`).sort())
    for (const u of ['.json', '.dat', '.txt', '.bin', '.lock', ''] as const) {
      expect(readFileSync(taniRevizyonYolu(calisma, u, 3), 'utf8')).toBe(taniRevizyonIcerigi(u, KIMLIK, 3))
    }
  })

  it('F0-37: klasörde daha yüksek numaralı bir dosya varsa satır kalır; diğerleri geçer', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    writeFileSync(taniRevizyonYolu(calisma, '.txt', 12), 'başka bir kayıt')
    const satirlar = await taniRevizyon(calisma)
    expect(satirlar.filter((s) => !s.gecti).map((s) => s.ad)).toEqual(['Tanı · yeni alt klasör · .txt · revizyon numaralı dosya'])
    expect(satirlar[2].hata).toBe('En yüksek numara r12 bulundu, r3 bekleniyordu.')
  })

  it('F0-37: alt klasör yoksa satırlar r1 yazma hatasıyla kalır', async () => {
    const satirlar = await taniRevizyon(taniPlani(testKlasoru, KIMLIK))
    expect(satirlar).toHaveLength(6)
    expect(satirlar.every((s) => !s.gecti && s.hata?.startsWith('r1 yazılamadı: ENOENT'))).toBe(true)
  })

  it('F0-38: 100 küçük dosya okuma 3 satır (.json, .dat, .txt); revizyondan sonra, silmeden önce gelir; süre görünür', async () => {
    const satirlar = await taniTesti(testKlasoru, KIMLIK)
    expect(satirlar.slice(66, 69).map((s) => s.ad)).toEqual(
      ['.json', '.dat', '.txt'].map((u) => `Tanı · yeni alt klasör · ${u} · 100 küçük dosya okuma`)
    )
    for (const s of satirlar.slice(66, 69)) {
      expect(s.gecti).toBe(true)
      expect(s.hata).toBeUndefined()
      expect(s.bilgi).toMatch(/^okuma \d+ ms \(100\/100 dosya\)$/)
    }
    expect(sonucMetni([satirlar[66]])).toMatch(/^Tanı · yeni alt klasör · \.json · 100 küçük dosya okuma \| Geçti \| \d+ ms \| okuma \d+ ms \(100\/100 dosya\)$/)
    expect(kalanDosyalar(join(testKlasoru, 'tani'))).toEqual([]) // silme 300 dosyayı da temizler
  })

  it('F0-38: her uzantı için 100 dosya yazılır ve içerikleri doğru', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma) // alt klasörü açar
    await taniKucukDosyaOkuma(calisma)
    expect(readdirSync(calisma.altKlasor).filter((a) => a.includes('_kucuk_'))).toHaveLength(300)
    expect(readFileSync(taniKucukDosyaYolu(calisma, '.dat', 100), 'utf8')).toBe(taniKucukDosyaIcerigi('.dat', KIMLIK, 100))
    expect(taniKucukDosyaYolu(calisma, '.txt', 7)).toBe(join(calisma.altKlasor, `tani_${KIMLIK}_kucuk_007.txt`))
  })

  it('F0-38: yazma başarısız olursa satırda kaç dosyanın yazılabildiği görünür; yazılabilenler okunur', async () => {
    const calisma = taniPlani(testKlasoru, KIMLIK)
    await taniYeniDosyaYazma(calisma)
    mkdirSync(taniKucukDosyaYolu(calisma, '.dat', 50)) // bu yolda klasör var: 1 dosya yazılamaz
    const satirlar = await taniKucukDosyaOkuma(calisma)
    expect(satirlar[0].gecti && satirlar[2].gecti).toBe(true)
    expect(satirlar[1].gecti).toBe(false)
    expect(satirlar[1].hata).toMatch(/^Yazılabilen dosya: 99\/100\. İlk hata: E[A-Z]+/)
    expect(satirlar[1].bilgi).toMatch(/^okuma \d+ ms \(99\/100 dosya\)$/)
  })

  it('F0-38: alt klasör yoksa üç satır da "Yazılabilen dosya: 0/100" ile kalır; süre bilgisi yok', async () => {
    const satirlar = await taniKucukDosyaOkuma(taniPlani(testKlasoru, KIMLIK))
    expect(satirlar).toHaveLength(3)
    expect(satirlar.every((s) => !s.gecti && s.hata?.startsWith('Yazılabilen dosya: 0/100. İlk hata: ENOENT') && s.bilgi === undefined)).toBe(true)
  })

  it('test ekranında "Tanı testi" düğmesi var; çalışırken kapalı', () => {
    const kapali = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} taniCalisiyor={true} />)
    expect(kapali).toMatch(/<button[^>]*id="faz0-tani-testi"[^>]*disabled=""[^>]*>Tanı testi<\/button>/)
    const acik = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} />)
    expect(acik).toMatch(/<button[^>]*id="faz0-tani-testi"[^>]*>Tanı testi<\/button>/)
  })
})
