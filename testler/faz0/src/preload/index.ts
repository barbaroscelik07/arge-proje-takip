import { contextBridge, ipcRenderer } from 'electron'
import { KLASOR_SEC_KANALI, type Faz0Kopru } from '../kopru'

// F0-06: Arayüze yalnızca klasör seçme işlevi açılır; yol seçimi ve klasör açma ana süreçte yapılır.
const kopru: Faz0Kopru = {
  klasorSec: () => ipcRenderer.invoke(KLASOR_SEC_KANALI)
}

contextBridge.exposeInMainWorld('faz0', kopru)
