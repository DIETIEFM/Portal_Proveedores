import { createContext, useContext } from 'react'
import type { Perfil } from './tipos'

export interface ValorSesion {
  perfil: Perfil | null
  cargando: boolean
  iniciar: (usuario: string, contrasena: string) => Promise<void>
  cerrar: () => Promise<void>
}

export const Contexto = createContext<ValorSesion | null>(null)

export function useSesion(): ValorSesion {
  const v = useContext(Contexto)
  if (!v) throw new Error('useSesion fuera de <Sesion>')
  return v
}
