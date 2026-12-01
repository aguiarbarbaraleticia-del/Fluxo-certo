
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Reserva.css'

const API_URL = 'http://localhost:3000/reserva'

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function obterDataAtual() {
    const hoje = new Date()
    const ano = hoje.getFullYear()
    const mes = String(hoje.getMonth() + 1).padStart(2, '0')
    const dia = String(hoje.getDate()).padStart(2, '0')

    return `${ano}-${mes}-${dia}`
}

function Reserva() {
    const navigate = useNavigate()

    const [reserva, setReserva] = useState(null)
    const [movimentacoes, setMovimentacoes] = useState([])

    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState('')
    const [mensagem, setMensagem] = useState('')

    const [valorMeta, setValorMeta] = useState('')
    const [valor, setValor] = useState('')
    const [tipo, setTipo] = useState('deposito')
    const [descricao, setDescricao] = useState('')
    const [dataMovimentacao, setDataMovimentacao] = useState(obterDataAtual())

    const [novaMeta, setNovaMeta] = useState('')

    function obterToken() {
        return sessionStorage.getItem('token')
    }

    function sairDaConta() {
        sessionStorage.removeItem('token')
        sessionStorage.removeItem('usuario')
        navigate('/login')
    }

    function obterCabecalho() {
        return {
            Authorization: `Bearer ${obterToken()}`
        }
    }

    async function carregarReserva() {
        try {
            setCarregando(true)
            setErro('')

            const resposta = await fetch(API_URL, {
                headers: obterCabecalho()
            })

            const dados = await resposta.json()

            if (resposta.status === 401 || resposta.status === 403) {
                sessionStorage.removeItem('token')
                navigate('/login')
                return
            }

            if (resposta.status === 404) {
                setReserva(null)
                setMovimentacoes([])
                return
            }

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível carregar sua reserva.'
                )
            }

            setReserva(dados)
            setNovaMeta(String(dados.valor_meta || ''))

            await carregarMovimentacoes()

        } catch (erro) {
            setErro(erro.message)
        } finally {
            setCarregando(false)
        }
    }

    async function carregarMovimentacoes() {
        const resposta = await fetch(`${API_URL}/movimentacoes`, {
            headers: obterCabecalho()
        })

        const dados = await resposta.json()

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem || 'Não foi possível carregar o histórico.'
            )
        }

        setMovimentacoes(dados)
    }

    useEffect(() => {
        if (!obterToken()) {
            navigate('/login')
            return
        }

        carregarReserva()
    }, [])

    async function criarReserva(event) {
        event.preventDefault()

        try {
            setErro('')
            setMensagem('')

            const resposta = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...obterCabecalho()
                },
                body: JSON.stringify({
                    valor_meta: Number(valorMeta)
                })
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível criar a reserva.'
                )
            }

            setMensagem(dados.mensagem)
            setValorMeta('')

            await carregarReserva()

        } catch (erro) {
            setErro(erro.message)
        }
    }

    async function atualizarMeta(event) {
        event.preventDefault()

        try {
            setErro('')
            setMensagem('')

            const resposta = await fetch(`${API_URL}/meta`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...obterCabecalho()
                },
                body: JSON.stringify({
                    valor_meta: Number(novaMeta)
                })
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível atualizar a meta.'
                )
            }

            setMensagem(dados.mensagem)
            await carregarReserva()

        } catch (erro) {
            setErro(erro.message)
        }
    }

    async function registrarMovimentacao(event) {
        event.preventDefault()

        try {
            setErro('')
            setMensagem('')

            const resposta = await fetch(`${API_URL}/movimentacoes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...obterCabecalho()
                },
                body: JSON.stringify({
                    tipo,
                    valor: Number(valor),
                    descricao: descricao.trim(),
                    data_movimentacao: dataMovimentacao
                })
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível registrar a movimentação.'
                )
            }

            setMensagem(dados.mensagem)
            setValor('')
            setDescricao('')
            setDataMovimentacao(obterDataAtual())

            await carregarReserva()

        } catch (erro) {
            setErro(erro.message)
        }
    }

    const saldo = Number(reserva?.saldo || 0)
    const meta = Number(reserva?.valor_meta || 0)

    const percentual = meta > 0
        ? Math.min((saldo / meta) * 100, 100)
        : 0

    const saldoRestante = Math.max(meta - saldo, 0)

    if (carregando) {
        return (
            <main className="reserva-loading">
                <p>Carregando sua reserva de emergência...</p>
            </main>
        )
    }

    return (
        <main className="dashboard-layout">

            {/* MENU LATERAL */}
            <aside className="dashboard-sidebar">

                <Link to="/dashboard" className="sidebar-brand">
                    <span className="brand-symbol">FC</span>

                    <span className="brand-name">
                        FLUXO <strong>CERTO</strong>
                    </span>
                </Link>

                <div className="sidebar-section-title">
                    MENU PRINCIPAL
                </div>

                <nav className="sidebar-nav">

                    <Link to="/dashboard" className="sidebar-link">
                        <span className="sidebar-icon">⌂</span>
                        Visão geral
                    </Link>

                    <Link to="/receitas" className="sidebar-link">
                        <span className="sidebar-icon">↗</span>
                        Receitas
                    </Link>

                    <Link to="/despesas" className="sidebar-link">
                        <span className="sidebar-icon">↘</span>
                        Despesas
                    </Link>

                    <Link to="/cartoes" className="sidebar-link">
                        <span className="sidebar-icon">▣</span>
                        Cartões
                    </Link>

                    <Link to="/parcelas" className="sidebar-link">
                        <span className="sidebar-icon">▤</span>
                        Contas e parcelas
                    </Link>

                    <Link to="/reserva" className="sidebar-link active">
                        <span className="sidebar-icon">◉</span>
                        Reserva de emergência
                    </Link>

                    <Link to="/relatorios" className="sidebar-link">
                        <span className="sidebar-icon">▥</span>
                        Relatórios
                    </Link>

                </nav>

                <div className="sidebar-bottom">

                    <div className="sidebar-message">
                        <span>💚</span>
                        <p>
                            Sua vida financeira
                            em equilíbrio.
                        </p>
                    </div>

                    <button
                        className="sidebar-logout"
                        onClick={sairDaConta}
                    >
                        <span className="sidebar-icon">↪</span>
                        Sair da conta
                    </button>

                </div>

            </aside>

            {/* CONTEÚDO PRINCIPAL */}
            <div className="dashboard-main">

                <header className="dashboard-header">
                    <div>
                        <span className="header-greeting">
                            Planeje seu futuro!
                        </span>

                        <h2>Reserva de emergência</h2>
                    </div>

                    <div className="header-date">
                        <span>Hoje</span>
                        <strong>
                            {new Date().toLocaleDateString('pt-BR')}
                        </strong>
                    </div>
                </header>

                <section className="reserva-content">

                    <div className="reserva-intro">
                        <span className="reserva-eyebrow">
                            SEGURANÇA FINANCEIRA
                        </span>

                        <h1>Sua tranquilidade começa aqui.</h1>

                        <p>
                            Construa sua reserva financeira e esteja
                            preparado para imprevistos.
                        </p>
                    </div>

                    {erro && (
                        <div className="reserva-alerta reserva-alerta-erro">
                            {erro}
                        </div>
                    )}

                    {mensagem && (
                        <div className="reserva-alerta reserva-alerta-sucesso">
                            {mensagem}
                        </div>
                    )}

                    {/* CADASTRO DA PRIMEIRA RESERVA */}
                    {!reserva ? (

                        <section className="reserva-card reserva-criar-card">
                            <div className="reserva-card-icon">◉</div>

                            <h2>Vamos começar sua reserva?</h2>

                            <p>
                                Defina uma meta financeira para começar
                                a construir sua segurança.
                            </p>

                            <form onSubmit={criarReserva}>
                                <label htmlFor="valorMeta">
                                    Qual é sua meta de economia?
                                </label>

                                <div className="reserva-input-moeda">
                                    <span>R$</span>

                                    <input
                                        id="valorMeta"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        placeholder="Ex.: 5000,00"
                                        value={valorMeta}
                                        onChange={(event) =>
                                            setValorMeta(event.target.value)
                                        }
                                        required
                                    />
                                </div>

                                <button type="submit" className="reserva-btn-principal">
                                    Criar minha reserva
                                </button>
                            </form>
                        </section>

                    ) : (

                        <>

                            {/* CARDS DE RESUMO */}
                            <section className="reserva-summary">

                                <article className="reserva-summary-card">
                                    <div className="reserva-summary-top">
                                        <span>Saldo acumulado</span>
                                        <span className="reserva-icon saldo-icon">R$</span>
                                    </div>

                                    <h2>{formatarMoeda(saldo)}</h2>

                                    <p>Valor disponível na sua reserva</p>
                                </article>

                                <article className="reserva-summary-card">
                                    <div className="reserva-summary-top">
                                        <span>Meta financeira</span>
                                        <span className="reserva-icon meta-icon">◎</span>
                                    </div>

                                    <h2>{formatarMoeda(meta)}</h2>

                                    <p>Seu objetivo de economia</p>
                                </article>

                                <article className="reserva-summary-card">
                                    <div className="reserva-summary-top">
                                        <span>Falta economizar</span>
                                        <span className="reserva-icon restante-icon">↗</span>
                                    </div>

                                    <h2>{formatarMoeda(saldoRestante)}</h2>

                                    <p>
                                        {saldo >= meta
                                            ? 'Parabéns! Meta alcançada.'
                                            : 'Para atingir sua meta'}
                                    </p>
                                </article>

                            </section>

                            {/* PROGRESSO DA META */}
                            <section className="reserva-card reserva-progresso">

                                <div className="reserva-section-heading">
                                    <div>
                                        <h2>Progresso da sua reserva</h2>
                                        <p>Acompanhe sua evolução financeira.</p>
                                    </div>

                                    <strong>{percentual.toFixed(1)}%</strong>
                                </div>

                                <div className="reserva-progress-track">
                                    <div
                                        className="reserva-progress-fill"
                                        style={{ width: `${percentual}%` }}
                                    />
                                </div>

                                <div className="reserva-progress-info">
                                    <span>{formatarMoeda(saldo)} guardados</span>
                                    <span>{formatarMoeda(meta)} de meta</span>
                                </div>

                            </section>

                            {/* FORMULÁRIOS */}
                            <section className="reserva-operacoes">

                                <article className="reserva-card">

                                    <div className="reserva-section-heading">
                                        <div>
                                            <h2>Movimentar reserva</h2>
                                            <p>Registre depósitos e retiradas.</p>
                                        </div>
                                    </div>

                                    <div className="reserva-tabs">
                                        <button
                                            type="button"
                                            className={tipo === 'deposito' ? 'reserva-tab ativo' : 'reserva-tab'}
                                            onClick={() => setTipo('deposito')}
                                        >
                                            + Depositar
                                        </button>

                                        <button
                                            type="button"
                                            className={tipo === 'retirada' ? 'reserva-tab ativo retirada-ativa' : 'reserva-tab'}
                                            onClick={() => setTipo('retirada')}
                                        >
                                            − Retirar
                                        </button>
                                    </div>

                                    <form
                                        className="reserva-form"
                                        onSubmit={registrarMovimentacao}
                                    >

                                        <div className="reserva-field">
                                            <label htmlFor="valorMovimentacao">
                                                Valor
                                            </label>

                                            <div className="reserva-input-moeda">
                                                <span>R$</span>

                                                <input
                                                    id="valorMovimentacao"
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    placeholder="0,00"
                                                    value={valor}
                                                    onChange={(event) => setValor(event.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="reserva-field">
                                            <label htmlFor="dataMovimentacao">
                                                Data da movimentação
                                            </label>

                                            <input
                                                id="dataMovimentacao"
                                                type="date"
                                                value={dataMovimentacao}
                                                onChange={(event) => setDataMovimentacao(event.target.value)}
                                                required
                                            />
                                        </div>

                                        <div className="reserva-field reserva-field-full">
                                            <label htmlFor="descricao">
                                                Descrição (opcional)
                                            </label>

                                            <input
                                                id="descricao"
                                                type="text"
                                                placeholder="Ex.: Depósito mensal"
                                                value={descricao}
                                                onChange={(event) => setDescricao(event.target.value)}
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            className="reserva-btn-principal"
                                        >
                                            {tipo === 'deposito'
                                                ? 'Registrar depósito'
                                                : 'Registrar retirada'}
                                        </button>

                                    </form>

                                </article>

                                {/* ATUALIZAR META */}
                                <article className="reserva-card">

                                    <div className="reserva-section-heading">
                                        <div>
                                            <h2>Minha meta</h2>
                                            <p>Altere seu objetivo de economia.</p>
                                        </div>
                                    </div>

                                    <form
                                        className="reserva-form reserva-meta-form"
                                        onSubmit={atualizarMeta}
                                    >
                                        <div className="reserva-field reserva-field-full">
                                            <label htmlFor="novaMeta">
                                                Nova meta financeira
                                            </label>

                                            <div className="reserva-input-moeda">
                                                <span>R$</span>

                                                <input
                                                    id="novaMeta"
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    value={novaMeta}
                                                    onChange={(event) => setNovaMeta(event.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <button
                                            type="submit"
                                            className="reserva-btn-secundario"
                                        >
                                            Atualizar meta
                                        </button>
                                    </form>

                                </article>

                            </section>

                            {/* HISTÓRICO */}
                            <section className="reserva-card reserva-historico">

                                <div className="reserva-section-heading">
                                    <div>
                                        <h2>Histórico de movimentações</h2>
                                        <p>Acompanhe os depósitos e retiradas realizados.</p>
                                    </div>
                                </div>

                                {movimentacoes.length === 0 ? (

                                    <div className="reserva-historico-vazio">
                                        <span>◷</span>
                                        <p>
                                            Você ainda não possui movimentações.
                                            Seu histórico aparecerá aqui.
                                        </p>
                                    </div>

                                ) : (

                                    <div className="reserva-tabela-container">
                                        <table className="reserva-tabela">
                                            <thead>
                                                <tr>
                                                    <th>Movimentação</th>
                                                    <th>Descrição</th>
                                                    <th>Data</th>
                                                    <th>Valor</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {movimentacoes.map((item) => (
                                                    <tr key={item.id}>
                                                        <td>
                                                            <span className={
                                                                item.tipo === 'deposito'
                                                                    ? 'reserva-tipo deposito'
                                                                    : 'reserva-tipo retirada'
                                                            }>
                                                                {item.tipo === 'deposito'
                                                                    ? 'Depósito'
                                                                    : 'Retirada'}
                                                            </span>
                                                        </td>

                                                        <td>
                                                            {item.descricao || 'Sem descrição'}
                                                        </td>

                                                        <td>
                                                            {item.data_movimentacao
                                                                ? new Date(
                                                                    `${String(item.data_movimentacao).slice(0, 10)}T00:00:00`
                                                                ).toLocaleDateString('pt-BR')
                                                                : '—'}
                                                        </td>

                                                        <td className={
                                                            item.tipo === 'deposito'
                                                                ? 'valor-deposito'
                                                                : 'valor-retirada'
                                                        }>
                                                            {item.tipo === 'deposito' ? '+' : '-'}
                                                            {formatarMoeda(item.valor)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                )}

                            </section>

                        </>

                    )}

                    <footer className="reserva-footer">
                        FLUXO CERTO — Sua vida financeira em equilíbrio.
                    </footer>

                </section>

            </div>

        </main>
    )
}

export default Reserva
