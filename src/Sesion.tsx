import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from './api'
import type { Perfil } from './tipos'
import { Contexto } from './usarSesion'

/** Sesión del proveedor: la cookie la maneja el servidor; aquí solo se sabe quién entró. */
export function Sesion({ children }: { children: ReactNode }) {
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vigente = true
    api<Perfil>('/api/sesion/yo')
      .then((p) => vigente && setPerfil(p))
      .catch(() => vigente && setPerfil(null))
      .finally(() => vigente && setCargando(false))
    return () => { vigente = false }
  }, [])

  const iniciar = useCallback(async (usuario: string, contrasena: string) => {
    await api('/api/sesion/iniciar', { metodo: 'POST', cuerpo: { usuario, contrasena } })
    setPerfil(await api<Perfil>('/api/sesion/yo'))
  }, [])

  const cerrar = useCallback(async () => {
    try {
      await api('/api/sesion/cerrar', { metodo: 'POST' })
    } finally {
      setPerfil(null)
    }
  }, [])

  const valor = useMemo(() => ({ perfil, cargando, iniciar, cerrar }), [perfil, cargando, iniciar, cerrar])
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}
