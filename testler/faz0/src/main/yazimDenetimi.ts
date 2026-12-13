import type { Session } from 'electron'

// Electron'un yerleşik yazım denetimi, pencere açılınca sözlüğü redirector.gvt1.com
// adresinden indirmeye çalışıyor; webPreferences.spellcheck: false bunu durdurmuyor.
// Dil listesi boşaltılınca istek gitmiyor (Linux'ta net-log ile denendi; F0-01, F3 bulgusu).
// Program, haftalık durum kontrolü dışında internete bağlanmaz (KARARLAR 13.12.2026).
export function yazimDenetiminiKapat(
  oturum: Pick<Session, 'setSpellCheckerLanguages' | 'setSpellCheckerEnabled'>
): void {
  oturum.setSpellCheckerLanguages([])
  oturum.setSpellCheckerEnabled(false)
}
