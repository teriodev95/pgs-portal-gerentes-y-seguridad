import { useCrypt } from './useCrypt'

/**
 * useStorage
 * @param key
 * @returns
 */
export function useStorage<T = unknown>(key: string, encrypted = false) {
  const { decode, encode } = useCrypt<T>()

  function isValidJson(str: string) {
    try {
      JSON.parse(str)
      return true
    } catch (e) {
      return false
    }
  }

  return {
    get: () => {
      const data = localStorage.getItem(`${window.location.host}/${key}`)
      try {
        if (data) {
          return encrypted ? decode(data) : (JSON.parse(data) as T)
        }
        return null
      } catch {
        // Sin el contenido: aquí vive la sesión, con PIN y token.
        console.warn('No se pudo leer lo guardado en', key)
        if (data) return isValidJson(data) ? (JSON.parse(data) as T) : null
        return null
      }
    },
    set: (data: T) => {
      const storeData = encrypted ? encode(data) : JSON.stringify(data)

      localStorage.setItem(`${window.location.host}/${key}`, storeData)

      return storeData
    },
    remove: () => localStorage.removeItem(`${window.location.host}/${key}`)
  }
}
