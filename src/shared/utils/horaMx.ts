const TZ_OPERACION = 'America/Mexico_City'

const horaMx = new Intl.DateTimeFormat('es-MX', {
  timeZone: TZ_OPERACION,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

const fechaMx = new Intl.DateTimeFormat('es-MX', {
  timeZone: TZ_OPERACION,
  weekday: 'short',
  day: 'numeric',
  month: 'short'
})

/** Los DATETIME del servidor vienen en UTC; sin zona explícita se leen como UTC, no como hora local. */
function instante(valor: string): Date {
  const iso = valor.includes('T') ? valor : valor.replace(' ', 'T')
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`)
}

/** `2026-12-02T18:05:00Z` -> `12:05`, en la hora de operación (CDMX). */
export function formatHoraMx(valor: string): string {
  return horaMx.format(instante(valor))
}

/** `2026-12-02T18:05:00Z` -> `mié 2 dic`, en la fecha de operación (CDMX). */
export function formatFechaMx(valor: string): string {
  return fechaMx.format(instante(valor)).replace(/[.,]/g, '')
}
