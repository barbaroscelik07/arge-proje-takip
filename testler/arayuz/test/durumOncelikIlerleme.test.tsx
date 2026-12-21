import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  DURUM_GORUNUSLERI,
  DurumEtiketi,
  IlerlemeCubugu,
  ONCELIKLER,
  OncelikIsareti,
  PROJE_DURUMLARI,
  ProjeDurumuEtiketi,
  RENKLER,
  type DurumGorunusu,
  type Oncelik,
  type ProjeDurumu
} from '../../../ortak/arayuz'
import { renkSinifi, renkSiniflari } from './yardimci/renkSinifi'

const GORUNUSLER = Object.keys(DURUM_GORUNUSLERI) as DurumGorunusu[]
const BUTUN_ONCELIKLER: Oncelik[] = [...ONCELIKLER, null]
const DURUMLAR = Object.keys(PROJE_DURUMLARI) as ProjeDurumu[]
const IKILI = [false, true]

describe('renk kuralları (F2-07)', () => {
  it('renk sınıflaması temadaki sarıları, kırmızıyı ve laciverti tanıyor', () => {
    for (const r of [RENKLER.sariZemin, RENKLER.sariCizgi, RENKLER.sariNokta]) expect(renkSinifi(r), r).toBe('sarı')
    expect(renkSinifi(RENKLER.gecikmeKirmizi)).toBe('kırmızı')
    expect(renkSinifi(RENKLER.lacivert)).toBe('lacivert')
    expect(renkSinifi(RENKLER.grafit)).toBe('diğer')
  })

  it('her durum–öncelik birleşiminde sarı ve kırmızı yan yana gelmiyor (G2)', () => {
    let birlesim = 0
    for (const gorunus of GORUNUSLER)
      for (const oncelik of BUTUN_ONCELIKLER)
        for (const uzun of IKILI)
          for (const soluk of IKILI) {
            const siniflar = renkSiniflari(
              renderToStaticMarkup(
                <div>
                  <DurumEtiketi gorunus={gorunus} metin="Durum" />
                  <OncelikIsareti oncelik={oncelik} uzun={uzun} soluk={soluk} />
                  <IlerlemeCubugu ad="Genel ilerleme" tur="genel" yuzde={40} metin="%40" soluk={soluk} />
                  <IlerlemeCubugu ad="PM ilerleme" tur="pm" yuzde={25} metin="4/16" soluk={soluk} />
                </div>
              )
            )
            expect(siniflar.has('sarı') && siniflar.has('kırmızı'), `${gorunus} + öncelik ${oncelik}`).toBe(false)
            birlesim++
          }
    expect(birlesim).toBe(GORUNUSLER.length * BUTUN_ONCELIKLER.length * 4)
  })

  it('sarı kullanan etikette lacivert de var (G3); sarı yalnızca "beklemede" görünüşünde', () => {
    const sarilar = GORUNUSLER.filter((gorunus) => {
      const siniflar = renkSiniflari(renderToStaticMarkup(<DurumEtiketi gorunus={gorunus} metin="Durum" />))
      if (siniflar.has('sarı')) expect(siniflar.has('lacivert'), gorunus).toBe(true)
      return siniflar.has('sarı')
    })
    expect(sarilar).toEqual(['beklemede'])
  })
})

describe('DurumEtiketi (F2-07)', () => {
  it('programın verdiği yazıyı A4 renkleriyle gösteriyor', () => {
    const html = renderToStaticMarkup(<DurumEtiketi gorunus="suruyor" metin="Devam ediyor" />)
    expect(html).toContain('>Devam ediyor</span>')
    expect(html).toContain('background:#E3ECFB;color:#1D4ED8')
    expect(html).toContain('padding:4px 10px')
  })

  it('alçak ve kesik çerçeveli etiketler aynı boyda', () => {
    expect(renderToStaticMarkup(<DurumEtiketi gorunus="tamamlandi" metin="Tamamlandı" alcak />)).toContain('padding:3px 10px')
    const html = renderToStaticMarkup(<DurumEtiketi gorunus="uygulanamaz" metin="Uygulanamaz" alcak />)
    expect(html).toContain('padding:2px 9px')
    expect(html).toContain('border:1px dashed #94A3B8')
  })
})

describe('proje durumları (F2-11b)', () => {
  it('altı durum, TASARIM.md sırasıyla; yalnızca İptal edildi soluk gösteriliyor', () => {
    expect(DURUMLAR).toEqual(['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı', 'Tamamlandı', 'İptal edildi'])
    expect(DURUMLAR.filter((d) => PROJE_DURUMLARI[d].soluk)).toEqual(['İptal edildi'])
  })

  it('görünümler TASARIM.md tablosundaki gibi; hiçbirinde kırmızı yok', () => {
    const beklenen: Record<ProjeDurumu, string[]> = {
      Başlamadı: ['background:#FFFFFF', 'border:1px solid #94A3B8', 'color:#3F4A5C'], // beyaz, gri çerçeve, koyu gri yazı
      'Devam ediyor': ['background:#E3ECFB', 'color:#1D4ED8'], // açık mavi, mavi
      Beklemede: ['background:#FFF1BF', 'color:#0F1B2D'], // sarı, lacivert
      'Yarım kaldı': ['background:#E2E8F0', 'color:#1F2933', 'box-shadow:inset 0 0 0 1px #94A3B8'], // arduvaz, grafit, gri iç çerçeve
      Tamamlandı: ['background:#E3F4EA', 'color:#166534'], // açık yeşil, yeşil
      'İptal edildi': ['background:#EEF1F5', 'color:#3F4A5C'] // açık gri, gri
    }
    for (const durum of DURUMLAR) {
      const html = renderToStaticMarkup(<ProjeDurumuEtiketi durum={durum} />)
      expect(html).toContain(`>${durum}</span>`)
      for (const stil of beklenen[durum]) expect(html, durum).toContain(stil)
      expect(renkSiniflari(html).has('kırmızı'), durum).toBe(false)
    }
  })
})

describe('OncelikIsareti (F2-07, F2-11b)', () => {
  const ciz = (oncelik: Oncelik, ek = {}) => renderToStaticMarkup(<OncelikIsareti oncelik={oncelik} {...ek} />)

  it('tabloda yalnızca değer, proje kartında "Öncelik 1" yazıyor; boş öncelik "Belirlenmedi"', () => {
    expect(ciz(2)).toMatch(/title="Öncelik 2".*>2<\/span>$/)
    expect(ciz(1, { uzun: true })).toMatch(/>Öncelik 1<\/span>$/)
    expect(ciz(null)).toMatch(/title="Öncelik belirlenmedi".*>Belirlenmedi<\/span>$/)
    expect(ciz(null, { uzun: true })).toMatch(/>Öncelik belirlenmedi<\/span>$/)
  })

  it('grafit çerçeveli; yalnızca öncelik 1 dolu grafit ve beyaz yazılı', () => {
    expect(ciz(1)).toContain('border:1.5px solid #1F2933;background:#1F2933;color:#FFFFFF')
    for (const oncelik of [2, 3, 4, 5, null] as const) {
      expect(ciz(oncelik)).toContain('border:1.5px solid #1F2933;color:#1F2933')
      expect(ciz(oncelik)).not.toContain('background')
    }
  })

  it('iptal edilmiş projede öncelik 1 dahil bütün rozetler gri', () => {
    for (const oncelik of BUTUN_ONCELIKLER) {
      expect(ciz(oncelik, { soluk: true })).toContain('border:1.5px solid #94A3B8;color:#5B6576')
      expect(ciz(oncelik, { soluk: true })).not.toContain('#1F2933')
    }
  })
})

describe('IlerlemeCubugu (F2-07)', () => {
  const ciz = (yuzde: number | null, metin?: string) =>
    renderToStaticMarkup(<IlerlemeCubugu ad="PM ilerleme" tur="pm" yuzde={yuzde} metin={metin} />)

  it('yüzde kadar doluyor; yanında programın verdiği yazı var', () => {
    expect(ciz(63, '10/16')).toContain('width:63%;height:100%;background:#22B8CF')
    expect(ciz(63, '10/16')).toContain('aria-valuenow="63"')
    expect(ciz(63, '10/16')).toContain('>10/16</span>')
    expect(ciz(63)).not.toContain('<span')
  })

  it('uygulanabilir görev yoksa çubuk boş, yazı "—"', () => {
    expect(ciz(null, '0/0')).toContain('width:0%')
    expect(ciz(null, '0/0')).toContain('>—</span>')
    expect(ciz(null, '0/0')).not.toContain('aria-valuenow')
  })

  it('aralık dışındaki değer çubuğu taşırmıyor', () => {
    expect(ciz(140)).toContain('width:100%')
    expect(ciz(-5)).toContain('width:0%')
  })
})
