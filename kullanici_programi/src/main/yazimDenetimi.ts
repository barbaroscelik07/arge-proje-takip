import type { Session } from 'electron'

// Electron'un yerleşik yazım denetimi, pencere açılınca sözlüğü internetten indirmeye çalışır;
// webPreferences.spellcheck: false bunu durdurmaz. Dil listesi boşaltılınca istek gitmez (Faz 0, F0-01 bulgusu).
// Program, haftalık durum kontrolü dışında internete bağlanmaz.
export function yazimDenetiminiKapat(oturum: Pick<Session, 'setSpellCheckerLanguages' | 'setSpellCheckerEnabled'>): void {
  oturum.setSpellCheckerLanguages([])
  oturum.setSpellCheckerEnabled(false)
}
