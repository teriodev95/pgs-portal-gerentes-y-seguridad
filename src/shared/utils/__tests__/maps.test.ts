import { describe, expect, it } from 'bun:test'
import { comoLlegarUrl } from '../maps'

describe('Cómo llegar', () => {
  it('arma la ruta en coche de Google Maps hasta el punto', () => {
    expect(comoLlegarUrl(19.0414, -98.2063)).toBe('https://www.google.com/maps/dir/?api=1&destination=19.0414,-98.2063&travelmode=driving')
  })
})
