
import { Link, useNavigate } from 'react-router-dom'
import { useContext } from 'react'
import { FinanceiroContext } from '../context/FinanceiroContext'
import './Dashboard.css'

function formatarMoeda(valor) {
    return Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function Dashboard() {
    const navigate = useNavigate()

    const {
        receitas,
        despesas,
        parcelas
    } = useContext(FinanceiroContext)

    // Sair da conta
    function sairDaConta() {
        sessionStorage.removeItem('token')
        navigate('/login')
    }

    // Data atual
    const hoje = new Date()
    const anoAtual = hoje.getFullYear()
    const mesAtual = hoje.getMonth()

    const periodoAtual = `${anoAtual}-${String(mesAtual + 1).padStart(2, '0')}`

    const nomeMes = hoje.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric'
    })

    // Receitas e despesas do mês
    const receitasDoMes = receitas.filter(item =>
        item.data?.startsWith(periodoAtual)
    )

    const despesasDoMes = despesas.filter(item =>
        item.vencimento?.startsWith(periodoAtual)
    )

    // Parcelas do mês
    const todasParcelas = parcelas.flatMap(compra =>
        compra.parcelasIndividuais || []
    )

    const parcelasDoMes = todasParcelas.filter(item =>
        item.vencimento?.startsWith(periodoAtual)
    )

    // Totais financeiros
    const totalReceitasMes = receitasDoMes.reduce(
        (total, item) => total + Number(item.valor),
        0
    )

    const totalDespesasConvencionais = despesasDoMes.reduce(
        (total, item) => total + Number(item.valor),
        0
    )

    const totalParcelasMes = parcelasDoMes.reduce(
        (total, item) => total + Number(item.valor),
        0
    )

    const totalCompromissos =
        totalDespesasConvencionais + totalParcelasMes

    const saldoMensal = totalReceitasMes - totalCompromissos

    const quantidadeDespesas =
        despesasDoMes.length + parcelasDoMes.length

    const percentualDespesas = totalReceitasMes > 0
        ? (totalCompromissos / totalReceitasMes) * 100
        : null

    // Comparação entre receitas e despesas
    const maiorValor = Math.max(
        totalReceitasMes,
        totalCompromissos,
        1
    )

    const larguraReceitas =
        (totalReceitasMes / maiorValor) * 100

    const larguraDespesas =
        (totalCompromissos / maiorValor) * 100

    // Situação das parcelas
    const parcelasPagas = parcelasDoMes.filter(
        item => item.situacao === 'Paga'
    )

    const parcelasPendentes = parcelasDoMes.filter(
        item => item.situacao === 'Pendente'
    )

    const quantidadePagas = parcelasPagas.length
    const quantidadePendentes = parcelasPendentes.length
    const quantidadeTotal = parcelasDoMes.length

    const valorParcelasPagas = parcelasPagas.reduce(
        (total, item) => total + Number(item.valor),
        0
    )

    const valorParcelasPendentes = parcelasPendentes.reduce(
        (total, item) => total + Number(item.valor),
        0
    )

    const percentualParcelas = quantidadeTotal > 0
        ? Math.round((quantidadePagas / quantidadeTotal) * 100)
        : 0

    return (
        <main className="dashboard-layout">

            {/* MENU LATERAL */}
            <aside className="dashboard-sidebar">

                <Link to="/dashboard" className="sidebar-brand">
                    <img
                        src="/logo-fluxo-transparente.png"
                        alt="Fluxo Certo"
                        className="sidebar-logo"
                    />
                </Link>

                <div className="sidebar-section-title">
                    MENU PRINCIPAL
                </div>

                <nav className="sidebar-nav">

                    <Link to="/dashboard" className="sidebar-link active">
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

                    <Link to="/reserva" className="sidebar-link">
                        <span className="sidebar-icon">◉</span>
                        Reserva de emergência
                    </Link>

                    <Link to="/relatorios" className="sidebar-link">
                        <span className="sidebar-icon">▥</span>
                        Relatórios
                    </Link>

                </nav>

                <div className="sidebar-bottom">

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
                            Bem-vindo ao Fluxo Certo!
                        </span>

                        <h2>Seu controle financeiro</h2>
                    </div>

                    <div className="header-date">
                        <span>Hoje</span>
                        <strong>
                            {hoje.toLocaleDateString('pt-BR')}
                        </strong>
                    </div>
                </header>

                <section className="dashboard-content">

                    <div className="dashboard-welcome">
                        <div>
                            <span className="welcome-label">
                                VISÃO GERAL
                            </span>

                            <h1>Resumo financeiro</h1>

                            <p>
                                Acompanhe sua movimentação em {nomeMes}.
                            </p>
                        </div>
                    </div>

                    {/* CARDS FINANCEIROS */}
                    <section className="summary-cards">

                        <article className="summary-card card-receitas">
                            <div className="summary-card-top">
                                <span>Receitas do mês</span>
                                <span className="summary-icon">↗</span>
                            </div>

                            <h2>{formatarMoeda(totalReceitasMes)}</h2>

                            <p>
                                {receitasDoMes.length} lançamento(s) registrado(s)
                            </p>
                        </article>

                        <article className="summary-card card-despesas">
                            <div className="summary-card-top">
                                <span>Compromissos do mês</span>
                                <span className="summary-icon">↘</span>
                            </div>

                            <h2>{formatarMoeda(totalCompromissos)}</h2>

                            <p>
                                {quantidadeDespesas} compromisso(s) registrado(s)
                            </p>
                        </article>

                        <article className="summary-card card-saldo">
                            <div className="summary-card-top">
                                <span>Saldo do mês</span>
                                <span className="summary-icon">₢</span>
                            </div>

                            <h2>{formatarMoeda(saldoMensal)}</h2>

                            <p>
                                {saldoMensal >= 0
                                    ? 'Saldo positivo'
                                    : 'Atenção ao seu orçamento'}
                            </p>
                        </article>

                    </section>

                    {/* ANÁLISES */}
                    <section className="dashboard-analises">

                        <article className="dashboard-box">

                            <div className="box-heading">
                                <div>
                                    <h3>Comprometimento da renda</h3>
                                    <p>
                                        Quanto da sua receita está comprometida?
                                    </p>
                                </div>
                            </div>

                            {percentualDespesas !== null ? (
                                <>
                                    <div className="analysis-percentage">
                                        {percentualDespesas.toFixed(1)}%
                                    </div>

                                    <div className="progress-track">
                                        <div
                                            className="progress-fill"
                                            style={{
                                                width: `${Math.min(percentualDespesas, 100)}%`
                                            }}
                                        />
                                    </div>

                                    <p className="analysis-description">
                                        {percentualDespesas > 100
                                            ? 'Seus compromissos ultrapassaram suas receitas.'
                                            : 'Percentual da receita utilizado com compromissos.'}
                                    </p>
                                </>
                            ) : (
                                <p className="empty-message">
                                    Cadastre receitas para visualizar esta análise.
                                </p>
                            )}

                        </article>

                        <article className="dashboard-box">

                            <div className="box-heading">
                                <div>
                                    <h3>Receitas x Compromissos</h3>
                                    <p>Comparação dos valores deste mês</p>
                                </div>
                            </div>

                            <div className="comparison-item">
                                <div className="comparison-label">
                                    <span>Receitas</span>
                                    <strong>
                                        {formatarMoeda(totalReceitasMes)}
                                    </strong>
                                </div>

                                <div className="comparison-track">
                                    <div
                                        className="comparison-fill revenue-fill"
                                        style={{ width: `${larguraReceitas}%` }}
                                    />
                                </div>
                            </div>

                            <div className="comparison-item">
                                <div className="comparison-label">
                                    <span>Compromissos</span>
                                    <strong>
                                        {formatarMoeda(totalCompromissos)}
                                    </strong>
                                </div>

                                <div className="comparison-track">
                                    <div
                                        className="comparison-fill expense-fill"
                                        style={{ width: `${larguraDespesas}%` }}
                                    />
                                </div>
                            </div>

                        </article>

                    </section>

                    {/* PARCELAS */}
                    <section className="dashboard-parcelas">

                        <div className="parcelas-heading">
                            <div>
                                <h3>Acompanhamento de parcelas</h3>
                                <p>
                                    Situação das parcelas com vencimento neste mês.
                                </p>
                            </div>

                            <Link to="/parcelas" className="parcelas-link">
                                Ver detalhes →
                            </Link>
                        </div>

                        <div className="parcelas-resumo">

                            <div className="parcela-info">
                                <span className="parcela-status status-paga">
                                    Pagas
                                </span>

                                <strong>{quantidadePagas}</strong>

                                <p>{formatarMoeda(valorParcelasPagas)}</p>
                            </div>

                            <div className="parcela-info">
                                <span className="parcela-status status-pendente">
                                    Pendentes
                                </span>

                                <strong>{quantidadePendentes}</strong>

                                <p>{formatarMoeda(valorParcelasPendentes)}</p>
                            </div>

                            <div className="parcela-info">
                                <span className="parcela-status status-total">
                                    Total
                                </span>

                                <strong>{quantidadeTotal}</strong>

                                <p>{formatarMoeda(totalParcelasMes)}</p>
                            </div>

                        </div>

                        <div className="parcelas-progress-area">
                            <div className="parcelas-progress-label">
                                <span>Progresso de pagamento</span>
                                <strong>{percentualParcelas}%</strong>
                            </div>

                            <div className="progress-track">
                                <div
                                    className="progress-fill parcelas-fill"
                                    style={{ width: `${percentualParcelas}%` }}
                                />
                            </div>
                        </div>

                    </section>

                    <footer className="dashboard-footer">
                        FLUXO CERTO — Sua vida financeira em equilíbrio.
                    </footer>

                </section>

            </div>

        </main>
    )
}

export default Dashboard
