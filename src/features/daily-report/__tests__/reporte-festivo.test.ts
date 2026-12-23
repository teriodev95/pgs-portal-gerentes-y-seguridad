import { describe, expect, test } from 'bun:test'
import { adelantaReporteDeJueves } from '../helpers/reporte-festivo'

describe('reporte de jueves adelantado por festivo', () => {
  test('solo el 23 y el 30 de diciembre de 2026', () => {
    const dias = Array.from({ length: 60 }, (_, i) => new Date(2026, 11, 1 + i, 7))
    const adelantados = dias.filter(adelantaReporteDeJueves).map((d) => `${d.getMonth() + 1}-${d.getDate()}`)
    expect(adelantados).toEqual(['12-23', '12-30'])
  })
})
