// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AramaKutusu,
  AyrintiBolumu,
  BelgeEtiketi,
  BelgeEtiketleri,
  BosHal,
  DokumanAdi,
  DosyaSecimi,
  dosyaTuru,
  EkleDugmesi,
  EtkinMaddeKarti,
  GecmisTablosu,
  GorevGrubu,
  MenseiKarti,
  MilestoneSeridi,
  OnayPenceresi,
  RENKLER,
  SecenekKartlari,
  SecimDugmesi,
  SekmeSatiri,
  SiparisDurumuEtiketi,
  Tablo,
  TabloKarti,
  TerimAciklamalari,
  type GecmisSatiri,
  type MilestoneAdimi,
  type UreticiBelgeleri
} from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

// F2-11l: kalan proje kartı ekranlarının görsel parçaları. Örnek veriler uydurmadır.
afterEach(cleanup)
const dugme = (name: string | RegExp) => screen.getByRole('button', { name })
const rgb = (renk: string) => `rgb(${[1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16)).join(', ')})`

describe('ortak sekme parçaları (F2-11l)', () => {
  it('sekme satırı, tablo kartı, ekleme düğmesi, boş hal, terimler ve ayrıntı bölümü içeriğini gösteriyor', async () => {
    const onEkle = vi.fn()
    render(
      <>
        <SekmeSatiri aciklama="5 doküman">
          <button>Sağdaki</button>
        </SekmeSatiri>
        <TabloKarti alt={<EkleDugmesi ad="Satır ekle" onTikla={onEkle} />}>Tablo içeriği</TabloKarti>
        <BosHal baslik="Henüz doküman yok" aciklama="Doküman eklemek zorunlu değildir." />
        <TerimAciklamalari terimler={[{ ad: 'Tahmini geliş', aciklama: 'Beklenen gün.' }]} />
        <AyrintiBolumu ad="Dokümanlar">Liste</AyrintiBolumu>
      </>
    )
    for (const m of ['5 doküman', 'Tablo içeriği', 'Henüz doküman yok', 'Doküman eklemek zorunlu değildir.']) expect(screen.getByText(m)).toBeTruthy()
    expect(screen.getByRole('term').textContent).toBe('Tahmini geliş')
    expect(screen.getByRole('definition').textContent).toBe('Beklenen gün.')
    expect(screen.getByRole('group', { name: 'Dokümanlar' }).textContent).toContain('Liste')
    await userEvent.click(dugme('+ Satır ekle'))
    expect(onEkle).toHaveBeenCalledOnce()
  })

  it('küçük arama kutusu 36 px ve kendi adıyla; verilmezse kutu eskisi gibi', () => {
    const { rerender } = render(<AramaKutusu kucuk ad="Geçmişte ara" metin="" onDegis={() => {}} ipucu="Alan ya da değer ara" />)
    const kutu = screen.getByRole('searchbox', { name: 'Geçmişte ara' }).closest('label')!
    expect(kutu.style.height).toBe('36px')
    expect(kutu.querySelector('svg')).toBeNull()
    rerender(<AramaKutusu metin="" onDegis={() => {}} ipucu="Ara" />)
    expect(screen.getByRole('searchbox', { name: 'Ara' }).closest('label')!.style.height).toBe('42px')
  })
})

describe('SecimDugmesi (F2-11l)', () => {
  const SECENEKLER = [{ kimlik: 'hepsi', ad: 'Hepsi' }, { kimlik: 'bilgiler', ad: 'Bilgiler' }, { kimlik: 'tedarik', ad: 'Tedarik' }] as const
  const kur = () => {
    const onSec = vi.fn()
    render(<SecimDugmesi ad="Sekme" secenekler={SECENEKLER} secili="hepsi" onSec={onSec} />)
    return { onSec, kisi: userEvent.setup(), kutu: screen.getByRole('combobox', { name: 'Sekme' }) }
  }

  it('düğmede seçili değer yazıyor; fareyle seçim bildiriliyor ve liste kapanıyor', async () => {
    const { onSec, kisi, kutu } = kur()
    expect(kutu.textContent).toBe('Sekme: Hepsi')
    await kisi.click(kutu)
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Hepsi', 'Bilgiler', 'Tedarik'])
    await kisi.click(screen.getByRole('option', { name: 'Tedarik' }))
    expect(onSec.mock.calls).toEqual([['tedarik']])
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('klavye: ok açar, oklar ve End gezer, Enter seçer; Esc, dışarı çıkmak ve aynı değer olay vermez', async () => {
    const { onSec, kisi, kutu } = kur()
    await kisi.tab()
    expect(document.activeElement).toBe(kutu)
    await kisi.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(onSec.mock.calls).toEqual([['bilgiler']])
    await kisi.keyboard('{Enter}{End}{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    await kisi.keyboard('{Enter}{Enter}{Enter}{End}')
    await kisi.tab()
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(onSec).toHaveBeenCalledTimes(1)
  })
})

describe('doküman parçaları (F2-11l)', () => {
  it('rozetteki tür uzantıdan geliyor; uzantı yoksa ya da uzunsa DOSYA', () => {
    const turler = { 'Rapor (2).docx': 'DOCX', 'Stabilite 3. ay.xlsx': 'XLSX', 'not.PDF': 'PDF', 'Sonuç 3. ay': 'DOSYA', 'veri.uzunuzanti': 'DOSYA', '.gizli': 'DOSYA', adsiz: 'DOSYA' }
    for (const [ad, tur] of Object.entries(turler)) expect(dosyaTuru(ad), ad).toBe(tur)
  })

  it('tabloda ada tıklayınca açılıyor; bulunamayan dosya sarı zeminde lacivert yazılı, kırmızısız (G2, G3)', async () => {
    const onAc = vi.fn()
    render(
      <Tablo
        ad="Dokümanlar"
        satirlar={['a.pdf', 'b.pdf']}
        satirKimligi={(s) => s}
        sutunlar={[{ kimlik: 'ad', baslik: 'Doküman', satirBasligi: true, hucre: (s) => <DokumanAdi ad={s} bulunamadi={s === 'b.pdf'} onAc={() => onAc(s)} /> }]}
        onDuzenle={() => {}}
      />
    )
    await userEvent.click(dugme('b.pdf'))
    expect(onAc.mock.calls).toEqual([['b.pdf']])
    expect(screen.getAllByText('Dosya bulunamadı')).toHaveLength(1)
    const siniflar = renkSiniflari(renderToStaticMarkup(<DokumanAdi ad="b.pdf" bulunamadi onAc={() => {}} />))
    expect(siniflar.has('sarı') && siniflar.has('lacivert')).toBe(true)
    expect(siniflar.has('kırmızı')).toBe(false)
    expect(renkSiniflari(renderToStaticMarkup(<DokumanAdi ad="b.pdf" onAc={() => {}} />)).has('sarı')).toBe(false)
  })

  it('doküman menüsü satırına göre: kopyada iki, bağlantıda üç seçenek', async () => {
    const onSec = vi.fn()
    render(
      <Tablo
        ad="Dokümanlar"
        satirlar={['kopya', 'baglanti']}
        satirKimligi={(s) => s}
        sutunlar={[{ kimlik: 'ad', baslik: 'Doküman', hucre: (s) => s }]}
        satirMenusu={{ onSec, islemler: (s) => (s === 'baglanti' ? ['ac', 'baglantiyiDegistir', 'listedenKaldir'] : ['ac', 'listedenKaldir']) }}
      />
    )
    await userEvent.click(dugme('1. satır: işlemler'))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Aç', 'Listeden kaldır'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Listeden kaldır' }))
    await userEvent.click(dugme('2. satır: işlemler'))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Aç', 'Bağlantıyı değiştir', 'Listeden kaldır'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Bağlantıyı değiştir' }))
    expect(onSec.mock.calls).toEqual([['kopya', 'listedenKaldir'], ['baglanti', 'baglantiyiDegistir']])
  })

  it('dosya alanı: pencere açılınca odak "Dosya seç" düğmesinde; seçilen dosyanın adı görünüyor', async () => {
    const onSec = vi.fn()
    const pencere = (dosyaAdi: string | null) => (
      <OnayPenceresi baslik="Doküman ekle" onayAdi="Ekle" onayKapali={dosyaAdi === null} onOnay={() => {}} onVazgec={() => {}}>
        <DosyaSecimi dosyaAdi={dosyaAdi} onSec={onSec} />
      </OnayPenceresi>
    )
    const { rerender } = render(pencere(null))
    expect(screen.getByText('Dosya seçilmedi')).toBeTruthy()
    expect(document.activeElement).toBe(dugme('Dosya seç'))
    await userEvent.click(dugme('Dosya seç'))
    expect(onSec).toHaveBeenCalledOnce()
    rerender(pencere('Rapor.docx'))
    expect(screen.getByText('Rapor.docx')).toBeTruthy()
    expect(screen.queryByText('Dosya seçilmedi')).toBeNull()
  })

  it('saklama seçenekleri: biri seçili, tıklama bildiriliyor, kapalı seçenek seçilemiyor', async () => {
    const onSec = vi.fn()
    const kartlar = (kapali: boolean) => (
      <SecenekKartlari
        ad="Saklama"
        secili="kopya"
        onSec={onSec}
        secenekler={[{ kimlik: 'kopya', ad: 'Projeye kopyala', aciklama: 'Kopya konur.' }, { kimlik: 'baglanti', ad: 'Ağdaki dosyaya bağlantı', aciklama: 'Yerinde kalır.', kapali }]}
      />
    )
    const { rerender } = render(kartlar(true))
    expect(screen.getByRole('radiogroup', { name: 'Saklama' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: 'Projeye kopyala' }) as HTMLInputElement).checked).toBe(true)
    await userEvent.click(screen.getByText('Yerinde kalır.'))
    expect(onSec).not.toHaveBeenCalled()
    rerender(kartlar(false))
    await userEvent.click(screen.getByText('Yerinde kalır.'))
    expect(onSec.mock.calls).toEqual([['baglanti']])
  })
})

describe('GecmisTablosu (F2-11l)', () => {
  const satir = (ek: Partial<GecmisSatiri> & { kimlik: string }): GecmisSatiri => ({ saat: '16:42', yer: 'Bilgiler › Genel', alan: 'Öncelik', onceki: '2', yeni: '1', ...ek })

  it('günler ve satırlar verilen sırada; üç tür etiketi, boş değer ve seçilmeyen değer görünüyor', () => {
    render(
      <GecmisTablosu
        gunler={[
          { baslik: '18.12.2026 Cuma', satirlar: [satir({ kimlik: '1' }), satir({ kimlik: '2', tur: 'eklendi', onceki: '', yeni: 'Rapor.docx' })] },
          { baslik: '14.12.2026 Pazartesi', satirlar: [satir({ kimlik: '3', tur: 'silindi', yeni: '' }), satir({ kimlik: '4', tur: 'cakismaCozuldu' })] }
        ]}
      />
    )
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Saat', 'Yer', 'Alan', 'Önceki değer', 'Yeni değer'])
    expect(screen.getAllByRole('row').slice(1).map((r) => [...r.children].map((h) => h.textContent).join('|'))).toEqual([
      '18.12.2026 Cuma',
      '16:42|Bilgiler › Genel|Öncelik|2|1',
      '16:42|Bilgiler › Genel|Öncelik Eklendi|—|Rapor.docx',
      '14.12.2026 Pazartesi',
      '16:42|Bilgiler › Genel|Öncelik Silindi|2|—',
      '16:42|Bilgiler › Genel|Öncelik Çakışma çözüldü|2 (seçilmeyen değer)|1'
    ])
    // Salt okunur ve seçilebilir: giriş kutusu, düğme ya da seçimi engelleyen stil yok.
    expect(document.querySelector('input, button, [tabindex]')).toBeNull()
    expect(document.body.innerHTML).not.toContain('user-select')
  })

  it('uzun metin sözcük ortasından kesilmeden kısalıyor; "Tamamını göster" yalnızca o satırı, iki değeriyle genişletiyor', async () => {
    const uzun = 'Formülasyon çalışması sürüyor. '.repeat(12).trim()
    const satirli = ['bir', 'iki', 'üç', 'dört'].join('\n')
    render(<GecmisTablosu gunler={[{ baslik: 'Gün', satirlar: [satir({ kimlik: '1', onceki: satirli, yeni: uzun }), satir({ kimlik: '2', yeni: uzun })] }]} />)
    const hucreler = () => screen.getAllByRole('row')[2].querySelectorAll('td')
    expect(hucreler()[3].textContent).toBe('bir\niki\nüç…Tamamını göster')
    const kisa = hucreler()[4].textContent!.replace('…Tamamını göster', '')
    expect(kisa.length).toBeLessThanOrEqual(160)
    expect(uzun.startsWith(kisa) && [' ', undefined].includes(uzun[kisa.length])).toBe(true)
    await userEvent.click(within(screen.getAllByRole('row')[2]).getAllByRole('button')[0])
    expect([hucreler()[3].textContent, hucreler()[4].textContent]).toEqual([satirli, uzun])
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('kısa metinde "Tamamını göster" yok (sınırdaki metin dahil)', () => {
    render(<GecmisTablosu gunler={[{ baslik: 'Gün', satirlar: [satir({ kimlik: '1', onceki: 'a'.repeat(160), yeni: 'x\ny\nz' })] }]} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('GorevGrubu (F2-11l)', () => {
  const grup = (ek: Partial<Parameters<typeof GorevGrubu>[0]> = {}) => (
    <GorevGrubu ad="7 · Klinik" tamamlanan={3} uygulanabilir={4} uygulanamaz={1} yuzde={75} acik={false} onAcKapat={() => {}} {...ek}>
      Görev tablosu
    </GorevGrubu>
  )

  it('başlıkta sayılar; tıklayınca bildiriyor; içerik yalnızca açıkken var', async () => {
    const onAcKapat = vi.fn()
    const { rerender } = render(grup({ onAcKapat }))
    const baslik = dugme(/7 · Klinik/)
    expect(baslik.textContent).toBe('7 · Klinik1 uygulanamaz3/4')
    expect(baslik.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Görev tablosu')).toBeNull()
    await userEvent.click(baslik)
    expect(onAcKapat).toHaveBeenCalledOnce()
    rerender(grup({ acik: true }))
    expect(dugme(/7 · Klinik/).getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Görev tablosu')).toBeTruthy()
  })

  it('uygulanamaz görev yoksa yazısı yok; hepsi uygulanamazsa çubuk yerine "—"', () => {
    const { rerender } = render(grup({ uygulanamaz: 0 }))
    expect(dugme(/7 · Klinik/).textContent).toBe('7 · Klinik3/4')
    rerender(grup({ tamamlanan: 0, uygulanabilir: 0, uygulanamaz: 2, yuzde: null }))
    expect(dugme(/7 · Klinik/).textContent).toBe('7 · Klinik2 uygulanamaz—')
  })
})

describe('MilestoneSeridi (F2-11l; TASARIM.md "Milestone sekmesi ve DMF / CEP etiketlerinin halleri")', () => {
  const adim = (no: number, ek: Partial<MilestoneAdimi>): MilestoneAdimi => ({ no, ad: `Adım ${no}`, durum: 'Başlamadı', tamamlanmaTarihi: null, planlananBitis: '2027-01-01', gecikmeli: false, gorevler: [{ no }], ...ek })
  const kur = (fazlar: Parameters<typeof MilestoneSeridi>[0]['fazlar']) => render(<MilestoneSeridi fazlar={fazlar} tamamlanan={13} uygulanabilir={16} yuzde={81} />)
  const kart = (no: number) => screen.getByText(`Adım ${no}`).closest('li')!

  it('adım kartının altı hali', () => {
    kur([
      {
        no: 1, ad: 'Klinik', tamamlanan: 1, uygulanabilir: 5, yuzde: 20,
        adimlar: [
          adim(1, { durum: 'Tamamlandı', tamamlanmaTarihi: '2026-09-05', gorevler: [{ no: 8 }, { no: 9 }] }),
          adim(2, {}),
          adim(3, { durum: 'Devam ediyor', planlananBitis: null, gorevler: [{ no: 15, uygulanamaz: true }, { no: 17 }] }),
          adim(4, { gecikmeli: true, planlananBitis: '2026-12-14' }),
          adim(5, { durum: 'Uygulanamaz', planlananBitis: null }),
          adim(6, { durum: 'Eşleştirilmemiş', planlananBitis: null, gorevler: [] })
        ]
      }
    ])
    const yazilar = [1, 2, 3, 4, 5, 6].map((n) => [within(kart(n)).getByRole('img').getAttribute('aria-label'), kart(n).textContent])
    expect(yazilar).toEqual([
      ['Tamamlandı', 'Adım 105.09.2026Görev 8, 9'],
      ['Bekliyor', 'Adım 2Plan: 01.01.2027Görev 2'],
      ['Bekliyor', 'Adım 3Plan: —Görev 15 (uygulanamaz), 17 · Devam ediyor'],
      ['Bekliyor', 'Adım 4Plan: 14.12.2026Görev 4'],
      ['Uygulanamaz', 'U.Y.Adım 5Görev 5'],
      ['Eşleştirilmemiş', '—Adım 6Eşleştirilmemiş']
    ])
    expect([1, 2, 3, 4, 5, 6].map((n) => kart(n).style.border.split(' ')[1])).toEqual(['solid', 'dashed', 'dashed', 'dashed', 'solid', 'dashed'])
    expect(kart(5).style.background).toBe(rgb(RENKLER.pasifZemin))
  })

  it('tamamlanan adımın tarihi yoksa ✔ ile birlikte gri "Tarih girilmedi" (F2-11p)', () => {
    kur([{ no: 1, ad: 'Klinik', tamamlanan: 1, uygulanabilir: 1, yuzde: 100, adimlar: [adim(1, { durum: 'Tamamlandı' })] }])
    expect(within(kart(1)).getByRole('img', { name: 'Tamamlandı' })).toBeTruthy()
    expect(screen.getByText('Tarih girilmedi').style.color).toBe(rgb(RENKLER.yaziIkincil))
    expect(kart(1).textContent).toBe('Adım 1Tarih girilmediGörev 1')
  })

  it('kırmızı yalnızca geciken tarih yazısında; ekranda sarı yok (G2)', () => {
    kur([{ no: 1, ad: 'Klinik', tamamlanan: 0, uygulanabilir: 2, yuzde: 0, adimlar: [adim(1, { gecikmeli: true, planlananBitis: '2026-12-14' }), adim(2, {})] }])
    const kirmizilar = [...document.querySelectorAll<HTMLElement>('*')].filter((o) => o.style.color === rgb(RENKLER.gecikmeKirmizi))
    expect(kirmizilar.map((o) => o.textContent)).toEqual(['Plan: 14.12.2026'])
    const hepsi = renderToStaticMarkup(<MilestoneSeridi tamamlanan={0} uygulanabilir={2} yuzde={0} fazlar={[{ no: 1, ad: 'K', tamamlanan: 0, uygulanabilir: 2, yuzde: 0, adimlar: [adim(1, { gecikmeli: true }), adim(2, { durum: 'Eşleştirilmemiş' }), adim(3, { durum: 'Uygulanamaz' })] }]} />)
    expect(renkSiniflari(hepsi).has('sarı')).toBe(false)
  })

  it('faz şeridinin rengi yalnızca tamamlanan adıma bakıyor; hepsi uygulanamazsa gri ve "U.Y."', () => {
    const faz = (no: number, tamamlanan: number, uygulanabilir: number, yuzde: number | null, adimlar: MilestoneAdimi[] = []) => ({ no, ad: `Faz adı ${no}`, tamamlanan, uygulanabilir, yuzde, adimlar })
    kur([faz(1, 4, 4, 100), faz(2, 2, 3, 67), faz(3, 0, 2, 0, [adim(1, { durum: 'Devam ediyor' })]), faz(4, 0, 0, null)])
    const seritler = [1, 2, 3, 4].map((n) => screen.getByRole('heading', { name: `${n} · Faz adı ${n}` }).parentElement!)
    expect(seritler.map((s) => s.lastChild!.textContent)).toEqual(['✔ Tamamlandı', '%67 · 2 / 3', '%0 · 0 / 2', 'U.Y.'])
    expect(seritler.map((s) => s.style.background)).toEqual([RENKLER.grafit, RENKLER.camgobegi, RENKLER.pasifFaz, RENKLER.pasifFaz].map(rgb))
    expect(screen.getByText(/13 \/ 16 adım · %81/)).toBeTruthy()
  })
})

describe('Etkin Madde kartları (F2-11l)', () => {
  const belge = (durum: 'Var' | 'Yok' | null, belge_no = '', versiyon = '') => ({ durum, belge_no, versiyon })
  const [YOK, BOS] = [belge('Yok', 'eski no', 'v0'), belge(null)]
  const etiketler = (belgeler: UreticiBelgeleri | null) => {
    const { container } = render(<BelgeEtiketleri belgeler={belgeler} onTikla={() => {}} />)
    const s = within(container).getAllByRole('button').map((d) => [d.textContent, d.style.background])
    cleanup()
    return s
  }
  const [YESIL, MAVI, GRI, BEYAZ] = [RENKLER.tamamZemin, RENKLER.suruyorZemin, RENKLER.pasifZemin, RENKLER.beyaz].map(rgb)

  it('DMF ve CEP etiketlerinin yazısı ve rengi (BT-038 kuralları)', () => {
    expect(etiketler({ dmf: belge('Var', 'DMF-1', 'v2'), cep: belge('Var', 'Rev 01'), degerlendirme: 'Uygun' })).toEqual([['DMF: Var · v2 · Uygun', YESIL], ['CEP: Var · Rev 01', YESIL]])
    expect(etiketler({ dmf: belge('Var', '', 'v1'), cep: YOK, degerlendirme: 'İnceleniyor' })).toEqual([['DMF: Var · v1 · İnceleniyor', MAVI], ['CEP: Yok', GRI]])
    expect(etiketler({ dmf: YOK, cep: belge('Var', 'Rev 01'), degerlendirme: 'Uygun' })).toEqual([['DMF: Yok', GRI], ['CEP: Var · Rev 01 · Uygun', YESIL]])
    expect(etiketler({ dmf: BOS, cep: BOS, degerlendirme: 'Uygun' })).toEqual([['DMF: —', GRI], ['CEP: —', GRI]])
    expect(etiketler({ dmf: belge('Var'), cep: belge('Var'), degerlendirme: '' })).toEqual([['DMF: Var', GRI], ['CEP: Var', GRI]])
    expect(etiketler(null)).toEqual([['DMF/CEP: girilmedi', BEYAZ]])
  })

  it('değerlendirmede harf büyüklüğü ve kenar boşluğu fark etmiyor; "Uygun değil" yeşil değil', () => {
    const renk = (degerlendirme: string) => etiketler({ dmf: belge('Var'), cep: YOK, degerlendirme })[0][1]
    expect(['Uygun', ' UYGUN ', 'uygun'].map(renk)).toEqual([YESIL, YESIL, YESIL])
    expect(['İnceleniyor', 'İNCELENİYOR', 'inceleniyor ', 'INCELENIYOR'].map(renk)).toEqual([MAVI, MAVI, MAVI, MAVI])
    expect(['Uygun değil', 'Eksik belge var', 'Uygun mu?'].map(renk)).toEqual([GRI, GRI, GRI])
  })

  const mensei = (ek: Partial<Parameters<typeof MenseiKarti>[0]> = {}) => (
    <MenseiKarti uretici="Üretici A" ulke="Hindistan" etiketler={<BelgeEtiketleri belgeler={null} />} toplamGelen="15 kg + 500 g" acik onAcKapat={() => {}} {...ek}>
      Lot tablosu
    </MenseiKarti>
  )

  it('menşei kartı: başlık, toplam gelen, daraltma ve etikete basma', async () => {
    const onAcKapat = vi.fn()
    const onBelgeTikla = vi.fn()
    const { rerender } = render(mensei({ onAcKapat, etiketler: <BelgeEtiketi gorunus="bagsiz" metin="DMF/CEP: girilmedi" onTikla={onBelgeTikla} /> }))
    expect(screen.getByRole('heading').textContent).toBe('Üretici A·Hindistan')
    expect(screen.getByText('15 kg + 500 g')).toBeTruthy()
    expect(screen.getByText('Lot tablosu')).toBeTruthy()
    expect(dugme('DMF/CEP: girilmedi').title).toBe('DMF / CEP bilgisi') // etiketin açtığı pencerenin adı (F2-11u)
    await userEvent.click(dugme('DMF/CEP: girilmedi'))
    expect(onBelgeTikla).toHaveBeenCalledOnce()
    await userEvent.click(dugme('Üretici A menşeini daralt'))
    expect(onAcKapat).toHaveBeenCalledOnce()
    rerender(mensei({ acik: false }))
    expect(screen.queryByText('Lot tablosu')).toBeNull()
    expect(dugme('Üretici A menşeini genişlet').getAttribute('aria-expanded')).toBe('false')
    // İşlev verilmeyince (bakım modu) etiket, üretici ve ülke basılamaz.
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('üretici ve ülke yerinde düzenleniyor; üretici boş bırakılamıyor; bağlıyken üretici düzenlenmiyor', async () => {
    const kisi = userEvent.setup()
    const onUretici = vi.fn()
    const onUlke = vi.fn()
    const { rerender } = render(mensei({ onUretici, onUlke }))
    await kisi.click(dugme('Ülke: Hindistan'))
    await kisi.keyboard('{Control>}a{/Control}Çin{Enter}')
    expect(onUlke.mock.calls).toEqual([['Çin']])
    expect(document.activeElement).toBe(dugme('Ülke: Hindistan'))
    await kisi.click(dugme('Üretici: Üretici A'))
    await kisi.clear(screen.getByRole('textbox', { name: 'Üretici' }))
    await kisi.keyboard('{Enter}')
    expect(screen.getByRole('alert').textContent).toBe('Bu alan boş bırakılamaz.')
    await kisi.keyboard('Üretici Z{Enter}')
    expect(onUretici.mock.calls).toEqual([['Üretici Z']])
    rerender(mensei({ onUlke, ulke: '' }))
    expect(screen.queryByRole('button', { name: /^Üretici:/ })).toBeNull()
    expect(dugme('Ülke: boş').textContent).toBe('—')
  })

  it('etkin madde kartı adını, düğmelerini ve alanlarını gösteriyor', () => {
    render(
      <EtkinMaddeKarti ad="Madde X" eylemler={<button>+ Menşei ekle</button>}>
        Alanlar
      </EtkinMaddeKarti>
    )
    const k = within(screen.getByRole('region', { name: 'Madde X' }))
    expect(k.getByRole('button', { name: '+ Menşei ekle' })).toBeTruthy()
    expect(k.getByText('Alanlar')).toBeTruthy()
  })

  it('sipariş durumu etiketi: dört durum ve serbest yazı', () => {
    const goster = (durum: string) => {
      const { container } = render(<SiparisDurumuEtiketi durum={durum} />)
      const e = container.firstElementChild as HTMLElement
      cleanup()
      return [e.textContent, e.style.background, e.style.fontStyle]
    }
    expect(['Sipariş edilecek', 'Sipariş edildi', 'Temin edildi', 'İptal', 'Tedarikçide stok yok', 'toString'].map(goster)).toEqual([
      ['Sipariş edilecek', GRI, ''],
      ['Sipariş edildi', MAVI, ''],
      ['Temin edildi', YESIL, ''],
      ['İptal', GRI, ''],
      ['Tedarikçide stok yok', GRI, 'italic'],
      ['toString', GRI, 'italic']
    ])
  })
})
