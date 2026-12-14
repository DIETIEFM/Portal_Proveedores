import type { ReactNode } from 'react'
import { Logo } from './Logo'

/** Marco de las pantallas sin sesión (iniciar sesión, activar cuenta). */
export function Acceso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="acceso">
      <div className="acceso__marca">
        <Logo />
        <span>Portal de proveedores</span>
      </div>
      <section className="tarjeta acceso__tarjeta">
        <h1>{titulo}</h1>
        {children}
      </section>
    </div>
  )
}
