// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BolumBasligi, OzelTablo, SatirSutunEkle, SutunEklePenceresi, Tablo, TabloEklePenceresi, type SutunMenusu, type SutunTuru } from '../../../ortak/arayuz'

// Kullanıcının kendi tablosu ve sütunu (F3-P8a). Türleri program verir; buradakiler denemedir.
afterEach(cleanup)
type Tur = 'metin' | 'sayi_birim' | 'liste'
const TURLER: readonly SutunTuru<Tur>[] = [{ tur: 'metin', ad: 'Kısa metin' }, { tur: 'sayi_birim', ad: 'Sayı + birim', liste: 'Birimler' }, { tur: 'liste', ad: 'Açılır liste', liste: 'Seçenekler' }]
const dugme = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement
const turSec = async (kap: HTMLElement, ad: string) => {
  await userEvent.click(within(kap).getByRole('combobox'))
  await userEvent.click(within(kap).getByRole('option', { name: ad }))
}

describe('Bölümdeki "+" menüsü (F3-25)', () => {
  it('"Alan ekle" ve "Tablo ekle" seçenekleri; seçim bildiriliyor', async () => {
    const onEkleSec = vi.fn()
    render(<BolumBasligi ad="Stabilite" onEkleSec={onEkleSec} />)
    for (const ad of ['Alan ekle', 'Tablo ekle']) {
      await userEvent.click(dugme('Stabilite: ekle'))
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(['Alan ekle', 'Tablo ekle'])
      await userEvent.click(screen.getByRole('menuitem', { name: ad }))
    }
    expect(onEkleSec.mock.calls).toEqual([['alanEkle'], ['tabloEkle']])
  })
})

describe('TabloEklePenceresi (F3-25)', () => {
  const kur = () => {
    const [onOnay, onVazgec] = [vi.fn(), vi.fn()]
    render(<TabloEklePenceresi turler={TURLER} onOnay={onOnay} onVazgec={onVazgec} />)
    return { onOnay, onVazgec, kisi: userEvent.setup() }
  }
  const sutunlar = () => screen.getAllByRole('group')
  const adKutusu = (i: number) => within(sutunlar()[i]).getByRole('textbox', { name: 'Sütun adı' })
  const onay = () => screen.getAllByRole('button', { name: 'Tablo ekle' }).pop() as HTMLButtonElement

  it('odak Tablo adında, bir boş Kısa metin sütunu var; son sütun çıkarılamıyor', () => {
    kur()
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Tablo adı/ }))
    expect(sutunlar()).toHaveLength(1)
    expect(within(sutunlar()[0]).getByRole('combobox').textContent).toBe('Kısa metin')
    expect([dugme('1. sütunu çıkar').disabled, onay().disabled]).toEqual([true, true])
  })

  it('adlar ve listeler dolunca ekleniyor; boşluklar kırpılıyor, listesiz türde seçenek yok', async () => {
    const { onOnay, kisi } = kur()
    await kisi.type(screen.getByRole('textbox', { name: /Tablo adı/ }), ' Stabilite sonuçları ')
    await kisi.type(adKutusu(0), ' Ay ')
    expect(onay().disabled).toBe(false)
    await kisi.click(dugme('+ Sütun ekle'))
    expect(document.activeElement).toBe(adKutusu(1))
    await kisi.keyboard('Sonuç')
    await turSec(sutunlar()[1], 'Açılır liste')
    expect(onay().disabled).toBe(true)
    await kisi.type(screen.getByRole('textbox', { name: 'Seçenekler (her satıra bir tane)' }), 'Uygun{Enter}{Enter} Uygun değil ')
    await kisi.click(onay())
    expect(onOnay.mock.calls).toEqual([[{ ad: 'Stabilite sonuçları', sutunlar: [{ ad: 'Ay', tur: 'metin' }, { ad: 'Sonuç', tur: 'liste', secenekler: ['Uygun', 'Uygun değil'] }] }]])
  })

  it('aynı sütun adı kabul edilmiyor (boşluk ve büyük/küçük harf ayrımı yok)', async () => {
    const { onOnay, kisi } = kur()
    await kisi.type(screen.getByRole('textbox', { name: /Tablo adı/ }), 'T')
    await kisi.type(adKutusu(0), 'İlk ay')
    await kisi.click(dugme('+ Sütun ekle'))
    await kisi.keyboard('ilk  AY ')
    expect(within(sutunlar()[1]).getByRole('alert').textContent).toBe('Bu ad zaten var.')
    expect(within(sutunlar()[0]).queryByRole('alert')).toBeNull()
    expect(onay().disabled).toBe(true)
    await kisi.click(onay())
    expect(onOnay).not.toHaveBeenCalled()
    await kisi.type(adKutusu(1), '2')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onay().disabled).toBe(false)
  })

  it('sütun çıkarılınca ötekiler olduğu gibi kalıyor; 10 sütunda ekleme kapanıyor', async () => {
    const { kisi } = kur()
    for (let i = 0; i < 9; i++) {
      await kisi.type(adKutusu(i), `S${i + 1}`)
      await kisi.click(dugme('+ Sütun ekle'))
    }
    expect(sutunlar()).toHaveLength(10)
    const ekle = dugme('+ Sütun ekle')
    expect([ekle.getAttribute('aria-disabled'), ekle.title]).toEqual(['true', 'Bir tabloda en çok 10 sütun olabilir.'])
    await kisi.click(ekle)
    expect(sutunlar()).toHaveLength(10)
    await kisi.click(dugme('S2 sütununu çıkar'))
    expect(sutunlar().map((_, i) => (adKutusu(i) as HTMLInputElement).value)).toEqual(['S1', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', ''])
    expect(document.activeElement).toBe(adKutusu(0))
    expect(dugme('+ Sütun ekle').getAttribute('aria-disabled')).toBeNull()
  })
})

describe('SutunEklePenceresi (F3-26)', () => {
  const kur = () => {
    const onOnay = vi.fn()
    render(<SutunEklePenceresi tabloAdi="Patent Bilgileri" kullanilan={['Patent no']} turler={TURLER} onOnay={onOnay} onVazgec={() => {}} />)
    return { onOnay, kisi: userEvent.setup(), ad: screen.getByRole('textbox', { name: /Sütun adı/ }) }
  }

  it('başlıkta tablonun adı var; tabloda olan ad kabul edilmiyor', async () => {
    const { onOnay, kisi, ad } = kur()
    expect(screen.getByRole('dialog', { name: 'Sütun ekle · Patent Bilgileri' })).toBeTruthy()
    expect(document.activeElement).toBe(ad)
    await kisi.keyboard('patent NO')
    expect(screen.getByRole('alert').textContent).toBe('Bu ad zaten var.')
    expect(dugme('Sütun ekle').disabled).toBe(true)
    await kisi.clear(ad)
    await kisi.type(ad, 'Koruma bitişi')
    await kisi.click(dugme('Sütun ekle'))
    expect(onOnay.mock.calls).toEqual([[{ ad: 'Koruma bitişi', tur: 'metin' }]])
  })

  it('Sayı + birimde birimler zorunlu', async () => {
    const { onOnay, kisi, ad } = kur()
    await kisi.type(ad, 'Miktar')
    await turSec(document.body, 'Sayı + birim')
    expect(dugme('Sütun ekle').disabled).toBe(true)
    await kisi.type(screen.getByRole('textbox', { name: 'Birimler (her satıra bir tane)' }), 'mg{Enter}g')
    await kisi.click(dugme('Sütun ekle'))
    expect(onOnay.mock.calls).toEqual([[{ ad: 'Miktar', tur: 'sayi_birim', secenekler: ['mg', 'g'] }]])
  })
})

describe('Tablo ve sütun menüleri (F3-26)', () => {
  const tablo = (menu?: Partial<SutunMenusu>) => (
    <Tablo
      ad="T"
      satirlar={['a']}
      satirKimligi={(s) => s}
      sutunlar={[{ kimlik: 'h', baslik: 'Hazır', hucre: (s) => s }, { kimlik: 'k', baslik: 'Koruma bitişi', hucre: () => 'x', menu: menu && { onSec: () => {}, ...menu } }]}
    />
  )
  const adlar = () => screen.getAllByRole('menuitem').map((s) => s.textContent)

  it('sütun menüsü yalnızca kullanıcının sütununda; seçim bildiriliyor, yapılamayan soluk', async () => {
    const onSec = vi.fn()
    render(tablo({ onSec, kapali: ['solaTasi'] }))
    expect(screen.getAllByRole('columnheader').map((b) => b.querySelector('button')?.getAttribute('aria-label') ?? null)).toEqual([null, 'Koruma bitişi sütunu: işlemler'])
    await userEvent.click(dugme('Koruma bitişi sütunu: işlemler'))
    expect(adlar()).toEqual(['Yeniden adlandır', 'Sola taşı', 'Sağa taşı', 'Sil'])
    expect(screen.getAllByRole('separator')).toHaveLength(1)
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sola taşı' }))
    expect(onSec).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sağa taşı' }))
    expect(onSec.mock.calls).toEqual([['sagaTasi']])
  })

  it('listeli sütunda "Seçenekleri düzenle" adın altında; menü verilmeyen tabloda düğme yok', async () => {
    const onEk = vi.fn()
    const { rerender } = render(tablo({ ekIslem: { ad: 'Seçenekleri düzenle', onSec: onEk } }))
    await userEvent.click(dugme('Koruma bitişi sütunu: işlemler'))
    expect(adlar()).toEqual(['Yeniden adlandır', 'Seçenekleri düzenle', 'Sola taşı', 'Sağa taşı', 'Sil'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Seçenekleri düzenle' }))
    expect(onEk).toHaveBeenCalledOnce()
    rerender(tablo())
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('kullanıcının tablosu: ad, "Bu projeye özel", menü ve altındaki düğmeler; 10 sütunda "+ Sütun ekle" kapalı', async () => {
    const [onIslem, onSatir, onSutun] = [vi.fn(), vi.fn(), vi.fn()]
    const ozel = (sutunSayisi: number) => (
      <OzelTablo ad="Stabilite sonuçları" onIslem={onIslem} kapaliIslemler={['yukariTasi']} alt={<SatirSutunEkle {...{ onSatir, onSutun, sutunSayisi }} />}>
        Henüz satır yok
      </OzelTablo>
    )
    const { rerender } = render(ozel(9))
    expect(screen.getByRole('region', { name: 'Stabilite sonuçları' }).textContent).toBe('Stabilite sonuçlarıBu projeye özelHenüz satır yok+ Satır ekle+ Sütun ekle')
    await userEvent.click(dugme('Stabilite sonuçları: tablo işlemleri'))
    expect(adlar()).toEqual(['Yeniden adlandır', 'Yukarı taşı', 'Aşağı taşı', 'Sil'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sil' }))
    expect(onIslem.mock.calls).toEqual([['sil']])
    await userEvent.click(dugme('+ Satır ekle'))
    await userEvent.click(dugme('+ Sütun ekle'))
    rerender(ozel(10))
    expect(dugme('+ Sütun ekle').title).toBe('Bir tabloda en çok 10 sütun olabilir.')
    await userEvent.click(dugme('+ Sütun ekle'))
    expect([onSatir.mock.calls.length, onSutun.mock.calls.length]).toEqual([1, 1])
  })
})
