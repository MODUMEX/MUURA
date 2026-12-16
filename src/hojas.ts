import { DETALLE_PANEL, DETALLE_PROPORCION, ESPARRAGO, ESPARRAGO_PROPORCION, LOGO_MUURA, LOGO_PROPORCION } from './assets/imagenes'
import { acabadoCorto, acabadoLargo, calcularMuro, kg, metros, NOMBRE_PANEL, pesosDelPlano } from './calculo'
import { COLORES, encajar, escalaTexto, vistaAlzado, vistaGuardado, vistaPlanta, type Marco, type Vista } from './dibujo'
import { trazarVista, type Lienzo } from './render'
import type { Muro, Parametros, Proyecto } from './types'

export const ANCHO_HOJA = 297
export const ALTO_HOJA = 210

export interface Hoja {
  numero: string
  titulo: string
  dibujar(l: Lienzo): void
}

const NEGRO = COLORES.negro

export function hojasDelProyecto(pr: Proyecto, p: Parametros): Hoja[] {
  const hojas: Hoja[] = []
  let i = 101
  const sig = () => `A-${i++}`
  for (const m of pr.muros) {
    const a = sig()
    hojas.push({ numero: a, titulo: `${m.nombre} · Planta`, dibujar: (l) => { hojaPlanta(l, p, m); cajetin(l, pr, p, a, m.nombre.toUpperCase(), m) } })
    const b = sig()
    hojas.push({ numero: b, titulo: `${m.nombre} · Alzado`, dibujar: (l) => { hojaAlzado(l, p, m); cajetin(l, pr, p, b, 'ALZADO', m) } })
  }
  if (pr.muros.length) {
    const c = sig()
    hojas.push({ numero: c, titulo: 'Alzado tipo', dibujar: (l) => { hojaDetalle(l, pr, p); cajetin(l, pr, p, c, 'DETALLES') } })
  }
  return hojas
}

function vista(l: Lienzo, v: Vista, m: Marco, num: number, titulo: string, kMax?: number): void {
  const e = encajar(v, { ...m, h: m.h - 13 }, kMax)
  trazarVista(v, e, l, [m.x + 2, m.x + m.w - 2])
  titulo_(l, m.x + 4, m.y + m.h - 6, num, titulo, escalaTexto(e.k))
}

function titulo_(l: Lienzo, x: number, y: number, num: number, titulo: string, escala?: string): void {
  circulo(l, x + 3, y - 1.4, 3)
  l.texto(x + 3, y + 0.2, String(num), 3.6, NEGRO, 'middle')
  l.texto(x + 8, y + 0.4, titulo, 5, NEGRO, 'start')
  if (escala) l.texto(x + 8, y + 4.6, escala, 2.6, NEGRO, 'start')
}

function circulo(l: Lienzo, cx: number, cy: number, r: number): void {
  const seg = 28
  for (let i = 0; i < seg; i++) {
    const a1 = (i / seg) * Math.PI * 2, a2 = ((i + 1) / seg) * Math.PI * 2
    l.linea(cx + r * Math.cos(a1), cy + r * Math.sin(a1), cx + r * Math.cos(a2), cy + r * Math.sin(a2), NEGRO, 0.2)
  }
}

function marcoPunteado(l: Lienzo, m: Marco): void {
  l.rect(m.x, m.y, m.w, m.h, null, NEGRO, 0.4, true)
}

function hojaPlanta(l: Lienzo, p: Parametros, m: Muro): void {
  const c = calcularMuro(m, p)
  const mp: Marco = { x: 14, y: 13, w: 269, h: 94 }
  marcoPunteado(l, mp)
  vista(l, vistaPlanta(m, p), mp, 1, `PLANO GENERAL - ${m.nombre.toUpperCase()}`)
  const mg: Marco = { x: 14, y: 111, w: 136, h: 66 }
  marcoPunteado(l, mg)
  vista(l, vistaGuardado(m, p), mg, 2, 'ÁREA DE GUARDADO', 1.2)
  const fin = tablaPesos(l, 158, 114, m, p)
  const renglones = partir(`ACABADO: ${acabadoLargo(m)}`, 72)
  renglones.forEach((t, i) => l.texto(158, fin + 6 + i * 3.6, t, 2.6, NEGRO, 'start'))
  const extra = (renglones.length - 1) * 3.6
  const finPesos = bloquePesos(l, 158, fin + 12 + extra, 125, m, p, 1)
  c.avisos.forEach((a, i) => l.texto(158, finPesos + 3 + i * 3.6, `AVISO: ${a}`, 2.2, COLORES.rojo, 'start'))
}

function tablaPesos(l: Lienzo, x: number, y: number, m: Muro, p: Parametros): number {
  const c = calcularMuro(m, p)
  const cols = [18, 44, 31, 32]
  const w = cols.reduce((s, v) => s + v, 0)
  const h = 5
  l.rect(x, y, w, h, '#f1f1f1', NEGRO, 0.2)
  l.texto(x + w / 2, y + 3.6, `MURO MOVIL${c.modelo ? ' ' + c.modelo : ''} (L=${metros(m.largo)} X H=${metros(m.alto)})`, 2.8, NEGRO, 'middle', true)
  fila(l, x, y + h, cols, ['Recuento', 'TIPO PANEL', 'ANCHO_PANEL', 'ALTURA_PANEL'], 2.1)
  const cuenta = (t: string) => c.piezas.filter((z) => z.tipo === t).length
  const filas: string[][] = []
  if (cuenta('AJUSTE')) filas.push([String(cuenta('AJUSTE')), NOMBRE_PANEL.AJUSTE, metros(c.anchoPanel, 3), metros(m.alto, 3)])
  if (cuenta('ESTANDAR')) filas.push([String(cuenta('ESTANDAR')), NOMBRE_PANEL.ESTANDAR, metros(c.anchoPanel, 3), metros(m.alto, 3)])
  if (cuenta('PLANO')) filas.push([String(cuenta('PLANO')), NOMBRE_PANEL.PLANO, metros(c.anchoPanel, 3), metros(m.alto, 3)])
  filas.push(['1', 'LENGÜETA', metros(p.lengueta, 3), metros(m.alto, 3)])
  filas.forEach((f, i) => fila(l, x, y + h + 4.2 + i * 4.2, cols, f, 2.3))
  const fy = y + h + 4.2 * (filas.length + 1)
  l.rect(x, fy, w, 4.2, null, NEGRO, 0.15)
  l.texto(x + 1.5, fy + 3, `Paneles Totales: ${c.piezas.length}`, 2.3, NEGRO, 'start')
  return fy + 4.2
}

function fila(l: Lienzo, x: number, y: number, cols: number[], vals: string[], tam: number, h = 4.2): void {
  let cx = x
  cols.forEach((w, i) => {
    l.rect(cx, y, w, h, null, NEGRO, 0.15)
    l.texto(cx + w / 2, y + h / 2 + tam * 0.35, vals[i] ?? '', tam, NEGRO, 'middle')
    cx += w
  })
}

function hojaAlzado(l: Lienzo, p: Parametros, m: Muro): void {
  const n = pesosDelPlano(m, p).length
  const ma: Marco = { x: 14, y: 13, w: 269, h: 164 }
  vista(l, vistaAlzado(m, p), ma, 3, `ALZADO MURO - ${m.nombre.toUpperCase()}`)
  bloquePesos(l, 112, ma.y + ma.h - 12.5, ma.x + ma.w - 112, m, p, n)
}

function bloquePesos(l: Lienzo, x: number, y: number, ancho: number, m: Muro, p: Parametros, columnas: number): number {
  const res = pesosDelPlano(m, p)
  const sep = 4
  const anchoCol = (ancho - sep * (columnas - 1)) / columnas
  const grupos = res.map((r) => [
    `PESO POR PANEL: ${kg(r.porPanel)} KG C/U${r.acabado ? ` (${r.acabado})` : ''}`,
    `PESO TOTAL DEL SISTEMA: ${kg(r.total)} KG (${r.paneles} PANELES + RIEL Y ESPÁRRAGOS)`,
    `CARGA LINEAL EN VANO: ${kg(r.lineal)} KG/M (INCLUYE PANEL, RIEL Y ESPÁRRAGOS)`,
  ])
  const mayor = Math.max(...grupos.flat().map((s) => s.length))
  const tam = Math.max(1.5, Math.min(2.5, (anchoCol - 3) / (mayor * 0.6)))
  const lh = tam * 1.45
  const rojo = COLORES.rojo
  let fin = y
  grupos.forEach((g, k) => {
    const col = k % columnas
    const filaGrupo = Math.floor(k / columnas)
    const gx = x + col * (anchoCol + sep)
    const gy = y + filaGrupo * (lh * 3 + 3)
    g.forEach((s, i) => {
      const ly = gy + i * lh
      punto(l, gx + 0.8, ly - tam * 0.35, tam * 0.2, rojo)
      l.texto(gx + 2.4, ly, s, tam, rojo, 'start')
      fin = Math.max(fin, ly)
    })
  })
  return fin
}

function punto(l: Lienzo, cx: number, cy: number, r: number, color: string): void {
  const pts: [number, number][] = []
  for (let i = 0; i < 10; i++) pts.push([cx + r * Math.cos((i / 10) * Math.PI * 2), cy + r * Math.sin((i / 10) * Math.PI * 2)])
  l.poligono(pts, color)
}

function hojaDetalle(l: Lienzo, pr: Proyecto, p: Parametros): void {
  const altura = Math.max(...pr.muros.map((m) => calcularMuro(m, p).alturaPTR))
  const h = 158
  const w = h * DETALLE_PROPORCION
  const x = 26, y = 14
  l.imagen(DETALLE_PANEL, x, y, w, h)
  const s = h / 806
  const tx = x + w + 1.5
  const etiquetas: [number, string[], boolean?][] = [
    [22, ['TRABE DE CONCRETO', 'EXISTENTE EN OBRA']],
    [122, ['PTR, IPS O IPR SUMINISTRADO', `COLOCADO Y NIVELADO A ${metros(altura)}`, 'MTRS DE NPT A LECHO BAJO', 'DE PTR, IPS O IPR POR CLIENTE', 'EN OBRA SUJETO A TECHUMBRE'], true],
    [252, ['SISTEMA DE NIVELACION', 'A BASE DE ESPARRAGO', 'Y PTR CUADRADO POR', 'MUURA.']],
    [362, ['RIEL DE ALUMINIO ANODIZADO', 'NATURAL Y TEMPLADO', 'SUMINISTRADO POR MUURA.']],
    [468, ['PLAFON COLOCADO SOBRE', 'PESTAÑA DE RIEL DE ALUMINIO', 'POR PARTE DEL CLIENTE.']],
    [557, ['PANEL.']],
    [632, ['LENGUETA TELESCOPICA', 'EN LA PARTE INFERIOR Y', 'SUPERIOR.']],
    [728, ['ZOCLO Y GUARDAPOLVO', 'FEXIBLE DE ALTA RESISTENCIA.']],
  ]
  for (const [py, lineas, azul] of etiquetas) {
    const lh = 3.3
    const y0 = y + py * s - ((lineas.length - 1) * lh) / 2 + 1
    lineas.forEach((t, i) => l.texto(tx, y0 + i * lh, t, 2.7, azul ? COLORES.azul : NEGRO, 'start'))
  }
  const ew = 62
  l.texto(200 + ew / 2, 40, 'ESPARRAGOS', 3, NEGRO, 'middle')
  l.imagen(ESPARRAGO, 200, 44, ew, ew / ESPARRAGO_PROPORCION)
  l.texto(x, y + h + 6, 'ALZADO TIPO - PANEL', 3, NEGRO, 'start')
}

const OBSERVACIONES = [
  'LAS MEDIDAS INDICADAS EN ESTE PLANO ESTÁN SUJETAS A LA INFORMACIÓN PROPORCIONADA POR EL CLIENTE Y DEBERÁN CONFIRMARSE EN OBRA PREVIO A FABRICACIÓN. CUALQUIER VARIACIÓN EN VANOS, NIVELES O CONDICIONES EN SITIO PUEDE MODIFICAR LAS DIMENSIONES Y/O PESOS DEL SISTEMA, ASÍ COMO LA COTIZACIÓN, PARA GARANTIZAR UNA CORRECTA INSTALACIÓN DEL MURO MÓVIL.',
  'LA ALTURA CONSIDERADA CORRESPONDE A LA MEDIDA DE PISO TERMINADO A PLAFÓN TERMINADO, DE ACUERDO CON LA INFORMACIÓN PROPORCIONADA PARA EL PROYECTO.',
]

function cajetin(l: Lienzo, pr: Proyecto, p: Parametros, numero: string, area: string, muro?: Muro): void {
  const X0 = 10, X1 = 287, Y0 = 8, Y1 = 202
  l.rect(X0, Y0, X1 - X0, Y1 - Y0, null, NEGRO, 0.5)
  const y = 181
  const h = Y1 - y
  l.rect(X0, y, X1 - X0, h, '#ffffff', NEGRO, 0.35)
  const col = [X0, 52, 98, 158, 181, 221, 239, 253, X1]
  for (const cx of col.slice(1, -1)) l.linea(cx, y, cx, Y1, NEGRO, 0.25)

  etiqueta(l, col[0] + 1.2, y + 2.6, 'NOMBRE DEL DESARROLLO:')
  const cDes = (col[0] + col[1]) / 2
  const des = partir((pr.desarrollo || '').toUpperCase(), 24).slice(0, 2)
  des.forEach((s, i) => ajustado(l, cDes, y + (des.length > 1 ? 8.6 : 10) + i * 3, s, col[1] - col[0] - 2, 2.5, 'middle', true))
  ajustado(l, cDes, y + 18.6, (pr.direccion || '').toUpperCase(), col[1] - col[0] - 2, 2.1, 'middle')

  const fila = h / 3
  l.linea(col[1], y + fila, col[2], y + fila, NEGRO, 0.2)
  l.linea(col[1], y + fila * 2, col[2], y + fila * 2, NEGRO, 0.2)
  const medio = (col[1] + col[2]) / 2
  l.linea(medio, y + fila * 2, medio, Y1, NEGRO, 0.2)
  const modelos = muro ? [calcularMuro(muro, p).modelo] : pr.muros.map((m) => calcularMuro(m, p).modelo)
  const modelo = [...new Set(modelos.filter(Boolean))].join(', ')
  enLinea(l, col[1], y, col[2], fila, 'CLIENTE', pr.cliente)
  enLinea(l, col[1], y + fila, col[2], fila, 'MODELO LÍNEA A', modelo)
  const acabado = muro ? acabadoCorto(muro) : [...new Set(pr.muros.map(acabadoCorto))].join(', ')
  etiqueta(l, col[1] + 1.2, y + fila * 2 + 2.3, 'ACABADO')
  ajustado(l, col[1] + 1.2, y + fila * 2 + 5.6, acabado, medio - col[1] - 2, 2.1)
  etiqueta(l, medio + 1.2, y + fila * 2 + 2.3, 'COLOR')
  ajustado(l, medio + 1.2, y + fila * 2 + 5.6, pr.color || 'S/E', col[2] - medio - 2, 2.1)

  etiqueta(l, col[2] + 1.2, y + 2.6, 'OBSERVACIONES')
  const tamObs = 1.15
  const porRenglon = Math.floor((col[3] - col[2] - 2.4) / (tamObs * 0.62))
  let oy = y + 5.4
  for (const parrafo of OBSERVACIONES) {
    for (const s of partir(parrafo, porRenglon)) {
      l.texto(col[2] + 1.2, oy, s, tamObs, NEGRO, 'start')
      oy += tamObs * 1.3
    }
    oy += 0.9
  }

  etiqueta(l, col[3] + 1.2, y + 2.6, 'SIMBOLOGÍA')
  simbologia(l, col[3], y + 6.2, col[4] - col[3])

  const rh = h / 4
  for (let i = 1; i < 4; i++) l.linea(col[4], y + i * rh, col[5], y + i * rh, NEGRO, 0.15)
  l.linea(col[4] + 6, y + rh, col[4] + 6, Y1, NEGRO, 0.15)
  const revs = pr.revisiones.slice(-3)
  const autor = revs.length ? revs[revs.length - 1].autor : ''
  ajustado(l, (col[4] + col[5]) / 2, y + rh / 2 + 0.8, autor, col[5] - col[4] - 2, 2.1, 'middle')
  revs.forEach((r, i) => {
    const ry = y + (i + 1) * rh + rh / 2 + 0.8
    l.texto(col[4] + 3, ry, r.letra, 2, NEGRO, 'middle')
    ajustado(l, col[4] + 7.2, ry, fechaLarga(r.fecha), col[5] - col[4] - 8, 2)
  })

  etiqueta(l, (col[5] + col[6]) / 2, y + 2.6, 'NOMBRE Y FIRMA', 'middle')

  const cPl = (col[6] + col[7]) / 2
  etiqueta(l, cPl, y + 2.6, 'No. PLANO:', 'middle')
  ajustado(l, cPl, y + 9.8, numero, col[7] - col[6] - 1.5, 4.6, 'middle', true)
  l.linea(col[6], y + 12.4, col[7], y + 12.4, NEGRO, 0.2)
  etiqueta(l, cPl, y + 15, 'ÁREA', 'middle')
  ajustado(l, cPl, y + 18.8, area, col[7] - col[6] - 1.5, 2, 'middle')

  const lw = col[8] - col[7] - 4
  const lh = lw / LOGO_PROPORCION
  l.imagen(LOGO_MUURA, col[7] + 2, y + (h - lh) / 2, lw, lh)
}

function etiqueta(l: Lienzo, x: number, y: number, s: string, ancla: 'start' | 'middle' = 'start'): void {
  l.texto(x, y, s, 1.5, NEGRO, ancla, true)
}

function ajustado(l: Lienzo, x: number, y: number, s: string, ancho: number, tamMax: number, ancla: 'start' | 'middle' = 'start', negrita = false): void {
  if (!s) return
  const tam = Math.max(1, Math.min(tamMax, ancho / (s.length * (negrita ? 0.72 : 0.66))))
  l.texto(x, y, s, tam, NEGRO, ancla, negrita)
}

function enLinea(l: Lienzo, x0: number, y: number, x1: number, alto: number, titulo: string, valor: string): void {
  etiqueta(l, x0 + 1.2, y + alto / 2 + 0.5, titulo)
  const ini = x0 + 1.2 + titulo.length * 1.5 * 0.72 + 1.5
  ajustado(l, ini, y + alto / 2 + 0.8, valor, x1 - ini - 1, 2.2)
}

function simbologia(l: Lienzo, x: number, y: number, ancho: number): void {
  const paso = 3.6
  const sx = x + ancho - 8.5
  const textos = ['PANEL - MUURA', 'RIEL SUPERIOR', 'CURVA - MUURA', '"T" - MUURA']
  textos.forEach((s, i) => l.texto(x + 1.2, y + i * paso + 0.4, s, 1.1, NEGRO, 'start'))
  l.rect(sx, y - 0.9, 7.5, 1.2, '#fbe7c6', NEGRO, 0.12)
  const yr = y + paso
  l.linea(sx, yr - 0.7, sx + 7.5, yr - 0.7, NEGRO, 0.3)
  l.linea(sx, yr, sx + 7.5, yr, NEGRO, 0.3)
  const yc = y + paso * 2
  l.linea(sx, yc, sx + 4, yc, NEGRO, 0.3)
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * (Math.PI / 2), a2 = ((i + 1) / 6) * (Math.PI / 2)
    l.linea(sx + 4 + Math.sin(a1) * 2.4, yc - 2.4 + Math.cos(a1) * 2.4, sx + 4 + Math.sin(a2) * 2.4, yc - 2.4 + Math.cos(a2) * 2.4, NEGRO, 0.3)
  }
  const yt = y + paso * 3
  l.linea(sx, yt - 1.4, sx + 7.5, yt - 1.4, NEGRO, 0.3)
  l.linea(sx + 3.75, yt - 1.4, sx + 3.75, yt + 0.8, NEGRO, 0.3)
}

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']

export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  if (!a || !m || !d) return iso
  return `${String(d).padStart(2, '0')} DE ${MESES[m - 1]} ${a}`
}

function partir(texto: string, max: number): string[] {
  const salida: string[] = []
  let actual = ''
  for (const palabra of texto.split(' ')) {
    if (actual && (actual + ' ' + palabra).length > max) {
      salida.push(actual)
      actual = palabra
    } else actual = actual ? actual + ' ' + palabra : palabra
  }
  if (actual) salida.push(actual)
  return salida
}
