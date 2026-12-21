import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { isimdenRol, kayitYaz, KISI_LISTESI_BOLUMU, kisiListesiniOku, kisiyiBul, klasorYapisiniKur, VARSAYILAN_KISI_LISTESI, VERI_SEMA_SURUMU, type KisiListesi } from '../../../ortak/veri/src/index'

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

  it('Bitti: bölüm yokken varsayılan liste geliyor; "Kadir Coşkan" Formülasyon sorumlusu; listede olmayan isim Analist', async () => {
    const once = readdirSync(sistem())
    const l = await kisiListesiniOku(kok)
    expect(l.kaynak).toBe('varsayılan')
    expect(l.kisiler).toEqual(VARSAYILAN_KISI_LISTESI.kisiler)
    expect(readdirSync(sistem())).toEqual(once) // okuma bir şey yazmıyor
    expect(isimdenRol('Kadir Coşkan', l)).toBe('Formülasyon sorumlusu')
    expect(kisiyiBul('Kadir Coşkan', l)?.ad).toBe('Abdülkadir Coşkan')
    expect(isimdenRol('Zeynep Arslan', l)).toBe('Analist')
  })

  it('Bitti: bölüm varken onun içeriği kullanılıyor', async () => {
    const liste: KisiListesi = { kisiler: [{ ad: 'Ayşe Yılmaz', yazilislar: ['A. Yılmaz'], rol: 'Analitik sorumlusu' }] }
    await listeYaz(liste)
    const l = await kisiListesiniOku(kok)
    expect(l).toEqual({ kaynak: 'sistem', kisiler: liste.kisiler })
    expect(isimdenRol('A. Yılmaz', l)).toBe('Analitik sorumlusu')
    expect(isimdenRol('Kadir Coşkan', l)).toBe('Analist') // varsayılan liste kullanılmıyor
  })

  it('Varsayılan liste TASARIM.md başlangıç listesiyle aynı', () => {
    const rol = (ad: string): string | null => isimdenRol(ad, VARSAYILAN_KISI_LISTESI)
    for (const ad of ['Barbaros Çelik', 'Ali Malkoç', 'Abdülkadir Coşkan', 'Kadir Coşkan', 'Abdül Kadir Coşkan']) expect(rol(ad)).toBe('Formülasyon sorumlusu')
    for (const ad of ['Nalan Kandemir', 'Fatih Kocaman']) expect(rol(ad)).toBe('Analitik sorumlusu')
    expect(VARSAYILAN_KISI_LISTESI.kisiler).toHaveLength(5)
  })

  it('Farklı yazılışlar: büyük/küçük harf, fazla boşluk ve Türkçe harfsiz yazım aynı kişiye çıkıyor; boş isim kişi değil', () => {
    const l = VARSAYILAN_KISI_LISTESI
    expect(isimdenRol('  KADİR   COŞKAN ', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('kadir coskan', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('Abdul Kadir Coskan', l)).toBe('Formülasyon sorumlusu')
    expect(isimdenRol('NALAN KANDEMİR', l)).toBe('Analitik sorumlusu')
    expect(isimdenRol('Barbaros Celik', l)).toBe('Formülasyon sorumlusu')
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

  it('Dönen liste kopyadır: değiştirmek varsayılan listeyi bozmuyor', async () => {
    const l = await kisiListesiniOku(kok)
    l.kisiler[0].rol = 'Analist'
    expect(VARSAYILAN_KISI_LISTESI.kisiler[0].rol).toBe('Formülasyon sorumlusu')
  })
})
