import { useEffect, useRef, useState } from 'react'

const INCLINACAO = 8 // graus
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PECA_CIMA = 'M 11 1 L 51 1 Q 57 1 53 5 L 5 53 Q 1 57 1 51 L 1 11 Q 1 1 11 1 Z'
const PECA_BAIXO = 'M 59 9 L 59 49 Q 59 59 49 59 L 9 59 Q 3 59 7 55 L 55 7 Q 59 3 59 9 Z'
const PECA_VOANDO = 'M 13 1 H 47 Q 59 1 59 13 V 47 Q 59 59 47 59 H 13 Q 1 59 1 47 V 13 Q 1 1 13 1 Z M 55 5 L 5 55'

// Contorno do cartão, com os cantos superior esquerdo e inferior direito chanfrados.
function contorno(w, h) {
  if (!w || !h) return ''
  const p = 1
  const ch = Math.min(70, w * 0.28, h * 0.28)
  const r = Math.min(18, w * 0.16, h * 0.16)
  const v = Math.min(8, ch * 0.25)
  const d = v * 0.7071
  return [
    `M ${ch + v + p} ${p}`, `L ${w - r - p} ${p}`, `Q ${w - p} ${p} ${w - p} ${r + p}`,
    `L ${w - p} ${h - ch - v - p}`, `Q ${w - p} ${h - ch - p} ${w - d - p} ${h - ch + d - p}`,
    `L ${w - ch + d - p} ${h - d - p}`, `Q ${w - ch - p} ${h - p} ${w - ch - v - p} ${h - p}`,
    `L ${r + p} ${h - p}`, `Q ${p} ${h - p} ${p} ${h - r - p}`,
    `L ${p} ${ch + v + p}`, `Q ${p} ${ch + p} ${d + p} ${ch - d + p}`,
    `L ${ch - d + p} ${d + p}`, `Q ${ch + p} ${p} ${ch + v + p} ${p}`, 'Z',
  ].join(' ')
}

function Peca({ classe, desenho, voando, x, y }) {
  const recorte = voando ? 'inset(1px round 12px)' : `path('${desenho}')`
  return (
    <div className={`vpl-peca ${classe} ${voando ? 'is-voando' : ''}`} aria-hidden="true"
      style={{ transform: voando ? `translate3d(${x}px, ${y}px, 0)` : 'none' }}>
      <div className="vpl-peca-vidro" style={{ clipPath: recorte }} />
      <div className="vpl-peca-aceso" style={{ clipPath: recorte }} />
      <svg viewBox="0 0 60 60">
        <path d={voando ? PECA_VOANDO : desenho} fill="none" stroke="#fff5c7" strokeOpacity="0.8" strokeWidth="1.35" />
      </svg>
    </div>
  )
}

function Fundo() {
  const fitas = [
    { d: 'M -160 80 C 180 240, 420 520, 760 640 C 1060 745, 1320 680, 1600 840 L 1600 980 C 1280 820, 1020 885, 690 770 C 340 645, 120 380, -160 220 Z', fill: 'url(#vplFita1)' },
    { d: 'M 320 -120 C 660 20, 940 160, 1580 180 L 1580 330 C 980 295, 640 140, 220 -40 Z', fill: 'url(#vplFita2)' },
    { d: 'M 1560 40 C 1180 260, 860 350, 480 560 C 220 705, 40 820, -140 940 L -140 790 C 60 680, 240 570, 510 430 C 890 235, 1210 145, 1560 -60 Z', fill: 'url(#vplFita2)' },
    { d: 'M -140 360 C 120 520, 240 740, 560 960 L 340 960 C 100 780, -20 610, -140 510 Z', fill: 'url(#vplFita1)' },
  ]
  const fios = [
    ['M -160 80 C 180 240, 420 520, 760 640 C 1060 745, 1320 680, 1600 840', 2.6],
    ['M 320 -120 C 660 20, 940 160, 1580 180', 2.2],
    ['M 1560 -60 C 1210 145, 890 235, 510 430 C 240 570, 60 680, -140 790', 2],
    ['M -80 165 C 160 320, 340 500, 620 620', 1.6],
    ['M 880 125 C 1100 185, 1300 220, 1520 235', 1.5],
  ]
  return (
    <>
      <div className="vpl-fundo" aria-hidden="true">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="vplFita1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#070707" /><stop offset="28%" stopColor="#212121" />
              <stop offset="50%" stopColor="#0d0d0d" /><stop offset="74%" stopColor="#2a2a2a" /><stop offset="100%" stopColor="#050505" />
            </linearGradient>
            <linearGradient id="vplFita2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#060606" /><stop offset="34%" stopColor="#1f1f1f" />
              <stop offset="56%" stopColor="#323232" /><stop offset="78%" stopColor="#111111" /><stop offset="100%" stopColor="#040404" />
            </linearGradient>
            <linearGradient id="vplFio" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5c400" stopOpacity="0.06" /><stop offset="28%" stopColor="#f5c400" stopOpacity="0.88" />
              <stop offset="56%" stopColor="#ffd400" stopOpacity="0.9" /><stop offset="100%" stopColor="#c99e00" stopOpacity="0" />
            </linearGradient>
            <filter id="vplBrilho" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {fitas.map((f) => <path key={f.d} d={f.d} fill={f.fill} />)}
          {fios.map(([d, largura]) => <path key={d} d={d} fill="none" stroke="url(#vplFio)" strokeWidth={largura} filter="url(#vplBrilho)" />)}
        </svg>
      </div>
      <div className="vpl-vinheta" aria-hidden="true" />
    </>
  )
}

// Cartão de vidro: quando `tela` muda, a tela atual some, as peças dos cantos se encontram no centro,
// soltam a onda e só então a nova tela aparece. `aoEntrar` avisa o momento da troca.
export default function CartaoVidro({ tela, aoEntrar, topo, children }) {
  const [exibida, setExibida] = useState(tela)
  const [saindo, setSaindo] = useState(false)
  const [voando, setVoando] = useState(false)
  const [onda, setOnda] = useState(0)
  const [tamanho, setTamanho] = useState({ w: 0, h: 0 })
  const cartaoRef = useRef(null)
  const exibidaRef = useRef(tela)
  const aoEntrarRef = useRef(aoEntrar)
  useEffect(() => { aoEntrarRef.current = aoEntrar })

  useEffect(() => {
    const el = cartaoRef.current
    // offsetWidth/Height ignoram a inclinação; getBoundingClientRect mediria o cartão distorcido.
    const medir = () => setTamanho({ w: el.offsetWidth, h: el.offsetHeight })
    const observador = new ResizeObserver(medir)
    observador.observe(el)
    medir()
    return () => observador.disconnect()
  }, [])

  useEffect(() => {
    if (tela === exibidaRef.current) { setSaindo(false); setVoando(false); return undefined }
    const trocar = () => { exibidaRef.current = tela; aoEntrarRef.current?.(tela); setExibida(tela) }
    if (semMovimento()) { trocar(); return undefined }
    setSaindo(true)
    const tempos = [
      setTimeout(() => setVoando(true), 150),
      setTimeout(() => { setOnda((n) => n + 1); trocar() }, 950),
      setTimeout(() => setVoando(false), 1050),
      setTimeout(() => setSaindo(false), 1250),
    ]
    return () => tempos.forEach(clearTimeout)
  }, [tela])

  function inclinar(e) {
    if (e.pointerType !== 'mouse' || semMovimento()) return
    const r = e.currentTarget.getBoundingClientRect()
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1
    cartaoRef.current.style.transform =
      `perspective(1000px) rotateX(${(ny * INCLINACAO).toFixed(2)}deg) rotateY(${(-nx * INCLINACAO).toFixed(2)}deg)`
  }

  const d = contorno(tamanho.w, tamanho.h)
  const recorte = d ? `path('${d}')` : undefined
  const dx = tamanho.w / 2 - 30
  const dy = tamanho.h / 2 - 30

  return (
    <div className="vp-login">
      <Fundo />
      <main className="vpl-palco">
        <div className="vpl-casca" onPointerMove={inclinar} onPointerLeave={() => { cartaoRef.current.style.transform = '' }}>
          <div className="vpl-halo" aria-hidden="true" />
          <section ref={cartaoRef} className="vpl-cartao" aria-label="Acesso ao portal VerticalParts">
            <div className="vpl-vidro" style={{ clipPath: recorte }} />
            <div className="vpl-ondas" style={{ clipPath: recorte }} aria-hidden="true">
              {onda > 0 && <div key={onda} className="vpl-onda" />}
            </div>
            <svg className="vpl-borda" viewBox={`0 0 ${tamanho.w || 1} ${tamanho.h || 1}`} aria-hidden="true">
              <defs>
                <linearGradient id="vplContorno" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffea8a" stopOpacity="0.88" /><stop offset="30%" stopColor="#f5c400" stopOpacity="0.44" />
                  <stop offset="70%" stopColor="#ffd400" stopOpacity="0.34" /><stop offset="100%" stopColor="#fff5c7" stopOpacity="0.88" />
                </linearGradient>
              </defs>
              <path className="vpl-contorno" d={d} />
              <path className="vpl-luz vpl-luz-cauda" pathLength="1000" d={d} />
              <path className="vpl-luz vpl-luz-meio" pathLength="1000" d={d} />
              <path className="vpl-luz vpl-luz-nucleo" pathLength="1000" d={d} />
            </svg>
            <Peca classe="vpl-peca-cima" desenho={PECA_CIMA} voando={voando} x={dx} y={dy} />
            <Peca classe="vpl-peca-baixo" desenho={PECA_BAIXO} voando={voando} x={-dx} y={-dy} />
            <div className="vpl-conteudo">
              {topo}
              <div key={exibida} className={`vpl-tela ${saindo ? 'is-saindo' : ''}`}>{children(exibida)}</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
