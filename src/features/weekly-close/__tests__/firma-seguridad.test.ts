// La firma del auditor es opcional: sin ella el cierre viaja igual que siempre; con ella
// van el auditor y su PIN para que Elysia lo valide.

import { describe, expect, it } from 'bun:test'
import { transformToNewCreateCierre } from '../utils/weeklyCloseHelpers'

const cierre = {
  resumenSemanal: { agencia: 'AGDC101', semana: 49, anio: 2026 },
  ingresosAgente: {},
  egresosAgente: {},
  egresosGerente: {}
} as never

describe('firma de Seguridad en el cierre de agencia', () => {
  it('sin auditor el cuerpo no lleva campos de seguridad', () => {
    const cuerpo = transformToNewCreateCierre(cierre, '', '', 408)
    expect(cuerpo).not.toHaveProperty('seguridad_usuario_id')
    expect(cuerpo).not.toHaveProperty('seguridad_pin')
  })

  it('con auditor van su id y su PIN', () => {
    const auditor = { id: 648, usuario: 'SPP.DEV', nombre: 'Auditor de prueba', puesto: 'Seguridad' }
    const cuerpo = transformToNewCreateCierre(cierre, '', '', 408, '', { auditor, pin: '00000' })
    expect(cuerpo).toMatchObject({ seguridad_usuario_id: 648, seguridad_pin: '00000' })
  })
})
