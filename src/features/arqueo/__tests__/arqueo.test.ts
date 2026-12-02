// La diferencia del arqueo se ve en vivo y decide si el motivo es obligatorio:
// tiene que dar lo mismo que calculará Elysia al corte.

import { describe, expect, test } from 'bun:test'
import { aDenominaciones, conceptoDe, evaluar, objetivoDe } from '../utils/arqueo'

describe('evaluación del conteo', () => {
  test('contado igual al esperado es Correcto', () => {
    expect(evaluar(191.33, 191.33)).toMatchObject({ estado: 'correcto', diferencia: 0, texto: 'Correcto' })
  })

  test('de más es sobrante y de menos faltante, con su monto', () => {
    expect(evaluar(1000, 1050.5)).toMatchObject({ estado: 'sobrante', diferencia: 50.5 })
    expect(evaluar(1000, 800)).toMatchObject({ estado: 'faltante', diferencia: -200 })
    expect(evaluar(1000, 800).texto).toContain('200')
  })

  test('los centavos no inventan diferencia por punto flotante', () => {
    // 0.1 + 0.2 !== 0.3 en flotante
    expect(evaluar(0.3, 0.1 + 0.2).estado).toBe('correcto')
    expect(evaluar(191.33, 191.32).diferencia).toBe(-0.01)
  })
})

describe('denominaciones', () => {
  test('se guardan por valor y el billete y la moneda de $20 se suman', () => {
    const mapa = aDenominaciones([
      { value: 1000, quantity: 2 },
      { value: 20, quantity: 3 },
      { value: 20, quantity: 4 },
      { value: 0.5, quantity: 1 }
    ])
    expect(mapa).toEqual({ '1000': 2, '20': 7, '0.5': 1 })
  })
})

describe('textos', () => {
  test('cada sección del desglose nombra su renglón con su propio campo', () => {
    expect(conceptoDe({ cliente: 'ANA', folio: 'F1', monto: 1 })).toBe('ANA')
    expect(conceptoDe({ concepto: 'Oficina', monto: 1 })).toBe('Oficina')
    expect(conceptoDe({ rubro: 'Gasolina', monto: 1 })).toBe('Gasolina')
    expect(conceptoDe({ agencia: 'AGM033', agente: 'LUIS', monto: 1 })).toBe('AGM033 · LUIS')
    expect(conceptoDe({ monto: 1 })).toBe('Sin concepto')
  })

  test('a quién se arqueó', () => {
    expect(objetivoDe({ tipo: 'gerente', gerencia: 'GERDC100', agencia: null })).toBe('Gerente GERDC100')
    expect(objetivoDe({ tipo: 'agente', gerencia: 'GERDC100', agencia: 'AGDC102' })).toBe('Agente AGDC102')
  })
})
