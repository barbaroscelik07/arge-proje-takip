import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekleyenleriListele, bilgiAlaniDegeri, bolumuOku } from '@arge/veri'
import { KOPRU_KANALLARI, type ArgeKopru, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { sonKayitlariUnut, yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { webdav } from '../../veri/test/yardimci/webdav'
let tmp = ''
beforeEach(() => void (tmp = mkdtempSync(join(tmpdir(), 'arge-iki-'))))
afterEach(() => { webdav.kapat(); rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) })
async function ac(ag: string): Promise<{ k: Kurulum; arge: ArgeKopru; kapat: () => Promise<void> }> {
  sonKayitlariUnut(); oturumdaYazilanlariUnut()
  const m = new Map<string, (...a: unknown[]) => unknown>()
  const k = await kopruyuKur({ handle: (kanal, f) => void m.set(kanal, f as never) }, Promise.resolve({ durum: 'hazır', agYolu: ag, soruldu: false }), join(tmp, 'yerel'), { ozetlerDegisti: () => undefined })
  const arge = Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([ad, kanal]) => [ad, async (...a: unknown[]) => structuredClone(await m.get(kanal)!({}, ...structuredClone(a)))])) as unknown as ArgeKopru
  return { k, arge, kapat: () => kapanistaKaydet(Promise.resolve(k), join(tmp, 'yerel'), 3000) }
}
const ikiKlasor = async (): Promise<[string, string]> => {
  const [e, y] = [join(tmp, 'eski'), join(tmp, 'yeni')]
  for (const x of [e, y]) mkdirSync(x)
  await yeniProje({ agYolu: e, yerelKok: join(tmp, 'baska') }, 'Eski ürün')
  await yeniProje({ agYolu: y, yerelKok: join(tmp, 'baska') }, 'Yeni ürün')
  return [e, y]
}
const agda = async (ag: string): Promise<unknown> => { const s = await bolumuOku(join(ag, 'projeler', 'P-0001'), 'genel'); const v = s.esas!.kayit.veri; return { urun: bilgiAlaniDegeri(v, 'genel', 'urun_adi'), doz: bilgiAlaniDegeri(v, 'genel', 'doz'), dosyalar: readdirSync(join(ag, 'projeler', 'P-0001')).filter((a) => a.startsWith('genel')).length } }
const doz = { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '99 mg' } as const

// MIM-119: baglanti.json başka bir ortak klasörü gösterince eski klasörün yerel bilgileri yeni klasöre karışmamalı.
// Beklenen davranışı ölçer; düzeltme yapılana kadar ikisi de KALIR. main'e birleştirilmez.
it('eski klasöre yazılamayıp bekleyen kayıt yeni klasöre yazılmıyor', async () => {
  const [e, y] = await ikiKlasor()
  const a = await ac(e)
  const kart = (await a.arge.projeKarti('P-0001')) as ProjeKartiVerisi
  webdav.kur(e, { hata: () => 'ENETUNREACH' })
  await a.arge.bilgiDegistir({ kimlik: 'P-0001', dosyalar: kart.dosyalar, islem: doz })
  await a.kapat()
  webdav.kapat()
  expect((await bekleyenleriListele(join(tmp, 'yerel', 'bekleyen'))).bekleyenler.map((b) => b.hedef)).toEqual(['projeler/P-0001'])
  const b = await ac(y)
  await b.k.izleyici.denetle()
  await b.kapat()
  expect(await agda(y)).toEqual({ urun: 'Yeni ürün', doz: null, dosyalar: 1 })
})
it('yeni klasörle açılınca liste ve kart eski klasörün projesini göstermiyor', async () => {
  const [e, y] = await ikiKlasor()
  const a = await ac(e)
  await a.k.okuyucu!.yenile()
  await a.arge.projeKarti('P-0001')
  await a.kapat()
  const b = await ac(y)
  const liste = (await b.arge.ozetler()).map((s) => (s.ozet as { urun_adi: string }).urun_adi)
  const kart = (await b.arge.projeKarti('P-0001', true)) as ProjeKartiVerisi
  await b.kapat()
  expect([liste.includes('Eski ürün'), kart.ust.urunAdi]).toEqual([false, 'Yeni ürün'])
})
