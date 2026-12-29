// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bolumuOku } from '@arge/veri'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alanaYaz, bekle, dugmeyeBas, ekraniAc, geciciKlasor, kartiAc, klasorDegisimi, olunca, P, program, programiAc, programiKaldir, programKlasoru, programKur, satir, yazildi } from './yardimci/program'

// F4-40: Kişisel Ayarlar › Ortak klasör (TASARIM.md "Ortak klasörün hatırlanması ve seçimin denetlenmesi" 6), çalışan programın
// tamamıyla. Programın kendi başlangıcından yeniden açılması ilkKullanim.test.ts'tedir. Veriler uydurmadır.
const yeni = (): string => join(geciciKlasor(), 'Yeni Ortak')
const pencere = (): string | null => document.querySelector('dialog')?.textContent ?? null
const baslik = (): string | null => document.querySelector('dialog h2')?.textContent ?? null
const bolum = (): string => screen.getByRole('region', { name: 'Ortak klasör' }).textContent!
const ayarlar = async (): Promise<void> => {
  const d = [...document.querySelectorAll<HTMLElement>('nav button')].find((b) => b.textContent === 'Kişisel Ayarlar')!
  d.click()
  await olunca(() => expect(bolum()).toContain(program.o.agYolu))
}
const ayar = (klasor: string): unknown => (existsSync(join(klasor, 'baglanti.json')) ? JSON.parse(readFileSync(join(klasor, 'baglanti.json'), 'utf8')) : null)
const degismedi = (): void => expect([klasorDegisimi.yenidenAcilis, ayar(programKlasoru()), ayar(program.o.yerelKok)]).toEqual([0, null, null])
// Program kapanıp saklanan yolla yeniden açılıyor.
async function yenidenAcildi(): Promise<void> {
  await olunca(() => expect(klasorDegisimi.yenidenAcilis).toBe(1))
  expect([ayar(programKlasoru()), ayar(program.o.yerelKok)]).toEqual([{ agYolu: yeni() }, { agYolu: yeni() }])
  await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
  cleanup()
  await programiAc({ agYolu: yeni(), yerelKok: program.o.yerelKok })
}

beforeEach(async () => {
  await programKur(['Eski Ürün'])
  for (const ad of ['Yeni Bir', 'Yeni İki']) await yeniProje({ agYolu: (mkdirSync(yeni(), { recursive: true }), yeni()), yerelKok: join(geciciKlasor(), 'baska2') }, ad)
  klasorDegisimi.secilen = yeni()
  await ekraniAc()
})
afterEach(programiKaldir)

describe('ortak klasörü değiştirme (F4-40)', { timeout: 60_000 }, () => {
  it('Bitti: ağ varken: yol, onay ve proje sayısı; program yeni klasörün projeleriyle açılıyor, yeni klasöre onaydan önce yazılmıyor', async () => {
    await ayarlar()
    expect(bolum()).toBe(`Ortak klasör${program.o.agYolu}DeğiştirYalnızca bu bilgisayar için geçerlidir.`)
    const once = readdirSync(yeni(), { recursive: true }).length
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    expect(pencere()).toBe(`Program bundan sonra bu klasörü kullanacak:${yeni()}2 projeVazgeçDeğiştir`)
    expect(readdirSync(yeni(), { recursive: true }).length).toBe(once)
    degismedi()
    await dugmeyeBas('Değiştir')
    await yenidenAcildi()
    await ekraniAc()
    await olunca(() => expect([satir(0), satir(1)].map((s) => /Yeni (Bir|İki)/.exec(s.textContent!)?.[0])).toEqual(['Yeni Bir', 'Yeni İki']))
    expect((await program.arge.programDurumu()).ayrilanSayisi ?? 0).toBe(0)
  })

  it('Az önce yapılan değişiklik onaydan önce eski klasöre gönderiliyor; sayılmıyor, kaybolmuyor', async () => {
    const eski = program.o.agYolu
    await kartiAc()
    await alanaYaz('Doz', '5 mg')
    await ayarlar()
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    expect(pencere()).not.toContain('Eski klasöre yazılamamış')
    expect(JSON.stringify((await bolumuOku(join(eski, 'projeler', P), 'genel')).esas!.kayit.veri)).toContain('5 mg')
  })

  it('Bitti: ağ yokken de değişiyor; eski klasöre yazılamamış değişiklikler sayılıyor, ayrılıyor, eski klasöre dönünce gönderiliyor', async () => {
    const eski = program.o.agYolu
    await kartiAc()
    webdav.kur(eski, { hata: () => 'ENETUNREACH' })
    await alanaYaz('Doz', '5 mg')
    await yazildi() // bu bilgisayarda bekliyor
    await ayarlar()
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    expect(pencere()).toContain('Eski klasöre yazılamamış 1 değişiklik bu bilgisayarda saklanır.')
    await dugmeyeBas('Değiştir')
    webdav.kapat()
    await yenidenAcildi()
    await olunca(async () => expect((await program.arge.programDurumu()).ayrilanSayisi).toBe(1))
    expect(await program.arge.ayrilanKayitlar()).toEqual([expect.objectContaining({ proje: 'Eski Ürün', deger: '5 mg' })])
    expect(JSON.stringify((await bolumuOku(join(yeni(), 'projeler', P), 'genel')).esas!.kayit.veri)).not.toContain('5 mg')
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    await programiAc({ agYolu: eski, yerelKok: program.o.yerelKok })
    await program.kurulum.izleyici.denetle()
    expect(JSON.stringify((await bolumuOku(join(eski, 'projeler', P), 'genel')).esas!.kayit.veri)).toContain('5 mg')
  })

  it('Program ortak klasöre hiç ulaşamadan açılmışken de değiştirilebiliyor', async () => {
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    const { agYolu, yerelKok } = program.o
    renameSync(agYolu, `${agYolu}_yok`)
    rmSync(yerelKok, { recursive: true, force: true })
    await programiAc({ agYolu, yerelKok }, { agYok: true })
    const { render } = await import('@testing-library/react')
    const { Uygulama } = await import('../../../kullanici_programi/src/renderer/src/Uygulama')
    render(<Uygulama />)
    await bekle(50)
    await ayarlar()
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    await dugmeyeBas('Değiştir')
    await yenidenAcildi()
    expect(await program.arge.ozetler()).toHaveLength(2)
  })

  it('F4-39\'daki denetim: yakındaki projeler soruluyor; "Vazgeç", okunamayan klasör ve aynı klasör: eski klasör kalıyor', async () => {
    await ayarlar()
    klasorDegisimi.secilen = join(yeni(), 'projeler') // bir üstünde projeler var
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Projeleriniz şu klasörde bulundu:'))
    await dugmeyeBas('Bu klasörü kullan')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    expect(pencere()).toContain(`${yeni()}2 proje`)
    await dugmeyeBas('Vazgeç')
    await olunca(() => expect(pencere()).toBeNull())
    klasorDegisimi.secilen = join(geciciKlasor(), 'olmayan')
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Klasör okunamadı.'))
    await dugmeyeBas('Kapat')
    await olunca(() => expect(pencere()).toBeNull())
    klasorDegisimi.secilen = `${program.o.agYolu}/`
    await dugmeyeBas('Değiştir')
    await bekle(500)
    expect(pencere()).toBeNull()
    degismedi()
    expect(bolum()).toContain(program.o.agYolu)
  })

  it('Yol program klasörüne yazılamıyor: uyarı, program yeniden açılmıyor, eski klasör kalıyor', async () => {
    rmSync(programKlasoru(), { recursive: true })
    writeFileSync(programKlasoru(), 'klasör değil')
    await ayarlar()
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(baslik()).toBe('Program bundan sonra bu klasörü kullanacak:'))
    await dugmeyeBas('Değiştir')
    await olunca(() => expect(document.querySelector('main')!.textContent).toContain('Bağlantı ayarı dosyası program klasörüne yazılamadı.'))
    expect([klasorDegisimi.yenidenAcilis, ayar(program.o.yerelKok)]).toEqual([0, null])
  })
})
