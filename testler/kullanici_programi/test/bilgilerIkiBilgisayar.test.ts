import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { klasorYapisiniKur } from '@arge/veri'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'

// F2-34: Aynı projenin kartı iki bilgisayarda açıkken Bilgiler sekmesinde düzenleme (gerçek dosyalarla).
let tmp: string
let A: VeriOrtami
let B: VeriOrtami
beforeEach(async () => {
  sonKayitlariUnut()
  oturumdaYazilanlariUnut()
  tmp = mkdtempSync(join(tmpdir(), 'arge-bilgi-'))
  const ag = join(tmp, 'ag')
  mkdirSync(ag)
  await klasorYapisiniKur(ag)
  ;[A, B] = ['A', 'B'].map((ad) => ({ agYolu: ag, yerelKok: join(tmp, ad) }))
  await yeniProje(A, 'Ürün X')
})
afterEach(() => rmSync(tmp, { recursive: true, force: true }))

const kart = async (o: VeriOrtami): Promise<ProjeKartiVerisi> => (await projeKartiniGetir(o, 'P-0001')) as ProjeKartiVerisi
const deger = (k: ProjeKartiVerisi, alan: string): unknown => k.bolumler[0].alanlar.find((a) => a.kimlik === alan)!.deger
async function yaz(o: VeriOrtami, k: ProjeKartiVerisi, alan: string, yeni: string): Promise<void> {
  const oto = new OtomatikKayit({ ...izlenenKayit(o), gecikme: 10, yenidenDeneme: 10 })
  expect(bilgiDegistir(oto, { kimlik: 'P-0001', dosyalar: k.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan, deger: yeni } }).durum).toBe('alındı')
  for (let i = 0; i < 300 && oto.bekleyenDegisiklikVar(); i++) await new Promise((r) => setTimeout(r, 10))
}

it('Farklı alanlar: açık kart çakışmayı bildiriyor, ele alınınca sorusuz birleşiyor ve iki değer de görünüyor', async () => {
  const [ka, kb] = [await kart(A), await kart(B)]
  expect([ka.cakismaVar, kb.cakismaVar]).toEqual([false, false])
  await yaz(A, ka, 'doz', '10 mg')
  await yaz(B, kb, 'proje_kodu', 'PRJ-1') // B, A'nın değişikliğini görmeden yazdı
  expect((await kart(A)).cakismaVar).toBe(true)
  expect(await cakismalariGetir(A, 'P-0001')).toEqual([])
  const son = await kart(A)
  expect([son.cakismaVar, deger(son, 'doz'), deger(son, 'proje_kodu')]).toEqual([false, '10 mg', 'PRJ-1'])
})

it('Aynı alan: başkasının değeri ezilmiyor, çakışma sorusu çıkıyor', async () => {
  const [ka, kb] = [await kart(A), await kart(B)]
  await yaz(A, ka, 'doz', '10 mg')
  await yaz(B, kb, 'doz', '20 mg')
  const [q, ...oteki] = await cakismalariGetir(B, 'P-0001')
  expect(oteki).toEqual([])
  expect(q.alanlar.map((x) => [x.esasDeger, x.dalDeger].sort())).toEqual([['10 mg', '20 mg']])
})
