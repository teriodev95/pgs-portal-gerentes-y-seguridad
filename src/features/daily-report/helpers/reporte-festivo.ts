// Festivos 2026: el martes se cobró como miércoles, así que estos dos miércoles
// se envía el reporte de JUEVES. Fuera de estas fechas no cambia nada.
const MIERCOLES_CON_REPORTE_DE_JUEVES = ['2026-12-23', '2026-12-30']

export function adelantaReporteDeJueves(hoy: Date): boolean {
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return MIERCOLES_CON_REPORTE_DE_JUEVES.includes(`${hoy.getFullYear()}-${mes}-${dia}`)
}
