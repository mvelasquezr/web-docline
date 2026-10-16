import { useEffect, useState } from 'react'
import {
  Card,
  CardHead,
  Badge,
  CampoTelefono,
  InfoBanner,
  Btn,
  Select,
  Field,
  Input,
  SectionTitle,
} from '@/components/docline-ui'
import { Icon } from '@/components/Icon'
import {
  getConfigInscripcion,
  getBusquedaInscripcion,
  getSecciones,
  postInscribir,
  getBancos,
  postPagoInscripcion,
  ERRORES_INSCRIPCION,
  PRECIO_INSCRIPCION_USD,
  CUENTA_UNEM,
  type ConfigInscripcion,
  type DatosInscripcion,
  type AsignaturaInscrita,
  type AsignaturaDisponible,
  type Banco,
} from '@/lib/inscripcion'
import { mensajeDeError } from '@/lib/parseError'
import { useTasaCambio } from '@/lib/useTasaCambio'

// ────────────────────────────── helpers ──────────────────────────────

function esError(v: unknown): v is string {
  return typeof v === 'string' || typeof v === 'number'
}

function mensajeError(codigo: string): string {
  return ERRORES_INSCRIPCION[codigo] ?? `Error desconocido (${codigo})`
}

// ────────────────────────────── sub-componentes ──────────────────────────────

function Cita({ config }: { config: ConfigInscripcion }) {
  return (
    <div className="info-banner" style={{ marginBottom: '1.4rem' }}>
      <Icon name="clock" size={18} />
      <span>
        Período de inscripción activo · Cita: <strong>{config.hora}</strong> –{' '}
        <strong>{config.horafin}</strong>
      </span>
    </div>
  )
}

function TrayTri({
  trayecto,
  trimestre,
}: {
  trayecto?: string | number
  trimestre?: string | number
}) {
  return (
    <div className="stat-row" style={{ marginBottom: '1.4rem' }}>
      <div className="stat">
        <div className="label">
          <Icon name="bookmark" size={13} /> Trayecto
        </div>
        <div className="value" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
          {trayecto ?? '—'}
        </div>
      </div>
      <div className="stat">
        <div className="label">
          <Icon name="calendar" size={13} /> Trimestre
        </div>
        <div className="value" style={{ fontSize: '1.15rem', marginTop: '0.3rem' }}>
          {trimestre ?? '—'}
        </div>
      </div>
    </div>
  )
}

function BotonCopiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false)
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 1500)
    } catch {
      // Sin permiso de portapapeles: el usuario siempre puede copiar a mano.
    }
  }
  return (
    <button
      type="button"
      onClick={copiar}
      title="Copiar"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '1.4rem',
        height: '1.4rem',
        border: 'none',
        background: 'transparent',
        padding: 0,
        cursor: 'pointer',
        color: copiado ? 'var(--primary)' : 'var(--muted-foreground)',
      }}
    >
      <Icon name={copiado ? 'check' : 'clipboard'} size={14} />
    </button>
  )
}

// ────────────────────────────── componente principal ──────────────────────────────

export function Inscripcion() {
  const [config, setConfig] = useState<ConfigInscripcion | null | 'loading'>('loading')
  const [datos, setDatos] = useState<DatosInscripcion | string | null>(null)
  const [errorDatos, setErrorDatos] = useState('')

  // Selección de sección
  const [secciones, setSecciones] = useState<{ seccion: string | number }[] | null>(null)
  const [seccionElegida, setSeccionElegida] = useState('')
  const [unidadesParaInscribir, setUnidadesParaInscribir] = useState('')
  const [cargandoSec, setCargandoSec] = useState(false)
  const [errorSec, setErrorSec] = useState('')

  // Inscripción
  const [inscribiendo, setInscribiendo] = useState(false)
  const [errorIns, setErrorIns] = useState('')
  const [successIns, setSuccessIns] = useState('')

  // Pago
  const [bancos, setBancos] = useState<Banco[]>([])
  const [pago, setPago] = useState({
    num_comprobante_pago: '',
    pago_monto: '',
    pago_banco_origen: '',
    pago_banco_destino: '',
    pago_fecha: '',
    pago_tlf: '',
  })
  const [errorPago, setErrorPago] = useState('')
  const [pagoRegistrado, setPagoRegistrado] = useState(false)
  const tasaCambio = useTasaCambio()
  const precioBs = tasaCambio.tasa ? PRECIO_INSCRIPCION_USD * tasaCambio.tasa.promedio : null

  // ── carga config ──
  useEffect(() => {
    let vivo = true
    getConfigInscripcion()
      .then((c) => vivo && setConfig(c))
      .catch(() => vivo && setConfig(null))
    return () => {
      vivo = false
    }
  }, [])

  // ── carga datos cuando config es activa ──
  useEffect(() => {
    if (!config || config === 'loading') return
    let vivo = true
    getBusquedaInscripcion()
      .then((d) => {
        if (!vivo) return
        if (typeof d === 'string') {
          setErrorDatos(mensajeError(d))
        } else {
          setDatos(d)
        }
      })
      .catch((e) => vivo && setErrorDatos(mensajeDeError(e, 'No se pudo cargar la inscripción.')))
    return () => {
      vivo = false
    }
  }, [config])

  // ── auxiliares ──
  const datosObj = datos && !esError(datos) ? datos : null
  const yaInscrito = datosObj && Number(datosObj.inscrito?.[0]?.creditosi_inscripcion ?? 0) > 0
  const asigRef: AsignaturaInscrita[] | AsignaturaDisponible[] = yaInscrito
    ? datosObj.inscrito
    : (datosObj?.asig ?? [])
  const primera = asigRef[0]
  const trayecto = primera ? (primera as AsignaturaInscrita).cod_trayectopnf : undefined
  const trimestre = primera ? primera.cod_trimestrepnf : undefined

  // ── cargar bancos cuando hay datos de estudiante ──
  useEffect(() => {
    if (!datos || typeof datos === 'string') return
    getBancos()
      .then(setBancos)
      .catch(() => {})
  }, [datos])

  // ── el banco destino siempre es Banco de Venezuela: se fija solo, sin selector ──
  // (por si el catálogo de bancos llega después de abrir el formulario de pago; el setState
  // va dentro de .then, nunca síncrono dentro del efecto, igual que en Expediente.tsx)
  const bancoDestino = bancos.find((b) => /banco de venezuela/i.test(b.nombre))
  useEffect(() => {
    if (!bancoDestino) return
    let vivo = true
    void Promise.resolve().then(() => {
      if (!vivo) return
      setPago((p) =>
        p.pago_banco_destino ? p : { ...p, pago_banco_destino: String(bancoDestino.cod_banco) }
      )
    })
    return () => {
      vivo = false
    }
  }, [bancoDestino])

  // ── autorrellena "Monto" con el equivalente en Bs si todavía está vacío ──
  // (por si la tasa BCV llega después de abrir el formulario de pago)
  useEffect(() => {
    if (precioBs == null) return
    let vivo = true
    void Promise.resolve().then(() => {
      if (!vivo) return
      setPago((p) => (p.pago_monto ? p : { ...p, pago_monto: precioBs.toFixed(2) }))
    })
    return () => {
      vivo = false
    }
  }, [precioBs])

  async function abrirSecciones(unidades: string) {
    if (!datosObj) return
    setCargandoSec(true)
    setErrorSec('')
    setErrorIns('')
    setSuccessIns('')
    setSecciones(null)
    setUnidadesParaInscribir(unidades)
    setPago({
      num_comprobante_pago: '',
      pago_monto: precioBs != null ? precioBs.toFixed(2) : '',
      pago_banco_origen: '',
      pago_banco_destino: bancoDestino ? String(bancoDestino.cod_banco) : '',
      pago_fecha: '',
      pago_tlf: '',
    })
    setErrorPago('')
    setPagoRegistrado(false)
    try {
      const res = await getSecciones({
        plan: datosObj.cod_plan,
        unidad: unidades,
        periodo: String(datosObj.cod_per_academico),
        sede: String(datosObj.cod_sede),
        mencion: datosObj.cod_mencion ? String(datosObj.cod_mencion) : undefined,
      })
      if (res === '0') {
        setErrorSec('No hay cupos disponibles en las secciones para esta unidad curricular.')
      } else {
        setSecciones(res)
        setSeccionElegida(String(res[0]?.seccion ?? ''))
      }
    } catch (e) {
      setErrorSec(mensajeDeError(e, 'Error al consultar secciones.'))
    } finally {
      setCargandoSec(false)
    }
  }

  function handleClickAsig(fila: AsignaturaDisponible) {
    if (!datosObj) return
    const modo = Number(datosObj.modo)
    if (modo === 2) {
      // tutoría: inscribir materia individual
      void abrirSecciones(fila.cod_uni_cirricularpnf)
    } else {
      // regular: lote completo
      const todos = datosObj.asig.map((a) => a.cod_uni_cirricularpnf).join(',')
      void abrirSecciones(todos)
    }
  }

  function validarPago(): string {
    if (!/^\d+$/.test(pago.num_comprobante_pago))
      return 'El número de comprobante debe contener solo dígitos.'
    if (!pago.pago_monto || isNaN(Number(pago.pago_monto)) || Number(pago.pago_monto) <= 0)
      return 'Ingrese un monto válido mayor a cero.'
    if (!pago.pago_banco_origen) return 'Seleccione el banco origen.'
    if (!pago.pago_banco_destino) return 'Seleccione el banco destino.'
    if (!pago.pago_fecha) return 'Ingrese la fecha del pago.'
    if (!/^\d{11}$/.test(pago.pago_tlf)) return 'Indique el código y los 7 dígitos del teléfono.'
    return ''
  }

  const MSGS_INS: Record<string, string> = {
    '0': 'Sin cupos disponibles para la sección seleccionada.',
    '1': 'Error al procesar la inscripción.',
    '2': 'Excede el límite de materias permitidas.',
    '-6': ERRORES_INSCRIPCION['-6'],
    '-7': ERRORES_INSCRIPCION['-7'],
  }

  async function confirmarInscripcion() {
    if (!datosObj || !seccionElegida) return

    const errPago = validarPago()
    if (errPago) {
      setErrorPago(errPago)
      return
    }

    setInscribiendo(true)
    setErrorIns('')
    setErrorPago('')
    setSuccessIns('')
    try {
      // ── Paso 1: Registrar pago (skip si ya fue registrado en intento previo) ──
      if (!pagoRegistrado) {
        const pagoRes = await postPagoInscripcion({
          num_comprobante_pago: pago.num_comprobante_pago,
          pago_monto: pago.pago_monto,
          pago_banco_origen: Number(pago.pago_banco_origen),
          pago_banco_destino: Number(pago.pago_banco_destino),
          pago_fecha: pago.pago_fecha,
          pago_tlf: pago.pago_tlf,
          plan: datosObj.cod_plan,
          periodo: String(datosObj.cod_per_academico),
          sede: String(datosObj.cod_sede),
          trayecto: trayecto !== undefined ? Number(trayecto) : 0,
          trimestre: trimestre !== undefined ? Number(trimestre) : 0,
        })
        if (typeof pagoRes === 'string') {
          setErrorPago(pagoRes)
          return
        }
        setPagoRegistrado(true)
      }

      // ── Paso 2: Registrar inscripción ──
      const res = await postInscribir({
        plan: datosObj.cod_plan,
        unidadSec: `${seccionElegida};${unidadesParaInscribir}`,
        periodo: String(datosObj.cod_per_academico),
        sede: String(datosObj.cod_sede),
        mencion: datosObj.cod_mencion ? String(datosObj.cod_mencion) : undefined,
        valor: datosObj.inscrito.length,
        ci: datosObj.ced_estudiante,
      })

      if (typeof res === 'string') {
        setErrorIns(
          (MSGS_INS[res] ?? `Error en la inscripción (código ${res}).`) +
            ' El pago ya fue registrado — no se volverá a cobrar.'
        )
      } else {
        setSecciones(null)
        setUnidadesParaInscribir('')
        if (res !== null && res.length > 0) {
          const n = res.length
          setSuccessIns(
            `Inscripción registrada · ${n} materia${n !== 1 ? 's' : ''} inscrita${n !== 1 ? 's' : ''}.`
          )
        } else {
          setErrorIns('La inscripción fue procesada pero no se registraron materias nuevas.')
        }
        const actualizados = await getBusquedaInscripcion()
        if (actualizados && typeof actualizados !== 'string') {
          setDatos(actualizados)
        }
      }
    } catch (e) {
      setErrorIns(mensajeDeError(e, 'Error al procesar.'))
    } finally {
      setInscribiendo(false)
    }
  }

  // ────────── render ──────────

  if (config === 'loading') {
    return (
      <div className="fade-in">
        <div className="page-head">
          <h1>Inscripción de asignaturas</h1>
        </div>
        <div className="empty" style={{ marginTop: '3rem' }}>
          <Icon name="clock" size={32} />
          <div>Verificando período de inscripción…</div>
        </div>
      </div>
    )
  }

  return (
    <div className="fade-in">
      <div className="page-head">
        <h1>Inscripción de asignaturas</h1>
        <p>
          {config
            ? 'Período de inscripción activo. Selecciona tus asignaturas.'
            : 'Consulta tu carga académica para el período actual.'}
        </p>
      </div>

      {/* Cita / horario */}
      {config && <Cita config={config} />}

      {/* Sin período activo y sin datos: banner informativo */}
      {!config && !datosObj && !errorDatos && (
        <InfoBanner icon="info">
          No hay un período de inscripción activo en este momento.
        </InfoBanner>
      )}

      {/* Error de datos (códigos de error de BusquedaInsDocline) */}
      {errorDatos && (
        <div
          className="info-banner"
          style={{ color: 'var(--destructive)', marginBottom: '1.4rem' }}
        >
          <Icon name="info" size={18} />
          {errorDatos}
        </div>
      )}

      {datosObj && (
        <>
          {/* Trayecto y trimestre */}
          <TrayTri trayecto={trayecto} trimestre={trimestre} />

          {/* Banner de éxito de inscripción */}
          {successIns && (
            <div
              className="info-banner"
              style={{ color: 'var(--success, #16a34a)', marginBottom: '1.4rem' }}
            >
              <Icon name="check" size={18} />
              {successIns}
            </div>
          )}

          {/* Error de inscripción fuera del selector (ej. rollback sin cupo ya cerrado) */}
          {errorIns && !secciones && !cargandoSec && (
            <div
              className="info-banner"
              style={{ color: 'var(--destructive)', marginBottom: '1.4rem' }}
            >
              <Icon name="info" size={18} />
              {errorIns}
            </div>
          )}

          {/* Estado de inscripción */}
          <div
            style={{
              marginBottom: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
            }}
          >
            <Badge variant={yaInscrito ? 'success' : 'warning'} dot>
              {yaInscrito ? 'Inscrito' : 'No inscrito'}
            </Badge>
            <span style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)' }}>
              Período: {datosObj.per_academicopnf}
            </span>
          </div>

          {/* Selector de sección (aparece cuando se cargan secciones) */}
          {(secciones || cargandoSec || errorSec) && !yaInscrito && (
            <Card style={{ marginBottom: '1.4rem' }}>
              <CardHead
                title="Seleccionar sección"
                desc="Elige la sección en la que deseas inscribirte."
              />
              <div style={{ padding: '0 1.2rem 1.2rem' }}>
                {cargandoSec && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      color: 'var(--muted-foreground)',
                    }}
                  >
                    <Icon name="clock" size={16} /> Buscando secciones disponibles…
                  </div>
                )}
                {errorSec && (
                  <div style={{ color: 'var(--destructive)', marginBottom: '0.8rem' }}>
                    {errorSec}
                  </div>
                )}
                {secciones && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: '1 1 160px' }}>
                        <label
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--muted-foreground)',
                            display: 'block',
                            marginBottom: '0.3rem',
                          }}
                        >
                          Sección
                        </label>
                        <Select
                          value={seccionElegida}
                          onChange={(e) => setSeccionElegida(e.target.value)}
                        >
                          {secciones.map((s) => (
                            <option key={s.seccion} value={String(s.seccion)}>
                              Sección {s.seccion}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>

                    {/* ── Monto a pagar (informativo, tasa BCV) ── */}
                    <div
                      style={{
                        marginTop: '1.2rem',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        padding: '1rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.5rem',
                      }}
                    >
                      <SectionTitle>Monto a pagar</SectionTitle>
                      {tasaCambio.cargando ? (
                        <p style={{ fontSize: '0.85rem', color: 'var(--muted-foreground)' }}>
                          Consultando la tasa BCV del día…
                        </p>
                      ) : tasaCambio.tasa && precioBs != null ? (
                        <p style={{ fontSize: '0.85rem' }}>
                          <strong>${PRECIO_INSCRIPCION_USD.toFixed(2)}</strong> ≈{' '}
                          <strong>Bs {precioBs.toFixed(2)}</strong>{' '}
                          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
                            (tasa BCV oficial: Bs {tasaCambio.tasa.promedio.toFixed(4)} —{' '}
                            {new Date(tasaCambio.tasa.fechaActualizacion).toLocaleDateString(
                              'es-VE'
                            )}
                            )
                          </span>
                        </p>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span style={{ fontSize: '0.85rem', color: 'var(--destructive)' }}>
                            {tasaCambio.error || 'No se pudo obtener la tasa BCV.'}
                          </span>
                          <Btn variant="outline" size="sm" onClick={tasaCambio.recargar}>
                            Reintentar
                          </Btn>
                        </div>
                      )}
                      <p style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)' }}>
                        Este monto es informativo. Registre en «Monto» el valor exacto de su
                        comprobante bancario.
                      </p>
                    </div>

                    {/* ── Cuenta receptora de la UNEM ── */}
                    <div
                      style={{
                        marginTop: '0.9rem',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        padding: '1rem',
                      }}
                    >
                      <SectionTitle icon="building">Cuenta receptora de la UNEM</SectionTitle>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '0.6rem',
                          marginTop: '0.6rem',
                          fontSize: '0.85rem',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                            Banco
                          </div>
                          <div style={{ fontWeight: 600 }}>{CUENTA_UNEM.banco}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                            Cuenta
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontWeight: 600,
                            }}
                          >
                            {CUENTA_UNEM.cuenta} <BotonCopiar texto={CUENTA_UNEM.cuenta} />
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--muted-foreground)' }}>
                            RIF
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontWeight: 600,
                            }}
                          >
                            {CUENTA_UNEM.rif} <BotonCopiar texto={CUENTA_UNEM.rif} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── Datos de pago ── */}
                    <div
                      style={{
                        marginTop: '1.2rem',
                        borderTop: '1px solid var(--border)',
                        paddingTop: '1.2rem',
                      }}
                    >
                      <p
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          marginBottom: '0.8rem',
                          color: 'var(--muted-foreground)',
                        }}
                      >
                        Datos de pago
                      </p>
                      <div
                        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}
                      >
                        <Field label="Banco origen" required>
                          <Select
                            value={pago.pago_banco_origen}
                            onChange={(e) =>
                              setPago((p) => ({ ...p, pago_banco_origen: e.target.value }))
                            }
                          >
                            <option value="">Seleccionar…</option>
                            {bancos.map((b) => (
                              <option key={b.cod_banco} value={b.cod_banco}>
                                {b.nombre}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="N° de comprobante / referencia" required>
                          <Input
                            value={pago.num_comprobante_pago}
                            inputMode="numeric"
                            maxLength={60}
                            onChange={(e) =>
                              setPago((p) => ({
                                ...p,
                                num_comprobante_pago: e.target.value.replace(/\D/g, ''),
                              }))
                            }
                          />
                        </Field>
                        <Field label="Monto" required>
                          <Input
                            value={pago.pago_monto}
                            placeholder="0.00"
                            inputMode="decimal"
                            onChange={(e) => {
                              const v = e.target.value
                                .replace(/[^\d.]/g, '')
                                .replace(/^(\d*\.?\d*).*$/, '$1')
                              setPago((p) => ({ ...p, pago_monto: v }))
                            }}
                          />
                        </Field>
                        <Field label="Fecha del pago" required>
                          <Input
                            type="date"
                            value={pago.pago_fecha}
                            onChange={(e) => setPago((p) => ({ ...p, pago_fecha: e.target.value }))}
                          />
                        </Field>
                        <Field label="Teléfono asociado al pago" required>
                          <CampoTelefono
                            value={pago.pago_tlf}
                            onChange={(v) => setPago((p) => ({ ...p, pago_tlf: v }))}
                          />
                        </Field>
                      </div>
                      {errorPago && (
                        <div
                          style={{
                            color: 'var(--destructive)',
                            fontSize: '0.82rem',
                            marginTop: '0.6rem',
                          }}
                        >
                          {errorPago}
                        </div>
                      )}
                      {pagoRegistrado && (
                        <div
                          style={{
                            color: 'var(--success, #16a34a)',
                            fontSize: '0.82rem',
                            marginTop: '0.6rem',
                          }}
                        >
                          <Icon name="check" size={14} /> Pago registrado. Solo falta confirmar la
                          inscripción.
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                      <Btn
                        onClick={confirmarInscripcion}
                        disabled={inscribiendo || !seccionElegida}
                        variant="primary"
                      >
                        {inscribiendo
                          ? pagoRegistrado
                            ? 'Inscribiendo…'
                            : 'Registrando pago…'
                          : 'Confirmar inscripción'}
                      </Btn>
                      <Btn
                        onClick={() => {
                          setSecciones(null)
                          setErrorSec('')
                          setUnidadesParaInscribir('')
                        }}
                        variant="ghost"
                        disabled={inscribiendo}
                      >
                        Cancelar
                      </Btn>
                    </div>
                  </>
                )}
                {errorIns && (
                  <div style={{ color: 'var(--destructive)', marginTop: '0.8rem' }}>{errorIns}</div>
                )}
              </div>
            </Card>
          )}

          {/* Tabla asignaturas inscritas */}
          {yaInscrito && (
            <Card>
              <CardHead
                title="Asignaturas inscritas"
                desc="Carga académica confirmada para el período."
              />
              <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Asignatura</th>
                      <th>Sección</th>
                      <th className="num">UC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datosObj.inscrito.map((a, i) => (
                      <tr key={a.cod_uni_cirricularpnf ?? i}>
                        <td className="codecell">{a.codigo_uni_curricularpnf ?? '—'}</td>
                        <td style={{ fontWeight: 500 }}>{a.descripcion_materia ?? '—'}</td>
                        <td>
                          <Badge variant="outline">{a.seccion ?? '—'}</Badge>
                        </td>
                        <td className="num">{a.uni_cre_curricularpnf ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Tabla asignaturas disponibles (no inscrito) */}
          {!yaInscrito && datosObj.asig.length > 0 && (
            <Card>
              <CardHead
                title="Asignaturas disponibles"
                desc={
                  Number(datosObj.modo) === 2
                    ? 'Haz clic en una asignatura para inscribirla.'
                    : 'Haz clic en cualquier asignatura para inscribir el lote completo del trimestre.'
                }
              />
              <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Asignatura</th>
                      <th className="num">UC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datosObj.asig.map((a, i) => (
                      <tr
                        key={a.cod_uni_cirricularpnf ?? i}
                        style={{ cursor: 'pointer' }}
                        onClick={() => !secciones && !cargandoSec && handleClickAsig(a)}
                      >
                        <td className="codecell">{a.codigo_uni_curricularpnf ?? '—'}</td>
                        <td style={{ fontWeight: 500 }}>{a.descripcion_materia ?? '—'}</td>
                        <td className="num">{a.uni_cre_curricularpnf ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {!yaInscrito && datosObj.asig.length === 0 && (
            <InfoBanner icon="info">
              No hay asignaturas disponibles para inscribir en este período.
            </InfoBanner>
          )}
        </>
      )}
    </div>
  )
}
