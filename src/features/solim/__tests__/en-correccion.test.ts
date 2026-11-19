import { describe, expect, test } from 'bun:test'
import { isEnCorreccion, pendienteDeCorregir } from '../constants/solicitudCopy'

const correccion = (instruccion: string | null, motivo: string | null) => ({
  id: 'c1', instruccion, motivo, temas: [], solicitada_por: null, solicitada_at: null, completed_at: null, cancelled_at: null
})

describe('solicitud en corrección', () => {
  test('solo en_correccion bloquea la firma', () => {
    expect(isEnCorreccion('en_correccion')).toBe(true)
    expect(isEnCorreccion('en_vistos_buenos')).toBe(false)
    expect(isEnCorreccion(null)).toBe(false)
  })

  test('qué falta: la instrucción de oficina, luego su motivo, luego el motivo guardado', () => {
    const motivoGuardado = 'Falta: Comprobante de domicilio del aval'
    expect(pendienteDeCorregir({ correccion: correccion('Comprobante de domicilio del aval: ilegible', 'x'), motivo_rechazo: motivoGuardado }))
      .toBe('Comprobante de domicilio del aval: ilegible')
    expect(pendienteDeCorregir({ correccion: correccion(null, 'INE del cliente'), motivo_rechazo: motivoGuardado })).toBe('INE del cliente')
    expect(pendienteDeCorregir({ correccion: null, motivo_rechazo: motivoGuardado })).toBe(motivoGuardado)
    expect(pendienteDeCorregir({ correccion: null, motivo_rechazo: null })).toBeNull()
  })
})
