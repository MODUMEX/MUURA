import { acabadoLargo, calcularMuro, material, resumenProyecto } from './calculo'
import type { Material, Moneda, Muro, Parametros, Proyecto, TramoInstalacion } from './types'

export interface Partida {
  codigo: string
  concepto: string
  descripcion: string
  cantidad: number
  unidad: string
  precio: number
  importe: number
  falta?: string
}

export interface Seccion {
  titulo: string
  partidas: Partida[]
  subtotal: number
}

export interface Cotizacion {
  secciones: Seccion[]
  partidas: Partida[]
  subtotal: number
  iva: number
  total: number
  semanas: number
  entrega: string
  moneda: Moneda
  tipoCambio: number | null
  faltantes: string[]
}

const r2 = (v: number) => Math.round(v * 100) / 100
const m = (cm: number) => (cm / 100).toFixed(2)
const dos = (n: number) => String(n).padStart(2, '0')

export function tramoInstalacion(alto: number, p: Parametros): TramoInstalacion | null {
  const tramos = [...p.instalacion].sort((a, b) => a.hastaM - b.hastaM)
  return tramos.find((t) => alto / 100 <= t.hastaM + 1e-9) ?? null
}

export function descripcionMuro(mu: Muro, p: Parametros): string {
  const c = calcularMuro(mu, p)
  const centrales = c.piezas.length - 1
  const partes: string[] = []
  if (centrales > 0) partes.push(`${dos(centrales)} PANELES CENTRALES CON MEDIDA DE ${m(c.anchoPanel)} MT X ${m(mu.alto)} MT`)
  partes.push(`01 PANEL DE AJUSTE CON MEDIDA DE ${m(c.anchoPanel)} MT + ${p.lengueta} CM X ${m(mu.alto)} MT`)
  return (
    `PARA FORMAR MURO SONOAISLANTE CON MEDIDA DE ${m(mu.largo)} MT DE LARGO POR ${m(mu.alto)} MT DE ALTO, ` +
    `(CONFORMADO POR ${partes.join(' Y ')}) CON INTERIOR DE FIBRA DE VIDRIO DE 3.5", ACABADO EN ${acabadoLargo(mu)}${mu.caraA === 'CORCHO' && mu.caraB === 'CORCHO' ? ',' : ''} ` +
    `${mu.caraA === 'CORCHO' && mu.caraB === 'CORCHO' ? '' : '(COLOR DE LÍNEA A ELEGIR), '}MASCARONES PERIMETRALES DE ALUMINIO ANODIZADO NATURAL`
  )
}

export function tipoCambio(pr: Proyecto, p: Parametros): number | null {
  const tc = pr.tipoCambio ?? p.tipoCambio
  return tc && tc > 0 ? tc : null
}

export function convertir(mxn: number, pr: Proyecto, p: Parametros): number | null {
  if (pr.moneda === 'MXN') return mxn
  const tc = tipoCambio(pr, p)
  return tc ? r2(mxn / tc) : null
}

export function enMoneda(mxn: number, usd: number | null, pr: Proyecto, p: Parametros): number | null {
  if (pr.moneda === 'USD' && usd !== null && usd > 0) return usd
  return convertir(mxn, pr, p)
}

export function caraQueCobra(mu: Muro, p: Parametros): Material | undefined {
  const a = material(mu.caraA, p)
  const b = material(mu.caraB, p)
  if (!a || !b) return a ?? b
  return b.precioM2 > a.precioM2 ? b : a
}

export function textoSemanas(s: number): string {
  return `${s} ${s === 1 ? 'SEMANA' : 'SEMANAS'}`
}

export function cotizar(pr: Proyecto, p: Parametros): Cotizacion {
  const secciones: Seccion[] = []
  const faltantes: string[] = []
  for (const mu of pr.muros) {
    const c = calcularMuro(mu, p)
    const cara = caraQueCobra(mu, p)
    const conPrecio = Boolean(cara && cara.precioM2 > 0)
    const deLista = mu.precioManual === null && cara && cara.precioM2 > 0 ? enMoneda(cara.precioM2, cara.precioUSD, pr, p) : null
    const precio = mu.precioManual ?? deLista ?? 0
    const falta = mu.precioManual !== null
      ? undefined
      : !conPrecio
        ? `${mu.nombre}: el acabado ${cara?.nombre ?? ''} no tiene precio en la lista; escribí el precio por m² del muro`
        : deLista === null
          ? `${mu.nombre}: falta el tipo de cambio`
          : undefined
    const partidas: Partida[] = [
      {
        codigo: cara?.codigo || 'MM-PAN',
        concepto: cara?.producto || 'PANEL MÓVIL LÍNEA A',
        descripcion: descripcionMuro(mu, p),
        cantidad: c.m2Cotizacion,
        unidad: 'M2',
        precio,
        importe: r2(c.m2Cotizacion * precio),
        falta,
      },
    ]
    const repelente = enMoneda(p.repelentePieza, p.repelenteUSD, pr, p)
    if (mu.repelente)
      partidas.push({
        codigo: '',
        concepto: 'REPELENTE ANTI MANCHAS',
        descripcion: '',
        cantidad: c.m2,
        unidad: 'Pieza',
        precio: repelente ?? 0,
        importe: r2(c.m2 * (repelente ?? 0)),
        falta: p.repelentePieza <= 0 ? 'El repelente no tiene precio (se carga en Precios y parámetros)' : repelente === null ? 'Falta el tipo de cambio para el repelente' : undefined,
      })
    const retardante = enMoneda(p.retardanteM2, p.retardanteUSD, pr, p)
    if (mu.retardante && (mu.caraA === 'TELA' || mu.caraB === 'TELA'))
      partidas.push({
        codigo: '',
        concepto: 'RETARDANTE AL FUEGO PARA TELA',
        descripcion: '',
        cantidad: c.m2,
        unidad: 'M2',
        precio: retardante ?? 0,
        importe: r2(c.m2 * (retardante ?? 0)),
        falta: p.retardanteM2 <= 0 ? 'El retardante al fuego no tiene precio (se carga en Precios y parámetros)' : retardante === null ? 'Falta el tipo de cambio para el retardante' : undefined,
      })
    secciones.push({ titulo: `MURO MOVIL (${mu.nombre.toUpperCase()})`, partidas, subtotal: 0 })
  }

  const adicionales: Partida[] = []
  for (const a of pr.adicionales) {
    const e = p.extras.find((x) => x.codigo === a.codigo)
    if (!e || a.cantidad <= 0) continue
    const precio = e.precio > 0 ? enMoneda(e.precio, e.precioUSD, pr, p) : null
    adicionales.push({
      codigo: e.codigo,
      concepto: e.concepto,
      descripcion: e.descripcion,
      cantidad: a.cantidad,
      unidad: e.unidad,
      precio: precio ?? 0,
      importe: r2(a.cantidad * (precio ?? 0)),
      falta: e.precio <= 0 ? `${e.concepto} no tiene precio (se carga en Precios y parámetros)` : precio === null ? `Falta el tipo de cambio para ${e.concepto.toLowerCase()}` : undefined,
    })
  }
  if (adicionales.length) secciones.push({ titulo: 'ADICIONALES', partidas: adicionales, subtotal: 0 })

  const servicios: Partida[] = []
  if (pr.flete > 0)
    servicios.push({
      codigo: 'F-1',
      concepto: 'FLETE ESPECIAL',
      descripcion: 'VIAJE TERRESTRES POR AUTOPISTAS (CUANDO APLIQUE), ENTREGA A DOMICILIO, NO INCLUYE MANIOBRAS DE DESCARGA',
      cantidad: 1,
      unidad: 'Servicio',
      precio: pr.flete,
      importe: pr.flete,
    })
  const conInstalacion = pr.muros.filter((x) => x.instalacion)
  if (conInstalacion.length) {
    const alto = Math.max(...conInstalacion.map((x) => x.alto))
    const t = tramoInstalacion(alto, p)
    const sugerido = t ? convertir(t.precio, pr, p) : null
    const precio = pr.instalacion ?? sugerido ?? 0
    const falta = pr.instalacion !== null
      ? undefined
      : !t || t.precio <= 0
        ? `No hay precio de instalación para ${m(alto)} m de alto: escribilo en el proyecto o cargalo en Precios y parámetros`
        : sugerido === null
          ? 'Falta el tipo de cambio para la instalación (o escribí el precio en dólares)'
          : undefined
    if (falta) faltantes.push(falta)
    servicios.push({
      codigo: t?.codigo ?? '',
      concepto: t?.concepto ?? 'INSTALACIÓN DE MUROS MÓVILES',
      descripcion: t?.descripcion ?? 'SERVICIO DE MANO DE OBRA POR LA INSTALACIÓN DE MUROS MOVILES.',
      cantidad: 1,
      unidad: 'Servicio',
      precio,
      importe: precio,
      falta,
    })
  }
  if (servicios.length) secciones.push({ titulo: 'FLETE, INSTALACIÓN Y MANO DE OBRA', partidas: servicios, subtotal: 0 })

  for (const s of secciones) for (const x of s.partidas) if (x.falta && !faltantes.includes(x.falta)) faltantes.push(x.falta)
  for (const s of secciones) s.subtotal = r2(s.partidas.reduce((a, x) => a + x.importe, 0))
  const subtotal = r2(secciones.reduce((a, s) => a + s.subtotal, 0))
  const iva = r2(subtotal * p.iva)
  const semanas = resumenProyecto(pr, p).semanas
  return {
    secciones,
    partidas: secciones.flatMap((s) => s.partidas),
    subtotal,
    iva,
    total: r2(subtotal + iva),
    semanas,
    entrega: pr.entrega.trim() || textoSemanas(semanas),
    moneda: pr.moneda,
    tipoCambio: tipoCambio(pr, p),
    faltantes,
  }
}

export function dinero(v: number, moneda?: Moneda): string {
  return `$ ${v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${moneda ? ' ' + moneda : ''}`
}
