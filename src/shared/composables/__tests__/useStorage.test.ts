import { afterAll, afterEach, beforeAll, expect, spyOn, test } from 'bun:test'
import { useStorage } from '../useStorage'

const guardado = new Map<string, string>()
const simulados = {
  window: { location: { host: 'pgs' } },
  localStorage: { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v) },
}
const antes = Object.fromEntries(Object.keys(simulados).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
const metodos = ['log', 'info', 'debug', 'warn', 'error'] as const
let espias: ReturnType<typeof spyOn>[] = []

beforeAll(() => {
  Object.entries(simulados).forEach(([k, value]) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true }))
  espias = metodos.map((m) => spyOn(console, m).mockImplementation(() => {}))
})
// Se deja todo como estaba para no afectar a las demás pruebas.
afterAll(() => {
  espias.forEach((e) => e.mockRestore())
  Object.entries(antes).forEach(([k, d]) => (d ? Object.defineProperty(globalThis, k, d) : Reflect.deleteProperty(globalThis, k)))
})
const impreso = () => JSON.stringify(espias.map((e) => e.mock.calls))
afterEach(() => espias.forEach((e) => e.mockClear()))

test('leer la sesión no la imprime en la consola', () => {
  const sesion = useStorage<{ authPin: string }>('app')
  sesion.set({ authPin: '98765' })
  expect(sesion.get()).toEqual({ authPin: '98765' })
  expect(impreso()).not.toContain('98765')
})

test('si lo guardado está dañado avisa sin mostrar el contenido', () => {
  guardado.set('pgs/app', '{"authPin":"98765"')
  expect(useStorage('app').get()).toBeNull()
  expect(impreso()).toContain('No se pudo leer')
  expect(impreso()).not.toContain('98765')
})
