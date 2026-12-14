/** Error devuelto por la API, siempre con un mensaje en español listo para mostrar. */
export class ErrorApi extends Error {
  readonly estado: number
  readonly detalles: string[]

  constructor(estado: number, mensaje: string, detalles: string[] = []) {
    super(mensaje)
    this.estado = estado
    this.detalles = detalles
  }
}

/**
 * Llama a la API del sistema. Manda la cookie de sesión y el encabezado propio
 * que el servidor exige en las peticiones que cambian datos.
 */
export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  // Un FormData (archivos) lo arma el navegador con su propio Content-Type.
  const esFormulario = opciones.cuerpo instanceof FormData
  const json = opciones.cuerpo !== undefined && !esFormulario
  let respuesta: Response
  try {
    respuesta = await fetch(ruta, {
      method: opciones.metodo ?? 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        'X-Lavadas-Solicitud': '1',
        ...(json ? { 'Content-Type': 'application/json' } : {}),
      },
      body: esFormulario ? (opciones.cuerpo as FormData) : json ? JSON.stringify(opciones.cuerpo) : undefined,
    })
  } catch {
    throw new ErrorApi(0, 'No hay conexión con el servidor. Revisa tu red e intenta de nuevo.')
  }

  if (respuesta.status === 204) return undefined as T

  const texto = await respuesta.text()
  const datos = texto ? JSON.parse(texto) : undefined

  if (!respuesta.ok) {
    const mensaje = datos?.mensaje ?? mensajePorEstado(respuesta.status)
    throw new ErrorApi(respuesta.status, mensaje, datos?.detalles ?? [])
  }
  return datos as T
}

function mensajePorEstado(estado: number): string {
  switch (estado) {
    case 401:
      return 'Tu sesión terminó. Vuelve a iniciar sesión.'
    case 403:
      return 'No tienes permiso para esta acción.'
    case 404:
      return 'No se encontró lo que buscas.'
    default:
      return 'Ocurrió un error en el servidor. Intenta de nuevo.'
  }
}
