import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { api, ErrorApi } from '../api'
import { ahoraMexico, dinero, fecha, fechaHora } from '../formato'
import { ETAPAS, type Etapa, type Orden } from '../tipos'

type Filtro = Etapa | 'todas'

/** Órdenes de lavado del proveedor: PDF, marcar el lavado realizado y ver si Excellence Freights lo recibió. */
export function MisOrdenes() {
  const [ordenes, setOrdenes] = useState<Orden[] | null>(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('por_realizar')
  const [busqueda, setBusqueda] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    let vigente = true
    api<Orden[]>('/api/proveedor/ordenes')
      .then((o) => vigente && setOrdenes(o))
      .catch((e) => vigente && setError(e instanceof ErrorApi ? e.message : 'No se pudieron cargar las órdenes.'))
    return () => { vigente = false }
  }, [])

  const conteos = useMemo(() => {
    const c: Record<Filtro, number> = { todas: 0, por_realizar: 0, realizada: 0, recibida: 0 }
    for (const o of ordenes ?? []) { c.todas++; c[o.etapa]++ }
    return c
  }, [ordenes])

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (ordenes ?? []).filter((o) => (filtro === 'todas' || o.etapa === filtro)
      && (!q || o.folioOrden.toLowerCase().includes(q) || o.unidad.toLowerCase().includes(q)))
  }, [ordenes, filtro, busqueda])

  function actualizar(o: Orden) {
    setOrdenes((l) => l?.map((x) => (x.id === o.id ? o : x)) ?? null)
    setAviso(`Lavado de la orden ${o.folioOrden} registrado. Queda en revisión hasta que Excellence Freights confirme la recepción.`)
  }

  if (error) return <div className="aviso aviso--error">{error}</div>
  if (!ordenes) return <p className="cargando">Cargando…</p>

  const filtros: [Filtro, string][] = [['por_realizar', 'Por realizar'], ['realizada', 'En revisión'], ['recibida', 'Recibidas'], ['todas', 'Todas']]
  return (
    <>
      <h1>Mis órdenes</h1>
      <div className="filtros">
        <div className="pestanas" role="group" aria-label="Filtrar por etapa">
          {filtros.map(([f, t]) => (
            <button key={f} type="button" className={filtro === f ? 'pestana pestana--activa' : 'pestana'} aria-pressed={filtro === f} onClick={() => { setFiltro(f); setAviso('') }}>
              {t} ({conteos[f]})
            </button>
          ))}
        </div>
        <input type="search" placeholder="Buscar folio o tanque" aria-label="Buscar folio o tanque" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>
      {aviso && <div className="aviso" role="status">{aviso}</div>}
      {visibles.length === 0 && <div className="vacio">No hay órdenes en esta sección.</div>}
      {visibles.map((o) => <TarjetaOrden key={o.id} o={o} onCambio={actualizar} />)}
    </>
  )
}

function TarjetaOrden({ o, onCambio }: { o: Orden; onCambio: (o: Orden) => void }) {
  const [marcando, setMarcando] = useState(false)
  const [texto, color] = ETAPAS[o.etapa]
  return (
    <article className="tarjeta">
      <div className="orden__encabezado">
        <div>
          <div className="orden__folio">{o.folioOrden}</div>
          <div className="sm">Tanque {o.unidad} · {o.tipoUnidad}{o.full && ' · FULL (2 tanques)'} · {o.plaza}</div>
        </div>
        <div className="chips">
          <span className={`chip chip--${color}`}>{texto}</span>
          {o.urgente && <span className="chip chip--solido">URGENTE</span>}
          {o.horarioNocturno && <span className="chip chip--azl">NOCTURNO</span>}
        </div>
      </div>
      <div className="kv">
        <div><b>Servicio</b>{o.servicio}</div>
        <div><b>Producto a lavar</b>{o.productoLavar}</div>
        <div><b>Fecha requerida</b>{fecha(o.fechaRequerida)}</div>
        <div><b>Importe</b>{dinero(o.precioSinIva)} + IVA {dinero(o.iva)} = <b className="en-linea">{dinero(o.total)}</b></div>
      </div>
      {o.lavadoRealizadoEn && (
        <p className="sm">
          Lavado el {fechaHora(o.lavadoRealizadoEn)}{o.marcadoPorEfm && ' (lo registró Excellence Freights)'}
          {o.recepcionEn && ` · recibido el ${fechaHora(o.recepcionEn)}`}
          {o.tieneEvidencia && <> · <a href={`/api/proveedor/ordenes/${o.id}/evidencia`} target="_blank" rel="noopener">ver evidencia</a></>}
        </p>
      )}
      {o.objecion && o.etapa === 'por_realizar' && (
        <div className="aviso aviso--error">Excellence Freights objetó el lavado: {o.objecion}. Revísalo y vuelve a marcarlo.</div>
      )}
      {marcando ? (
        <MarcarRealizado o={o} onCancelar={() => setMarcando(false)} onListo={(n) => { setMarcando(false); onCambio(n) }} />
      ) : (
        <div className="acciones">
          <a className="boton boton--claro" href={`/api/proveedor/ordenes/${o.id}/pdf`} target="_blank" rel="noopener">Ver PDF</a>
          {o.etapa === 'por_realizar' && <button type="button" className="boton" onClick={() => setMarcando(true)}>Marcar lavado realizado</button>}
        </div>
      )}
    </article>
  )
}

const TIPOS = '.jpg,.jpeg,.png,.pdf'

function MarcarRealizado({ o, onCancelar, onListo }: { o: Orden; onCancelar: () => void; onListo: (o: Orden) => void }) {
  const [cuando, setCuando] = useState(() => ahoraMexico())
  const [archivo, setArchivo] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (archivo && archivo.size > 5 * 1024 * 1024) {
      setError('La evidencia debe pesar menos de 5 MB.')
      return
    }
    const datos = new FormData()
    datos.append('fecha', cuando) // hora de México, como la interpreta el servidor
    if (archivo) datos.append('evidencia', archivo)
    setEnviando(true)
    try {
      onListo(await api<Orden>(`/api/proveedor/ordenes/${o.id}/realizado`, { metodo: 'POST', cuerpo: datos }))
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'No se pudo guardar.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="formulario marcar" onSubmit={enviar}>
      <label>Fecha y hora del lavado (hora del centro de México)
        <input type="datetime-local" value={cuando} max={ahoraMexico()} onChange={(e) => setCuando(e.target.value)} required />
      </label>
      <label>Evidencia (opcional): foto o certificado de lavado, JPG, PNG o PDF de hasta 5 MB
        <input type="file" accept={TIPOS} onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
      </label>
      {error && <div className="aviso aviso--error" role="alert">{error}</div>}
      <div className="acciones">
        <button className="boton" type="submit" disabled={enviando || !cuando}>{enviando ? 'Guardando…' : 'Confirmar lavado realizado'}</button>
        <button className="boton boton--claro" type="button" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  )
}
