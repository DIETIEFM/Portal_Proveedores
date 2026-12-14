import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, ErrorApi } from '../api'
import { Acceso } from '../componentes/Acceso'

/** El proveedor crea su contraseña con la liga de la invitación (vence y sirve una vez). */
export function Activar() {
  const [parametros] = useSearchParams()
  const usuario = parametros.get('u') ?? ''
  const token = parametros.get('t') ?? ''
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [listo, setListo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErrores([])
    if (contrasena !== confirmacion) {
      setErrores(['Las contraseñas no coinciden.'])
      return
    }
    setEnviando(true)
    try {
      await api('/api/proveedor/activar', { metodo: 'POST', cuerpo: { usuario, token, contrasena } })
      setListo(true)
    } catch (err) {
      setErrores(err instanceof ErrorApi ? [err.message, ...err.detalles] : ['No se pudo guardar la contraseña.'])
    } finally {
      setEnviando(false)
    }
  }

  if (!usuario || !token)
    return (
      <Acceso titulo="Crear contraseña">
        <div className="aviso aviso--error">La liga está incompleta. Ábrela tal como llegó en el correo de invitación.</div>
      </Acceso>
    )

  if (listo)
    return (
      <Acceso titulo="Contraseña creada">
        <p>Listo. Ya puedes entrar con tu usuario <b>{usuario}</b> y la contraseña que acabas de crear.</p>
        <Link className="boton" to="/">Iniciar sesión</Link>
      </Acceso>
    )

  return (
    <Acceso titulo="Crear contraseña">
      <p>Usuario: <b>{usuario}</b></p>
      <form className="formulario" onSubmit={enviar}>
        <label>Nueva contraseña
          <input type="password" autoComplete="new-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)} required />
        </label>
        <label>Confirma la contraseña
          <input type="password" autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} required />
        </label>
        <p className="tenue">Mínimo 10 caracteres, con mayúscula, minúscula y número.</p>
        {errores.length > 0 && <div className="aviso aviso--error" role="alert">{errores.map((m) => <p key={m}>{m}</p>)}</div>}
        <button className="boton" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Crear contraseña'}</button>
      </form>
    </Acceso>
  )
}
