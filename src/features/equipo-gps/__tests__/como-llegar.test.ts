// Hoja «Iniciar navegación»: antes de salir a Google Maps dice de quién es el lugar, qué es, cuándo y si hay duda.
import { describe, expect, it } from 'bun:test'
import { destinoParada, destinoPersona } from '../equipo-gps.helpers'
import type { GerenteEquipo, RecorridoHoy, UbicacionGerente } from '../equipo-gps.types'

const ana: GerenteEquipo = {
  id: 804, nombre: 'ANA LOPEZ', usuario: 'HREH01', gerencia: null, sucursal: 'GERGC', color: null, estado: 'activo', ubicacion: null, puesto: 'Seguridad'
}
const ubicacion = (registrado_at: string, precision_m = 12): UbicacionGerente => ({ lat: 19.04, lon: -98.2, precision_m, bateria: 80, registrado_at })
const AHORA = Date.parse('2026-12-04T17:46:00Z') // 11:46 en México

describe('Cómo llegar: lo que confirma la hoja', () => {
  it('en vivo con señal fresca: hace cuánto y la hora, sin aviso', () => {
    expect(destinoPersona(ana, ubicacion('2026-12-04T17:42:00Z'), true, AHORA)).toEqual({
      lugar: [19.04, -98.2], nombre: 'Ana Lopez', rol: 'Seguridad · GoCash', que: 'En vivo', vivo: true, cuando: 'Hace 4 min · 11:42', aviso: null
    })
  })

  it('vieja o imprecisa: es su última ubicación y se dice sin alarmar', () => {
    const vieja = destinoPersona(ana, ubicacion('2026-12-04T15:40:00Z', 180), true, AHORA)
    expect([vieja.que, vieja.vivo, vieja.cuando, vieja.aviso]).toEqual([
      'Última ubicación', false, 'Hace 2 h · 09:40', 'Puede que ya no esté ahí · ubicación aproximada (±180 m)'
    ])
  })

  it('una parada: cuál, el día, a qué hora llegó y cuánto estuvo', () => {
    const recorrido = { paradas: [{ lat: 19.05, lon: -98.21, inicio: '2026-12-02T17:02:00Z', fin: '2026-12-02T17:25:00Z', segundos: 1380 }, { lat: 19.06, lon: -98.22, inicio: '2026-12-02T18:00:00Z', fin: '2026-12-02T18:10:00Z', segundos: 600 }] } as RecorridoHoy
    const parada = destinoParada(ana, recorrido, 0, '2026-12-02', '2026-12-04')
    expect([parada.lugar, parada.que, parada.cuando, parada.aviso]).toEqual([[19.05, -98.21], 'Parada 1 de 2', 'Mié 2 · llegó 11:02 · estuvo 23 min', null])
  })
})
