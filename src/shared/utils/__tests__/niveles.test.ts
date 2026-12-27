import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { NIVELES, nivelDe } from '../niveles'

test('el nivel se reconoce como venga; lo desconocido se queda en texto', () => {
  expect(nivelDe(' leal ')).toEqual({ etiqueta: 'Leal', icono: '/niveles/leal.svg' })
  expect(nivelDe('ORO')).toEqual({ etiqueta: 'ORO' })
  expect(nivelDe('constructor')).toEqual({ etiqueta: 'constructor' })
  expect(nivelDe(null)).toEqual({ etiqueta: '' })
})

test('cada nivel tiene su ícono', () => {
  for (const { icono } of Object.values(NIVELES)) expect(existsSync(`public${icono}`)).toBe(true)
})
