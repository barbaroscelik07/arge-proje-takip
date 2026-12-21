import { contextBridge } from 'electron'
import type { ArgeKopru } from '../kopru'

// F2-02: Arayüze açılan köprü. Henüz işlev yok; sonraki adımlar ekler.
const kopru: ArgeKopru = {}
contextBridge.exposeInMainWorld('arge', kopru)
