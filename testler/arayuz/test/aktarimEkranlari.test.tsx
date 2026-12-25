// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AcilirBolum,
  AktarimBitti,
  AktarimIlerlemesi,
  AktarimListesi,
  AktarilacakProjeler,
  EslestirmeTablosu,
  OnizlemeTablosu,
  SoruListesi,
  TaninmayanDosyalar,
  UyariListesi,
  YeriOlmayanBilgiler,
  type AktarimBittiOzellikleri,
  type AktarimSatiri,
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
  const PROJELER = [{ kimlik: 'p1', ad: 'Işıl 10 mg Tablet · P-0001' }, { kimlik: 'p2', ad: 'Örnek Şurup · P-0012' }]
  const kur = (...satirlar: Partial<EslestirmeSatiri>[]) => {
    const [onAd, onDosya, onIslem, onProje] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()]
    render(
      <EslestirmeTablosu
        satirlar={(satirlar.length ? satirlar : [{}]).map((s) => ({ ...SATIR, ...s }))}
        eslesmemis={{ timeline: [{ kimlik: 't9', ad: 'Timeline Z.xlsx' }], durum: [{ kimlik: 'd9', ad: 'Durum Z.xlsx' }] }}
        projeler={PROJELER}
        {...{ onAd, onDosya, onIslem, onProje }}
      />
    )
    return { onAd, onDosya, onIslem, onProje, kisi: userEvent.setup() }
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

  it('satırın kendi dosyası eşleşmemişler listesinde de varsa bir kez görünüyor, öteki satırda da seçilebiliyor (F3-16e)', async () => {
    const [Z, hata] = [{ kimlik: 't9', ad: 'Timeline Z.xlsx' }, vi.spyOn(console, 'error').mockImplementation(() => {})]
    const { onDosya, kisi } = kur({ ad: 'Ürün Z', timeline: Z }, { kimlik: 's2' })
    const adlar = () => screen.getAllByRole('option').map((s) => s.textContent)
    await kisi.click(secim('Ürün Z: Timeline dosyası: Timeline Z.xlsx'))
    expect(adlar()).toEqual(['Dosya yok', 'Timeline Z.xlsx'])
    await kisi.keyboard('{Escape}')
    await kisi.click(secim('Ürün A: Timeline dosyası: Timeline A.xlsx'))
    expect(adlar()).toEqual(['Dosya yok', 'Timeline A.xlsx', 'Timeline Z.xlsx'])
    await kisi.click(screen.getByRole('option', { name: 'Timeline Z.xlsx' }))
    expect(onDosya.mock.calls).toEqual([['s2', 'timeline', 't9']])
    expect(hata).not.toHaveBeenCalled() // React'in "same key" uyarısı
    hata.mockRestore()
  })

  it('yapılacak işlem yalnızca verilen seçeneklerden seçiliyor', async () => {
    const { onIslem, kisi } = kur()
    await kisi.click(secim('Ürün A: Yapılacak işlem: Yeni proje oluştur'))
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Yeni proje oluştur', 'Atla'])
    await kisi.keyboard('{ArrowDown}{Enter}')
    expect(onIslem.mock.calls).toEqual([['s1', 'atla']])
  })

  it('proje listesi yalnızca "Var olan projeye ekle"de; aranıyor, seçiliyor (F3-16b)', async () => {
    const { onProje, kisi } = kur({}, { kimlik: 's2', ad: 'Ürün B', islem: 'ekle', islemler: ['yeni', 'ekle', 'atla'] })
    expect(screen.getAllByRole('button').map((d) => d.getAttribute('aria-label'))).toEqual(['Ürün B: Var olan proje: Proje seçin'])
    const adlar = () => screen.queryAllByRole('option').map((s) => s.textContent)
    await kisi.click(screen.getByRole('button'))
    const ara = screen.getByRole('combobox', { name: 'Proje ara' })
    expect(document.activeElement).toBe(ara)
    expect(adlar()).toEqual(PROJELER.map((p) => p.ad))
    for (const [yazi, bulunan] of [['ISIL', 0], ['ışıl', 0], ['ornek surup', 1], ['p-0012', 1]] as const) {
      await kisi.clear(ara)
      await kisi.type(ara, yazi)
      expect([yazi, adlar()]).toEqual([yazi, [PROJELER[bulunan].ad]])
    }
    await kisi.type(ara, 'x')
    expect(screen.getByText('Aramaya uyan proje yok.')).toBeTruthy()
    await kisi.keyboard('{Enter}')
    expect(onProje).not.toHaveBeenCalled()
    await kisi.clear(ara)
    await kisi.click(screen.getByRole('option', { name: PROJELER[1].ad }))
    expect(onProje.mock.calls).toEqual([['s2', 'p2']])
    expect(document.activeElement).toBe(screen.getByRole('button'))
  })

  it('proje listesi klavyeyle: açılıyor, geziliyor, Esc seçmeden kapatıyor; dışarı çıkınca kapanıyor', async () => {
    const { onProje, kisi } = kur({ islem: 'ekle', proje: 'p1' })
    const acan = screen.getByRole('button', { name: `Ürün A: Var olan proje: ${PROJELER[0].ad}` })
    acan.focus()
    await kisi.keyboard('{ArrowDown}{ArrowDown}{Escape}')
    expect([screen.queryByRole('listbox'), document.activeElement === acan]).toEqual([null, true])
    await kisi.keyboard('{Enter}')
    expect(screen.getByRole('option', { selected: true }).textContent).toBe(PROJELER[0].ad)
    await kisi.keyboard('{Enter}') // seçili olan yeniden seçilirse bildirilmez
    await kisi.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onProje.mock.calls).toEqual([['s1', 'p2']])
    await kisi.click(acan)
    await kisi.click(screen.getByRole('textbox', { name: 'Proje adı' }))
    expect(screen.queryByRole('listbox')).toBeNull()
    await kisi.click(acan)
    await kisi.click(acan)
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('proje uyarısı listenin altında; işlem değişince ikisi de yok', () => {
    kur({ islem: 'ekle', proje: 'p1', projeUyarisi: 'Bu proje başka satırda seçili.' })
    expect(screen.getByRole('alert').textContent).toBe('Bu proje başka satırda seçili.')
    cleanup()
    kur({ islem: 'yeni', proje: 'p1', projeUyarisi: 'Bu proje başka satırda seçili.' })
    expect([screen.queryByRole('alert'), screen.queryByRole('button')]).toEqual([null, null])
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

  it('tanınmayan ve açılamayan dosyalar nedeniyle görünüyor; yoksa bölüm yok (F3-16c)', () => {
    const { container, rerender } = render(<TaninmayanDosyalar dosyalar={[{ ad: 'Bütçe.xlsx', neden: 'duzen' }, { ad: 'Eski.xls', neden: 'acilamadi' }]} />)
    expect([...container.querySelectorAll('span')].map((y) => y.textContent)).toEqual([
      'Tanınmayan dosya (2)',
      'Bütçe.xlsx · Timeline ya da durum düzeninde değil, aktarılmaz.',
      "Eski.xls · Dosya açılamadı, aktarılmaz. Parolası varsa kaldırın, eski biçimdeyse Excel'de .xlsx olarak kaydedin."
    ])
    rerender(<TaninmayanDosyalar dosyalar={[]} />)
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

describe('AktarilacakProjeler: okunamayan proje (F3-16d)', () => {
  it('sorusu olsa da "Okunamadı" yazıyor; sarı ve kırmızı yok', () => {
    const html = renderToStaticMarkup(
      <AktarilacakProjeler
        secili="a"
        onSec={() => {}}
        projeler={[{ kimlik: 'a', ad: 'Ürün A', soruSayisi: 3, bakildi: false, okunamadi: true }, { kimlik: 'b', ad: 'Ürün B', soruSayisi: 0, bakildi: false, okunamadi: true }]}
      />
    )
    document.body.innerHTML = html
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Ürün AOkunamadı', 'Ürün BOkunamadı'])
    const siniflar = renkSiniflari(html)
    expect([siniflar.has('sarı'), siniflar.has('kırmızı')]).toEqual([false, false])
    document.body.innerHTML = ''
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

describe('Aktarım ekranı (F3-16)', () => {
  it('ilerleme: sayılar ve çubuk; "Durdur" bir kez basılınca "Durduruluyor…" olup kapanıyor', async () => {
    const onDurdur = vi.fn()
    const kart = (durduruluyor: boolean) => <AktarimIlerlemesi islenen={3} toplam={5} aktarilan={2} aktarilamayan={1} yuzde={60} {...{ durduruluyor, onDurdur }} />
    const { rerender } = render(kart(false))
    expect(screen.getByRole('status').textContent).toBe('3 / 5 proje işlendi · 2 aktarıldı, 1 aktarılamadı')
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('60')
    await userEvent.click(dugme('Durdur'))
    rerender(kart(true))
    expect((dugme('Durduruluyor…') as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(dugme('Durduruluyor…'))
    expect(onDurdur).toHaveBeenCalledOnce()
  })

  it.each([
    [[5, 0, 0], '5 proje aktarıldı', null],
    [[4, 1, 0], '4 proje aktarıldı, 1 proje aktarılamadı', 'Aktarılamayanı yeniden dene'],
    [[3, 2, 0], '3 proje aktarıldı, 2 proje aktarılamadı', 'Aktarılamayanları yeniden dene'],
    [[2, 0, 3], '2 proje aktarıldı, 3 proje aktarılmadı', 'Kalanları aktar'],
    [[1, 1, 3], '1 proje aktarıldı, 1 proje aktarılamadı, 3 proje aktarılmadı', 'Kalanları aktar']
  ])('bitiş %j: %s', async ([aktarilan, aktarilamayan, aktarilmayan], baslik, ikinci) => {
    const o = { onProjeler: vi.fn(), onAktarilamayanlar: vi.fn(), onKalanlar: vi.fn() } satisfies Partial<AktarimBittiOzellikleri>
    render(<AktarimBitti {...{ aktarilan, aktarilamayan, aktarilmayan }} {...o} />)
    expect(screen.getByRole('status').textContent).toBe(baslik)
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(ikinci ? ['Projelere dön', ikinci] : ['Projelere dön'])
    for (const d of screen.getAllByRole('button')) await userEvent.click(d)
    expect([o.onProjeler, o.onAktarilamayanlar, o.onKalanlar].map((f) => f.mock.calls.length)).toEqual([1, ikinci && aktarilmayan === 0 ? 1 : 0, aktarilmayan > 0 ? 1 : 0])
  })

  const SATIRLAR: AktarimSatiri[] = [
    { kimlik: 'a', ad: 'Ürün A', durum: 'aktarildi', ayrinti: '42 görev' },
    { kimlik: 'b', ad: 'Ürün B', durum: 'aktarilamadi', ayrinti: 'Ortak klasöre yazılamadı.' },
    { kimlik: 'c', ad: 'Ürün C', durum: 'aktariliyor', ayrinti: '' },
    { kimlik: 'd', ad: 'Ürün D', durum: 'bekliyor', ayrinti: '' },
    { kimlik: 'e', ad: 'Ürün E', durum: 'aktarilmadi', ayrinti: '' }
  ]

  it('liste: beş durum, ayrıntı ve yalnızca gereken düğmeler', async () => {
    const [onAc, onYenidenDene] = [vi.fn(), vi.fn()]
    render(<AktarimListesi satirlar={SATIRLAR} {...{ onAc, onYenidenDene }} />)
    expect(screen.getAllByRole('row').slice(1).map((r) => [...r.children].map((h) => h.textContent))).toEqual([
      ['Ürün A', 'Aktarıldı', '42 görev', 'Projeyi aç'],
      ['Ürün B', 'Aktarılamadı', 'Ortak klasöre yazılamadı.', 'Yeniden dene'],
      ['Ürün C', 'Aktarılıyor…', '—', ''],
      ['Ürün D', 'Bekliyor', '—', ''],
      ['Ürün E', 'Aktarılmadı', '—', '']
    ])
    await userEvent.click(dugme('Projeyi aç'))
    await userEvent.click(dugme('Yeniden dene'))
    expect([onAc.mock.calls, onYenidenDene.mock.calls]).toEqual([[['a']], [['b']]])
  })

  it('sarı ve kırmızı yok (G2)', () => {
    const siniflar = renkSiniflari(
      renderToStaticMarkup(
        <>
          <AktarimIlerlemesi islenen={3} toplam={5} aktarilan={2} aktarilamayan={1} yuzde={60} durduruluyor={false} onDurdur={() => {}} />
          <AktarimListesi satirlar={SATIRLAR} onAc={() => {}} onYenidenDene={() => {}} />
        </>
      )
    )
    expect([siniflar.has('sarı'), siniflar.has('kırmızı')]).toEqual([false, false])
  })
})
