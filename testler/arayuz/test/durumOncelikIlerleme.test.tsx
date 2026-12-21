import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DURUM_GORUNUSLERI, DurumEtiketi, IlerlemeCubugu, OncelikIsareti, RENKLER, type DurumGorunusu } from '../../../ortak/arayuz'
import { renkSinifi, renkSiniflari } from './yardimci/renkSinifi'

const GORUNUSLER = Object.keys(DURUM_GORUNUSLERI) as DurumGorunusu[]
const ONCELIKLER = [1, 2, 3]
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
      for (const oncelik of ONCELIKLER)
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
    expect(birlesim).toBe(GORUNUSLER.length * ONCELIKLER.length * 4)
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

describe('OncelikIsareti (F2-07)', () => {
  it('tabloda yalnızca değer, proje kartında "Öncelik 1" yazıyor', () => {
    expect(renderToStaticMarkup(<OncelikIsareti oncelik={1} />)).toMatch(/title="Öncelik 1".*>1<\/span>$/)
    expect(renderToStaticMarkup(<OncelikIsareti oncelik={1} uzun />)).toMatch(/>Öncelik 1<\/span>$/)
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
