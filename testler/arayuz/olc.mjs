// Geçici ölçüm (F4-47); PR denetime gitmeden kaldırılır.
import { spawnSync } from 'node:child_process'
for (let i = 0; i < 14; i++) {
  const isit = i % 2 === 1
  const env = { ...process.env, NO_COLOR: '1' }
  if (isit) env.OLCUM_ISIT = '1'
  const r = spawnSync('npx vitest run --disable-console-intercept --reporter=verbose', { shell: true, encoding: 'utf8', env, maxBuffer: 1e9 })
  const l = (r.stdout + r.stderr).split('\n')
  const sayfalar = l.filter((s) => s.includes('OLCUM sayfa'))
  console.log(`== ${i + 1} ${isit ? 'isitmali' : 'isitmasiz'} cikis ${r.status}`)
  console.log(l.filter((s) => s.includes('OLCUM ac')).join(' | '))
  console.log(sayfalar.slice(0, 3).join('\n'))
  console.log(l.filter((s) => /altı kart tek satırda|timed out|Tests  |Duration/.test(s)).join('\n'))
}
