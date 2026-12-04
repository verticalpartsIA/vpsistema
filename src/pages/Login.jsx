import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { Mail, Lock, AlertCircle, Eye, EyeOff, Smartphone, ShieldCheck } from 'lucide-react'
import { lerResposta, classificarCodigo, combinarConfirmacoes } from '../lib/loginRespostas'
import CartaoVidro from './login/CartaoVidro'
import BotaoEnvio from './login/BotaoEnvio'
import GradeCodigo from './login/GradeCodigo'
import './login/login.css'

const CODIGO_INICIAL = { estado: 'digitando', mensagem: '', recusa: null, codigos: null }
const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const chamar = async (funcao, body) => lerResposta(await supabase.functions.invoke(funcao, { body }))

// ── Peças de formulário ──────────────────────────────────────────────────────
function Cabecalho({ titulo, destaque, children }) {
  return (
    <div className="vpl-cabecalho">
      <h1 className="text-[23px] font-bold leading-tight tracking-tight text-white">
        {titulo} <span className="vpl-destaque">{destaque}</span>
      </h1>
      <p className="mt-1 text-xs text-neutral-400">{children}</p>
    </div>
  )
}

function Campo({ id, label, type = 'text', value, onChange, placeholder, icone, autoComplete, senha }) {
  const [visivel, setVisivel] = useState(false)
  return (
    <div className="mb-3.5">
      <label htmlFor={id} className="mb-1.5 ml-0.5 block text-[11.5px] font-medium text-neutral-300">{label}</label>
      <div className="vpl-campo">
        <span className="pointer-events-none absolute left-3.5 text-neutral-400">{icone}</span>
        <input id={id} name={id} type={senha ? (visivel ? 'text' : 'password') : type} value={value}
          onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required autoComplete={autoComplete} />
        {senha && (
          <button type="button" tabIndex={-1} onClick={() => setVisivel((v) => !v)} aria-label="Mostrar ou ocultar a senha"
            className="absolute right-2.5 cursor-pointer p-1 text-neutral-400 transition-colors hover:text-yellow-200">
            {visivel ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  )
}

function Aviso({ texto, tom = 'erro' }) {
  if (!texto) return null
  const cores = tom === 'erro' ? 'border-red-500 bg-red-950/50 text-red-200' : 'border-amber-500 bg-amber-950/50 text-amber-200'
  return (
    <div role={tom === 'erro' ? 'alert' : 'status'} className={`mt-3 flex items-center gap-2 rounded-lg border-l-[3px] px-3.5 py-2.5 text-xs ${cores}`}>
      <AlertCircle className="h-4 w-4 shrink-0" />
      <p>{texto}</p>
    </div>
  )
}

const Link = ({ children, ...props }) => <button type="button" className="vpl-link" {...props}>{children}</button>

// Tela de código (acesso e recuperação): cabeçalho, grade e o que fazer quando algo não dá certo.
function TelaCodigo({ codigo, pausada, titulo, destaque, texto, sucesso, rotulos, aoCompletar, aoDigitar, links }) {
  const verificado = codigo.estado === 'verificado'
  const comemorando = verificado || codigo.estado === 'fundindo'
  return (
    <div className={codigo.estado === 'fundindo' ? 'is-fundindo' : verificado ? 'is-verificado' : ''}>
      <div className="mb-5 text-center">
        <div className="vpl-selo">{verificado ? <ShieldCheck className="h-[18px] w-[18px]" /> : <Smartphone className="h-[18px] w-[18px]" />}</div>
        <h1 className="text-[22px] font-bold leading-tight tracking-tight text-white">
          {verificado ? sucesso[0] : titulo} <span className="vpl-destaque">{verificado ? sucesso[1] : destaque}</span>
        </h1>
        <p className="mt-2 text-xs text-neutral-400">{verificado ? sucesso[2] : texto}</p>
      </div>
      <form onSubmit={(e) => e.preventDefault()} autoComplete="off" noValidate>
        <GradeCodigo rotulos={rotulos} estado={codigo.estado} recusa={codigo.recusa} pausada={pausada} aoCompletar={aoCompletar} aoDigitar={aoDigitar} />
      </form>
      <p role="status" className="mt-3.5 min-h-[18px] text-center text-xs font-semibold text-neutral-300">
        {codigo.estado === 'verificando' ? 'Verificando...' : ''}
      </p>
      {!comemorando && (
        <>
          <p role="alert" className="text-center text-xs font-semibold text-red-400">{codigo.mensagem}</p>
          {!pausada && codigo.estado === 'falha' && codigo.codigos && <Link onClick={() => aoCompletar(codigo.codigos)}>Tentar de novo</Link>}
          {links}
        </>
      )}
    </div>
  )
}

// ── Página ───────────────────────────────────────────────────────────────────
export default function Login({ notice = null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tela, setTela] = useState('login') // login | twofa | forgot | codes | reset
  const [botao, setBotao] = useState('parado')
  const [error, setError] = useState('')
  const [codigo, setCodigo] = useState(CODIGO_INICIAL)
  const [rodada, setRodada] = useState(0) // muda para zerar a grade depois de um reenvio
  const [confirmacao, setConfirmacao] = useState('Código enviado!')
  // 2º fator: código enviado por WhatsApp depois de e-mail + senha corretos.
  const [desafio, setDesafio] = useState(null) // { challengeId, phoneHint }
  const [espera, setEspera] = useState(0)
  const [reenviando, setReenviando] = useState(false)
  // Recuperação de senha com 2FA (specs/001-recuperacao-senha-2fa): dois códigos de 6 dígitos —
  // e-mail e WhatsApp — confirmados juntos, nunca um link com token na URL.
  const [challengeId, setChallengeId] = useState(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPass, setConfirmPass] = useState('')

  // Cada envio ganha um número; voltar ou trocar de tela invalida o anterior, e a resposta atrasada
  // é ignorada — inclusive antes de abrir sessão.
  const pedidoRef = useRef(0)
  const temposRef = useRef([])
  const erroDaProximaRef = useRef('')
  const limparTempos = () => { temposRef.current.forEach(clearTimeout); temposRef.current = [] }
  const novoPedido = () => { limparTempos(); pedidoRef.current += 1; return pedidoRef.current }
  const vale = (id) => id === pedidoRef.current
  const depois = (ms, fn) => temposRef.current.push(setTimeout(fn, ms))
  useEffect(() => limparTempos, [])
  // Trava imediata contra envio repetido: o estado do React só muda no próximo render, e cada
  // pedido a mais dispara outro código por WhatsApp.
  const enviandoRef = useRef(false)
  const reenvioRef = useRef(false)
  useEffect(() => { if (botao === 'parado') enviandoRef.current = false }, [botao])
  useEffect(() => { if (!reenviando) reenvioRef.current = false }, [reenviando])

  useEffect(() => {
    if (espera <= 0) return undefined
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  function irPara(destino, erro = '') {
    novoPedido()
    erroDaProximaRef.current = erro
    if (destino === 'login' && tela === 'twofa') { setPassword(''); setDesafio(null) }
    if (destino === tela) { setError(erro); setBotao('parado') }
    setReenviando(false)
    setTela(destino)
  }

  // O estado só é zerado no instante da troca, para a tela que está saindo não mudar à vista.
  function aoEntrar() {
    setBotao('parado')
    setCodigo(CODIGO_INICIAL)
    setError(erroDaProximaRef.current)
    erroDaProximaRef.current = ''
  }

  const falhar = (mensagem) => { setError(mensagem); setBotao('parado') }

  // Abre a sessão com os tokens devolvidos pelo servidor (SIGNED_IN dispara em App.jsx).
  async function openSession(tokens) {
    const { error: sessionError } = await supabase.auth.setSession({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
    })
    if (sessionError) { irPara('login', 'Não foi possível iniciar a sessão. Tente novamente.'); return }
    setPassword('')
  }

  // Login direto (contas ainda sem 2FA ativo). O servidor decide: 'legacy' = sem 2FA.
  async function legacyLogin() {
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) { falhar('E-mail ou senha inválidos. Tente novamente.'); return }
    const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', data.user.id).single()
    if (profile && profile.is_active === false) {
      await supabase.auth.signOut()
      falhar('Sua conta está desativada. Fale com o administrador.')
      return
    }
    setPassword('')
    setBotao('parado')
  }

  function guardarDesafio(corpo) {
    setDesafio({ challengeId: corpo.challenge_id, phoneHint: corpo.phone_hint })
    setEspera(30)
  }

  // Passo 1: o servidor confere e-mail + senha e, se corretos, envia o código por WhatsApp.
  async function handleLogin(e) {
    e.preventDefault()
    if (enviandoRef.current || botao !== 'parado') return
    enviandoRef.current = true
    const id = novoPedido()
    setError('')
    setBotao('trabalhando')
    const { corpo } = await chamar('login-start', { email, password })
    if (!vale(id)) return
    if (corpo?.mode === 'legacy') { await legacyLogin(); return }
    if (corpo?.mode === 'session') {
      setConfirmacao('Tudo certo!')
      setBotao('confirmado')
      depois(800, () => openSession(corpo))
      return
    }
    if (corpo?.mode === 'code') {
      guardarDesafio(corpo)
      setConfirmacao('Código enviado!')
      setBotao('confirmado')
      depois(800, () => irPara('twofa'))
      return
    }
    falhar(corpo?.error || 'Não foi possível entrar agora. Tente novamente.')
  }

  async function reenviar() {
    if (reenvioRef.current) return
    reenvioRef.current = true
    const id = novoPedido()
    setReenviando(true)
    setCodigo((c) => ({ ...c, mensagem: '' }))
    const { corpo } = await chamar('login-start', { email, password })
    if (!vale(id)) return
    setReenviando(false)
    if (corpo?.mode === 'code') { guardarDesafio(corpo); setCodigo(CODIGO_INICIAL); setRodada((n) => n + 1); return }
    if (corpo?.mode === 'session') { await openSession(corpo); return }
    if (corpo?.mode === 'legacy') { await legacyLogin(); return }
    setCodigo((c) => ({ ...c, mensagem: corpo?.error || 'Não foi possível reenviar o código. Tente novamente.' }))
  }

  // Fusão e confirmação; `seguir` roda por temporizador, nunca por evento de animação.
  function comemorar(seguir, esperaTotal) {
    const parado = semMovimento()
    setCodigo({ ...CODIGO_INICIAL, estado: parado ? 'verificado' : 'fundindo' })
    if (!parado) depois(400, () => setCodigo({ ...CODIGO_INICIAL, estado: 'verificado' }))
    depois(parado ? 500 : esperaTotal, seguir)
  }

  function naoPassou(resultado, codigos) {
    if (resultado.tipo === 'recusado') {
      setCodigo((c) => ({ ...CODIGO_INICIAL, mensagem: resultado.mensagem, recusa: { grupos: resultado.errados || [0], n: (c.recusa?.n || 0) + 1 } }))
      return
    }
    setCodigo({ ...CODIGO_INICIAL, estado: resultado.tipo, mensagem: resultado.mensagem, codigos })
  }

  // Passo 2: confere o código recebido por WhatsApp.
  async function conferirAcesso(codigos) {
    // Durante o reenvio o desafio vai mudar: conferir agora descartaria o código recém-enviado.
    if (reenvioRef.current) return
    const id = novoPedido()
    setCodigo({ ...CODIGO_INICIAL, estado: 'verificando' })
    const resposta = await chamar('login-verify', { challenge_id: desafio?.challengeId, code: codigos[0] })
    if (!vale(id)) return
    const resultado = classificarCodigo(resposta, (c) => Boolean(c?.access_token))
    if (resultado.tipo !== 'ok') { naoPassou(resultado, codigos); return }
    comemorar(() => openSession(resultado.corpo), 1500)
  }

  // Passo 1 da recuperação: pede os dois códigos (e-mail + WhatsApp). Resposta sempre genérica —
  // nunca revela se o e-mail existe nem se falta celular (reset-start, specs/001-recuperacao-senha-2fa).
  async function handleForgotPassword(e) {
    e.preventDefault()
    if (enviandoRef.current || botao !== 'parado') return
    enviandoRef.current = true
    const id = novoPedido()
    setError('')
    setBotao('trabalhando')
    const { corpo } = await chamar('reset-start', { email })
    if (!vale(id)) return
    if (!corpo?.challenge_id) { falhar('Não foi possível enviar o código. Tente novamente em instantes.'); return }
    setChallengeId(corpo.challenge_id)
    setBotao('confirmado')
    depois(800, () => irPara('codes'))
  }

  // Passo 2: confirma os dois códigos juntos. Só libera a troca de senha quando os dois batem.
  async function conferirRecuperacao(codigos) {
    const id = novoPedido()
    setCodigo({ ...CODIGO_INICIAL, estado: 'verificando' })
    const respostas = await Promise.all([
      chamar('reset-confirm-email', { challenge_id: challengeId, code: codigos[0] }),
      chamar('reset-confirm-whatsapp', { challenge_id: challengeId, code: codigos[1] }),
    ])
    if (!vale(id)) return
    const resultado = combinarConfirmacoes(respostas.map((r) => classificarCodigo(r, (c) => Boolean(c?.ok))))
    if (resultado.tipo !== 'ok') { naoPassou(resultado, codigos); return }
    comemorar(() => irPara('reset'), 2000)
  }

  async function handleSetNewPassword(e) {
    e.preventDefault()
    if (enviandoRef.current || botao !== 'parado') return
    if (newPassword.length < 8) { setError('A senha deve ter pelo menos 8 caracteres.'); return }
    if (newPassword !== confirmPass) { setError('As senhas não coincidem. Verifique e tente novamente.'); return }
    enviandoRef.current = true
    const id = novoPedido()
    setError('')
    setBotao('trabalhando')
    const { corpo } = await chamar('reset-complete', { challenge_id: challengeId, new_password: newPassword })
    if (!vale(id)) return
    if (!corpo?.ok) { falhar(corpo?.error || 'Não foi possível redefinir a senha. Peça novos códigos.'); return }
    setBotao('confirmado')
    depois(1500, () => { setNewPassword(''); setConfirmPass(''); setChallengeId(null); irPara('login') })
  }

  const voltar = <Link onClick={() => irPara('login')}>← Voltar para o login</Link>
  const icone = { mail: <Mail className="h-4 w-4" />, lock: <Lock className="h-4 w-4" /> }

  function renderTela(atual) {
    if (atual === 'twofa') {
      return (
        <TelaCodigo key={rodada} codigo={codigo} pausada={reenviando} titulo="Verifique seu" destaque="acesso"
          texto={<>Enviamos um código de 6 dígitos por WhatsApp para <strong className="text-white">{desafio?.phoneHint}</strong>. Ele vale por 5 minutos.</>}
          sucesso={['Verificado com', 'sucesso', 'Seu acesso foi confirmado.']}
          rotulos={['Código do WhatsApp']} aoCompletar={conferirAcesso}
          aoDigitar={() => codigo.mensagem && setCodigo(CODIGO_INICIAL)}
          links={<>
            <Link disabled={reenviando || espera > 0 || codigo.estado === 'verificando'} onClick={reenviar}>
              {reenviando ? 'Reenviando...' : espera > 0 ? `Reenviar código em ${espera}s` : 'Reenviar código'}
            </Link>
            {voltar}
          </>} />
      )
    }
    if (atual === 'codes') {
      return (
        <TelaCodigo codigo={codigo} titulo="Digite os" destaque="dois códigos"
          texto={<>Se <strong className="break-all text-white">{email}</strong> estiver cadastrado, você vai receber um código por e-mail e outro por WhatsApp.</>}
          sucesso={['Códigos', 'confirmados', 'Agora defina sua nova senha.']}
          rotulos={['Código do e-mail', 'Código do WhatsApp']} aoCompletar={conferirRecuperacao}
          aoDigitar={() => codigo.mensagem && setCodigo(CODIGO_INICIAL)}
          links={<><Link onClick={() => irPara('forgot')}>Pedir novos códigos</Link>{voltar}</>} />
      )
    }
    if (atual === 'forgot') {
      return (
        <>
          <Cabecalho titulo="Esqueceu a" destaque="senha?">
            Informe o e-mail cadastrado. Se a conta existir e tiver celular cadastrado, você vai receber um código por e-mail e outro por WhatsApp.
          </Cabecalho>
          <form onSubmit={handleForgotPassword}>
            <Campo id="vp-reset-email" label="E-mail" type="email" value={email} onChange={setEmail}
              placeholder="seu@verticalparts.com.br" icone={icone.mail} />
            <Aviso texto={error} />
            <BotaoEnvio estado={botao} rotulo="Enviar códigos" trabalhando="Enviando..." confirmado="Pedido enviado!" />
          </form>
          {voltar}
        </>
      )
    }
    if (atual === 'reset') {
      return (
        <>
          <Cabecalho titulo="Nova" destaque="senha">Escolha uma senha forte. Você fará login com ela em seguida.</Cabecalho>
          <form onSubmit={handleSetNewPassword} noValidate>
            <Campo id="vp-new-password" label="Nova senha" senha value={newPassword} onChange={setNewPassword}
              placeholder="mínimo 8 caracteres" icone={icone.lock} autoComplete="new-password" />
            <Campo id="vp-confirm-password" label="Confirmar nova senha" senha value={confirmPass} onChange={setConfirmPass}
              placeholder="repita a nova senha" icone={icone.lock} autoComplete="new-password" />
            <Aviso texto={error} />
            <BotaoEnvio estado={botao} rotulo="Salvar nova senha" trabalhando="Salvando..." confirmado="Senha redefinida!" />
          </form>
        </>
      )
    }
    return (
      <>
        <Cabecalho titulo="Entrar na" destaque="plataforma">Use seu e-mail corporativo e senha cadastrados.</Cabecalho>
        {/* autoComplete="off" no form + e-mail sem preenchimento automático: o e-mail precisa ser
            digitado sempre (pedido do cliente). A senha mantém current-password para o gerenciador. */}
        <form onSubmit={handleLogin} autoComplete="off">
          <Campo id="vp-email" label="E-mail" type="email" value={email} onChange={setEmail}
            placeholder="seu@verticalparts.com.br" icone={icone.mail} autoComplete="off" />
          <Campo id="vp-password" label="Senha" senha value={password} onChange={setPassword}
            placeholder="••••••••••" icone={icone.lock} autoComplete="current-password" />
          {/* Explica por que a pessoa voltou para cá sem ter clicado em "Sair". */}
          {!error && <Aviso texto={notice} tom="aviso" />}
          <Aviso texto={error} />
          <BotaoEnvio estado={botao} rotulo="Entrar" trabalhando="Verificando..." confirmado={confirmacao} />
        </form>
        <Link onClick={() => irPara('forgot')}>Esqueceu a senha?</Link>
      </>
    )
  }

  return (
    <CartaoVidro tela={tela} aoEntrar={aoEntrar}
      topo={<img src="/logo-white.png" alt="VerticalParts" className="mx-auto mb-7 h-8 object-contain" />}>
      {renderTela}
    </CartaoVidro>
  )
}
