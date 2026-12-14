import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { ahoraMexico } from '../formato'
import type { Orden } from '../tipos'

interface Llamada { url: string; metodo: string; cuerpo: unknown; encabezados: Record<string, string> }

const perfil = { usuario: 'ana@javsa.mx', nombre: 'Ana López', roles: ['Proveedor'], debeCambiarContrasena: false }
const orden: Orden = {
  id: 5, folioOrden: 'OL-2026-000005', aprobadaEn: '2026-12-14T10:00:00-06:00', fechaRequerida: '2026-12-15', urgente: true,
  unidad: 'T-188', tipoUnidad: 'Sencillo', full: false, plaza: 'México', servicio: 'Lavado y vaporizado químico', motivo: 'Lavado por servicio',
  productoLavar: 'Estireno', horarioNocturno: false, precioSinIva: 4000, iva: 640, total: 4640, etapa: 'por_realizar',
  lavadoRealizadoEn: null, marcadoPorEfm: false, tieneEvidencia: false, recepcionEn: null, objecion: null,
}

/** Servidor falso: «MÉTODO ruta» → [estado, cuerpo]. */
function servidor(rutas: Record<string, [number, unknown]>) {
  const llamadas: Llamada[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const metodo = init?.method ?? 'GET'
    const cuerpo = init?.body instanceof FormData ? init.body : init?.body ? JSON.parse(init.body as string) : undefined
    llamadas.push({ url, metodo, cuerpo, encabezados: (init?.headers ?? {}) as Record<string, string> })
    const r = rutas[`${metodo} ${url}`]
    if (!r) return new Response(JSON.stringify({ mensaje: 'No existe' }), { status: 404 })
    return r[0] === 204 ? new Response(null, { status: 204 }) : new Response(JSON.stringify(r[1]), { status: r[0] })
  }))
  return llamadas
}

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.pushState({}, '', '/')
})

describe('Portal de proveedores', () => {
  it('sin sesión pide usuario y contraseña, y muestra el error del servidor', async () => {
    const llamadas = servidor({
      'GET /api/sesion/yo': [401, {}],
      'POST /api/sesion/iniciar': [401, { mensaje: 'Usuario o contraseña incorrectos.' }],
    })
    render(<App />)
    const u = userEvent.setup()
    await u.type(await screen.findByLabelText(/Usuario/), 'ana@javsa.mx')
    await u.type(screen.getByLabelText('Contraseña'), 'Mala12345x')
    await u.click(screen.getByRole('button', { name: 'Entrar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Usuario o contraseña incorrectos.')
    const post = llamadas.find((l) => l.metodo === 'POST')!
    expect(post.cuerpo).toEqual({ usuario: 'ana@javsa.mx', contrasena: 'Mala12345x' })
    expect(post.encabezados['X-Lavadas-Solicitud']).toBe('1')
  })

  it('activa la cuenta con la liga de la invitación', async () => {
    const llamadas = servidor({ 'GET /api/sesion/yo': [401, {}], 'POST /api/proveedor/activar': [204, null] })
    window.history.pushState({}, '', '/activar?u=ana%40javsa.mx&t=abc%2B1')
    render(<App />)
    const u = userEvent.setup()
    expect(await screen.findByText('ana@javsa.mx')).toBeInTheDocument()
    await u.type(screen.getByLabelText('Nueva contraseña'), 'Proveedor2026x')
    await u.type(screen.getByLabelText('Confirma la contraseña'), 'Proveedor2026y')
    await u.click(screen.getByRole('button', { name: 'Crear contraseña' }))
    expect(screen.getByRole('alert')).toHaveTextContent('no coinciden')
    await u.clear(screen.getByLabelText('Confirma la contraseña'))
    await u.type(screen.getByLabelText('Confirma la contraseña'), 'Proveedor2026x')
    await u.click(screen.getByRole('button', { name: 'Crear contraseña' }))
    expect(await screen.findByText('Contraseña creada')).toBeInTheDocument()
    expect(llamadas.find((l) => l.metodo === 'POST')!.cuerpo).toEqual({ usuario: 'ana@javsa.mx', token: 'abc+1', contrasena: 'Proveedor2026x' })
  })

  it('una liga incompleta no muestra el formulario', async () => {
    servidor({ 'GET /api/sesion/yo': [401, {}] })
    window.history.pushState({}, '', '/activar?u=ana')
    render(<App />)
    expect(await screen.findByText(/La liga está incompleta/)).toBeInTheDocument()
  })

  it('lista las órdenes por etapa, con su PDF, y marca el lavado con evidencia', async () => {
    const recibida = { ...orden, id: 6, folioOrden: 'OL-2026-000006', etapa: 'recibida', lavadoRealizadoEn: '2026-12-13T09:00:00-06:00', recepcionEn: '2026-12-13T12:00:00-06:00', marcadoPorEfm: true }
    const marcada = { ...orden, etapa: 'realizada', lavadoRealizadoEn: '2026-12-14T09:30:00-06:00', tieneEvidencia: true }
    const llamadas = servidor({
      'GET /api/sesion/yo': [200, perfil],
      'GET /api/proveedor/ordenes': [200, [orden, recibida]],
      'POST /api/proveedor/ordenes/5/realizado': [200, marcada],
    })
    render(<App />)
    const u = userEvent.setup()
    expect(await screen.findByText('OL-2026-000005')).toBeInTheDocument()
    expect(screen.queryByText('OL-2026-000006')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver PDF' })).toHaveAttribute('href', '/api/proveedor/ordenes/5/pdf')
    expect(screen.getByRole('button', { name: 'Recibidas (1)' })).toBeInTheDocument()

    await u.click(screen.getByRole('button', { name: 'Marcar lavado realizado' }))
    const foto = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], 'tanque.png', { type: 'image/png' })
    await u.upload(screen.getByLabelText(/Evidencia/), foto)
    await u.click(screen.getByRole('button', { name: 'Confirmar lavado realizado' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Lavado de la orden OL-2026-000005 registrado')
    expect(screen.getByRole('button', { name: 'En revisión (1)' })).toBeInTheDocument()
    const datos = llamadas.find((l) => l.metodo === 'POST')!.cuerpo as FormData
    expect(datos.get('fecha')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
    expect((datos.get('evidencia') as File).name).toBe('tanque.png')

    await u.click(screen.getByRole('button', { name: 'Recibidas (1)' }))
    expect(await screen.findByText('OL-2026-000006')).toBeInTheDocument()
    expect(screen.getByText(/lo registró Excellence Freights/)).toBeInTheDocument()
  })

  it('muestra la objeción de Excellence Freights para volver a marcar', async () => {
    servidor({
      'GET /api/sesion/yo': [200, perfil],
      'GET /api/proveedor/ordenes': [200, [{ ...orden, objecion: 'Quedó residuo en el domo' }]],
    })
    render(<App />)
    expect(await screen.findByText(/objetó el lavado: Quedó residuo en el domo/)).toBeInTheDocument()
  })

  it('muestra los datos del proveedor sin la CLABE completa', async () => {
    servidor({
      'GET /api/sesion/yo': [200, perfil],
      'GET /api/proveedor/yo': [200, {
        proveedor: 'Javsa', usuario: 'ana@javsa.mx', nombre: 'Ana López', razonSocial: 'Javsa SA de CV', rfc: 'JAV010101AB1', plazas: ['México'],
        correosOrdenes: ['ordenes@javsa.mx'], contactoNombre: 'Luis', contactoTelefono: '5555555555', banco: 'BBVA', clabeTerminacion: '1234', correoFacturacion: null,
      }],
    })
    window.history.pushState({}, '', '/datos')
    render(<App />)
    expect(await screen.findByText('Javsa SA de CV')).toBeInTheDocument()
    expect(screen.getByText('•••• 1234')).toBeInTheDocument()
  })
})

describe('Hora de México', () => {
  it('arma el valor del campo con la hora del centro del país', () => {
    expect(ahoraMexico(new Date('2026-12-14T18:05:00Z'))).toBe('2026-12-14T12:05')
  })
})
