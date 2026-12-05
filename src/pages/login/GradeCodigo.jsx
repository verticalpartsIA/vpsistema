import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'

const TAMANHO = 6
const TRACOS = [
  [0, 1, 'h', 0, 0], [1, 2, 'h', 0, 1], [3, 4, 'h', 1, 0], [4, 5, 'h', 1, 1],
  [0, 3, 'v', 0, 0], [1, 4, 'v', 0, 1], [2, 5, 'v', 0, 2],
]
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const celular = () => window.matchMedia('(max-width: 640px), (pointer: coarse)').matches

function soltarParticulas(palco) {
  if (semMovimento()) return
  const cores = ['#22c55e', '#4ade80', '#ffd400', '#fff5c7']
  const total = celular() ? 16 : 44
  for (let i = 0; i < total; i++) {
    const ponto = document.createElement('span')
    const lado = 3 + Math.random() * 6
    const angulo = Math.random() * Math.PI * 2
    const distancia = 45 + Math.random() * 130
    ponto.className = 'vpl-particula'
    ponto.style.cssText = `width:${lado}px;height:${lado}px;margin:${-lado / 2}px;background:${cores[i % 4]};border-radius:${i % 2 ? '50%' : '1px'}`
    palco.appendChild(ponto)
    ponto.animate(
      [{ transform: 'translate(0, 0)', opacity: 1 }, { opacity: 1, offset: 0.55 },
        { transform: `translate(${Math.cos(angulo) * distancia}px, ${Math.sin(angulo) * distancia}px) rotate(${Math.random() * 180}deg)`, opacity: 0 }],
      { duration: 700 + Math.random() * 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' },
    ).onfinish = () => ponto.remove()
  }
}

// Um ou mais códigos de 6 dígitos, em grade 3×2. Quem decide se o código vale é o servidor: este
// componente só coleta os dígitos e desenha o estado que a página informar.
//   estado: 'digitando' | 'verificando' | 'falha' | 'bloqueado' | 'fundindo' | 'verificado'
//   recusa: { grupos: [índices], n } — cada novo n pinta de vermelho, treme e limpa essas grades
export default function GradeCodigo({ rotulos, estado, recusa, pausada, aoCompletar, aoDigitar }) {
  const total = rotulos.length * TAMANHO
  const [digitos, setDigitos] = useState(() => Array(total).fill(''))
  const [erradas, setErradas] = useState([])
  const palcoRef = useRef(null)
  const campos = useRef([])
  const travado = pausada || erradas.length > 0 || !['digitando', 'falha'].includes(estado)

  const focar = (i) => campos.current[i]?.focus({ preventScroll: true })

  useEffect(() => {
    const t = setTimeout(() => focar(0), 400)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!recusa) return undefined
    setErradas(recusa.grupos)
    let foco
    const t = setTimeout(() => {
      setDigitos((atual) => atual.map((d, i) => (recusa.grupos.includes(Math.floor(i / TAMANHO)) ? '' : d)))
      setErradas([])
      foco = setTimeout(() => focar(recusa.grupos[0] * TAMANHO), 30)
    }, 1100)
    return () => { clearTimeout(t); clearTimeout(foco) }
  }, [recusa])

  // Fusão: cada quadrado caminha do seu lugar até o centro do palco.
  useLayoutEffect(() => {
    if (estado !== 'fundindo') return
    const palco = palcoRef.current
    campos.current.forEach((campo) => {
      const celulaEl = campo.parentElement
      let x = celulaEl.offsetWidth / 2
      let y = celulaEl.offsetHeight / 2
      for (let el = celulaEl; el && el !== palco; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop }
      celulaEl.style.transform = `translate(${palco.offsetWidth / 2 - x}px, ${palco.offsetHeight / 2 - y}px)`
      campo.blur()
    })
  }, [estado])

  useEffect(() => {
    if (estado === 'verificado') soltarParticulas(palcoRef.current)
  }, [estado])

  function preencher(inicio, texto) {
    const novos = texto.replace(/\D/g, '')
    if (!novos) return
    const primeiro = novos.length >= TAMANHO ? inicio - (inicio % TAMANHO) : inicio
    const proximo = [...digitos]
    let i = primeiro
    for (const n of novos) {
      if (i >= total) break
      proximo[i++] = n
    }
    setDigitos(proximo)
    aoDigitar?.()
    if (proximo.every(Boolean)) {
      aoCompletar(rotulos.map((_, g) => proximo.slice(g * TAMANHO, (g + 1) * TAMANHO).join('')))
    } else {
      focar(Math.min(i, total - 1))
    }
  }

  const apagar = (i) => { setDigitos((atual) => atual.map((d, j) => (j === i ? '' : d))); aoDigitar?.() }

  function mudar(i, valor) {
    if (travado) return
    const anterior = digitos[i]
    let texto = valor.replace(/\D/g, '')
    if (anterior && texto.length === 2) texto = texto.replace(anterior, '')
    if (!texto) apagar(i)
    else preencher(i, texto)
  }

  function tecla(e, i) {
    if (e.key === 'Enter') e.preventDefault()
    if (travado) return
    if (e.key === 'Backspace' && !digitos[i] && i > 0) { e.preventDefault(); apagar(i - 1); focar(i - 1) }
    if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); focar(i - 1) }
    if (e.key === 'ArrowRight' && i < total - 1) { e.preventDefault(); focar(i + 1) }
  }

  return (
    <div ref={palcoRef} className={`vpl-codigos ${rotulos.length > 1 ? 'is-duplo' : ''}`}>
      {rotulos.map((rotulo, g) => (
        <div key={rotulo}>
          {rotulos.length > 1 && <p className="vpl-rotulo">{rotulo}</p>}
          <div className={`vpl-grade ${erradas.includes(g) ? 'is-errada' : ''}`} role="group" aria-label={rotulo}>
            {Array.from({ length: TAMANHO }, (_, n) => {
              const i = g * TAMANHO + n
              return (
                <span key={i} className={`vpl-celula ${digitos[i] ? 'is-cheia' : ''}`}>
                  <input ref={(el) => { campos.current[i] = el }} type="text" inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'} aria-label={`${rotulo}, dígito ${n + 1}`}
                    value={digitos[i]} readOnly={travado}
                    onChange={(e) => mudar(i, e.target.value)} onKeyDown={(e) => tecla(e, i)}
                    onFocus={(e) => e.target.select()}
                    onPaste={(e) => { e.preventDefault(); if (!travado) preencher(i, e.clipboardData.getData('text')) }} />
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <rect x="1.5" y="1.5" width="97" height="97" rx="23" pathLength="100" />
                  </svg>
                </span>
              )
            })}
            {TRACOS.map(([a, b, eixo, r, c]) => (
              <Fragment key={`${a}-${b}`}>
                <i className={`vpl-traco vpl-traco-${eixo} ${digitos[g * TAMANHO + a] && digitos[g * TAMANHO + b] ? 'is-ligado' : ''}`}
                  style={{ '--r': r, '--c': c }} />
              </Fragment>
            ))}
          </div>
        </div>
      ))}
      <div className="vpl-anel" aria-hidden="true" />
      <div className="vpl-feito" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5 10 17 19 7.5" />
        </svg>
      </div>
    </div>
  )
}
