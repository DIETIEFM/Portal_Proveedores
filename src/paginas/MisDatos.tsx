import { useEffect, useState, type FormEvent } from 'react'
import { api, ErrorApi } from '../api'
import type { DatosProveedor } from '../tipos'

function Dato({ titulo, valor }: { titulo: string; valor: string | null | undefined }) {
  return (
    <div>
      <dt>{titulo}</dt>
      <dd>{valor || <span className="tenue">Sin capturar</span>}</dd>
    </div>
  )
}

/** Datos del proveedor tal como los tiene Excellence Freights (solo lectura en esta fase) y cambio de contraseña. */
export function MisDatos() {
  const [d, setD] = useState<DatosProveedor | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let vigente = true
    api<DatosProveedor>('/api/proveedor/yo')
      .then((x) => vigente && setD(x))
      .catch((e) => vigente && setError(e instanceof ErrorApi ? e.message : 'No se pudieron cargar tus datos.'))
    return () => { vigente = false }
  }, [])

  if (error) return <div className="aviso aviso--error">{error}</div>
  if (!d) return <p className="cargando">Cargando…</p>
  return (
    <>
      <h1>{d.proveedor}</h1>
      <section className="tarjeta">
        <h2>Datos registrados</h2>
        <dl className="datos">
          <Dato titulo="Razón social" valor={d.razonSocial} />
          <Dato titulo="RFC" valor={d.rfc} />
          <Dato titulo="Plazas" valor={d.plazas.join(', ')} />
          <Dato titulo="Correos que reciben las órdenes" valor={d.correosOrdenes.join('; ')} />
          <Dato titulo="Contacto operativo" valor={[d.contactoNombre, d.contactoTelefono].filter(Boolean).join(' · ')} />
          <Dato titulo="Banco" valor={d.banco} />
          <Dato titulo="CLABE" valor={d.clabeTerminacion && `•••• ${d.clabeTerminacion}`} />
          <Dato titulo="Correo de facturación" valor={d.correoFacturacion} />
        </dl>
        <p className="tenue">Si algún dato cambió, avisa a Excellence Freights. Pronto podrás solicitar el cambio desde aquí.</p>
      </section>
      <CambiarContrasena usuario={d.usuario} />
    </>
  )
}

function CambiarContrasena({ usuario }: { usuario: string }) {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [errores, setErrores] = useState<string[]>([])
  const [listo, setListo] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErrores([])
    setListo(false)
    if (nueva !== confirmacion) {
      setErrores(['Las contraseñas nuevas no coinciden.'])
      return
    }
    setEnviando(true)
    try {
      await api('/api/sesion/cambiar-contrasena', { metodo: 'POST', cuerpo: { actual, nueva } })
      setActual(''); setNueva(''); setConfirmacion('')
      setListo(true)
    } catch (err) {
      setErrores(err instanceof ErrorApi ? [err.message, ...err.detalles] : ['No se pudo cambiar la contraseña.'])
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="tarjeta">
      <h2>Cambiar contraseña</h2>
      <p className="tenue">Usuario: {usuario}</p>
      <form className="formulario" onSubmit={enviar}>
        <input type="email" autoComplete="username" value={usuario} readOnly hidden />
        <label>Contraseña actual
          <input type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} required />
        </label>
        <label>Nueva contraseña
          <input type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} required />
        </label>
        <label>Confirma la nueva contraseña
          <input type="password" autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)} required />
        </label>
        {errores.length > 0 && <div className="aviso aviso--error" role="alert">{errores.map((m) => <p key={m}>{m}</p>)}</div>}
        {listo && <div className="aviso" role="status">Contraseña cambiada.</div>}
        <div className="acciones">
          <button className="boton" type="submit" disabled={enviando}>{enviando ? 'Guardando…' : 'Cambiar contraseña'}</button>
        </div>
      </form>
    </section>
  )
}
