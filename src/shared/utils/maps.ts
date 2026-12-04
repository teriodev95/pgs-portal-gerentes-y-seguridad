/** Google Maps con la ruta en coche hasta el punto; en el teléfono abre la app de Maps. */
export function comoLlegarUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`
}

export function abrirComoLlegar(lat: number, lng: number): void {
  window.open(comoLlegarUrl(lat, lng), '_blank', 'noopener,noreferrer')
}
