
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Cartoes.css'

const API_URL = 'http://localhost:3000/cartoes'

function Cartoes() {
    const [cartoes, setCartoes] = useState([])
    const [carregando, setCarregando] = useState(true)
    const [erro, setErro] = useState('')
    const [cartaoEmEdicao, setCartaoEmEdicao] = useState(null)

    const [banco, setBanco] = useState('')
    const [nomeCartao, setNomeCartao] = useState('')
    const [ultimosQuatro, setUltimosQuatro] = useState('')
    const [diaVencimento, setDiaVencimento] = useState('')
    const [diaFechamento, setDiaFechamento] = useState('')

    function obterToken() {
        return sessionStorage.getItem('token')
    }

    async function carregarCartoes() {
        try {
            setCarregando(true)
            setErro('')

            const resposta = await fetch(API_URL, {
                headers: {
                    Authorization: `Bearer ${obterToken()}`
                }
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Não foi possível carregar os cartões.')
            }

            setCartoes(dados)
        } catch (erro) {
            setErro(erro.message)
        } finally {
            setCarregando(false)
        }
    }

    useEffect(() => {
        carregarCartoes()
    }, [])

    function limparFormulario() {
        setBanco('')
        setNomeCartao('')
        setUltimosQuatro('')
        setDiaVencimento('')
        setDiaFechamento('')
        setCartaoEmEdicao(null)
    }

    async function salvarCartao(event) {
        event.preventDefault()

        const dadosCartao = {
            banco: banco.trim(),
            nome_cartao: nomeCartao.trim(),
            ultimos_quatro: ultimosQuatro,
            dia_vencimento: Number(diaVencimento),
            dia_fechamento: diaFechamento
                ? Number(diaFechamento)
                : null
        }

        try {
            setErro('')

            const resposta = await fetch(
                cartaoEmEdicao
                    ? `${API_URL}/${cartaoEmEdicao}`
                    : API_URL,
                {
                    method: cartaoEmEdicao ? 'PUT' : 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${obterToken()}`
                    },
                    body: JSON.stringify(dadosCartao)
                }
            )

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Não foi possível salvar o cartão.')
            }

            limparFormulario()
            await carregarCartoes()
            alert(dados.mensagem)
        } catch (erro) {
            setErro(erro.message)
        }
    }

    function editarCartao(cartao) {
        setCartaoEmEdicao(cartao.id)
        setBanco(cartao.banco)
        setNomeCartao(cartao.nome_cartao)
        setUltimosQuatro(cartao.ultimos_quatro)
        setDiaVencimento(String(cartao.dia_vencimento))
        setDiaFechamento(
            cartao.dia_fechamento
                ? String(cartao.dia_fechamento)
                : ''
        )

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    async function excluirCartao(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja excluir este cartão?'
        )

        if (!confirmar) return

        try {
            setErro('')

            const resposta = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${obterToken()}`
                }
            })

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(dados.mensagem || 'Não foi possível excluir o cartão.')
            }

            if (cartaoEmEdicao === id) {
                limparFormulario()
            }

            await carregarCartoes()
            alert(dados.mensagem)
        } catch (erro) {
            setErro(erro.message)
        }
    }

    return (
        <main className="cartoes-container">

            <header className="cartoes-header">
                <div className="cartoes-brand">
                    FLUXO <span>CERTO</span>
                </div>

                <Link to="/dashboard">Voltar ao painel</Link>
            </header>

            <section className="cartoes-content">

                <div className="cartoes-title">
                    <h1>Meus cartões</h1>
                    <p>Organize seus cartões de crédito em um só lugar.</p>
                </div>

                <section className="cartoes-form-card">
                    <h2>
                        {cartaoEmEdicao
                            ? 'Editar cartão'
                            : 'Adicionar cartão'}
                    </h2>

                    <form onSubmit={salvarCartao}>

                        <div className="cartoes-form-group">
                            <label htmlFor="banco">Banco ou instituição</label>
                            <input
                                id="banco"
                                type="text"
                                placeholder="Ex.: Nubank"
                                value={banco}
                                onChange={(event) => setBanco(event.target.value)}
                                required
                            />
                        </div>

                        <div className="cartoes-form-group">
                            <label htmlFor="nomeCartao">Nome do cartão</label>
                            <input
                                id="nomeCartao"
                                type="text"
                                placeholder="Ex.: Cartão principal"
                                value={nomeCartao}
                                onChange={(event) => setNomeCartao(event.target.value)}
                                required
                            />
                        </div>

                        <div className="cartoes-form-group">
                            <label htmlFor="ultimosQuatro">Últimos quatro dígitos</label>
                            <input
                                id="ultimosQuatro"
                                type="text"
                                inputMode="numeric"
                                maxLength="4"
                                pattern="[0-9]{4}"
                                placeholder="Ex.: 0123"
                                value={ultimosQuatro}
                                onChange={(event) =>
                                    setUltimosQuatro(
                                        event.target.value.replace(/\D/g, '').slice(0, 4)
                                    )
                                }
                                required
                            />
                        </div>

                        <div className="cartoes-form-group">
                            <label htmlFor="diaVencimento">Dia de vencimento</label>
                            <input
                                id="diaVencimento"
                                type="number"
                                min="1"
                                max="31"
                                placeholder="Ex.: 10"
                                value={diaVencimento}
                                onChange={(event) => setDiaVencimento(event.target.value)}
                                required
                            />
                        </div>

                        <div className="cartoes-form-group">
                            <label htmlFor="diaFechamento">Dia de fechamento (opcional)</label>
                            <input
                                id="diaFechamento"
                                type="number"
                                min="1"
                                max="31"
                                placeholder="Ex.: 3"
                                value={diaFechamento}
                                onChange={(event) => setDiaFechamento(event.target.value)}
                            />
                        </div>

                        <button type="submit">
                            {cartaoEmEdicao
                                ? 'Salvar alterações'
                                : 'Cadastrar cartão'}
                        </button>

                        {cartaoEmEdicao && (
                            <button
                                type="button"
                                className="cartoes-btn-cancelar"
                                onClick={limparFormulario}
                            >
                                Cancelar edição
                            </button>
                        )}

                    </form>
                </section>

                {erro && (
                    <p className="cartoes-erro">{erro}</p>
                )}

                <section className="cartoes-lista">
                    <h2>Cartões cadastrados</h2>

                    {carregando ? (
                        <p>Carregando cartões...</p>
                    ) : cartoes.length === 0 ? (
                        <p className="cartoes-vazio">
                            Você ainda não possui cartões cadastrados.
                        </p>
                    ) : (
                        <div className="cartoes-grid">
                            {cartoes.map((cartao) => (
                                <article
                                    className="cartao-item"
                                    key={cartao.id}
                                >
                                    <div className="cartao-topo">
                                        <span>{cartao.banco}</span>
                                        <span className="cartao-status">
                                            {cartao.ativo ? 'Ativo' : 'Inativo'}
                                        </span>
                                    </div>

                                    <h3>{cartao.nome_cartao}</h3>

                                    <p className="cartao-numero">
                                        •••• {cartao.ultimos_quatro}
                                    </p>

                                    <div className="cartao-detalhes">
                                        <span>
                                            Fechamento
                                            <strong>
                                                {cartao.dia_fechamento
                                                    ? `Dia ${cartao.dia_fechamento}`
                                                    : 'Não informado'}
                                            </strong>
                                        </span>

                                        <span>
                                            Vencimento
                                            <strong>Dia {cartao.dia_vencimento}</strong>
                                        </span>
                                    </div>

                                    <div className="cartao-acoes">
                                        <button
                                            type="button"
                                            onClick={() => editarCartao(cartao)}
                                        >
                                            Editar
                                        </button>

                                        <button
                                            type="button"
                                            className="cartao-btn-excluir"
                                            onClick={() => excluirCartao(cartao.id)}
                                        >
                                            Excluir
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>

            </section>

            <footer className="cartoes-footer">
                FLUXO CERTO — Sua vida financeira em equilíbrio.
            </footer>

        </main>
    )
}

export default Cartoes
