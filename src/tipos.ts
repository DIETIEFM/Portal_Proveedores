export interface Perfil {
  usuario: string
  nombre: string
  roles: string[]
  debeCambiarContrasena: boolean
}

export type Etapa = 'por_realizar' | 'realizada' | 'recibida'

/** Una orden tal como la ve el proveedor (el servidor solo manda las suyas). */
export interface Orden {
  id: number
  folioOrden: string
  aprobadaEn: string | null
  fechaRequerida: string
  urgente: boolean
  unidad: string
  tipoUnidad: string
  full: boolean
  plaza: string
  servicio: string
  motivo: string
  productoLavar: string
  horarioNocturno: boolean
  precioSinIva: number
  iva: number
  total: number
  etapa: Etapa
  lavadoRealizadoEn: string | null
  marcadoPorEfm: boolean
  tieneEvidencia: boolean
  recepcionEn: string | null
  /** Motivo con que Excellence Freights objetó el lavado; hay que volver a marcarlo. */
  objecion: string | null
}

export interface DatosProveedor {
  proveedor: string
  usuario: string
  nombre: string
  razonSocial: string | null
  rfc: string | null
  plazas: string[]
  correosOrdenes: string[]
  contactoNombre: string | null
  contactoTelefono: string | null
  banco: string | null
  clabeTerminacion: string | null
  correoFacturacion: string | null
}

export const ETAPAS: Record<Etapa, [string, string]> = {
  por_realizar: ['Por realizar', 'gri'],
  realizada: ['Realizada · en revisión', 'amb'],
  recibida: ['Recibida', 'vrd'],
}
