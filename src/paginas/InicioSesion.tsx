import { useState, type FormEvent } from 'react'
import { ErrorApi } from '../api'
import { Acceso } from '../componentes/Acceso'
import { useSesion } from '../usarSesion'

export function InicioSesion() {
  const { iniciar } = useSesion()
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setEnviando(true)
    try {
      await iniciar(usuario.trim(), contrasena)
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'No se pudo iniciar sesión.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Acceso titulo="Iniciar sesión">
      <form className="formulario" onSubmit={enviar}>
        <label>Usuario (tu correo)
          <input type="email" autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} required />
        </label>
        <label>Contraseña
          <input type="password" autoComplete="current-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} required />
        </label>
        {error && <div className="aviso aviso--error" role="alert">{error}</div>}
        <button className="boton" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p className="tenue">
        ¿No tienes acceso u olvidaste tu contraseña? Pide a Excellence Freights que te envíe una nueva invitación.
      </p>
    </Acceso>
  )
}
