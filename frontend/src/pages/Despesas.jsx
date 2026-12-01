
import { useState, useContext, useEffect } from 'react'
import { FinanceiroContext } from '../context/FinanceiroContext'
import { Link } from 'react-router-dom'
import './Despesas.css'

const API_URL = 'http://localhost:3000/despesas'
const COMPROVANTES_URL = 'http://localhost:3000/comprovantes'

function Despesas() {
    const { despesas, setDespesas, totalDespesas } = useContext(FinanceiroContext)

    const [descricao, setDescricao] = useState('')
    const [valor, setValor] = useState('')
    const [categoria, setCategoria] = useState('')
    const [tipo, setTipo] = useState('')
    const [vencimento, setVencimento] = useState('')
    const [status, setStatus] = useState('')
    const [observacoes, setObservacoes] = useState('')
    const [despesaEmEdicao, setDespesaEmEdicao] = useState(null)

    const [comprovantes, setComprovantes] = useState({})
    const [enviandoComprovante, setEnviandoComprovante] = useState({})
    const [baixandoComprovante, setBaixandoComprovante] = useState(null)
    const [excluindoComprovante, setExcluindoComprovante] = useState(null)

    const [carregando, setCarregando] = useState(true)
    const [salvando, setSalvando] = useState(false)
    const [erro, setErro] = useState('')

    const categorias = {
        moradia: 'Moradia',
        agua: 'Água',
        energia: 'Energia elétrica',
        internet: 'Internet e telefone',
        alimentacao: 'Alimentação',
        transporte: 'Transporte',
        saude: 'Saúde',
        educacao: 'Educação',
        lazer: 'Lazer',
        outros: 'Outros'
    }

    const tipos = {
        fixa: 'Fixa / Recorrente',
        parcelada: 'Parcelada',
        ocasional: 'Ocasional'
    }

    function obterToken() {
        return sessionStorage.getItem('token')
    }

    function obterCabecalho() {
        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${obterToken()}`
        }
    }

    // Lê respostas da API sem falhar caso o servidor não retorne JSON.
    async function lerResposta(resposta) {
        const texto = await resposta.text()

        if (!texto) return {}

        try {
            return JSON.parse(texto)
        } catch {
            return { mensagem: texto }
        }
    }

    // Normaliza datas recebidas do banco para o input date.
    function normalizarData(data) {
        if (!data) return ''

        return String(data).slice(0, 10)
    }

    // Busca os comprovantes de uma despesa.
    async function carregarComprovantes(despesaId) {
        try {
            const resposta = await fetch(
                `${COMPROVANTES_URL}/despesa/${despesaId}`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${obterToken()}`
                    }
                }
            )

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Erro ao buscar comprovantes.'
                )
            }

            setComprovantes((listaAtual) => ({
                ...listaAtual,
                [despesaId]: Array.isArray(dados) ? dados : []
            }))

        } catch (erro) {
            console.error('Erro ao carregar comprovantes:', erro)

            setComprovantes((listaAtual) => ({
                ...listaAtual,
                [despesaId]: listaAtual[despesaId] || []
            }))
        }
    }

    // Busca as despesas cadastradas.
    async function carregarDespesas() {
        try {
            setCarregando(true)
            setErro('')

            if (!obterToken()) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const resposta = await fetch(API_URL, {
                method: 'GET',
                headers: obterCabecalho()
            })

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Erro ao buscar despesas.'
                )
            }

            if (!Array.isArray(dados)) {
                throw new Error('O servidor retornou uma lista de despesas inválida.')
            }

            const despesasFormatadas = dados.map((despesa) => ({
                ...despesa,
                valor: Number(despesa.valor)
            }))

            setDespesas(despesasFormatadas)

            // Busca os comprovantes de cada despesa.
            await Promise.all(
                despesasFormatadas.map((despesa) =>
                    carregarComprovantes(despesa.id)
                )
            )

        } catch (erro) {
            console.error('Erro ao carregar despesas:', erro)
            setErro(erro.message || 'Não foi possível carregar as despesas.')
        } finally {
            setCarregando(false)
        }
    }

    useEffect(() => {
        carregarDespesas()
    }, [])

    function limparFormulario() {
        setDescricao('')
        setValor('')
        setCategoria('')
        setTipo('')
        setVencimento('')
        setStatus('')
        setObservacoes('')
        setDespesaEmEdicao(null)
        setErro('')
    }

    // Cadastra ou atualiza uma despesa.
    async function salvarDespesa(event) {
        event.preventDefault()

        try {
            setSalvando(true)
            setErro('')

            if (!obterToken()) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const despesa = {
                descricao: descricao.trim(),
                valor: Number(valor),
                categoria,
                tipo,
                vencimento,
                status,
                observacoes: observacoes.trim()
            }

            const editando = despesaEmEdicao !== null

            const resposta = await fetch(
                editando
                    ? `${API_URL}/${despesaEmEdicao}`
                    : API_URL,
                {
                    method: editando ? 'PUT' : 'POST',
                    headers: obterCabecalho(),
                    body: JSON.stringify(despesa)
                }
            )

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível salvar a despesa.'
                )
            }

            await carregarDespesas()
            limparFormulario()

        } catch (erro) {
            console.error('Erro ao salvar despesa:', erro)
            setErro(erro.message || 'Erro ao salvar despesa.')
        } finally {
            setSalvando(false)
        }
    }

    // Preenche o formulário para edição.
    function editarDespesa(despesa) {
        setDespesaEmEdicao(despesa.id)
        setDescricao(despesa.descricao)
        setValor(String(despesa.valor))
        setCategoria(despesa.categoria)
        setTipo(despesa.tipo)
        setVencimento(normalizarData(despesa.vencimento))
        setStatus(despesa.status)
        setObservacoes(despesa.observacoes || '')
        setErro('')

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    function cancelarEdicao() {
        limparFormulario()
    }

    // Envia um comprovante para uma despesa.
    async function enviarComprovante(event, despesaId) {
        const campoArquivo = event.currentTarget
        const arquivo = campoArquivo.files?.[0]

        if (!arquivo) return

        try {
            setErro('')

            if (!obterToken()) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const extensao = arquivo.name.split('.').pop().toLowerCase()
            const extensoesPermitidas = ['pdf', 'jpg', 'jpeg', 'png']

            if (!extensoesPermitidas.includes(extensao)) {
                throw new Error(
                    'Formato inválido. Anexe um arquivo PDF, JPG ou PNG.'
                )
            }

            const formulario = new FormData()
            formulario.append('comprovante', arquivo)

            setEnviandoComprovante((estadoAtual) => ({
                ...estadoAtual,
                [despesaId]: true
            }))

            const resposta = await fetch(
                `${COMPROVANTES_URL}/despesa/${despesaId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${obterToken()}`
                    },
                    body: formulario
                }
            )

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Erro ao enviar comprovante.'
                )
            }

            await carregarComprovantes(despesaId)

        } catch (erro) {
            console.error('Erro ao enviar comprovante:', erro)
            setErro(erro.message || 'Não foi possível enviar o comprovante.')
        } finally {
            setEnviandoComprovante((estadoAtual) => ({
                ...estadoAtual,
                [despesaId]: false
            }))

            // Permite selecionar novamente o mesmo arquivo.
            campoArquivo.value = ''
        }
    }

    // Baixa o comprovante com autenticação.
    async function baixarComprovante(comprovante) {
        try {
            setBaixandoComprovante(comprovante.id)
            setErro('')

            if (!obterToken()) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const resposta = await fetch(
                `${COMPROVANTES_URL}/${comprovante.id}/arquivo`,
                {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${obterToken()}`
                    }
                }
            )

            if (!resposta.ok) {
                const dados = await lerResposta(resposta)

                throw new Error(
                    dados.mensagem || 'Não foi possível baixar o comprovante.'
                )
            }

            const arquivo = await resposta.blob()
            const url = window.URL.createObjectURL(arquivo)

            const link = document.createElement('a')
            link.href = url
            link.download = comprovante.nome_original || 'comprovante'

            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)

            // Aguarda o navegador iniciar o download antes de liberar a URL.
            window.setTimeout(() => {
                window.URL.revokeObjectURL(url)
            }, 1000)

        } catch (erro) {
            console.error('Erro ao baixar comprovante:', erro)
            setErro(erro.message || 'Erro ao baixar comprovante.')
        } finally {
            setBaixandoComprovante(null)
        }
    }

    // Exclui um comprovante de despesa.
    async function excluirComprovante(comprovante, despesaId) {
        const confirmar = window.confirm(
            `Deseja realmente excluir o comprovante "${comprovante.nome_original}"?`
        )

        if (!confirmar) return

        try {
            setErro('')
            setExcluindoComprovante(comprovante.id)

            const resposta = await fetch(
                `${COMPROVANTES_URL}/despesa/${comprovante.id}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${obterToken()}`
                    }
                }
            )

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível excluir o comprovante.'
                )
            }

            setComprovantes((listaAtual) => ({
                ...listaAtual,
                [despesaId]: (listaAtual[despesaId] || []).filter(
                    (item) => item.id !== comprovante.id
                )
            }))

        } catch (erro) {
            console.error('Erro ao excluir comprovante:', erro)
            setErro(erro.message || 'Erro ao excluir comprovante.')
        } finally {
            setExcluindoComprovante(null)
        }
    }


    // Exclui uma despesa.
    async function excluirDespesa(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja excluir esta despesa?'
        )

        if (!confirmar) return

        try {
            setErro('')

            const resposta = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: obterCabecalho()
            })

            const dados = await lerResposta(resposta)

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível excluir a despesa.'
                )
            }

            setDespesas((listaAtual) =>
                listaAtual.filter(
                    (despesa) => String(despesa.id) !== String(id)
                )
            )

            setComprovantes((listaAtual) => {
                const novaLista = { ...listaAtual }
                delete novaLista[id]
                return novaLista
            })

            if (String(despesaEmEdicao) === String(id)) {
                limparFormulario()
            }

        } catch (erro) {
            console.error('Erro ao excluir despesa:', erro)
            setErro(erro.message || 'Erro ao excluir despesa.')
        }
    }

    function formatarMoeda(valor) {
        return Number(valor).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        })
    }

    function formatarData(data) {
        if (!data) return 'Não informada'

        const dataNormalizada = normalizarData(data)
        const [ano, mes, dia] = dataNormalizada.split('-')

        if (!ano || !mes || !dia) return 'Não informada'

        return `${dia}/${mes}/${ano}`
    }

    function obterDataLocal() {
        const hoje = new Date()
        const ano = hoje.getFullYear()
        const mes = String(hoje.getMonth() + 1).padStart(2, '0')
        const dia = String(hoje.getDate()).padStart(2, '0')

        return `${ano}-${mes}-${dia}`
    }

    function obterSituacaoExibida(despesa) {
        if (despesa.status === 'paga') {
            return {
                texto: 'Paga',
                classe: 'paga'
            }
        }

        if (
            despesa.status === 'pendente' &&
            despesa.vencimento &&
            normalizarData(despesa.vencimento) < obterDataLocal()
        ) {
            return {
                texto: 'Vencida',
                classe: 'vencida'
            }
        }

        return {
            texto: 'Pendente',
            classe: 'pendente'
        }
    }

    return (
        <main className="despesas-container">

            <header className="despesas-header">
                <div className="despesas-brand">
                    FLUXO <span>CERTO</span>
                </div>

                <Link to="/dashboard">Voltar ao painel</Link>
            </header>

            <section className="despesas-content">

                <div className="despesas-title">
                    <h1>Minhas despesas</h1>
                    <p>Registre e acompanhe seus gastos.</p>
                </div>

                {erro && (
                    <p className="despesas-erro" role="alert">
                        {erro}
                    </p>
                )}

                <section className="despesas-card">

                    <h2>
                        {despesaEmEdicao !== null
                            ? 'Editar despesa'
                            : 'Adicionar despesa'}
                    </h2>

                    <form onSubmit={salvarDespesa}>

                        <div className="despesas-form-group">
                            <label htmlFor="descricao">Descrição</label>
                            <input
                                type="text"
                                id="descricao"
                                placeholder="Ex.: Conta de energia"
                                value={descricao}
                                onChange={(event) => setDescricao(event.target.value)}
                                required
                            />
                        </div>

                        <div className="despesas-form-group">
                            <label htmlFor="valor">Valor (R$)</label>
                            <input
                                type="number"
                                id="valor"
                                placeholder="Ex.: 150.00"
                                min="0.01"
                                step="0.01"
                                value={valor}
                                onChange={(event) => setValor(event.target.value)}
                                required
                            />
                        </div>

                        <div className="despesas-form-group">
                            <label htmlFor="categoria">Categoria</label>
                            <select
                                id="categoria"
                                value={categoria}
                                onChange={(event) => setCategoria(event.target.value)}
                                required
                            >
                                <option value="" disabled>Selecione uma categoria</option>
                                <option value="moradia">Moradia</option>
                                <option value="agua">Água</option>
                                <option value="energia">Energia elétrica</option>
                                <option value="internet">Internet e telefone</option>
                                <option value="alimentacao">Alimentação</option>
                                <option value="transporte">Transporte</option>
                                <option value="saude">Saúde</option>
                                <option value="educacao">Educação</option>
                                <option value="lazer">Lazer</option>
                                <option value="outros">Outros</option>
                            </select>
                        </div>

                        <div className="despesas-form-group">
                            <label htmlFor="tipo">Tipo de despesa</label>
                            <select
                                id="tipo"
                                value={tipo}
                                onChange={(event) => setTipo(event.target.value)}
                                required
                            >
                                <option value="" disabled>Selecione o tipo</option>
                                <option value="fixa">Fixa / Recorrente</option>
                                <option value="parcelada">Parcelada</option>
                                <option value="ocasional">Ocasional</option>
                            </select>
                        </div>

                        <div className="despesas-form-group">
                            <label htmlFor="vencimento">Data de vencimento</label>
                            <input
                                type="date"
                                id="vencimento"
                                value={vencimento}
                                onChange={(event) => setVencimento(event.target.value)}
                                required
                            />
                        </div>

                        <div className="despesas-form-group">
                            <label htmlFor="status">Situação do pagamento</label>
                            <select
                                id="status"
                                value={status}
                                onChange={(event) => setStatus(event.target.value)}
                                required
                            >
                                <option value="" disabled>Selecione a situação</option>
                                <option value="pendente">Pendente</option>
                                <option value="paga">Paga</option>
                            </select>
                        </div>

                        <div className="despesas-form-group despesas-observacoes">
                            <label htmlFor="observacoes">Observações</label>
                            <textarea
                                id="observacoes"
                                placeholder="Informações adicionais (opcional)"
                                rows="3"
                                value={observacoes}
                                onChange={(event) => setObservacoes(event.target.value)}
                            />
                        </div>

                        <div className="despesas-form-acoes">
                            <button
                                type="submit"
                                className="despesa-btn-salvar"
                                disabled={salvando}
                            >
                                {salvando
                                    ? 'Salvando...'
                                    : despesaEmEdicao !== null
                                        ? 'Salvar alterações'
                                        : 'Salvar despesa'}
                            </button>

                            {despesaEmEdicao !== null && (
                                <button
                                    type="button"
                                    className="despesa-btn-cancelar"
                                    onClick={cancelarEdicao}
                                >
                                    Cancelar edição
                                </button>
                            )}
                        </div>

                    </form>
                </section>

                <section className="lista-despesas">

                    <h2>Despesas cadastradas</h2>

                    <p className="total-despesas">
                        Total de despesas: {formatarMoeda(totalDespesas)}
                    </p>

                    {carregando ? (
                        <p className="despesas-vazio">
                            Carregando despesas...
                        </p>
                    ) : despesas.length === 0 ? (
                        <p className="despesas-vazio">
                            Nenhuma despesa cadastrada ainda.
                        </p>
                    ) : (
                        <div className="despesas-lista-grid">

                            {despesas.map((despesa) => {
                                const situacaoExibida = obterSituacaoExibida(despesa)
                                const listaComprovantes = comprovantes[despesa.id] || []

                                return (
                                    <article
                                        className="despesa-item"
                                        key={despesa.id}
                                    >

                                        <div className="despesa-item-cabecalho">
                                            <h3>{despesa.descricao}</h3>

                                            <strong className="despesa-valor">
                                                {formatarMoeda(despesa.valor)}
                                            </strong>
                                        </div>

                                        <div className="despesa-item-detalhes">
                                            <p>
                                                <span>Categoria:</span>
                                                {categorias[despesa.categoria] || despesa.categoria}
                                            </p>

                                            <p>
                                                <span>Tipo:</span>
                                                {tipos[despesa.tipo] || despesa.tipo}
                                            </p>

                                            <p>
                                                <span>Vencimento:</span>
                                                {formatarData(despesa.vencimento)}
                                            </p>

                                            <p>
                                                <span>Situação:</span>
                                                <strong className={`despesa-status ${situacaoExibida.classe}`}>
                                                    {situacaoExibida.texto}
                                                </strong>
                                            </p>

                                            {despesa.observacoes && (
                                                <p className="despesa-observacao-texto">
                                                    <span>Observações:</span>
                                                    {despesa.observacoes}
                                                </p>
                                            )}
                                        </div>

                                        {/* COMPROVANTES */}
                                        <div className="despesa-comprovantes">
                                            <div className="despesa-comprovantes-cabecalho">
                                                <h4>Comprovantes de pagamento</h4>
                                                <span>
                                                    {listaComprovantes.length}
                                                </span>
                                            </div>

                                            <label
                                                className={`despesa-btn-comprovante ${enviandoComprovante[despesa.id] ? 'enviando' : ''}`}
                                                htmlFor={`comprovante-${despesa.id}`}
                                            >
                                                {enviandoComprovante[despesa.id]
                                                    ? 'Enviando arquivo...'
                                                    : '+ Anexar comprovante'}
                                            </label>

                                            <input
                                                className="despesa-input-comprovante"
                                                id={`comprovante-${despesa.id}`}
                                                type="file"
                                                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                                                disabled={enviandoComprovante[despesa.id]}
                                                onChange={(event) =>
                                                    enviarComprovante(event, despesa.id)
                                                }
                                            />

                                            <p className="despesa-comprovante-ajuda">
                                                Formatos aceitos: PDF, JPG e PNG.
                                            </p>

                                            {listaComprovantes.length > 0 ? (
                                                <ul className="despesa-lista-comprovantes">
                                                    {listaComprovantes.map((comprovante) => (
                                                        <li key={comprovante.id}>
                                                            <div className="despesa-comprovante-arquivo">
                                                                <span className="despesa-comprovante-icone">
                                                                    📎
                                                                </span>

                                                                <span className="despesa-comprovante-nome">
                                                                    {comprovante.nome_original}
                                                                </span>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className="despesa-btn-baixar"
                                                                disabled={baixandoComprovante === comprovante.id}
                                                                onClick={() => baixarComprovante(comprovante)}
                                                            >
                                                                {baixandoComprovante === comprovante.id
                                                                    ? 'Baixando...'
                                                                    : 'Baixar'}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="despesa-btn-excluir-comprovante"
                                                                disabled={excluindoComprovante === comprovante.id}
                                                                onClick={() => excluirComprovante(comprovante, despesa.id)}
                                                            >
                                                                {excluindoComprovante === comprovante.id
                                                                    ? 'Excluindo...'
                                                                    : 'Excluir'}
                                                            </button>

                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <p className="despesa-sem-comprovante">
                                                    Nenhum comprovante anexado.
                                                </p>
                                            )}
                                        </div>

                                        <div className="despesa-acoes">

                                            <button
                                                type="button"
                                                className="despesa-btn-editar"
                                                onClick={() => editarDespesa(despesa)}
                                            >
                                                ✎ Editar
                                            </button>

                                            <button
                                                type="button"
                                                className="despesa-btn-excluir"
                                                onClick={() => excluirDespesa(despesa.id)}
                                            >
                                                ✕ Excluir
                                            </button>

                                        </div>

                                    </article>
                                )
                            })}

                        </div>
                    )}

                </section>

            </section>
        </main>
    )
}

export default Despesas
