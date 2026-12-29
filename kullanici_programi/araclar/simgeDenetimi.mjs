// F4-28: Derlenen EXE'nin simgesi onaylı dosyadan mı geliyor (build.yml). Windows, EXE'nin ilk simge grubunu gösterir; gruptaki
// resimler .ico dosyasındakilerle bayt bayt karşılaştırılır.
// Kullanım: node araclar/simgeDenetimi.mjs <exe> <ico>
import { readFileSync } from 'node:fs'
import { NtExecutable, NtExecutableResource, Resource } from 'resedit'

const [exeYolu, icoYolu] = process.argv.slice(2)
const ico = readFileSync(icoYolu)
// .ico: 6 baytlık başlık, resim başına 16 baytlık satır (boyu ve yeri).
const beklenen = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => {
  const satir = 6 + 16 * i
  const yer = ico.readUInt32LE(satir + 12)
  return { boy: ico[satir] || 256, veri: ico.subarray(yer, yer + ico.readUInt32LE(satir + 8)) }
})
const { entries } = NtExecutableResource.from(NtExecutable.from(readFileSync(exeYolu), { ignoreCert: true }))
const [grup] = Resource.IconGroupEntry.fromEntries(entries)
const resimler = (grup?.icons ?? []).map((i) => Buffer.from(entries.find((e) => e.type === 3 && e.id === i.iconID)?.bin ?? []))
const eksik = beklenen.filter((b) => !resimler.some((r) => r.equals(b.veri)))
if (beklenen.length === 0 || eksik.length > 0 || resimler.length !== beklenen.length) {
  console.error(`EXE'nin simgesi ${icoYolu} dosyasından gelmiyor: ${resimler.length} resim var, eksik boylar: ${eksik.map((e) => e.boy).join(', ') || 'yok'}.`)
  process.exit(1)
}
console.log(`EXE'nin simgesi doğru: ${beklenen.map((b) => b.boy).join(', ')}`)
