// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { milestoneHesabi, projeGorevleri, VARSAYILAN_MILESTONE_TANIMI as TANIM, VARSAYILAN_SABLON_V1, type ProjeGorevi, type ProjeGorevleriVerisi } from '@arge/veri'
import type { ArgeKopru } from '../../../kullanici_programi/src/kopru'
import { GorevlerSekmesi } from '../../../kullanici_programi/src/renderer/src/GorevlerSekmesi'
import { MilestoneSekmesi } from '../../../kullanici_programi/src/renderer/src/MilestoneSekmesi'
import { bas, bekle, degisiklik, dosyalar, hucreler, menuden, Sahne, sahne, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'

// F2-39 – F2-41: Görevler ve Milestone sekmeleri. Proje ve kişiler uydurmadır.
beforeEach(() => {
  sahne.gun = 23
  degisiklik.mockClear()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = { filtreSecenekleri: async () => ({ turler: [], kisiler: ['Kişi A', 'Kişi B'], roller: { formulasyon_sorumlusu: ['Kişi A', 'Kişi B'], analitik_sorumlusu: ['Kişi A', 'Kişi B'], analist: [] } }) }
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

// Görev numarası → girilmiş bilgiler (yeni projede kimlik ile numara aynıdır).
const gorevler = (degerler: Record<number, Partial<ProjeGorevi>> = {}): ProjeGorevleriVerisi => {
  const v = projeGorevleri(VARSAYILAN_SABLON_V1)
  for (const [no, d] of Object.entries(degerler)) Object.assign(v.gorevler[no], d)
  return v
}
const goster = (degerler?: Record<number, Partial<ProjeGorevi>>, acik = true) =>
  render(<Sahne ilk={dosyalar({ gorevler: gorevler(degerler) })} acik={acik}>{(g, degistir) => <GorevlerSekmesi proje="P-0001" veri={g.gorevler} dokumanlar={g.dokumanlar} degistir={degistir} />}</Sahne>)
const GRUP7 = '7 · BE/BY ve klinik çalışmalar'
const grupDugmesi = (ad: string): HTMLElement => within(screen.getByRole('region', { name: ad })).getAllByRole('button')[0]
const ac = (ad: string): Promise<void> => bas(grupDugmesi(ad))
const satir = (no: number): HTMLElement => satirlar(/·/).find((s) => hucreler(s)[0]?.textContent === String(no))!
const ayrinti = (no: number): Promise<void> => bas(hucreler(satir(no))[1])
const alan = (ad: string): HTMLElement => screen.getByRole('button', { name: new RegExp(`^${ad}`) })
const alanaYaz = async (ad: string, deger: string): Promise<void> => {
  fireEvent.click(alan(ad))
  await yaz(deger)
}
const sonKayit = (): ProjeGorevleriVerisi => sahne.son.gorevler.veri as ProjeGorevleriVerisi

describe('Görevler sekmesi (F2-39)', () => {
  it('Bitti: yeni projede 32 görev 9 grupta; uygulanamaz görev grup sayısına yansıyor', async () => {
    goster({ 13: { durum: 'Tamamlandı' } })
    await bekle()
    expect(screen.getByText('32 görev · 9 grup · bir göreve tıklayınca ayrıntısı açılır')).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(9)
    expect(grupDugmesi(GRUP7).textContent).toBe(`${GRUP7}1/5`)
    await ac(GRUP7)
    expect(screen.getAllByRole('columnheader').slice(1, 8).map((x) => x.textContent)).toEqual(['No', 'Görev', 'Durum', 'Sorumlu', 'Planlanan bitiş', 'Gerçekleşen bitiş', 'Sapma'])
    expect(satirlar(GRUP7).map((s) => hucreler(s)[0].textContent)).toEqual(['13', '14', '15', '17', '32'])
    fireEvent.doubleClick(hucreler(satir(15))[2])
    await yaz('Uygulanamaz')
    expect(grupDugmesi(GRUP7).textContent).toBe(`${GRUP7}1 uygulanamaz1/4`)
    expect(yazilar(satir(15))).toEqual(['15', 'Pilot BE çalışması', 'Uygulanamaz', '—', '—', '—', '—'])
  })

  it('Bitti: süre girilince planlanan bitiş hesaplanıyor ve ayrıntıda "hesaplandı" yazıyor; elle girilen tarihte yazmıyor', async () => {
    goster({ 17: { planlanan_baslangic: '2026-10-15' } })
    await ac(GRUP7)
    await ayrinti(17)
    await alanaYaz('Süre', '79')
    expect(alan('Süre').textContent).toBe('79 gün')
    expect(alan('Planlanan bitiş').textContent).toBe('01.01.2027hesaplandı')
    expect(alan('Planlanan başlangıç').textContent).toBe('15.10.2026')
    expect(yazilar(satir(17))[4]).toBe('01.01.2027')
    await alanaYaz('Planlanan bitiş', '01.12.2026')
    expect(alan('Planlanan bitiş').textContent).toBe('01.12.2026')
    expect(hucreler(satir(17))[4].querySelector('span')!.style.fontWeight).toBe('600') // gecikme kırmızısı (bugün 23.12.2026)
    expect(alan('Planlanan bitiş').querySelector('span')!.style.fontWeight).toBe('600')
    await alanaYaz('Durum', 'Beklemede') // ayrıntıda sarı etiket tarihin üstündedir: kırmızı yalnızca tabloda (G2)
    expect([hucreler(satir(17))[4], alan('Planlanan bitiş')].map((x) => x.querySelector('span')!.style.fontWeight)).toEqual(['600', ''])
    expect(alan('Süre').textContent).toBe('48 gün')
    await alanaYaz('Gerçekleşen bitiş', '03.12.2026')
    expect(yazilar(satir(17)).slice(2)).toEqual(['Tamamlandı', '—', '01.12.2026', '03.12.2026', '—']) // başlangıcı girilmedi
    expect(hucreler(satir(17))[4].querySelector('span')!.style.fontWeight).toBe('')
  })

  it('Bitti: sapma süre farkı (F3-20d): plan 01.10–31.10, gerçekleşen 03.10–07.11 → "+5 g"; erken biten "−", eşit "0 g"', async () => {
    goster({ 17: { planlanan_baslangic: '2026-10-01', planlanan_bitis: '2026-10-31', gerceklesen_baslangic: '2026-10-03' } })
    await ac(GRUP7)
    await ayrinti(17)
    for (const [bitis, sapma] of [['07.11.2026', '+5 g'], ['30.10.2026', '−3 g'], ['02.11.2026', '0 g']]) {
      await alanaYaz('Gerçekleşen bitiş', bitis)
      expect(yazilar(satir(17))[6]).toBe(sapma)
    }
  })

  it('Bitti: görev adı ayrıntıda değişiyor, numara aynı; ad boş bırakılamıyor', async () => {
    goster()
    await ac(GRUP7)
    await ayrinti(17)
    await alanaYaz('Görev adı', 'BE çalışması')
    expect(yazilar(satir(17)).slice(0, 2)).toEqual(['17', 'BE çalışması'])
    await alanaYaz('Görev adı', '')
    expect(screen.getByText('Bu alan boş bırakılamaz.')).toBeTruthy()
    expect(sonKayit().gorevler['17']).toMatchObject({ no: 17, ad: 'BE çalışması' })
  })

  it('BT-041: durum, sorumlu ve gerçekleşen bitiş tabloda; yeniden açılan görevde tarih aynı kayıtta boşalıyor; tarihsiz tamamlanmış görev', async () => {
    goster()
    await ac(GRUP7)
    fireEvent.doubleClick(hucreler(satir(13))[3])
    expect(within(screen.getByRole('listbox')).getAllByRole('option').map((x) => x.textContent)).toEqual(['Kişi A', 'Kişi B'])
    await yaz('Kişi C')
    fireEvent.doubleClick(hucreler(satir(13))[5])
    await yaz('05.09.2026')
    expect(yazilar(satir(13)).slice(2)).toEqual(['Tamamlandı', 'Kişi C', '—', '05.09.2026', '—'])
    degisiklik.mockClear()
    fireEvent.doubleClick(hucreler(satir(13))[2])
    await yaz('Beklemede')
    expect(degisiklik).toHaveBeenCalledTimes(1)
    expect(yazilar(satir(13)).slice(2, 6)).toEqual(['Beklemede', 'Kişi C', '—', '—'])
    fireEvent.doubleClick(hucreler(satir(13))[2])
    await yaz('Tamamlandı')
    expect(yazilar(satir(13))[5]).toBe('Tarih girilmedi')
  })

  it('BT-041: öncül listesinde bütün görevler var, zinciri kendine döndürecek olanlar yok; seçim kaldırılabiliyor', async () => {
    goster({ 13: { planlanan_baslangic: '2026-10-01', sure: 10 }, 14: { oncul: '13' } })
    await ac(GRUP7)
    await ayrinti(13)
    fireEvent.click(alan('Öncül görev'))
    const secenekler = within(screen.getByRole('listbox')).getAllByRole('option').map((x) => x.textContent)
    expect(secenekler).toHaveLength(30)
    expect(secenekler[0]).toMatch(/^1 · ./)
    expect(secenekler.some((x) => /^1[34] · /.test(x!))).toBe(false)
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await ayrinti(14)
    expect(alan('Öncül görev').textContent).toBe('13 · Pilot BE numunesi üretimi')
    expect(alan('Planlanan başlangıç').textContent).toBe('11.10.2026hesaplandı')
    await alanaYaz('Öncül görev', '')
    expect(alan('Planlanan başlangıç').textContent).toBe('—')
  })

  it('F3-20c: öncüllü görevde elle yazılan bitişte "hesaplandı" yazmıyor; öncül kaldırılınca bitiş kalıyor', async () => {
    goster({ 13: { planlanan_baslangic: '2026-10-01', sure: 10 }, 14: { oncul: '13' }, 15: { oncul: '13', sure: 9 } })
    await ac(GRUP7)
    for (const no of [14, 15]) {
      await ayrinti(no)
      await alanaYaz('Planlanan bitiş', '15.10.2026')
      expect([alan('Planlanan başlangıç').textContent, alan('Süre').textContent, alan('Planlanan bitiş').textContent]).toEqual(['11.10.2026hesaplandı', '5 gün', '15.10.2026'])
      await alanaYaz('Öncül görev', '')
      expect([alan('Planlanan başlangıç').textContent, alan('Planlanan bitiş').textContent]).toEqual(['—', '15.10.2026'])
    }
    expect([sonKayit().gorevler['14'].sure ?? null, sonKayit().gorevler['15'].sure]).toEqual([null, 5]) // boş süre kaydedilmez
  })

  it('düzenleme kapalıyken (bakım modu) ayrıntı okunuyor, hiçbir şey değiştirilemiyor', async () => {
    goster({ 17: { sorumlu: 'Kişi A', aciklama: 'Not' } }, false)
    await ac(GRUP7)
    await ayrinti(17)
    expect(screen.getByText('Not')).toBeTruthy()
    expect(within(screen.getByRole('grid', { name: GRUP7 })).queryAllByRole('button')).toEqual([])
    fireEvent.doubleClick(hucreler(satir(17))[2])
    expect(screen.queryByRole('combobox')).toBeNull()
  })
})

describe('görev ekleme ve silme (F2-40)', () => {
  const menu = (no: number, islem: string): Promise<void> => menuden(satir(no), /satır: işlemler/, islem)
  const numaralar = (grup = GRUP7): string[] => satirlar(grup).map((s) => hucreler(s)[0].textContent!)

  it('Bitti: eklenen görev seçilen grubun sonunda, grup açılıyor; ad ve grup verilmeden eklenmiyor', async () => {
    goster()
    await bas(screen.getByRole('button', { name: '+ Görev ekle' }))
    const pencere = screen.getByRole('dialog', { name: 'Görev ekle' })
    const ekle = within(pencere).getByRole('button', { name: 'Ekle' }) as HTMLButtonElement
    expect(within(pencere).getAllByRole('option').slice(1)).toHaveLength(9)
    fireEvent.change(within(pencere).getByLabelText('Görev adı'), { target: { value: ' Ek BE çalışması ' } })
    expect(ekle.disabled).toBe(true)
    fireEvent.change(within(pencere).getByLabelText('Grup'), { target: { value: within(pencere).getByRole<HTMLOptionElement>('option', { name: GRUP7 }).value } })
    await bas(ekle)
    expect(numaralar()).toEqual(['13', '14', '15', '17', '32', '33'])
    expect(yazilar(satir(33))).toEqual(['33', 'Ek BE çalışması', 'Başlamadı', '—', '—', '—', '—'])
    expect(degisiklik).toHaveBeenCalledTimes(1)
  })

  it('Bitti: Milestone\'a bağlı ve öncül olan görev silinirken uyarı; onaysız silme yok', async () => {
    goster({ 14: { oncul: '17' }, 15: { oncul: '17' } })
    await ac(GRUP7)
    await menu(17, 'Sil')
    const pencere = screen.getByRole('dialog', { name: 'Görev silinsin mi?' })
    expect(pencere.textContent).toContain('"17 · Pivotal BE çalışması" silinecek. Silinen bilgi geçmişte durur. Bu görev 2 görevin öncülü. Bu görev Milestone\'daki "')
    await bas(within(pencere).getByRole('button', { name: 'Vazgeç' }))
    expect(degisiklik).not.toHaveBeenCalled()
    await menu(17, 'Sil')
    await bas(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sil' }))
    expect(numaralar()).toEqual(['13', '14', '15', '32'])
    await bas(screen.getByRole('button', { name: '+ Görev ekle' }))
    await bas(within(screen.getByRole('dialog')).getByRole('button', { name: 'Vazgeç' }))
    expect(degisiklik).toHaveBeenCalledTimes(1)
  })

  it('Bitti: çoğaltılan görev hemen altta, yeni ve tekil numarayla; Yukarı ve Aşağı taşı grubun içinde', async () => {
    goster({ 17: { sorumlu: 'Kişi A', durum: 'Tamamlandı' } })
    await ac(GRUP7)
    await menu(17, 'Çoğalt')
    expect(numaralar()).toEqual(['13', '14', '15', '17', '33', '32'])
    expect(yazilar(satir(33)).slice(1, 4)).toEqual(['Pivotal BE çalışması', 'Başlamadı', 'Kişi A'])
    await menu(33, 'Yukarı taşı')
    await menu(13, 'Aşağı taşı')
    expect(numaralar()).toEqual(['14', '13', '15', '33', '17', '32'])
  })
})

describe('Milestone sekmesi (F2-41)', () => {
  const milestone = (degerler: Record<number, Partial<ProjeGorevi>>, silinen: string[] = []): ProjeGorevleriVerisi => {
    const v = gorevler(degerler)
    for (const k of silinen) delete v.gorevler[k]
    v.gorevSirasi = v.gorevSirasi.filter((k) => !silinen.includes(k))
    render(<Sahne ilk={dosyalar({ gorevler: v })}>{(g) => <MilestoneSekmesi veri={g.milestone} />}</Sahne>)
    return v
  }

  it('Bitti: 5 faz ve 16 adım; adım durumları ve Milestone yüzdesi hesapla aynı; eşleştirilmemiş adım üstte yazıyor; kırmızı tarihin yanında sarı yok', () => {
    const v = milestone({ 15: { durum: 'Uygulanamaz' }, 17: { gerceklesen_bitis: '2026-12-01', durum: 'Tamamlandı' }, 8: { durum: 'Tamamlandı' }, 9: { durum: 'Tamamlandı', gerceklesen_bitis: '2026-09-05' }, 21: { planlanan_bitis: '2026-12-01' } }, ['24'])
    const h = milestoneHesabi(TANIM, v, '2026-12-23')
    expect(screen.getAllByRole('group').map((g) => g.getAttribute('aria-label'))).toEqual(['Faz 1', 'Faz 2', 'Faz 3', 'Faz 4', 'Faz 5'])
    const adimlar = screen.getAllByRole('listitem')
    expect(adimlar).toHaveLength(16)
    const isaret = { Tamamlandı: 'Tamamlandı', Uygulanamaz: 'Uygulanamaz', Eşleştirilmemiş: 'Eşleştirilmemiş', Başlamadı: 'Bekliyor', 'Devam ediyor': 'Bekliyor' }
    expect(adimlar.map((a) => within(a).getByRole('img').getAttribute('aria-label'))).toEqual(TANIM.adimlar.map((_, i) => isaret[h.adimlar[i].durum]))
    expect(screen.getByRole('region', { name: 'Milestone' }).textContent).toContain(`${h.tamamlanan} / ${h.uygulanabilir} adım · %${h.yuzde}`)
    expect(screen.getByRole('note').textContent).toBe("1 adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar")
    expect(screen.queryByRole('alert')).toBeNull() // sarı şerit
    expect(adimlar.some((a) => a.textContent!.includes('Görev 15 (uygulanamaz), 17'))).toBe(true)
    expect(adimlar.some((a) => a.textContent!.includes('Tarih girilmedi') && a.textContent!.includes('Görev 8, 9'))).toBe(true)
  })

  it('bütün adımlar bağlıysa üst yazı yok; tanım okunamadıysa söyleniyor', () => {
    milestone({})
    expect(screen.queryByRole('note')).toBeNull()
    cleanup()
    render(<MilestoneSekmesi veri={null} />)
    expect(screen.getByRole('note').textContent).toBe('Milestone tanımı okunamadı.')
  })
})
