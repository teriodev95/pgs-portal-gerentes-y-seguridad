// La diferencia del arqueo se ve en vivo y decide si el motivo es obligatorio:
// tiene que dar lo mismo que calculará Elysia al corte.

import { describe, expect, test } from 'bun:test'
import { aDenominaciones, agruparPorSemana, conceptoDe, evaluar, objetivoDe, verDetalle } from '../utils/arqueo'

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

describe('clientes cobrados del agente', () => {
  const cobranza = (detalle: { cliente?: string; concepto?: string; monto: number }[]) => ({ concepto: 'Cobranza de la semana', monto: 0, detalle })

  test('el botón cuenta solo clientes, no el renglón «Sin desglose»', () => {
    expect(verDetalle(cobranza([{ cliente: 'ANA RUIZ', monto: 100 }, { cliente: 'LUIS PEREZ', monto: 50 }, { concepto: 'Sin desglose', monto: 1 }]))).toBe('Ver 2 clientes')
    expect(verDetalle(cobranza([{ cliente: 'ANA RUIZ', monto: 100 }]))).toBe('Ver 1 cliente')
    expect(verDetalle(cobranza([{ concepto: 'Sin desglose', monto: 5 }]))).toBe('Ver detalle')
  })

  test('el renglón «Sin desglose» se nombra por su concepto', () => {
    expect(conceptoDe({ concepto: 'Sin desglose', monto: 5 })).toBe('Sin desglose')
  })
})

describe('historial por semana', () => {
  const arqueo = (id: number, anio: number, semana: number) => ({ id, anio, semana })

  test('agrupa por semana Xpress sin cambiar el orden dentro de cada una', () => {
    const semanas = agruparPorSemana([arqueo(5, 2026, 49), arqueo(4, 2026, 49), arqueo(3, 2026, 48)])
    expect(semanas).toEqual([
      { anio: 2026, semana: 49, arqueos: [arqueo(5, 2026, 49), arqueo(4, 2026, 49)] },
      { anio: 2026, semana: 48, arqueos: [arqueo(3, 2026, 48)] }
    ])
  })

  test('la semana más reciente va arriba, también al cambiar de año', () => {
    const semanas = agruparPorSemana([arqueo(1, 2026, 52), arqueo(2, 2027, 1), arqueo(3, 2026, 52)])
    expect(semanas.map((s) => `${s.semana}-${s.anio}`)).toEqual(['1-2027', '52-2026'])
    expect(semanas[1].arqueos.map((a) => a.id)).toEqual([1, 3])
  })

  test('sin arqueos no hay semanas', () => {
    expect(agruparPorSemana([])).toEqual([])
  })
})
