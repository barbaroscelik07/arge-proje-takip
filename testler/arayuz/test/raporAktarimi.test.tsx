// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AktarilacakProjeler, DegisecekBilgiler, RaporTablosu, SoruListesi, TaninmayanDosyalar, type AktarimSorusu, type RaporSatiri } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

// Proje, dosya ve kişi adları uydurmadır.
afterEach(cleanup)
const SATIR: RaporSatiri = { kimlik: 'r1', ad: 'Ürün A', no: 'P-0001', dosya: 'Rapor A.xlsx', sonKayit: '2026-12-28T14:20:00', sonuc: 'programdaVar', islem: 'aktar', islemler: ['aktar', 'atla'] }
const satirlar = () => screen.getAllByRole('row').slice(1).map((s) => [...(s as HTMLTableRowElement).cells].map((h) => h.textContent))

describe('RaporTablosu (F5-42)', () => {
  it('beş hal: sonuç, açıklama ve seçili işlem', () => {
    render(
      <RaporTablosu
        onIslem={vi.fn()}
        satirlar={[
          SATIR,
          { ...SATIR, kimlik: 'r2', sonKayit: null, sonuc: 'programdaYok', islem: 'yeni', islemler: ['yeni', 'atla'] },
          { ...SATIR, kimlik: 'r3', sonuc: 'baskaKlasor', ayniAdVar: true, islem: 'atla', islemler: ['yeni', 'atla'] },
          { ...SATIR, kimlik: 'r4', sonuc: 'copte', islem: 'atla', islemler: [] },
          { ...SATIR, kimlik: 'r5', sonuc: 'ayniProje', islem: 'atla', islemler: ['aktar', 'atla'] }
        ]}
      />
    )
    expect(screen.getAllByRole('columnheader').map((b) => b.textContent)).toEqual(['Proje', 'Dosya', 'Sonuç', 'Yapılacak işlem'])
    const dosya = 'Rapor A.xlsxson kayıt 28.12.2026 14:20'
    expect(satirlar()).toEqual([
      ['Ürün AP-0001', dosya, 'Programda var', 'Değişenleri aktar'],
      ['Ürün AP-0001', 'Rapor A.xlsx', 'Programda yok', 'Yeni proje oluştur'],
      ['Ürün AP-0001', dosya, 'Başka klasördenBu adda bir proje programda var.', 'Atla'],
      ['Ürün AP-0001', dosya, 'Çöp kutusunda', 'Aktarılmaz'],
      ['Ürün AP-0001', dosya, 'Aynı projeBu projenin başka raporu da eklendi.', 'Atla']
    ])
  })

  it('başka klasörden gelen, adı programda olmayan raporda açıklama yok', () => {
    render(<RaporTablosu onIslem={vi.fn()} satirlar={[{ ...SATIR, sonuc: 'baskaKlasor', islem: 'yeni', islemler: ['yeni', 'atla'] }]} />)
    expect(satirlar()[0][2]).toBe('Başka klasörden')
  })

  it('işlem listeden seçiliyor; rapor yoksa tablo yok', async () => {
    const onIslem = vi.fn()
    render(<RaporTablosu satirlar={[SATIR]} onIslem={onIslem} />)
    await userEvent.click(screen.getByRole('combobox'))
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Değişenleri aktar', 'Atla'])
    await userEvent.click(screen.getByRole('option', { name: 'Atla' }))
    expect(onIslem).toHaveBeenCalledWith('r1', 'atla')
    cleanup()
    const { container } = render(<RaporTablosu satirlar={[]} onIslem={onIslem} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('DegisecekBilgiler (F5-42)', () => {
  const BOLUMLER = [
    {
      ad: 'Görevler',
      degisiklikler: [
        { kimlik: '1', satir: 'Görev 5 · Analizler', sutun: 'Süre', programdaki: '10', exceldeki: '12' },
        { kimlik: '2', satir: 'Görev 8 · Üretim', sutun: 'Sorumlu', programdaki: 'A. Demir', exceldeki: '' },
        { kimlik: '3', satir: 'Ek deneme', yeni: [{ ad: 'Süre', deger: '4' }, { ad: 'Sorumlu', deger: 'C. Kaya' }] },
        ...Array.from({ length: 9 }, (_, i) => ({ kimlik: `k${i}`, satir: `Görev ${i + 10}`, sutun: 'Süre', programdaki: '', exceldeki: '3' }))
      ]
    },
    { ad: 'Genel bilgiler', degisiklikler: [{ kimlik: '1', satir: 'Hedef bitiş', programdaki: '01.02.2027', exceldeki: '01.03.2027' }] }
  ]

  it('bölümler açık, bütün satırlar görünüyor; boş değer "—", yeni satır etiketli ve bilgileri alt alta', () => {
    render(<DegisecekBilgiler bolumler={BOLUMLER} />)
    expect(screen.getByRole('heading').textContent).toBe('Değişecek bilgiler (13)')
    expect(screen.getAllByRole('button').map((d) => [d.textContent, d.getAttribute('aria-expanded')])).toEqual([['Görevler12 değişiklik', 'true'], ['Genel bilgiler1 değişiklik', 'true']])
    const [gorevler, genel] = screen.getAllByRole('table')
    expect(within(gorevler).getAllByRole('columnheader').map((b) => b.textContent)).toEqual(['Yer', 'Programdaki', "Excel'deki"])
    const hucreler = (t: HTMLElement) => within(t).getAllByRole('row').slice(1).map((s) => [...(s as HTMLTableRowElement).cells].map((h) => h.textContent))
    expect(hucreler(gorevler)).toHaveLength(12)
    expect(hucreler(gorevler).slice(0, 4)).toEqual([
      ['Görev 5 · AnalizlerSüre', '10', '12'],
      ['Görev 8 · ÜretimSorumlu', 'A. Demir', '—'],
      ['Ek denemeYeni satır', '—', 'Süre: 4Sorumlu: C. Kaya'],
      ['Görev 10Süre', '—', '3']
    ])
    expect(hucreler(genel)).toEqual([['Hedef bitiş', '01.02.2027', '01.03.2027']])
    const siniflar = renkSiniflari(renderToStaticMarkup(<DegisecekBilgiler bolumler={BOLUMLER} />))
    expect([siniflar.has('lacivert'), siniflar.has('sarı'), siniflar.has('kırmızı')]).toEqual([true, false, false])
  })

  it('bölüm kapatılıp açılabiliyor; değişiklik yoksa kart yok', async () => {
    render(<DegisecekBilgiler bolumler={BOLUMLER} />)
    await userEvent.click(screen.getByRole('button', { name: /Görevler/ }))
    expect(screen.getAllByRole('table')).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: /Görevler/ }))
    expect(screen.getAllByRole('table')).toHaveLength(2)
    cleanup()
    const { container } = render(<DegisecekBilgiler bolumler={[]} />)
    expect(container.innerHTML).toBe('')
  })
})

describe('Var olan parçaların raporla ilgili ekleri (F5-42)', () => {
  it('soru: açıklamasız seçenekler; silinen satırlardan en çok 10 ad', async () => {
    const onYanit = vi.fn()
    const soru: AktarimSorusu = {
      kimlik: 'silinen',
      baslik: "13 satır Excel'de yok. Programdan da silinsin mi?",
      satirAdlari: Array.from({ length: 13 }, (_, i) => `Görev ${i + 1}`),
      secenekler: [{ kimlik: 'kalsin', ad: 'Kalsın' }, { kimlik: 'silinsin', ad: 'Silinsin' }],
      onerilen: 'kalsin',
      yanit: { secenek: 'kalsin', yazi: '' }
    }
    render(<SoruListesi sorular={[soru]} onYanit={onYanit} />)
    const adlar = screen.getAllByRole('listitem').map((s) => s.textContent)
    expect([adlar.length, adlar[9], adlar[10]]).toEqual([11, 'Görev 10', 've 3 satır daha'])
    const [kalsin, silinsin] = screen.getAllByRole('radio') as HTMLInputElement[]
    expect([kalsin.checked, kalsin.getAttribute('aria-describedby')]).toEqual([true, null])
    await userEvent.click(silinsin)
    expect(onYanit).toHaveBeenCalledWith('silinen', { secenek: 'silinsin', yazi: '' })
  })

  it('sol listede "Değişiklik yok"; bilgisi silinmiş dosyanın nedeni', () => {
    render(
      <>
        <AktarilacakProjeler secili="a" onSec={vi.fn()} projeler={[{ kimlik: 'a', ad: 'Ürün A', soruSayisi: 0, bakildi: true, degisiklikYok: true }, { kimlik: 'b', ad: 'Ürün B', soruSayisi: 0, bakildi: true }]} />
        <TaninmayanDosyalar dosyalar={[{ ad: 'Rapor.xlsx', neden: 'programBilgisiYok' }]} />
      </>
    )
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Ürün ADeğişiklik yok', 'Ürün BSoru yok'])
    expect(screen.getByRole('region', { name: 'Tanınmayan dosyalar' }).textContent).toBe('Tanınmayan dosya (1)Rapor.xlsx · Bu dosyada program bilgisi yok, aktarılamıyor.')
  })
})
