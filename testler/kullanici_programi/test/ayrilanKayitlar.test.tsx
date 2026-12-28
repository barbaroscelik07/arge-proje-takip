// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/react'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { webdav } from '../../veri/test/yardimci/webdav'
import { bekle, dugmeyeBas, ekraniAc, geciciKlasor, listedeYaz, olunca, program, programiAc, programiKaldir, programKur } from './yardimci/program'

// F4-17: Önceki ortak klasöre yazılamamış değişikliklerin şeridi ve listesi, çalışan programda. Adlar uydurmadır.
let kopyalanan: string[] = []
let yeniKlasor = ''
beforeEach(async () => {
  Object.assign(HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.open = true }, close(this: HTMLDialogElement) { this.open = false } })
  kopyalanan = []
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (m: string) => void kopyalanan.push(m) } })
  await programKur(['Alfa', 'Beta'])
  yeniKlasor = join(geciciKlasor(), 'yeni_ag')
  mkdirSync(yeniKlasor)
  await yeniProje({ agYolu: yeniKlasor, yerelKok: join(geciciKlasor(), 'baska') }, 'Yeni ürün')
})
afterEach(programiKaldir)

const kapat = async (): Promise<void> => {
  cleanup()
  await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
  webdav.kapat()
}
const klasoreGec = async (agYolu: string): Promise<void> => {
  await kapat()
  await programiAc({ ...program.o, agYolu })
  await ekraniAc()
}
const serit = (): string | undefined => screen.queryAllByRole('alert').map((x) => x.textContent!).find((x) => x.startsWith('Program başka'))
const satirlar = (): string[][] => within(screen.getByRole('table', { name: 'Yazılamamış değişiklikler' })).getAllByRole('row').map((r) => [...r.children].map((h) => h.textContent!))
const kart = async (kimlik: string): Promise<ProjeKartiVerisi> => (await program.arge.projeKarti(kimlik)) as ProjeKartiVerisi
const yaz = async (kimlik: string, alan: string, deger: string | null): Promise<void> => {
  expect(await program.arge.bilgiDegistir({ kimlik, dosyalar: (await kart(kimlik)).dosyalar, islem: { tur: 'deger', bolum: 'genel', alan, deger } })).toMatchObject({ durum: 'alındı' })
  await program.kurulum.otomatik!.hemenKaydet(kimlik, 'genel')
}
const agKopsun = (): void => webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
const ZAMAN = expect.stringMatching(/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/)

describe('önceki klasöre yazılamamış değişiklikler (F4-17)', { timeout: 60_000 }, () => {
  it('Bitti: sayı ve liste doğru: değişen her alan son değeriyle bir satır; ağa yazılmış olanlar yok; kopyalanıyor', async () => {
    await yaz('P-0001', 'doz', '10 mg') // ağa yazılır
    await yaz('P-0001', 'proje_kodu', 'K-1') // bu da; geçmişi bekleyen geçmiş kaydında da bulunur
    await kart('P-0001')
    await kart('P-0002')
    agKopsun()
    await yaz('P-0001', 'doz', '20 mg')
    await yaz('P-0001', 'doz', '30 mg')
    await yaz('P-0001', 'farmasotik_form', 'kapsül')
    await yaz('P-0002', 'doz', '5 mg')
    await klasoreGec(yeniKlasor)
    await olunca(() => expect(serit()).toBe('Program başka bir ortak klasöre bağlandı. Önceki klasöre yazılamamış 3 değişiklik bu bilgisayarda saklanıyor.GösterTamam'))
    await dugmeyeBas('Göster')
    await olunca(() => screen.getByRole('dialog'))
    const beklenen = [
      ['Alfa', 'Bilgiler › Doz', '30 mg', ZAMAN],
      ['Alfa', 'Bilgiler › Farmasötik form', 'kapsül', ZAMAN],
      ['Beta', 'Bilgiler › Doz', '5 mg', ZAMAN]
    ]
    expect(satirlar()).toEqual([['Proje', 'Alan', 'Değer', 'Tarih'], ...beklenen])
    await dugmeyeBas('Kopyala')
    expect(kopyalanan.map((m) => m.split('\r\n').map((s) => s.split('\t')))).toEqual([[['Proje', 'Alan', 'Değer', 'Tarih'], ...beklenen]])
    expect(screen.getByRole('button', { name: 'Kopyalandı' })).toBeTruthy()
    await dugmeyeBas('Kapat')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(serit()).toContain('3 değişiklik')
  })

  it('Bekleyen kayıt yoksa hiçbir şey görünmüyor', async () => {
    await yaz('P-0001', 'doz', '10 mg')
    await klasoreGec(yeniKlasor)
    await bekle(200)
    expect([serit(), await program.arge.ayrilanKayitlar()]).toEqual([undefined, []])
  })

  it('"Tamam" program kapanana kadar gizliyor; eski klasöre dönülünce kayıtlar gönderiliyor, şerit çıkmıyor', async () => {
    const eski = program.o.agYolu
    await kart('P-0001')
    agKopsun()
    await yaz('P-0001', 'doz', '20 mg')
    await klasoreGec(yeniKlasor)
    await olunca(() => expect(serit()).toBeDefined())
    await dugmeyeBas('Tamam')
    expect(serit()).toBeUndefined()
    await klasoreGec(yeniKlasor)
    await olunca(() => expect(serit()).toContain('1 değişiklik'))
    await klasoreGec(eski)
    await program.kurulum.izleyici.denetle()
    await bekle(100)
    expect([serit(), (await program.arge.ayrilanKayitlar()).length]).toEqual([undefined, 0])
    expect(JSON.stringify((await kart('P-0001')).dosyalar.genel.veri)).toContain('20 mg')
  })

  it('"Bir daha gösterme": sonraki açılışta da çıkmıyor, kayıtlar duruyor; sonradan ayrılan kayıtta yeniden çıkıyor', async () => {
    const eski = program.o.agYolu
    await kart('P-0001')
    agKopsun()
    await yaz('P-0001', 'doz', '20 mg')
    await klasoreGec(yeniKlasor)
    await olunca(() => expect(serit()).toBeDefined())
    await dugmeyeBas('Göster')
    await olunca(() => screen.getByRole('dialog'))
    expect(screen.getByRole('dialog').textContent).toContain('Kayıtlar silinmez, bu bilgisayarda kalır.')
    await dugmeyeBas('Bir daha gösterme')
    await olunca(() => expect([serit(), screen.queryByRole('dialog')]).toEqual([undefined, null]))
    await klasoreGec(yeniKlasor)
    await bekle(200)
    expect(serit()).toBeUndefined()
    // Yeni klasörde yapılıp yazılamayan değişiklik, üçüncü klasöre geçilince ayrılır
    const ucuncu = join(geciciKlasor(), 'ucuncu_ag')
    mkdirSync(ucuncu)
    await yeniProje({ agYolu: ucuncu, yerelKok: join(geciciKlasor(), 'baska') }, 'Üçüncü')
    await program.kurulum.okuyucu!.yenile()
    await kart('P-0001')
    agKopsun()
    await yaz('P-0001', 'doz', '40 mg')
    await klasoreGec(ucuncu)
    await olunca(() => expect(serit()).toContain('1 değişiklik'))
    expect((await program.arge.ayrilanKayitlar()).map((x) => [x.proje, x.deger])).toEqual([['Yeni ürün', '40 mg']])
    // Gizlenen kayıt silinmedi
    await klasoreGec(eski)
    await program.kurulum.izleyici.denetle()
    await olunca(async () => expect(JSON.stringify((await kart('P-0001')).dosyalar.genel.veri)).toContain('20 mg'))
  })

  it('Proje adı bilinmiyorsa numarası; silinen değer "(boş)"; listeden yapılan değişiklik de listede', async () => {
    await yaz('P-0001', 'doz', '10 mg')
    await ekraniAc()
    agKopsun()
    await yaz('P-0001', 'doz', null)
    await listedeYaz('Durum', 'Devam ediyor', 0)
    await program.kurulum.otomatik!.hemenKaydet('P-0001', 'genel')
    await kapat()
    rmSync(join(program.o.yerelKok, 'yerel_kopya', 'ozetler'), { recursive: true, force: true })
    await programiAc({ ...program.o, agYolu: yeniKlasor })
    await olunca(async () => expect((await program.arge.programDurumu()).ayrilanSayisi).toBe(2))
    expect((await program.arge.ayrilanKayitlar()).map((x) => [x.proje, x.alan, x.deger])).toEqual([['P-0001', 'Bilgiler › Doz', '(boş)'], ['P-0001', 'Bilgiler › Durum', 'Devam ediyor']])
  })
})
