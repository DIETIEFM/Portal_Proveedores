const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const zona = 'America/Mexico_City'

export const dinero = (n: number) => pesos.format(n)

/** «2026-12-15» → «15/12/2026», sin conversión de zona. */
export function fecha(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString('es-MX', { timeZone: zona, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Fecha y hora actuales de México para un campo datetime-local («2026-12-14T09:30»). */
export function ahoraMexico(ahora = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(ahora).map((x) => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}
