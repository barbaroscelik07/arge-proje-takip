import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isimdenRol, kayitYaz, KISI_LISTESI_BOLUMU, kisiListesiniOku, kisiyiBul, klasorYapisiniKur, VARSAYILAN_KISI_LISTESI, VERI_SEMA_SURUMU, type KisiListesi } from '../../../ortak/veri/src/index'

// Uydurma adlar (F2-55)
const ORNEK: KisiListesi = {
  kisiler: [
    { ad: 'Işıl Deneme', yazilislar: [], rol: 'Formülasyon sorumlusu' },
    { ad: 'Gülşahin Çınarlı', yazilislar: ['Şahin Çınarlı', 'Gül Şahin Çınarlı'], rol: 'Formülasyon sorumlusu' },
    { ad: 'İnci Örnek', yazilislar: [], rol: 'Analitik sorumlusu' }
  ]
}

describe('kişi listesi (F2-14)', () => {
  let tmp: string
  let kok: string
  const sistem = (): string => join(kok, 'sistem')

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-kisi-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  const listeYaz = (veri: unknown): Promise<string> =>
    kayitYaz(sistem(), { sema: VERI_SEMA_SURUMU, bolum: KISI_LISTESI_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-21T09:00:00.000Z', veri, degisenAlanlar: [] })

  it('Bitti (F2-55): bölüm yokken liste boş; programa gömülü kişi adı yok', async () => {
    const once = readdirSync(sistem())
    const l = await kisiListesiniOku(kok)
    expect(l).toEqual({ kaynak: 'varsayılan', kisiler: [] })
    expect(readdirSync(sistem())).toEqual(once) // okuma bir şey yazmıyor
    expect(isimdenRol('Zeynep Arslan', l)).toBe('Analist')
  })

  it('Bitti (F2-55): elle konan ilk kayıt dosyası okunuyor; farklı yazılışlar aynı kişiye çıkıyor', async () => {
    // Barbaros'a gönderilen dosyayla aynı biçim ve ad kalıbı; adlar uydurma
    writeFileSync(join(sistem(), 'kisi_listesi_r1_2b271fa0.dat'), JSON.stringify({ sema: 1, bolum: 'kisi_listesi', n: 1, dayanak: [], tarih: '2026-12-24T09:00:00.000Z', veri: ORNEK, degisenAlanlar: [] }))
    const l = await kisiListesiniOku(kok)
    expect(l).toEqual({ kaynak: 'sistem', ...ORNEK })
    expect(kisiyiBul('Şahin Çınarlı', l)?.ad).toBe('Gülşahin Çınarlı')
    expect(isimdenRol('Zeynep Arslan', l)).toBe('Analist')
  })

  it('Bitti: bölüm varken onun içeriği kullanılıyor', async () => {
    const liste: KisiListesi = { kisiler: [{ ad: 'Ayşe Yılmaz', yazilislar: ['A. Yılmaz'], rol: 'Analitik sorumlusu' }] }
    await listeYaz(liste)
    const l = await kisiListesiniOku(kok)
    expect(l).toEqual({ kaynak: 'sistem', kisiler: liste.kisiler })
    expect(isimdenRol('A. Yılmaz', l)).toBe('Analitik sorumlusu')
  })

  it('Farklı yazılışlar: büyük/küçük harf, fazla boşluk ve Türkçe harfsiz yazım aynı kişiye çıkıyor; boş isim kişi değil', () => {
    const l = ORNEK
    expect(isimdenRol('  ŞAHİN   ÇINARLI ', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('sahin cinarli', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('Gul Sahin Cinarli', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('İNCİ ÖRNEK', l)).toBe('Analitik sorumlusu')
    expect(isimdenRol('Isil Deneme', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('', l)).toBeNull()
    expect(isimdenRol('   ', l)).toBeNull()
  })

  it('Bölüm var ama geçerli kaydı yoksa varsayılan liste ve uyarı; sistem\\ yoksa varsayılan liste', async () => {
    writeFileSync(join(sistem(), `${KISI_LISTESI_BOLUMU}_r1_deadbeef.dat`), '{bozuk')
    expect(await kisiListesiniOku(kok)).toMatchObject({ kaynak: 'varsayılan', uyari: 'KISI_LISTESI_OKUNAMADI' })
    await listeYaz({ kisiler: [{ ad: 'X', yazilislar: [], rol: 'Müdür' }] }) // tasarımda olmayan rol: geçersiz
    expect((await kisiListesiniOku(kok)).uyari).toBe('KISI_LISTESI_OKUNAMADI')
    expect((await kisiListesiniOku(join(tmp, 'yok'))).kaynak).toBe('varsayılan')
  })

  it('Dönen liste kopyadır: değiştirmek gömülü boş listeyi bozmuyor', async () => {
    ;(await kisiListesiniOku(kok)).kisiler.push(ORNEK.kisiler[0])
    expect(VARSAYILAN_KISI_LISTESI.kisiler).toEqual([])
  })
})
