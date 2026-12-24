// @vitest-environment jsdom
import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { tabloAlaniDegeri, tabloAlaniniDegistir, type BilgiDosyasiVerisi } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { kaydet, projeOku } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { agda, baskaBilgisayar, bekle, dugmeyeBas, ekraniAc, kartiAc, listeden, listedeYaz, listeyeDon, listeYazisi, olunca, P, program, programiAc, programiKaldir, programKur, soruCikmiyor, soruPenceresi, yavas } from './yardimci/program'

// F2-62: Çakışma penceresi çalışan programda, yavaş ağda. Seçim kaydedildiği halde yeni dosya ağın listesinde geç
// göründüğü için aynı soru yeniden açılıyordu; düğmeler çalışmıyor gibi görünüyordu.
beforeEach(() => programKur().then(() => undefined))
afterEach(programiKaldir)

// Başka bir bilgisayar durumu değiştirir; bu programdaki değişiklik aynı kayda dayanır.
async function baskasiDegistirdi(durum: string): Promise<void> {
  const o = baskaBilgisayar()
  const { genel } = (await projeOku(o, P)).bolumler
  const s = await kaydet(o, { kimlik: P, bolum: 'genel', dayanak: genel.esas!.ad, veri: tabloAlaniniDegistir(genel.esas!.veri as BilgiDosyasiVerisi, 'durum', durum) })
  expect(s.durum).toBe('yazıldı')
}
const secenek = (deger: string): HTMLElement => [...soruPenceresi()!.querySelectorAll('button')].find((b) => b.textContent!.includes(deger))!

describe('çakışma penceresi çalışan programda (F2-62)', { timeout: 60_000 }, () => {
  it.each(['Beklemede', 'İptal edildi'])('Bitti: başka bilgisayar aynı alanı değiştirmiş: soru çıkıyor; "%s" tıklanınca pencere hemen kapanıyor, seçim kaydediliyor, soru geri gelmiyor', async (secilen) => {
    await ekraniAc()
    await baskasiDegistirdi('İptal edildi')
    yavas()
    await listedeYaz('Durum', 'Beklemede') // ekranda "Başlamadı" görünürken
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    expect(soruPenceresi()!.textContent).toMatch(/Sizin değerinizBeklemede.*Diğer değerİptal edildi/)
    fireEvent.click(secenek(secilen))
    await bekle()
    expect(soruPenceresi()).toBeNull()
    await soruCikmiyor()
    await kartiAc()
    await soruCikmiyor()
    expect(listeden('Durum').textContent).toBe(secilen)
    await listeyeDon()
    expect(listeYazisi('Durum')).toBe(secilen)
    const { genel, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), dallar]).toEqual([secilen, []])
  })

  it('Bitti: "Sonra karar ver" denmiş soru, program yeniden açılıp kart açılınca yeniden soruluyor ve yanıtlanıyor', async () => {
    await ekraniAc()
    await baskasiDegistirdi('İptal edildi')
    yavas()
    await listedeYaz('Durum', 'Beklemede')
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    await dugmeyeBas('Sonra karar ver')
    await soruCikmiyor()
    const { o } = program
    document.body.innerHTML = ''
    webdav.kur(o.agYolu)
    await programiAc(o)
    yavas()
    await ekraniAc()
    await kartiAc()
    await olunca(() => expect(soruPenceresi()).not.toBeNull())
    fireEvent.click(secenek('Beklemede'))
    await bekle()
    expect(soruPenceresi()).toBeNull()
    await soruCikmiyor()
    expect(listeden('Durum').textContent).toBe('Beklemede')
    expect((await agda()).dallar).toEqual([])
  })
})
