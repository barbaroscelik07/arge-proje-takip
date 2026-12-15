import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { hostname, tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { eszamanliYazma, kayipVeCiftSay, sayacRevizyonlari, sonSayaciOku, type EszamanliYazmaSonucu, type Sayac } from '../src/main/eszamanliYazma'
import { eszamanliSonucSatiri, eszamanliYazmaTesti } from '../src/main/eszamanliYazmaTesti'
import { testKlasorunuHazirla } from '../src/main/testKlasoru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import { TestEkrani } from '../src/renderer/src/Uygulama'

const calistir = promisify(execFile)

// Bir çalıştırma kimliğinin kayıtlarındaki sıra numaraları (küçükten büyüğe).
const siralar = (sayac: Sayac, kimlik: string): number[] =>
  sayac.kayitlar
    .filter((k) => k.kimlik === kimlik)
    .map((k) => k.sira)
    .sort((a, b) => a - b)
const birdenOtuza = Array.from({ length: 30 }, (_, i) => i + 1)

describe('eşzamanlı yazma (F0-44: .dat, kilit ve revizyon numaralı dosya; yerel klasörle)', () => {
  let secilen: string
  let testKlasoru: string
  let klasor: string
  const dosyalar = (): string[] => readdirSync(klasor).sort()
  const sonSayac = (): Sayac => {
    const r = readdirSync(klasor).filter((a) => /^sayac_r\d+\.dat$/.test(a))
    expect(r).toHaveLength(1) // eski revizyonlar silinmiş
    return JSON.parse(readFileSync(join(klasor, r[0]), 'utf8')) as Sayac
  }

  beforeEach(async () => {
    secilen = mkdtempSync(join(tmpdir(), 'faz0-ag-'))
    testKlasoru = await testKlasorunuHazirla(secilen)
    klasor = join(testKlasoru, 'eszamanli_dat')
  })

  afterEach(() => {
    rmSync(secilen, { recursive: true, force: true })
  })

  it('tek işlem: her artış bir sonraki revizyonu yazar; sonunda yalnızca son revizyon kalır, kilit bırakılmıştır', async () => {
    const s = await eszamanliYazma(testKlasoru, 5, 'aaaaaaaaaaaa')
    expect(s).toMatchObject({ kimlik: 'aaaaaaaaaaaa', hedefArtis: 5, artis: 5, toplam: 5, catisma: 0, kayip: 0, cift: 0, hataSayisi: 0 })
    expect(dosyalar()).toEqual(['sayac_r5.dat']) // kilit.dat yok: bırakıldı
    expect(sonSayac()).toEqual({ revizyon: 5, kayitlar: [1, 2, 3, 4, 5].map((sira) => ({ kimlik: 'aaaaaaaaaaaa', sira })) })
  })

  it('varsayılan: sabit 30 artış; kimlik rastgele, bilgisayar ve kullanıcı adı yazılmaz', async () => {
    const s = await eszamanliYazma(testKlasoru)
    expect(s.artis).toBe(30)
    expect(s.kimlik).toMatch(/^[0-9a-f]{12}$/)
    const icerik = readFileSync(join(klasor, 'sayac_r30.dat'), 'utf8')
    expect(icerik).not.toContain(hostname())
    expect(icerik).not.toContain(userInfo().username)
    expect((await eszamanliYazma(testKlasoru, 1)).kimlik).not.toBe(s.kimlik)
  })

  it('klasörde revizyon varsa en yüksek numaralı okunur, kayıtlar korunur ve sonraki numara yazılır', async () => {
    mkdirSync(klasor, { recursive: true })
    writeFileSync(join(klasor, 'sayac_r3.dat'), JSON.stringify({ revizyon: 3, kayitlar: [{ kimlik: 'eski', sira: 1 }] }))
    writeFileSync(join(klasor, 'sayac_r7.dat'), JSON.stringify({ revizyon: 7, kayitlar: [{ kimlik: 'eski', sira: 2 }] }))
    const s = await eszamanliYazma(testKlasoru, 2, 'bbbbbbbbbbbb')
    expect(s).toMatchObject({ artis: 2, toplam: 3, catisma: 0 })
    expect(await sayacRevizyonlari(klasor)).toEqual([9])
    expect(sonSayac().kayitlar).toEqual([
      { kimlik: 'eski', sira: 2 },
      { kimlik: 'bbbbbbbbbbbb', sira: 1 },
      { kimlik: 'bbbbbbbbbbbb', sira: 2 }
    ])
  })

  it('kilit doluysa bekleyip yeniden dener; kilit boşalınca artışlar tamamlanır', async () => {
    mkdirSync(klasor, { recursive: true })
    const kilitYolu = join(klasor, 'kilit.dat')
    writeFileSync(kilitYolu, JSON.stringify({ alinma: new Date().toISOString(), belirtec: 'baskasi' }))
    setTimeout(() => rmSync(kilitYolu), 400)
    const baslangic = Date.now()
    const s = await eszamanliYazma(testKlasoru, 3, 'cccccccccccc')
    expect(Date.now() - baslangic).toBeGreaterThanOrEqual(350)
    expect(s).toMatchObject({ artis: 3, toplam: 3, catisma: 0 })
  })

  it('Bitti: aynı anda çalışan iki ayrı işlem bitince son revizyonda iki kimliğin 30\'ar kaydı birer kez var', async () => {
    // Yardımcı betik tek bir dosyada paketlenir ve iki ayrı Node.js işlemi olarak başlatılır.
    const betik = join(secilen, 'eszamanliIslem.cjs')
    await build({
      entryPoints: [join(__dirname, 'yardimci', 'eszamanliIslem.ts')],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile: betik,
      logLevel: 'silent'
    })
    const islem = async (): Promise<EszamanliYazmaSonucu> =>
      JSON.parse((await calistir(process.execPath, [betik, testKlasoru, '30'])).stdout) as EszamanliYazmaSonucu
    const [a, b] = await Promise.all([islem(), islem()])

    for (const s of [a, b]) {
      expect(s.hata).toBeUndefined()
      expect(s.catisma).toBe(0)
      expect(s.artis).toBe(30)
      expect(s).toMatchObject({ kayip: 0, cift: 0, hataSayisi: 0, dusurulenKilit: 0 })
    }
    expect(a.kimlik).not.toBe(b.kimlik)
    const sayac = sonSayac()
    expect(sayac.revizyon).toBe(60)
    expect(sayac.kayitlar).toHaveLength(60)
    expect(siralar(sayac, a.kimlik)).toEqual(birdenOtuza) // 30 kayıt, her sıra no birer kez
    expect(siralar(sayac, b.kimlik)).toEqual(birdenOtuza)
    expect(new Set(sayac.kayitlar.map((k) => k.kimlik))).toEqual(new Set([a.kimlik, b.kimlik]))
    expect(dosyalar()).toEqual(['sayac_r60.dat'])
  }, 60_000)

  it('F0-45: sonuç satırı bütün alanlarla listede görünür', async () => {
    const sonuc = await eszamanliYazmaTesti(testKlasoru, 4)
    expect(sonuc.gecti).toBe(true)
    expect(sonucMetni([sonuc])).toMatch(
      /^Eşzamanlı yazma \| Geçti \| \d+ ms \| artış 4\/4, kilit bekleme 0, düşürülen kilit 0, hata 0, kilit tutma ort\. \d+ ms, en uzun \d+ ms, kilit süre aşımı 30000 ms, kayıp 0, çift 0, dosyadaki kayıt 4$/
    )
  })

  it('F0-45 · Bitti: uydurma bir kayıp ve bir çift kayıt doğru sayılır; satır "Kaldı" olur ve listede görünür', () => {
    const uydurma: Sayac = {
      revizyon: 9,
      kayitlar: [
        { kimlik: 'benim', sira: 1 },
        { kimlik: 'baskasi', sira: 1 },
        { kimlik: 'benim', sira: 2 },
        { kimlik: 'benim', sira: 2 }, // çift
        // sıra 3 yok: kayıp
        { kimlik: 'benim', sira: 4 },
        { kimlik: 'baskasi', sira: 2 },
        { kimlik: 'baskasi', sira: 3 }
      ]
    }
    expect(kayipVeCiftSay(uydurma, 'benim', 4)).toEqual({ kayip: 1, cift: 1 })
    expect(kayipVeCiftSay(uydurma, 'baskasi', 3)).toEqual({ kayip: 0, cift: 0 })
    expect(kayipVeCiftSay(uydurma, 'yok', 2)).toEqual({ kayip: 2, cift: 0 })

    const satir = eszamanliSonucSatiri(
      {
        kimlik: 'benim',
        hedefArtis: 4,
        artis: 4,
        kilitBekleme: 7,
        dusurulenKilit: 1,
        hataSayisi: 2,
        ilkHata: 'EIO: i/o error, write',
        kilitTutmaOrtalamaMs: 812.4,
        kilitTutmaEnUzunMs: 2504.6,
        kilitSureAsimiMs: 30000,
        catisma: 0,
        ...kayipVeCiftSay(uydurma, 'benim', 4),
        toplam: uydurma.kayitlar.length
      },
      4321
    )
    expect(satir.gecti).toBe(false)
    expect(sonucMetni([satir])).toBe(
      'Eşzamanlı yazma | Kaldı | 4321 ms | artış 4/4, kilit bekleme 7, düşürülen kilit 1, hata 2, kilit tutma ort. 812 ms, en uzun 2505 ms, ' +
        'kilit süre aşımı 30000 ms, kayıp 1, çift 1, dosyadaki kayıt 7, ilk hata: EIO: i/o error, write'
    )
  })

  it('F0-45: kilit doluyken bekleme sayılır; süresi geçmiş kilit düşürülür ve sayılır; kilit tutma süreleri ölçülür', async () => {
    mkdirSync(klasor, { recursive: true })
    const kilitYolu = join(klasor, 'kilit.dat')
    // Süresi geçmiş (2 sn önce alınmış) kilit; süre aşımı 1 sn verilir.
    writeFileSync(kilitYolu, JSON.stringify({ alinma: new Date(Date.now() - 2000).toISOString(), belirtec: 'eski' }))
    const s = await eszamanliYazma(testKlasoru, 3, 'eeeeeeeeeeee', 1000)
    expect(s).toMatchObject({ artis: 3, dusurulenKilit: 1, kilitSureAsimiMs: 1000, hataSayisi: 0, kayip: 0, cift: 0 })
    expect(s.kilitTutmaEnUzunMs).toBeGreaterThanOrEqual(s.kilitTutmaOrtalamaMs)
    expect(s.kilitTutmaOrtalamaMs).toBeGreaterThan(0)

    // Süresi geçmemiş kilit: beklenir ve sayılır.
    writeFileSync(kilitYolu, JSON.stringify({ alinma: new Date().toISOString(), belirtec: 'baskasi' }))
    setTimeout(() => rmSync(kilitYolu), 300)
    const b = await eszamanliYazma(testKlasoru, 1, 'ffffffffffff')
    expect(b.kilitBekleme).toBeGreaterThan(0)
    expect(b).toMatchObject({ artis: 1, dusurulenKilit: 0, kayip: 0, cift: 0, toplam: 4 })
  })

  it('en üstteki revizyon bozuksa bir alttaki geçerli revizyon okunur; bozuk dosyaya dokunulmaz, yeni numara ondan büyüktür', async () => {
    mkdirSync(klasor, { recursive: true })
    writeFileSync(join(klasor, 'sayac_r1.dat'), JSON.stringify({ revizyon: 1, kayitlar: [{ kimlik: 'eski', sira: 1 }] }))
    writeFileSync(join(klasor, 'sayac_r2.dat'), JSON.stringify({ revizyon: 2, kayitlar: [{ kimlik: 'eski', sira: 1 }, { kimlik: 'eski', sira: 2 }] }))
    writeFileSync(join(klasor, 'sayac_r3.dat'), '{"revizyon":3,"kayitlar":[{"kim') // yarım yazılmış

    expect(await sonSayaciOku(klasor)).toEqual({
      sayac: { revizyon: 2, kayitlar: [{ kimlik: 'eski', sira: 1 }, { kimlik: 'eski', sira: 2 }] },
      enYuksek: 3,
      silinecekler: [1, 2]
    })

    const sonuc = await eszamanliYazmaTesti(testKlasoru, 2)
    expect(sonuc.gecti).toBe(true)
    expect(sonuc.bilgi).toMatch(/^artış 2\/2, .*kayıp 0, çift 0, dosyadaki kayıt 4$/)
    expect(dosyalar()).toEqual(['sayac_r3.dat', 'sayac_r5.dat']) // r1, r2, r4 silindi; bozuk r3 olduğu gibi duruyor
    // Bozuk dosya bir geçerli revizyonun altında kalınca da silinmez.
    expect((await sonSayaciOku(klasor)).silinecekler).toEqual([5])
    expect(readFileSync(join(klasor, 'sayac_r3.dat'), 'utf8')).toBe('{"revizyon":3,"kayitlar":[{"kim')
    const r5 = JSON.parse(readFileSync(join(klasor, 'sayac_r5.dat'), 'utf8')) as Sayac
    expect(r5.revizyon).toBe(5)
    expect(r5.kayitlar.slice(0, 2)).toEqual([{ kimlik: 'eski', sira: 1 }, { kimlik: 'eski', sira: 2 }]) // kayıtlar korundu
    expect(r5.kayitlar.slice(2).map((k) => k.sira)).toEqual([1, 2])
  })

  it('içeriği geçersiz (kayitlar yok) ya da okunamayan revizyonlar da atlanır; hiç geçerli revizyon yoksa sayaç boş başlar', async () => {
    mkdirSync(klasor, { recursive: true })
    writeFileSync(join(klasor, 'sayac_r4.dat'), JSON.stringify({ revizyon: 4 }))
    mkdirSync(join(klasor, 'sayac_r6.dat')) // okunamaz (klasör)
    expect(await sonSayaciOku(klasor)).toEqual({ sayac: { revizyon: 0, kayitlar: [] }, enYuksek: 6, silinecekler: [] })
    const s = await eszamanliYazma(testKlasoru, 1, 'dddddddddddd')
    expect(s).toMatchObject({ artis: 1, toplam: 1, catisma: 0 })
    expect(dosyalar()).toEqual(['sayac_r4.dat', 'sayac_r6.dat', 'sayac_r7.dat'])
  })

  it('bir hata olursa test kalır ve hata yazılır', async () => {
    writeFileSync(klasor, 'klasör değil') // eszamanli_dat klasörü açılamaz
    const sonuc = await eszamanliYazmaTesti(testKlasoru, 2)
    expect(sonuc.gecti).toBe(false)
    expect(sonuc.hata).toMatch(/^Klasör açılamadı: E[A-Z]+/)
    expect(sonuc.bilgi).toMatch(/^artış 0\/2, kilit bekleme 0, düşürülen kilit 0, hata 1, .*kayıp okunamadı, çift okunamadı, dosyadaki kayıt okunamadı, ilk hata: /)
  })

  it('klasör seçilmeden test kalır', async () => {
    const sonuc = await eszamanliYazmaTesti(null)
    expect(sonuc).toMatchObject({ gecti: false, hata: 'Önce ağ klasörü seçilmeli.' })
  })

  it('test ekranında "Eşzamanlı yazma" düğmesi var; çalışırken kapalı', () => {
    const kapali = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} eszamanliCalisiyor={true} />)
    expect(kapali).toMatch(/<button[^>]*id="faz0-eszamanli-yazma"[^>]*disabled=""[^>]*>Eşzamanlı yazma<\/button>/)
    expect(kapali).toContain('Çalışıyor (30 artış)…')
    const acik = renderToStaticMarkup(<TestEkrani testKlasoru="x" sonuclar={[]} eszamanliCalisiyor={false} />)
    expect(acik).toMatch(/<button[^>]*id="faz0-eszamanli-yazma"[^>]*>Eşzamanlı yazma<\/button>/)
    expect(acik).not.toContain('disabled')
  })
})
