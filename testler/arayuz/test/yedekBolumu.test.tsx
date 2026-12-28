// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { YedekBolumu, type YedekBolumuOzellikleri } from '../../../ortak/arayuz'

// Yol ve doküman adları uydurmadır.
afterEach(cleanup)
const YER = 'Z:\\uydurma\\yedek'
const kur = (o: Partial<YedekBolumuOzellikleri> = {}) => {
  const onSec = vi.fn()
  render(<YedekBolumu yer={YER} sonGunluk="2026-12-28T08:12:00" sonDokuman="2026-12-28T08:15:00" onSec={onSec} {...o} />)
  return onSec
}
const yazi = () => screen.getByRole('region', { name: 'Yedek' }).textContent
const dugme = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement

describe('YedekBolumu (F5-35)', () => {
  it('yer seçiliyken: yol, son yedekler ve "Değiştir"', () => {
    kur()
    expect(yazi()).toBe(`Yedekİkinci yedek yeri${YER}DeğiştirBütün bilgisayarlar için geçerlidir.Son günlük yedek: 28.12.2026 08:12Son doküman yedeği: 28.12.2026 08:15`)
  })

  it('yer seçilmemişken: açıklama var, doküman yedeği satırı ve alınamayanlar yok; seçim onaysız', async () => {
    const onSec = kur({ yer: null, sonGunluk: null, sonDokuman: null, alinamayanlar: ['a.pdf'] })
    expect(yazi()).toBe('Yedekİkinci yedek yeriSeçilmediKlasör seçSeçilmezse dokümanlar yedeklenmez, günlük yedek yalnızca ortak klasörde durur.Bütün bilgisayarlar için geçerlidir.Son günlük yedek: Henüz alınmadı')
    await userEvent.click(dugme('Klasör seç'))
    expect(onSec).toHaveBeenCalledOnce()
  })

  it('değiştirmek onay istiyor; Vazgeç bir şey yapmıyor', async () => {
    const onSec = kur()
    await userEvent.click(dugme('Değiştir'))
    const pencere = screen.getByRole('dialog', { name: 'Yedek yeri değiştirilsin mi?' })
    expect(pencere.textContent).toContain('Bundan sonraki yedekler yeni yere alınır. Eski yerdeki dosyalara dokunulmaz.')
    await userEvent.click(dugme('Vazgeç'))
    expect([screen.queryByRole('dialog'), onSec.mock.calls.length]).toEqual([null, 0])
    await userEvent.click(dugme('Değiştir'))
    await userEvent.click(screen.getAllByRole('button', { name: 'Değiştir' }).pop()!)
    expect([screen.queryByRole('dialog'), onSec.mock.calls.length]).toEqual([null, 1])
  })

  it.each([
    ['yazilamiyor', 'Bu klasöre yazılamıyor.'],
    ['ortakKlasor', 'Ortak klasörün kendisi ya da içi seçilemez.'],
    ['kendiDiski', 'Bilgisayarın kendi diski seçilemez, ağdaki bir klasörü seçin.']
  ] as const)('seçilemeyen yer (%s): nedeni yazıyor, eski yer duruyor', (neden, metin) => {
    kur({ neden })
    expect(screen.getByRole('alert').textContent).toBe(metin)
    expect(yazi()).toContain(YER)
  })

  it('denenirken düğme kapalı, eski neden görünmüyor; salt okunurken düğme yok', () => {
    kur({ deneniyor: true, neden: 'yazilamiyor' })
    expect([dugme('Deneniyor…').disabled, screen.queryByRole('alert')]).toEqual([true, null])
    cleanup()
    kur({ onSec: undefined })
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('alınamayan dokümanlardan en çok 10 ad yazıyor', () => {
    kur({ sonDokuman: null, alinamayanlar: Array.from({ length: 13 }, (_, i) => `Rapor ${i + 1}.pdf`) })
    expect(yazi()).toContain('Son doküman yedeği: Henüz alınmadı13 dokümanın yedeği alınamadı')
    const satirlar = screen.getAllByRole('listitem').map((s) => s.textContent)
    expect([satirlar.length, satirlar[9], satirlar[10]]).toEqual([11, 'Rapor 10.pdf', 've 3 doküman daha'])
  })
})
