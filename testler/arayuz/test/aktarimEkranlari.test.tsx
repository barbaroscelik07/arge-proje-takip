// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AcilirBolum,
  AktarilacakProjeler,
  EslestirmeTablosu,
  OnizlemeTablosu,
  SoruListesi,
  TaninmayanDosyalar,
  UyariListesi,
  YeriOlmayanBilgiler,
  type AktarimSorusu,
  type EslestirmeSatiri,
  type SoruYaniti
} from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

// "Excel'den aktar" ekranlarının parçaları. Proje, dosya ve üretici adları uydurmadır.
afterEach(cleanup)
const dugme = (name: string | RegExp) => screen.getByRole('button', { name })
const secim = (name: string) => screen.getByRole('combobox', { name })

describe('EslestirmeTablosu (F3-15)', () => {
  const SATIR: EslestirmeSatiri = {
    kimlik: 's1', ad: 'Ürün A', timeline: { kimlik: 't1', ad: 'Timeline A.xlsx' }, durum: null, sonuc: 'yalnizcaTimeline', islem: 'yeni', islemler: ['yeni', 'atla']
  }
  const kur = (...satirlar: Partial<EslestirmeSatiri>[]) => {
    const [onAd, onDosya, onIslem] = [vi.fn(), vi.fn(), vi.fn()]
    render(
      <EslestirmeTablosu
        satirlar={(satirlar.length ? satirlar : [{}]).map((s) => ({ ...SATIR, ...s }))}
        eslesmemis={{ timeline: [{ kimlik: 't9', ad: 'Timeline Z.xlsx' }], durum: [{ kimlik: 'd9', ad: 'Durum Z.xlsx' }] }}
        {...{ onAd, onDosya, onIslem }}
      />
    )
    return { onAd, onDosya, onIslem, kisi: userEvent.setup() }
  }

  it('beş sonuç etiketi ve açıklaması görünüyor; sarı etiketin yanında kırmızı yok (G2)', () => {
    kur({ kimlik: '1', sonuc: 'hazir' }, { kimlik: '2' }, { kimlik: '3', sonuc: 'yalnizcaDurum' }, { kimlik: '4', sonuc: 'adiKontrol', sonucAciklamasi: 'Dosya adından önerildi.' }, { kimlik: '5', sonuc: 'programdaVar' })
    const sonuclar = screen.getAllByRole('row').slice(1).map((r) => r.children[3].textContent)
    expect(sonuclar).toEqual(['Hazır', 'Yalnızca Timeline', 'Yalnızca Durum', 'Adı kontrol edinDosya adından önerildi.', 'Programda var'])
    const siniflar = renkSiniflari(document.body.innerHTML)
    expect([siniflar.has('sarı'), siniflar.has('kırmızı')]).toEqual([true, false])
  })

  it('dosya listesinde en üstte "Dosya yok", sonra satırın dosyası ve eşleşmemişler; seçim doğru tarafla veriliyor', async () => {
    const { onDosya, kisi } = kur()
    const adlar = () => screen.getAllByRole('option').map((s) => s.textContent)
    await kisi.click(secim('Ürün A: Timeline dosyası: Timeline A.xlsx'))
    expect(adlar()).toEqual(['Dosya yok', 'Timeline A.xlsx', 'Timeline Z.xlsx'])
    await kisi.click(screen.getByRole('option', { name: 'Dosya yok' }))
    await kisi.click(secim('Ürün A: Durum dosyası: Dosya seç'))
    expect(adlar()).toEqual(['Dosya yok', 'Durum Z.xlsx'])
    await kisi.click(screen.getByRole('option', { name: 'Durum Z.xlsx' }))
    expect(onDosya.mock.calls).toEqual([['s1', 'timeline', null], ['s1', 'durum', 'd9']])
    // Dosyası olmayan satırda "Dosya yok" seçmek bir şey değiştirmez.
    await kisi.click(secim('Ürün A: Durum dosyası: Dosya seç'))
    await kisi.click(screen.getByRole('option', { name: 'Dosya yok' }))
    expect(onDosya).toHaveBeenCalledTimes(2)
  })

  it('yapılacak işlem yalnızca verilen seçeneklerden seçiliyor', async () => {
    const { onIslem, kisi } = kur()
    await kisi.click(secim('Ürün A: Yapılacak işlem: Yeni proje oluştur'))
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Yeni proje oluştur', 'Atla'])
    await kisi.keyboard('{ArrowDown}{Enter}')
    expect(onIslem.mock.calls).toEqual([['s1', 'atla']])
  })

  it('ad kutusu: Enter ve dışarı çıkmak bir kez veriyor; Esc, boş ve değişmeyen ad vermiyor', async () => {
    const { onAd, kisi } = kur()
    const kutu = screen.getByRole('textbox', { name: 'Proje adı' }) as HTMLInputElement
    await kisi.type(kutu, ' 10 mg{Enter}')
    await kisi.tab()
    expect(onAd.mock.calls).toEqual([['s1', 'Ürün A 10 mg']])
    await kisi.type(kutu, 'xyz{Escape}')
    expect(kutu.value).toBe('Ürün A')
    await kisi.clear(kutu)
    await kisi.tab()
    expect(kutu.value).toBe('Ürün A')
    expect(onAd).toHaveBeenCalledTimes(1)
  })

  it('tanınmayan dosyalar sayısıyla görünüyor; yoksa bölüm yok', () => {
    const { container, rerender } = render(<TaninmayanDosyalar adlar={['Bütçe.xlsx']} />)
    expect(container.textContent).toBe('Tanınmayan dosya (1)Bütçe.xlsx · Timeline ya da durum düzeninde değil, aktarılmaz.')
    rerender(<TaninmayanDosyalar adlar={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('AktarilacakProjeler (F3-15)', () => {
  it('bakılmamış sorular sarı, bakılmışlar gri; ✔ ve yeşil yok; tıklama bildiriliyor', async () => {
    const onSec = vi.fn()
    const projeler = [
      { kimlik: 'a', ad: 'Ürün A', soruSayisi: 3, bakildi: true },
      { kimlik: 'b', ad: 'Ürün B', soruSayisi: 0, bakildi: false },
      { kimlik: 'c', ad: 'Ürün C', soruSayisi: 1, bakildi: false }
    ]
    render(<AktarilacakProjeler projeler={projeler} secili="a" onSec={onSec} />)
    const liste = within(screen.getByRole('navigation', { name: 'Aktarılacak projeler' }))
    expect(liste.getAllByRole('button').map((d) => [d.textContent, d.getAttribute('aria-current')])).toEqual([['Ürün A3 soru', 'true'], ['Ürün BSoru yok', null], ['Ürün C1 soru', null]])
    const sinif = (i: number) => renkSiniflari(renderToStaticMarkup(<AktarilacakProjeler projeler={[projeler[i]]} secili="" onSec={() => {}} />))
    expect([0, 1, 2].map((i) => sinif(i).has('sarı'))).toEqual([false, false, true])
    expect(document.body.textContent).not.toContain('✔')
    await userEvent.click(liste.getByRole('button', { name: /Ürün C/ }))
    expect(onSec.mock.calls).toEqual([['c']])
  })
})

describe('SoruListesi (F3-15)', () => {
  const SORULAR: AktarimSorusu[] = [
    {
      kimlik: 'g5', baslik: 'Görev 5 · Hammadde analizleri', aciklama: 'Bitiş tarihi dolu ama tamamlanma %90.', onerilen: 'suruyor', yanit: { secenek: 'suruyor', yazi: '' },
      secenekler: [{ kimlik: 'suruyor', ad: 'Devam ediyor', aciklama: 'Açıklamaya yazılır.' }, { kimlik: 'bitti', ad: 'Tamamlandı', aciklama: 'Bitiş tarihi yazılır.' }]
    },
    {
      kimlik: 'ur', baslik: 'DMF 2. satır · Üretici', aciklama: 'Dosyada üretici boş.', onerilen: 'yok', yanit: { secenek: 'yok', yazi: '' },
      secenekler: [
        { kimlik: 'yok', ad: 'Üretici belirtilmemiş', aciklama: 'Kart bu adla açılır.' },
        { kimlik: 'yaz', ad: 'Üretici adını yazın', aciklama: 'Listeden seçin ya da yazın.', yazi: { ad: 'Üretici', oneriler: ['Üretici A', 'Üretici B'] } }
      ]
    }
  ]
  function kur() {
    const yanitlar: [string, SoruYaniti][] = []
    function Ekran() {
      const [sorular, setSorular] = useState(SORULAR)
      return (
        <SoruListesi
          sorular={sorular}
          onYanit={(k, yanit) => {
            yanitlar.push([k, yanit])
            setSorular((e) => e.map((s) => (s.kimlik === k ? { ...s, yanit } : s)))
          }}
        />
      )
    }
    render(
      <>
        <Ekran />
        <p>Dışarısı</p>
      </>
    )
    return { yanitlar, kisi: userEvent.setup(), son: () => yanitlar[yanitlar.length - 1] }
  }
  const isaretli = () => screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked).map((r) => r.getAttribute('aria-label'))

  it('sayı, açıklama ve önerilen seçenek işaretli; tıklama yanıtı veriyor', async () => {
    const { yanitlar, kisi } = kur()
    expect(screen.getByRole('heading').textContent).toBe('Sorular (2)')
    expect(screen.getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(SORULAR.map((s) => s.baslik))
    expect(isaretli()).toEqual(['Devam ediyor (önerilen)', 'Üretici belirtilmemiş (önerilen)'])
    await kisi.click(screen.getByText('Bitiş tarihi yazılır.'))
    expect(yanitlar).toEqual([['g5', { secenek: 'bitti', yazi: '' }]])
    expect(isaretli()).toEqual(['Tamamlandı', 'Üretici belirtilmemiş (önerilen)'])
  })

  it('yazı isteyen seçenek: kutu yalnızca seçilince açılıyor ve odaklanıyor; öneriden seçiliyor, serbest yazılıyor', async () => {
    const { kisi, son } = kur()
    expect(screen.queryByRole('combobox')).toBeNull()
    await kisi.click(screen.getByRole('radio', { name: 'Üretici adını yazın' }))
    const kutu = secim('Üretici')
    expect(document.activeElement).toBe(kutu)
    await kisi.click(screen.getByRole('option', { name: 'Üretici B' }))
    expect(son()).toEqual(['ur', { secenek: 'yaz', yazi: 'Üretici B' }])
    await kisi.clear(kutu)
    await kisi.type(kutu, 'Üretici K')
    await kisi.click(screen.getByText('Dışarısı'))
    expect(son()).toEqual(['ur', { secenek: 'yaz', yazi: 'Üretici K' }])
    expect(isaretli()[1]).toBe('Üretici adını yazın')
  })

  it('kutu boş bırakılınca önerilen seçenek geçerli oluyor', async () => {
    const { kisi, son } = kur()
    await kisi.click(screen.getByRole('radio', { name: 'Üretici adını yazın' }))
    await kisi.keyboard('  ')
    await kisi.click(screen.getByText('Dışarısı'))
    expect(son()).toEqual(['ur', { secenek: 'yok', yazi: '' }])
    expect(isaretli()[1]).toBe('Üretici belirtilmemiş (önerilen)')
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

describe('uyarı listesi, yeri olmayan bilgiler, açılır bölüm ve önizleme tablosu (F3-15)', () => {
  it('boş bölümler görünmüyor; doluysa sayısı yazıyor', () => {
    const { container } = render(
      <>
        <SoruListesi sorular={[]} onYanit={() => {}} />
        <UyariListesi uyarilar={[]} />
        <YeriOlmayanBilgiler bilgiler={[]} />
      </>
    )
    expect(container.innerHTML).toBe('')
    cleanup()
    render(
      <>
        <UyariListesi uyarilar={['30 görevin süresi yok.', '6 malzemenin kategorisi anlaşılamadı.']} />
        <YeriOlmayanBilgiler bilgiler={[{ ad: 'Etken Sipariş Durumu', deger: 'Teklif istendi.' }]} />
      </>
    )
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Uyarılar (2)', 'Programda yeri olmayan bilgiler (1)'])
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('region', { name: 'Programda yeri olmayan bilgiler' }).textContent).toContain('Etken Sipariş Durumu: Teklif istendi.')
  })

  it('açılır bölüm: özet hep görünüyor, içerik yalnızca açıkken', async () => {
    const onAcKapat = vi.fn()
    const bolum = (acik: boolean) => (
      <AcilirBolum ad="Tedarik" ozet="28 satır" acik={acik} onAcKapat={onAcKapat}>
        İçerik
      </AcilirBolum>
    )
    const { rerender } = render(bolum(false))
    expect(dugme(/Tedarik/).textContent).toBe('Tedarik28 satır')
    expect(screen.queryByText('İçerik')).toBeNull()
    await userEvent.click(dugme(/Tedarik/))
    expect(onAcKapat).toHaveBeenCalledOnce()
    rerender(bolum(true))
    expect(dugme(/Tedarik/).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('İçerik')).toBeTruthy()
  })

  it('önizleme tablosu ilk 3 satırı gösteriyor, kalanı düğmeyle açılıyor; boş hücre "—"', async () => {
    const tablo = (sayi: number) => (
      <OnizlemeTablosu
        ad="Tedarik"
        enAzGenislik={700}
        satirlar={Array.from({ length: sayi }, (_, i) => `Madde ${i + 1}`)}
        satirKimligi={(s) => s}
        sutunlar={[{ kimlik: 'm', baslik: 'Malzeme', satirBasligi: true, hucre: (s) => s }, { kimlik: 'a', baslik: 'Açıklama', hucre: () => '' }]}
      />
    )
    render(tablo(28))
    expect(screen.getAllByRole('row').slice(1).map((r) => r.textContent)).toEqual(['Madde 1—', 'Madde 2—', 'Madde 3—'])
    await userEvent.click(dugme('25 satır daha göster'))
    expect(screen.getAllByRole('row')).toHaveLength(29)
    expect(screen.queryByRole('button')).toBeNull()
    cleanup()
    render(tablo(3))
    expect(screen.queryByRole('button')).toBeNull()
  })
})
