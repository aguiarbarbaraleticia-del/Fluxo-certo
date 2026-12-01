
import { useState, useContext, useEffect } from 'react'
import { FinanceiroContext } from '../context/FinanceiroContext'
import { Link } from 'react-router-dom'
import './Receitas.css'

const API_URL = 'http://localhost:3000/receitas'

function Receitas() {
    const { receitas, setReceitas, totalReceitas } = useContext(FinanceiroContext)

    const [descricao, setDescricao] = useState('')
    const [valor, setValor] = useState('')
    const [categoria, setCategoria] = useState('')
    const [data, setData] = useState('')
    const [observacoes, setObservacoes] = useState('')
    const [receitaEmEdicao, setReceitaEmEdicao] = useState(null)

    const [carregando, setCarregando] = useState(true)
    const [salvando, setSalvando] = useState(false)
    const [erro, setErro] = useState('')

    function obterToken() {
        return sessionStorage.getItem('token')
    }

    function obterCabecalho() {
        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${obterToken()}`
        }
    }

    // CARREGAR RECEITAS DO BANCO
    async function carregarReceitas() {
        try {
            const token = obterToken()

            if (!token) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const resposta = await fetch(API_URL, {
                method: 'GET',
                headers: obterCabecalho()
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Erro ao carregar receitas.')
            }

            setReceitas(dados)

        } catch (erro) {
            console.error('Erro ao carregar receitas:', erro)
            setErro(erro.message || 'Não foi possível carregar suas receitas.')
        } finally {
            setCarregando(false)
        }
    }

    useEffect(() => {
        carregarReceitas()
    }, [])

    function limparFormulario() {
        setDescricao('')
        setValor('')
        setCategoria('')
        setData('')
        setObservacoes('')
        setReceitaEmEdicao(null)
        setErro('')
    }

    // CADASTRAR OU EDITAR RECEITA
    async function salvarReceita(event) {
        event.preventDefault()
        setErro('')

        if (!descricao.trim() || !valor || !categoria || !data) {
            setErro('Preencha todos os campos obrigatórios.')
            return
        }

        const valorNumerico = Number(valor)

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            setErro('Informe um valor válido para a receita.')
            return
        }

        const receita = {
            descricao: descricao.trim(),
            valor: valorNumerico,
            categoria,
            data,
            observacoes: observacoes.trim()
        }

        try {
            setSalvando(true)

            const token = obterToken()

            if (!token) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const resposta = await fetch(
                receitaEmEdicao
                    ? `${API_URL}/${receitaEmEdicao}`
                    : API_URL,
                {
                    method: receitaEmEdicao ? 'PUT' : 'POST',
                    headers: obterCabecalho(),
                    body: JSON.stringify(receita)
                }
            )

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Erro ao salvar receita.')
            }

            // O cadastro foi confirmado pelo servidor.
            // Liberar o botão e limpar o formulário.
            setSalvando(false)
            limparFormulario()

            // Atualizar a relação de receitas do banco.
            await carregarReceitas()

        } catch (erro) {
            console.error('Erro ao salvar receita:', erro)
            setErro(erro.message || 'Não foi possível salvar a receita.')
        } finally {
            setSalvando(false)
        }
    }

    // EDITAR RECEITA
    function editarReceita(receita) {
        setReceitaEmEdicao(receita.id)
        setDescricao(receita.descricao)
        setValor(String(receita.valor))
        setCategoria(receita.categoria)
        setData(receita.data)
        setObservacoes(receita.observacoes || '')

        setErro('')

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    // EXCLUIR RECEITA
    async function excluirReceita(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja excluir esta receita?'
        )

        if (!confirmar) return

        try {
            setErro('')

            const resposta = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: obterCabecalho()
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Erro ao excluir receita.')
            }

            setReceitas((listaAtual) =>
                listaAtual.filter((receita) => receita.id !== id)
            )

            if (receitaEmEdicao === id) {
                limparFormulario()
            }

        } catch (erro) {
            console.error('Erro ao excluir receita:', erro)
            setErro(erro.message || 'Não foi possível excluir a receita.')
        }
    }

    function formatarMoeda(valor) {
        return Number(valor).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        })
    }

    return (
        <main className="receitas-container">

            <header className="receitas-header">
                <div className="receitas-brand">
                    FLUXO <span>CERTO</span>
                </div>

                <Link to="/dashboard">Voltar ao painel</Link>
            </header>

            <section className="receitas-content">

                <div className="receitas-title">
                    <h1>Minhas receitas</h1>
                    <p>Cadastre e acompanhe suas entradas de dinheiro.</p>
                </div>

                {erro && (
                    <div className="receitas-erro" role="alert">
                        {erro}
                    </div>
                )}

                <section className="receitas-card">

                    <h2>
                        {receitaEmEdicao
                            ? 'Editar receita'
                            : 'Adicionar receita'}
                    </h2>

                    <form onSubmit={salvarReceita}>

                        <div className="receitas-form-group">
                            <label htmlFor="descricao">Descrição</label>
                            <input
                                type="text"
                                id="descricao"
                                placeholder="Ex.: Salário mensal"
                                value={descricao}
                                onChange={(event) => setDescricao(event.target.value)}
                                required
                            />
                        </div>

                        <div className="receitas-form-group">
                            <label htmlFor="valor">Valor (R$)</label>
                            <input
                                type="number"
                                id="valor"
                                placeholder="Ex.: 2500.00"
                                min="0.01"
                                step="0.01"
                                value={valor}
                                onChange={(event) => setValor(event.target.value)}
                                required
                            />
                        </div>

                        <div className="receitas-form-group">
                            <label htmlFor="categoria">Categoria</label>
                            <select
                                id="categoria"
                                value={categoria}
                                onChange={(event) => setCategoria(event.target.value)}
                                required
                            >
                                <option value="">Selecione uma categoria</option>
                                <option value="Salário">Salário</option>
                                <option value="Renda extra">Renda extra</option>
                                <option value="Investimentos">Investimentos</option>
                                <option value="Outros">Outros</option>
                            </select>
                        </div>

                        <div className="receitas-form-group">
                            <label htmlFor="data">Data de recebimento</label>
                            <input
                                type="date"
                                id="data"
                                value={data}
                                onChange={(event) => setData(event.target.value)}
                                required
                            />
                        </div>

                        <div className="receitas-form-group">
                            <label htmlFor="observacoes">Observações</label>
                            <textarea
                                id="observacoes"
                                placeholder="Informações adicionais (opcional)"
                                rows="3"
                                value={observacoes}
                                onChange={(event) => setObservacoes(event.target.value)}
                            />
                        </div>

                        <button type="submit" disabled={salvando}>
                            {salvando
                                ? 'Salvando...'
                                : receitaEmEdicao
                                    ? 'Salvar alterações'
                                    : 'Salvar receita'}
                        </button>

                        {receitaEmEdicao && (
                            <button
                                type="button"
                                className="receita-btn-cancelar"
                                onClick={limparFormulario}
                            >
                                Cancelar edição
                            </button>
                        )}

                    </form>

                </section>

                <section className="total-receitas">
                    <h2>Total de receitas</h2>
                    <p>{formatarMoeda(totalReceitas)}</p>
                </section>

                <section className="lista-receitas">

                    <h2>Receitas cadastradas</h2>

                    {carregando ? (
                        <p className="sem-receitas">
                            Carregando suas receitas...
                        </p>
                    ) : receitas.length === 0 ? (
                        <p className="sem-receitas">
                            Nenhuma receita cadastrada ainda.
                        </p>
                    ) : (
                        <div className="receitas-grid">
                            {receitas.map((receita) => (
                                <article
                                    className="receita-item"
                                    key={receita.id}
                                >
                                    <div className="receita-item-topo">
                                        <span className="receita-categoria">
                                            {receita.categoria}
                                        </span>
                                    </div>

                                    <h3>{receita.descricao}</h3>

                                    <p className="receita-valor">
                                        {formatarMoeda(receita.valor)}
                                    </p>

                                    <div className="receita-detalhes">
                                        <p>
                                            <strong>Data:</strong>{' '}
                                            {new Date(
                                                receita.data + 'T00:00:00'
                                            ).toLocaleDateString('pt-BR')}
                                        </p>

                                        {receita.observacoes && (
                                            <p>
                                                <strong>Observações:</strong>{' '}
                                                {receita.observacoes}
                                            </p>
                                        )}
                                    </div>

                                    <div className="receita-acoes">

                                        <button
                                            type="button"
                                            onClick={() => editarReceita(receita)}
                                            style={{
                                                display: 'inline-block',
                                                backgroundColor: '#286b46',
                                                color: 'white',
                                                padding: '12px 20px',
                                                border: 'none',
                                                borderRadius: '8px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            EDITAR RECEITA
                                        </button>

                                        <button
                                            type="button"
                                            className="receita-btn-excluir"
                                            onClick={() => excluirReceita(receita.id)}
                                        >
                                            ✕ Excluir
                                        </button>

                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                </section>

            </section>

        </main>
    )
}

export default Receitas
