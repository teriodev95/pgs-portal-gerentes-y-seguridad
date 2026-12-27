/**
 * Nivel del cliente: único lugar de su nombre e ícono en PGS, del más bajo al más alto.
 * Los archivos de `public/niveles/` son los mismos de MOX: si cambia uno, se copia aquí.
 */
export const NIVELES: Record<string, { etiqueta: string; icono: string }> = {
  NUEVO: { etiqueta: 'Nuevo', icono: '/niveles/nuevo.svg' },
  NOBEL: { etiqueta: 'Nobel', icono: '/niveles/nobel.svg' },
  VIP: { etiqueta: 'VIP', icono: '/niveles/vip.svg' },
  PREMIUM: { etiqueta: 'Premium', icono: '/niveles/premium.svg' },
  LEAL: { etiqueta: 'Leal', icono: '/niveles/leal.svg' },
  DIAMANTE: { etiqueta: 'Diamante', icono: '/niveles/diamante.svg' },
}

/** Nombre e ícono del nivel como venga de la base; si no es uno de los seis, se deja su texto sin ícono. */
export function nivelDe(texto: string | null | undefined): { etiqueta: string; icono?: string } {
  const limpio = (texto ?? '').trim()
  const clave = limpio.toUpperCase()
  return Object.keys(NIVELES).includes(clave) ? NIVELES[clave]! : { etiqueta: limpio }
}
