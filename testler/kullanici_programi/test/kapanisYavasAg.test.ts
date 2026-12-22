import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bekleyenleriListele, bolumuOku, klasorYapisiniKur } from '@arge/veri'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-24 (DEN-110 (3), D6): Kapanışta değişikliğin yerel klasöre yazılması ağın yanıtını beklemiyor. Ağ klasörü
// altındaki dosya işlemleri yavaş (kapanış süresinden uzun) yanıt veren bir ağ gibi geciktirilir.

const { yavas } = vi.hoisted(() => ({ yavas: { kok: '', ms: 0 } }))
vi.mock('node:fs/promises', async (orijinal) => {
  const m = await orijinal<typeof import('node:fs/promises')>()
  const gecik = async (yol: unknown): Promise<void> => {
    if (yavas.ms > 0 && yavas.kok !== '' && String(yol).startsWith(yavas.kok)) await new Promise((r) => setTimeout(r, yavas.ms))
  }
  const sar =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    async (...a: A): Promise<R> => {
      await gecik(a[0])
      return f(...a)
    }
  const sarili = { ...m, readdir: sar(m.readdir), readFile: sar(m.readFile), writeFile: sar(m.writeFile), open: sar(m.open), stat: sar(m.stat), mkdir: sar(m.mkdir) }
  return { ...sarili, default: sarili }
})

const YAVAS_MS = 1500
const KAPANIS_MS = 400
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('kapanış, ağ yavaş yanıt verirken (DEN-110 (3))', () => {
  let tmp: string
  let ortam: VeriOrtami

  beforeEach(async () => {
    sonKayitlariUnut()
    yavas.ms = 0
    tmp = mkdtempSync(join(tmpdir(), 'arge-yavas-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    let saat = Date.parse('2026-12-22T09:00:00.000Z')
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel'), simdi: () => new Date((saat += 1000)) }
    await yeniProje(ortam)
    yavas.kok = ag
  })

  afterEach(async () => {
    yavas.ms = 0
    await bekle(YAVAS_MS + 200) // süren ağ işleri bitsin
    rmSync(tmp, { recursive: true, force: true })
  })

  it('ağ okumaları kapanış süresinden uzun sürerken değişiklik ve geçmişi bekleyen\\ klasöründe (süren ağ kaydı beklenmiyor)', async () => {
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    const kayit = izlenenKayit(ortam)
    // Başlangıç değerleri (ağ hızlıyken); yerel kopyada da var
    const e0 = (await bolumuOku(klasor, 'tedarik')).esas!.ad
    const e = (await kayit.kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e0, veri: { a: 'A0' } })) as { ad: string }
    const oto = new OtomatikKayit({ ...kayit, gecikme: 10, yenidenDeneme: 10_000 })
    yavas.ms = YAVAS_MS // ağ artık yavaş
    oto.degisiklik({ kimlik: 'P-0001', bolum: 'tedarik', dayanak: e.ad, veri: { a: 'A1' } })
    await bekle(50) // otomatik kayıt başladı, ağın yanıtını bekliyor
    const kurulum = Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(ortam, 'hazır'), otomatik: oto } satisfies Kurulum)
    const t0 = Date.now()
    await kapanistaKaydet(kurulum, ortam.yerelKok, KAPANIS_MS)
    expect(Date.now() - t0).toBeLessThan(KAPANIS_MS)
    const b = (await bekleyenleriListele(join(ortam.yerelKok, 'bekleyen'))).bekleyenler
    expect(b.filter((x) => x.kayit.bolum === 'tedarik').map((x) => x.kayit)).toMatchObject([{ dayanak: [e.ad], veri: { a: 'A1' } }])
    expect(b.filter((x) => x.kayit.bolum === 'gecmis_2026').map((x) => (x.kayit.veri as { girisler: { alan: string; onceki: unknown; yeni: unknown }[] }).girisler.at(-1))).toMatchObject([{ alan: 'a', onceki: 'A0', yeni: 'A1' }])
  })
})
