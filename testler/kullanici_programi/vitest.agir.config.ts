import ortak, { AGIR_TESTLER } from './vitest.config'

// F2-34a: Yalnızca ağır kapanış taramaları (npm run test:agir). Ayarlar vitest.config.ts ile aynıdır.
export default { ...ortak, test: { ...ortak.test, include: AGIR_TESTLER, exclude: ['**/node_modules/**'] } }
