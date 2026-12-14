import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router'
import { Logo } from './componentes/Logo'
import { Activar } from './paginas/Activar'
import { InicioSesion } from './paginas/InicioSesion'
import { MisDatos } from './paginas/MisDatos'
import { MisOrdenes } from './paginas/MisOrdenes'
import { Sesion } from './Sesion'
import { useSesion } from './usarSesion'

function Marco() {
  const { perfil, cargando, cerrar } = useSesion()
  if (cargando) return <p className="cargando">Cargando…</p>
  if (!perfil) return <InicioSesion />
  return (
    <>
      <header className="barra">
        <div className="barra__marca">
          <Logo />
          <span>Portal de proveedores</span>
        </div>
        <nav className="barra__menu">
          <NavLink to="/" end>Mis órdenes</NavLink>
          <NavLink to="/datos">Mis datos</NavLink>
          <button type="button" className="enlace" onClick={() => void cerrar()}>Salir</button>
        </nav>
      </header>
      <main className="contenido">
        <Routes>
          <Route path="/" element={<MisOrdenes />} />
          <Route path="/datos" element={<MisDatos />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Sesion>
        <Routes>
          <Route path="/activar" element={<Activar />} />
          <Route path="*" element={<Marco />} />
        </Routes>
      </Sesion>
    </BrowserRouter>
  )
}
