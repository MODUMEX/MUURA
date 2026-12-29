import { useEffect, useState } from 'react'

interface PropsNumero {
  valor: number | null
  onCambio: (v: number | null) => void
  escala?: number
  decimales?: number
  vacio?: boolean
  placeholder?: string
  min?: number
  max?: number
  rango?: string
  dinero?: boolean
}

export function limpiarNumero(t: string, dinero = false): string {
  const s = t.replace(/[$\s]/g, '')
  return dinero ? s.replace(/,(?=\d{3}(?:\D|$))/g, '').replace(',', '.') : s.replace(',', '.')
}

export function CampoNumero({ valor, onCambio, escala = 1, decimales = 2, vacio, placeholder, min, max, rango, dinero }: PropsNumero) {
  const aTexto = (v: number | null) => (v === null ? '' : String(Number((v / escala).toFixed(decimales))))
  const [texto, setTexto] = useState(aTexto(valor))
  const [foco, setFoco] = useState(false)
  const [fuera, setFuera] = useState<string | null>(null)
  useEffect(() => {
    if (!foco) setTexto(aTexto(valor))
  }, [valor, foco])
  const enRango = (n: number) => (min === undefined || n >= min - 1e-9) && (max === undefined || n <= max + 1e-9)
  const confirmar = (t: string) => {
    const limpio = limpiarNumero(t, dinero)
    if (limpio === '' && vacio) return onCambio(null)
    const n = Number(limpio)
    if (limpio === '' || !isFinite(n) || !enRango(n)) return
    onCambio(Math.round(n * escala * 1e6) / 1e6)
  }
  const salir = () => {
    const limpio = limpiarNumero(texto, dinero)
    const n = Number(limpio)
    setFuera(limpio !== '' && isFinite(n) && !enRango(n) ? `${limpio} no se puede: ${rango ?? 'fuera del rango permitido'}. Se quedó ${aTexto(valor) || 'vacío'}` : null)
    setFoco(false)
    setTexto(aTexto(valor))
  }
  return (
    <>
      <input
        className={fuera ? 'num invalido' : 'num'}
        inputMode="decimal"
        value={texto}
        placeholder={placeholder}
        aria-invalid={Boolean(fuera)}
        onFocus={() => { setFoco(true); setFuera(null) }}
        onBlur={salir}
        onChange={(e) => { setTexto(e.target.value); confirmar(e.target.value) }}
      />
      {fuera && <small className="fuera-de-rango">{fuera}</small>}
    </>
  )
}

export function Etiqueta({ texto, children, ayuda }: { texto: string; children: React.ReactNode; ayuda?: string }) {
  return (
    <label className="campo" title={ayuda}>
      <span>{texto}</span>
      {children}
    </label>
  )
}
