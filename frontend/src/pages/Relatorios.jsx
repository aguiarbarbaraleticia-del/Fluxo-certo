
import { Link } from 'react-router-dom'
import { useContext, useState } from 'react'
import { FinanceiroContext } from '../context/FinanceiroContext'
import './Relatorios.css'

const meses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril',
    'Maio', 'Junho', 'Julho', 'Agosto',
    'Setembro', 'Outubro', 'Novembro', 'Dezembro'
]

function formatarMoeda(valor) {
    return valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function formatarData(data) {
    if (!data) return '-'

    const [ano, mes, dia] = data.split('-')
    return `${dia}/${mes}/${ano}`
}

function Relatorios() {
    const { receitas, despesas } = useContext(FinanceiroContext)

    const hoje = new Date()
    const mesAtual = String(hoje.getMonth() + 1).padStart(2, '0')
    const anoAtual = String(hoje.getFullYear())

    const [mes, setMes] = useState(mesAtual)
    const [ano, setAno] = useState(anoAtual)

    const [periodoAplicado, setPeriodoAplicado] = useState({
        mes: mesAtual,
        ano: anoAtual
    })

    const receitasPeriodo = receitas.filter((item) =>
        item.data?.startsWith(`${periodoAplicado.ano}-${periodoAplicado.mes}`)
    )

    const despesasPeriodo = despesas.filter((item) =>
        item.vencimento?.startsWith(`${periodoAplicado.ano}-${periodoAplicado.mes}`)
    )

    const totalReceitas = receitasPeriodo.reduce(
        (total, item) => total + item.valor, 0
    )

    const totalDespesas = despesasPeriodo.reduce(
        (total, item) => total + item.valor, 0
    )

    const saldo = totalReceitas - totalDespesas

    function consultarRelatorio() {
        const anoNumerico = Number(ano)

        if (
            !Number.isInteger(anoNumerico) ||
            anoNumerico < 2000 ||
            anoNumerico > 9999
        ) {
            alert('Informe um ano válido.')
            return
        }

        if (!mes) {
            alert('Selecione um mês.')
            return
        }

        setPeriodoAplicado({ mes, ano })
    }

    function exportarExcel() {
        const linhas = [
            ['Tipo', 'Descrição', 'Categoria', 'Data', 'Valor', 'Situação']
        ]

        receitasPeriodo.forEach((item) => {
            linhas.push([
                'Receita',
                item.descricao,
                item.categoria,
                formatarData(item.data),
                item.valor.toFixed(2).replace('.', ','),
                'Registrada'
            ])
        })

        despesasPeriodo.forEach((item) => {
            linhas.push([
                'Despesa',
                item.descricao,
                item.categoria,
                formatarData(item.vencimento),
                item.valor.toFixed(2).replace('.', ','),
                item.status === 'paga' ? 'Paga' : 'Pendente'
            ])
        })

        const conteudo = linhas
            .map((linha) =>
                linha.map((valor) =>
                    `"${String(valor ?? '').replace(/"/g, '""')}"`
                ).join(';')
            )
            .join('\n')

        const arquivo = new Blob(
            ['\uFEFF' + conteudo],
            { type: 'text/csv;charset=utf-8;' }
        )

        const url = URL.createObjectURL(arquivo)
        const link = document.createElement('a')

        link.href = url
        link.download = `relatorio-${periodoAplicado.mes}-${periodoAplicado.ano}.csv`

        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        URL.revokeObjectURL(url)
    }

    function exportarPDF() {
        window.print()
    }

    return (
        <main className="relatorios-container">

            <header className="relatorios-header">
                <div className="relatorios-brand">
                    FLUXO <span>CERTO</span>
                </div>

                <Link to="/dashboard">Voltar ao painel</Link>
            </header>

            <section className="relatorios-content">

                <div className="relatorios-title">
                    <h1>Relatórios financeiros</h1>
                    <p>
                        Visualize e acompanhe o desempenho das suas finanças.
                    </p>
                </div>

                <section className="relatorios-filtros nao-imprimir">

                    <h2>Filtrar período</h2>

                    <div className="relatorios-filtros-campos">

                        <div className="relatorios-form-group">
                            <label htmlFor="mes">Mês</label>

                            <select
                                id="mes"
                                value={mes}
                                onChange={(e) => setMes(e.target.value)}
                            >
                                {meses.map((nome, indice) => (
                                    <option
                                        key={nome}
                                        value={String(indice + 1).padStart(2, '0')}
                                    >
                                        {nome}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="relatorios-form-group">
                            <label htmlFor="ano">Ano</label>

                            <input
                                type="number"
                                id="ano"
                                min="2000"
                                max="9999"
                                value={ano}
                                onChange={(e) => setAno(e.target.value)}
                            />
                        </div>

                    </div>

                    <button type="button" onClick={consultarRelatorio}>
                        Consultar relatório
                    </button>

                </section>

                <section className="relatorios-resumo">

                    <h2>
                        Resumo financeiro — {meses[Number(periodoAplicado.mes) - 1]} de {periodoAplicado.ano}
                    </h2>

                    <div className="relatorios-cards">

                        <article className="relatorio-card receita">
                            <h3>Total de receitas</h3>
                            <p>{formatarMoeda(totalReceitas)}</p>
                            <span>{receitasPeriodo.length} lançamentos</span>
                        </article>

                        <article className="relatorio-card despesa">
                            <h3>Total de despesas</h3>
                            <p>{formatarMoeda(totalDespesas)}</p>
                            <span>{despesasPeriodo.length} lançamentos</span>
                        </article>

                        <article className="relatorio-card saldo">
                            <h3>Saldo do período</h3>
                            <p>{formatarMoeda(saldo)}</p>
                            <span>
                                {saldo >= 0 ? 'Saldo positivo' : 'Saldo negativo'}
                            </span>
                        </article>

                    </div>

                </section>

                <section className="relatorios-detalhes">

                    <h2>Detalhamento dos lançamentos</h2>

                    {receitasPeriodo.length === 0 && despesasPeriodo.length === 0 ? (
                        <p className="relatorios-vazio">
                            Nenhum lançamento encontrado neste período.
                        </p>
                    ) : (
                        <div className="relatorios-tabela-container">
                            <table className="relatorios-tabela">
                                <thead>
                                    <tr>
                                        <th>Tipo</th>
                                        <th>Descrição</th>
                                        <th>Categoria</th>
                                        <th>Data</th>
                                        <th>Valor</th>
                                        <th>Situação</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {receitasPeriodo.map((item) => (
                                        <tr key={`receita-${item.id}`}>
                                            <td>Receita</td>
                                            <td>{item.descricao}</td>
                                            <td>{item.categoria}</td>
                                            <td>{formatarData(item.data)}</td>
                                            <td>{formatarMoeda(item.valor)}</td>
                                            <td>Registrada</td>
                                        </tr>
                                    ))}

                                    {despesasPeriodo.map((item) => (
                                        <tr key={`despesa-${item.id}`}>
                                            <td>Despesa</td>
                                            <td>{item.descricao}</td>
                                            <td>{item.categoria}</td>
                                            <td>{formatarData(item.vencimento)}</td>
                                            <td>{formatarMoeda(item.valor)}</td>
                                            <td>
                                                {item.status === 'paga' ? 'Paga' : 'Pendente'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </section>

                <section className="relatorios-exportacao nao-imprimir">

                    <h2>Exportar relatório</h2>

                    <p>
                        Salve os dados do período consultado em PDF ou em arquivo compatível com Excel.
                    </p>

                    <div className="relatorios-botoes">
                        <button type="button" onClick={exportarPDF}>
                            Exportar PDF
                        </button>

                        <button type="button" onClick={exportarExcel}>
                            Exportar Excel
                        </button>
                    </div>

                </section>

            </section>

        </main>
    )
}

export default Relatorios
