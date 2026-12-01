
import { Link } from 'react-router-dom'
import { useState, useContext, useEffect } from 'react'
import { FinanceiroContext } from '../context/FinanceiroContext'
import './Parcelas.css'

const API_URL = 'http://localhost:3000/parcelas'
const COMPROVANTES_URL = 'http://localhost:3000/comprovantes'

function organizarParcelasDoBanco(dados) {
    const grupos = {}

    dados.forEach((item) => {
        const grupoId = item.grupo_id || `antiga-${item.id}`

        if (!grupos[grupoId]) {
            grupos[grupoId] = {
                id: grupoId,
                descricao: item.descricao,
                categoria: item.categoria,
                observacoes: item.observacoes || '',
                parcelasIndividuais: []
            }
        }

        grupos[grupoId].parcelasIndividuais.push({
            id: item.id,
            numero: Number(item.numero_parcela),
            valor: Number(item.valor),
            vencimento: String(item.vencimento).slice(0, 10),
            situacao: item.status === 'paga' ? 'Paga' : 'Pendente',
            dataPagamento: item.data_pagamento
                ? String(item.data_pagamento).slice(0, 10)
                : ''
        })
    })

    return Object.values(grupos).map((grupo) => {
        grupo.parcelasIndividuais.sort((a, b) => a.numero - b.numero)

        const valorTotal = grupo.parcelasIndividuais.reduce(
            (total, item) => total + item.valor,
            0
        )

        return {
            ...grupo,
            quantidade: grupo.parcelasIndividuais.length,
            valorTotal,
            valorParcela: grupo.parcelasIndividuais.length
                ? valorTotal / grupo.parcelasIndividuais.length
                : 0,
            primeiroVencimento:
                grupo.parcelasIndividuais[0]?.vencimento || ''
        }
    })
}

function calcularDataVencimento(dataInicial, indice) {
    const [ano, mes, dia] = dataInicial.split('-').map(Number)
    const data = new Date(ano, mes - 1 + indice, 1)

    const ultimoDia = new Date(
        data.getFullYear(),
        data.getMonth() + 1,
        0
    ).getDate()

    data.setDate(Math.min(dia, ultimoDia))

    const anoFormatado = data.getFullYear()
    const mesFormatado = String(data.getMonth() + 1).padStart(2, '0')
    const diaFormatado = String(data.getDate()).padStart(2, '0')

    return `${anoFormatado}-${mesFormatado}-${diaFormatado}`
}

function obterDataLocal() {
    const hoje = new Date()
    const ano = hoje.getFullYear()
    const mes = String(hoje.getMonth() + 1).padStart(2, '0')
    const dia = String(hoje.getDate()).padStart(2, '0')

    return `${ano}-${mes}-${dia}`
}

function obterStatusVencimento(item) {
    if (item.situacao === 'Paga') {
        return 'Paga'
    }

    const hoje = new Date()

    const hojeUTC = Date.UTC(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate()
    )

    const [ano, mes, dia] = item.vencimento.split('-').map(Number)
    const vencimentoUTC = Date.UTC(ano, mes - 1, dia)

    const diasRestantes = Math.round(
        (vencimentoUTC - hojeUTC) / (1000 * 60 * 60 * 24)
    )

    if (diasRestantes < 0) return 'Vencida'
    if (diasRestantes <= 7) return 'Vence em breve'

    return 'Em dia'
}

function obterClasseStatus(status) {
    const classes = {
        Paga: 'paga',
        Vencida: 'vencida',
        'Vence em breve': 'vence-em-breve',
        'Em dia': 'em-dia'
    }

    return classes[status] || ''
}

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    })
}

function formatarData(data) {
    if (!data) return 'Não informada'

    const [ano, mes, dia] = data.split('-')
    return `${dia}/${mes}/${ano}`
}

function Parcelas() {
    const { parcelas, setParcelas } = useContext(FinanceiroContext)

    const [descricao, setDescricao] = useState('')
    const [valorTotal, setValorTotal] = useState('')
    const [quantidade, setQuantidade] = useState('')
    const [primeiroVencimento, setPrimeiroVencimento] = useState('')
    const [categoria, setCategoria] = useState('')
    const [observacoes, setObservacoes] = useState('')

    const [parcelasAbertas, setParcelasAbertas] = useState([])
    const [filtroVencimento, setFiltroVencimento] = useState('Todas')
    const [buscaParcela, setBuscaParcela] = useState('')
    const [parcelaEmEdicao, setParcelaEmEdicao] = useState(null)

    const [comprovantes, setComprovantes] = useState({})
    const [enviandoComprovante, setEnviandoComprovante] = useState({})
    const [baixandoComprovante, setBaixandoComprovante] = useState(null)
    const [excluindoComprovante, setExcluindoComprovante] = useState(null)
    const [parcelaEmAtualizacao, setParcelaEmAtualizacao] = useState(null)

    async function carregarComprovantes(parcelaId) {
        try {
            const token = sessionStorage.getItem('token')

            const resposta = await fetch(
                `${COMPROVANTES_URL}/parcela/${parcelaId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Erro ao carregar comprovantes.'
                )
            }

            setComprovantes((atual) => ({
                ...atual,
                [parcelaId]: Array.isArray(dados) ? dados : []
            }))
        } catch (erro) {
            console.error('Erro ao carregar comprovantes:', erro)
        }
    }

    async function enviarComprovante(event, parcelaId) {
        const campoArquivo = event.currentTarget
        const arquivo = campoArquivo.files?.[0]

        if (!arquivo) return

        try {
            const token = sessionStorage.getItem('token')

            if (!token) {
                throw new Error('Sua sessão expirou. Faça login novamente.')
            }

            const extensao = arquivo.name.split('.').pop().toLowerCase()

            if (!['pdf', 'jpg', 'jpeg', 'png'].includes(extensao)) {
                throw new Error('Envie um arquivo PDF, JPG ou PNG.')
            }

            const formulario = new FormData()
            formulario.append('comprovante', arquivo)

            setEnviandoComprovante((atual) => ({
                ...atual,
                [parcelaId]: true
            }))

            const resposta = await fetch(
                `${COMPROVANTES_URL}/parcela/${parcelaId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formulario
                }
            )

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível enviar o comprovante.'
                )
            }

            await carregarComprovantes(parcelaId)
            alert('Comprovante anexado com sucesso!')
        } catch (erro) {
            console.error('Erro ao enviar comprovante:', erro)
            alert(erro.message || 'Erro ao enviar comprovante.')
        } finally {
            setEnviandoComprovante((atual) => ({
                ...atual,
                [parcelaId]: false
            }))

            campoArquivo.value = ''
        }
    }

    async function baixarComprovante(comprovante) {
        try {
            setBaixandoComprovante(comprovante.id)

            const token = sessionStorage.getItem('token')

            const resposta = await fetch(
                `${COMPROVANTES_URL}/parcela/${comprovante.id}/arquivo`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            if (!resposta.ok) {
                const dados = await resposta.json().catch(() => ({}))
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

            window.setTimeout(() => {
                window.URL.revokeObjectURL(url)
            }, 1000)
        } catch (erro) {
            console.error('Erro ao baixar comprovante:', erro)
            alert(erro.message || 'Erro ao baixar comprovante.')
        } finally {
            setBaixandoComprovante(null)
        }
    }

    async function excluirComprovante(comprovante, parcelaId) {
        const confirmar = window.confirm(
            `Deseja realmente excluir o comprovante "${comprovante.nome_original}"?`
        )

        if (!confirmar) return

        try {
            setExcluindoComprovante(comprovante.id)

            const token = sessionStorage.getItem('token')

            const resposta = await fetch(
                `${COMPROVANTES_URL}/parcela/${comprovante.id}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            )

            const dados = await resposta.json()

            if (!resposta.ok) {
                throw new Error(
                    dados.mensagem || 'Não foi possível excluir o comprovante.'
                )
            }

            setComprovantes((atual) => ({
                ...atual,
                [parcelaId]: (atual[parcelaId] || []).filter(
                    (item) => item.id !== comprovante.id
                )
            }))

            alert('Comprovante excluído com sucesso!')
        } catch (erro) {
            console.error('Erro ao excluir comprovante:', erro)
            alert(erro.message || 'Erro ao excluir comprovante.')
        } finally {
            setExcluindoComprovante(null)
        }
    }

    async function atualizarListaParcelas() {
        const token = sessionStorage.getItem('token')

        const resposta = await fetch(API_URL, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })

        if (!resposta.ok) {
            throw new Error('Não foi possível atualizar a lista de parcelas.')
        }

        const dadosAtualizados = await resposta.json()
        setParcelas(organizarParcelasDoBanco(dadosAtualizados))

        return dadosAtualizados
    }

    useEffect(() => {
        async function carregarParcelas() {
            try {
                const token = sessionStorage.getItem('token')

                const resposta = await fetch(API_URL, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                })

                if (!resposta.ok) {
                    throw new Error('Não foi possível carregar as parcelas.')
                }

                const dados = await resposta.json()

                setParcelas(organizarParcelasDoBanco(dados))

                await Promise.all(
                    dados.map((item) => carregarComprovantes(item.id))
                )
            } catch (erro) {
                console.error('Erro ao carregar parcelas:', erro)
                alert('Não foi possível carregar suas parcelas.')
            }
        }

        carregarParcelas()
    }, [setParcelas])

    async function salvarParcela(event) {
        event.preventDefault()

        const descricaoLimpa = descricao.trim()
        const valorNumerico = Number(valorTotal)
        const quantidadeParcelas = Number(quantidade)

        if (!descricaoLimpa) {
            alert('Informe uma descrição para a conta ou compra.')
            return
        }

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            alert('Informe um valor total válido e maior que zero.')
            return
        }

        if (
            !Number.isSafeInteger(quantidadeParcelas) ||
            quantidadeParcelas <= 0
        ) {
            alert('Informe uma quantidade inteira e positiva de parcelas.')
            return
        }

        const partesData = primeiroVencimento.split('-').map(Number)
        const [ano, mes, dia] = partesData
        const dataInformada = new Date(ano, mes - 1, dia)

        const dataValida =
            partesData.length === 3 &&
            /^\d{4}-\d{2}-\d{2}$/.test(primeiroVencimento) &&
            dataInformada.getFullYear() === ano &&
            dataInformada.getMonth() === mes - 1 &&
            dataInformada.getDate() === dia

        if (!dataValida) {
            alert('Informe uma data de vencimento válida.')
            return
        }

        if (!categoria) {
            alert('Selecione uma categoria.')
            return
        }

        const totalCentavos = Math.round(valorNumerico * 100)

        if (!Number.isSafeInteger(totalCentavos) || totalCentavos <= 0) {
            alert('O valor informado é muito alto ou inválido.')
            return
        }

        const parcelaOriginal = parcelas.find(
            (item) => item.id === parcelaEmEdicao
        )

        const possuiParcelasPagas =
            parcelaOriginal?.parcelasIndividuais.some(
                (item) => item.situacao === 'Paga'
            )

        if (
            possuiParcelasPagas &&
            (
                Number(parcelaOriginal.valorTotal) !== valorNumerico ||
                Number(parcelaOriginal.quantidade) !== quantidadeParcelas ||
                parcelaOriginal.primeiroVencimento !== primeiroVencimento
            )
        ) {
            alert(
                'Esta compra possui parcelas pagas. Para preservar o histórico financeiro, não é possível alterar o valor total, a quantidade de parcelas ou a data do primeiro vencimento.'
            )
            return
        }

        const idCompra = parcelaEmEdicao || Date.now()
        const valorBase = Math.floor(totalCentavos / quantidadeParcelas)
        const resto = totalCentavos % quantidadeParcelas

        const parcelasIndividuais = Array.from(
            { length: quantidadeParcelas },
            (_, indice) => {
                const parcelaExistente =
                    parcelaOriginal?.parcelasIndividuais.find(
                        (item) => item.numero === indice + 1
                    )

                return {
                    id: parcelaExistente?.id || `${idCompra}-${indice + 1}`,
                    numero: indice + 1,
                    valor: (
                        valorBase + (indice < resto ? 1 : 0)
                    ) / 100,
                    vencimento: calcularDataVencimento(
                        primeiroVencimento,
                        indice
                    ),
                    situacao: parcelaExistente?.situacao || 'Pendente',
                    dataPagamento: parcelaExistente?.dataPagamento || ''
                }
            }
        )

        const dadosCompra = {
            descricao: descricaoLimpa,
            categoria,
            total_parcelas: quantidadeParcelas,
            observacoes: observacoes.trim(),
            parcelas: parcelasIndividuais.map((item) => ({
                numero_parcela: item.numero,
                valor: item.valor,
                vencimento: item.vencimento
            }))
        }

        try {
            const token = sessionStorage.getItem('token')

            if (!token) {
                alert('Sua sessão expirou. Faça login novamente.')
                return
            }

            const url = parcelaEmEdicao
                ? `${API_URL}/grupo/${encodeURIComponent(parcelaEmEdicao)}`
                : API_URL

            const resposta = await fetch(url, {
                method: parcelaEmEdicao ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(dadosCompra)
            })

            const resultado = await resposta.json().catch(() => ({}))

            if (!resposta.ok) {
                throw new Error(
                    resultado.mensagem || 'Não foi possível salvar as parcelas.'
                )
            }

            await atualizarListaParcelas()

            setParcelaEmEdicao(null)
            setDescricao('')
            setValorTotal('')
            setQuantidade('')
            setPrimeiroVencimento('')
            setCategoria('')
            setObservacoes('')

            alert(
                parcelaEmEdicao
                    ? 'Conta ou compra atualizada com sucesso!'
                    : 'Conta ou compra cadastrada com sucesso!'
            )
        } catch (erro) {
            console.error('Erro ao salvar parcelas:', erro)
            alert(erro.message || 'Ocorreu um erro ao salvar as parcelas.')
        }
    }

    function editarParcela(parcela) {
        setDescricao(parcela.descricao)
        setValorTotal(String(parcela.valorTotal))
        setQuantidade(String(parcela.quantidade))
        setPrimeiroVencimento(parcela.primeiroVencimento)
        setCategoria(parcela.categoria)
        setObservacoes(parcela.observacoes || '')
        setParcelaEmEdicao(parcela.id)

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        })
    }

    function cancelarEdicao() {
        setParcelaEmEdicao(null)
        setDescricao('')
        setValorTotal('')
        setQuantidade('')
        setPrimeiroVencimento('')
        setCategoria('')
        setObservacoes('')
    }

    async function excluirParcela(id) {
        const confirmar = window.confirm(
            'Tem certeza de que deseja excluir esta conta ou compra parcelada? Essa ação não poderá ser desfeita.'
        )

        if (!confirmar) return

        try {
            const token = sessionStorage.getItem('token')

            if (!token) {
                alert('Sua sessão expirou. Faça login novamente.')
                return
            }

            const registroAntigo =
                typeof id === 'string' && id.startsWith('antiga-')

            const url = registroAntigo
                ? `${API_URL}/${encodeURIComponent(id.replace('antiga-', ''))}`
                : `${API_URL}/grupo/${encodeURIComponent(id)}`

            const resposta = await fetch(url, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            })

            const resultado = await resposta.json().catch(() => ({}))

            if (!resposta.ok) {
                throw new Error(
                    resultado.mensagem ||
                    'Não foi possível excluir esta conta ou compra parcelada.'
                )
            }

            await atualizarListaParcelas()

            setParcelasAbertas((listaAtual) =>
                listaAtual.filter((item) => item !== id)
            )

            if (parcelaEmEdicao === id) {
                cancelarEdicao()
            }

            alert('Conta ou compra parcelada excluída com sucesso!')
        } catch (erro) {
            console.error('Erro ao excluir parcelas:', erro)
            alert(
                erro.message ||
                'Ocorreu um erro ao excluir a conta ou compra parcelada.'
            )
        }
    }

    function alternarParcelas(id) {
        setParcelasAbertas((listaAtual) =>
            listaAtual.includes(id)
                ? listaAtual.filter((item) => item !== id)
                : [...listaAtual, id]
        )
    }

    async function alterarSituacaoParcela(idCompra, idParcela) {
        if (parcelaEmAtualizacao === idParcela) return

        try {
            const token = sessionStorage.getItem('token')

            if (!token) {
                alert('Sua sessão expirou. Faça login novamente.')
                return
            }

            const compra = parcelas.find((item) => item.id === idCompra)

            const parcela = compra?.parcelasIndividuais.find(
                (item) => item.id === idParcela
            )

            if (!parcela) {
                alert('Não foi possível localizar esta parcela.')
                return
            }

            setParcelaEmAtualizacao(idParcela)

            const novoStatus =
                parcela.situacao === 'Paga' ? 'pendente' : 'paga'

            const dados = {
                status: novoStatus,
                data_pagamento:
                    novoStatus === 'paga' ? obterDataLocal() : null
            }

            const resposta = await fetch(
                `${API_URL}/${idParcela}/status`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(dados)
                }
            )

            const resultado = await resposta.json().catch(() => ({}))

            if (!resposta.ok) {
                throw new Error(
                    resultado.mensagem ||
                    'Não foi possível atualizar o pagamento.'
                )
            }

            await atualizarListaParcelas()

            alert(
                novoStatus === 'paga'
                    ? 'Parcela marcada como paga!'
                    : 'Pagamento desfeito com sucesso!'
            )
        } catch (erro) {
            console.error('Erro ao alterar situação da parcela:', erro)

            alert(
                erro.message ||
                'Erro ao atualizar a situação da parcela.'
            )
        } finally {
            setParcelaEmAtualizacao(null)
        }
    }

    const todasParcelas = parcelas.flatMap(
        (compra) => compra.parcelasIndividuais
    )

    const quantidadeVencidas = todasParcelas.filter(
        (item) => obterStatusVencimento(item) === 'Vencida'
    ).length

    const quantidadeProximas = todasParcelas.filter(
        (item) => obterStatusVencimento(item) === 'Vence em breve'
    ).length

    const quantidadeEmDia = todasParcelas.filter(
        (item) => obterStatusVencimento(item) === 'Em dia'
    ).length

    const parcelasComCompra = parcelas.flatMap((compra) =>
        compra.parcelasIndividuais.map((item) => ({
            ...item,
            descricaoCompra: compra.descricao,
            idCompra: compra.id
        }))
    )

    const parcelasPesquisadas = parcelasComCompra.filter((item) =>
        (item.descricaoCompra || '')
            .toLowerCase()
            .includes(buscaParcela.toLowerCase())
    )

    const parcelasFiltradas = parcelasPesquisadas.filter((item) => {
        if (filtroVencimento === 'Todas') return true

        return obterStatusVencimento(item) === filtroVencimento
    })

    return (
        <main className="parcelas-container">
            <header className="parcelas-header">
                <div className="parcelas-brand">
                    FLUXO <span>CERTO</span>
                </div>

                <Link to="/dashboard">Voltar ao painel</Link>
            </header>

            <section className="parcelas-content">
                <section className="resumo-vencimentos">
                    <button
                        type="button"
                        className={`resumo-card vencidas ${
                            filtroVencimento === 'Vencida' ? 'selecionado' : ''
                        }`}
                        onClick={() => setFiltroVencimento(
                            filtroVencimento === 'Vencida' ? 'Todas' : 'Vencida'
                        )}
                    >
                        <h3>Parcelas vencidas</h3>
                        <strong>{quantidadeVencidas}</strong>
                        <p>Precisam de atenção</p>
                    </button>

                    <button
                        type="button"
                        className={`resumo-card proximas ${
                            filtroVencimento === 'Vence em breve' ? 'selecionado' : ''
                        }`}
                        onClick={() => setFiltroVencimento(
                            filtroVencimento === 'Vence em breve'
                                ? 'Todas'
                                : 'Vence em breve'
                        )}
                    >
                        <h3>Próximos vencimentos</h3>
                        <strong>{quantidadeProximas}</strong>
                        <p>Vencem em até 7 dias</p>
                    </button>

                    <button
                        type="button"
                        className={`resumo-card em-dia ${
                            filtroVencimento === 'Em dia' ? 'selecionado' : ''
                        }`}
                        onClick={() => setFiltroVencimento(
                            filtroVencimento === 'Em dia' ? 'Todas' : 'Em dia'
                        )}
                    >
                        <h3>Parcelas em dia</h3>
                        <strong>{quantidadeEmDia}</strong>
                        <p>Dentro do prazo</p>
                    </button>
                </section>

                <div className="campo-busca-parcelas">
                    <input
                        type="text"
                        placeholder="Pesquisar conta ou parcela..."
                        value={buscaParcela}
                        onChange={(event) => setBuscaParcela(event.target.value)}
                    />
                </div>

                {(filtroVencimento !== 'Todas' || buscaParcela.trim() !== '') && (
                    <section className="parcelas-filtradas">
                        <h2>
                            {buscaParcela.trim() !== '' && filtroVencimento === 'Todas'
                                ? 'Resultados da pesquisa'
                                : filtroVencimento === 'Vencida'
                                    ? 'Parcelas vencidas'
                                    : filtroVencimento === 'Vence em breve'
                                        ? 'Próximos vencimentos'
                                        : filtroVencimento === 'Em dia'
                                            ? 'Parcelas em dia'
                                            : 'Resultados da pesquisa'}
                        </h2>

                        <button
                            type="button"
                            className="botao-limpar-filtro"
                            onClick={() => {
                                setFiltroVencimento('Todas')
                                setBuscaParcela('')
                            }}
                        >
                            Mostrar todas as parcelas
                        </button>

                        {parcelasFiltradas.length === 0 ? (
                            <p>Nenhuma parcela encontrada nessa categoria.</p>
                        ) : (
                            parcelasFiltradas.map((item) => {
                                const status = obterStatusVencimento(item)

                                return (
                                    <article
                                        className="parcela-resultado-card"
                                        key={item.id}
                                    >
                                        <h3>{item.descricaoCompra}</h3>
                                        <p>Parcela nº {item.numero}</p>
                                        <p>Valor: {formatarMoeda(item.valor)}</p>
                                        <p>Vencimento: {formatarData(item.vencimento)}</p>

                                        <span className={`status-parcela ${obterClasseStatus(status)}`}>
                                            {status}
                                        </span>
                                    </article>
                                )
                            })
                        )}
                    </section>
                )}

                <div className="parcelas-title">
                    <h1>Contas e parcelas</h1>
                    <p>
                        Organize seus compromissos financeiros e acompanhe seus pagamentos.
                    </p>
                </div>

                <section className="parcelas-card">
                    <h2>
                        {parcelaEmEdicao
                            ? 'Editar conta ou compra parcelada'
                            : 'Adicionar conta ou compra parcelada'}
                    </h2>

                    <form onSubmit={salvarParcela}>
                        <div className="parcelas-form-group">
                            <label htmlFor="descricao">Descrição</label>
                            <input
                                type="text"
                                id="descricao"
                                placeholder="Ex.: Compra de um notebook"
                                value={descricao}
                                onChange={(e) => setDescricao(e.target.value)}
                                required
                            />
                        </div>

                        <div className="parcelas-form-group">
                            <label htmlFor="valorTotal">Valor total (R$)</label>
                            <input
                                type="number"
                                id="valorTotal"
                                placeholder="Ex.: 2400.00"
                                min="0.01"
                                step="0.01"
                                value={valorTotal}
                                onChange={(e) => setValorTotal(e.target.value)}
                                required
                            />
                        </div>

                        <div className="parcelas-form-group">
                            <label htmlFor="quantidade">Quantidade de parcelas</label>
                            <input
                                type="number"
                                id="quantidade"
                                placeholder="Ex.: 12"
                                min="1"
                                step="1"
                                value={quantidade}
                                onChange={(e) => setQuantidade(e.target.value)}
                                required
                            />
                        </div>

                        <div className="parcelas-form-group">
                            <label>Valor aproximado de cada parcela (R$)</label>
                            <input
                                type="text"
                                value={
                                    valorTotal && Number(quantidade) > 0
                                        ? formatarMoeda(
                                            Number(valorTotal) / Number(quantidade)
                                        )
                                        : 'Preencha o valor e a quantidade'
                                }
                                readOnly
                            />
                        </div>

                        <div className="parcelas-form-group">
                            <label htmlFor="primeiroVencimento">
                                Data do primeiro vencimento
                            </label>
                            <input
                                type="date"
                                id="primeiroVencimento"
                                value={primeiroVencimento}
                                onChange={(e) => setPrimeiroVencimento(e.target.value)}
                                required
                            />
                        </div>

                        <div className="parcelas-form-group">
                            <label htmlFor="categoria">Categoria</label>
                            <select
                                id="categoria"
                                value={categoria}
                                onChange={(e) => setCategoria(e.target.value)}
                                required
                            >
                                <option value="">Selecione uma categoria</option>
                                <option value="moradia">Moradia</option>
                                <option value="eletronicos">Eletrônicos</option>
                                <option value="moveis">Móveis</option>
                                <option value="vestuario">Vestuário</option>
                                <option value="saude">Saúde</option>
                                <option value="outros">Outros</option>
                            </select>
                        </div>

                        <div className="parcelas-form-group">
                            <label htmlFor="observacoes">Observações</label>
                            <textarea
                                id="observacoes"
                                placeholder="Informações adicionais (opcional)"
                                rows="3"
                                value={observacoes}
                                onChange={(e) => setObservacoes(e.target.value)}
                            />
                        </div>

                        <div className="acoes-formulario">
                            <button type="submit">
                                {parcelaEmEdicao ? 'Salvar alterações' : 'Cadastrar conta'}
                            </button>

                            {parcelaEmEdicao && (
                                <button
                                    type="button"
                                    onClick={cancelarEdicao}
                                    className="botao-cancelar-edicao"
                                >
                                    Cancelar edição
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="parcelas-lista">
                    <h2>Contas cadastradas</h2>

                    {parcelas.length === 0 ? (
                        <p>Nenhuma conta cadastrada ainda.</p>
                    ) : (
                        parcelas.map((parcela) => {
                            const totalPagas = parcela.parcelasIndividuais.filter(
                                (item) => item.situacao === 'Paga'
                            ).length

                            const totalPendentes = parcela.quantidade - totalPagas
                            const progresso = parcela.quantidade
                                ? (totalPagas / parcela.quantidade) * 100
                                : 0

                            const valorPago = parcela.parcelasIndividuais
                                .filter((item) => item.situacao === 'Paga')
                                .reduce((total, item) => total + item.valor, 0)

                            const valorRestante = parcela.valorTotal - valorPago

                            return (
                                <article
                                    key={parcela.id}
                                    className="parcela-compra-card"
                                >
                                    <div className="parcela-compra-cabecalho">
                                        <div>
                                            <span className="parcela-compra-identificacao">
                                                COMPRA / COMPROMISSO
                                            </span>
                                            <h3>{parcela.descricao}</h3>
                                        </div>

                                        {totalPagas === parcela.quantidade && (
                                            <span className="selo-compra-quitada">
                                                Quitada
                                            </span>
                                        )}
                                    </div>

                                    <div className="parcela-compra-informacoes">
                                        <p>
                                            <strong>Valor total:</strong>{' '}
                                            {formatarMoeda(parcela.valorTotal)}
                                        </p>

                                        <p>
                                            <strong>Quantidade:</strong>{' '}
                                            {parcela.quantidade} parcelas
                                        </p>

                                        <p>
                                            <strong>Categoria:</strong>{' '}
                                            {parcela.categoria || 'Não informada'}
                                        </p>

                                        <p>
                                            <strong>Primeiro vencimento:</strong>{' '}
                                            {formatarData(parcela.primeiroVencimento)}
                                        </p>

                                        {parcela.observacoes && (
                                            <p className="parcela-compra-observacoes">
                                                <strong>Observações:</strong>{' '}
                                                {parcela.observacoes}
                                            </p>
                                        )}
                                    </div>

                                    <div className="progresso-parcelas">
                                        <h4>Progresso de pagamento</h4>

                                        <div className="valores-progresso">
                                            <div className="valor-pago">
                                                <span>Valor já pago</span>
                                                <strong>{formatarMoeda(valorPago)}</strong>
                                            </div>

                                            <div className="valor-restante">
                                                <span>Falta pagar</span>
                                                <strong>{formatarMoeda(valorRestante)}</strong>
                                            </div>
                                        </div>

                                        {totalPagas === parcela.quantidade ? (
                                            <span className="status-quitada">
                                                Compra totalmente quitada!
                                            </span>
                                        ) : (
                                            <span className="status-andamento">
                                                Pagamento em andamento
                                            </span>
                                        )}

                                        <div className="progresso-resumo">
                                            <strong>
                                                {totalPagas}/{parcela.quantidade}
                                            </strong>
                                            <span>parcelas pagas</span>
                                        </div>

                                        <div className="barra-progresso">
                                            <div
                                                className="barra-progresso-preenchida"
                                                style={{ width: `${progresso}%` }}
                                            />
                                        </div>

                                        <div className="progresso-legenda">
                                            <span className="legenda-pagas">
                                                {totalPagas} pagas
                                            </span>
                                            <span className="legenda-pendentes">
                                                {totalPendentes} pendentes
                                            </span>
                                        </div>

                                        <p className="progresso-percentual">
                                            {Math.round(progresso)}% do compromisso quitado
                                        </p>
                                    </div>

                                    <div className="parcela-compra-rodape">
                                        <p>
                                            Valor aproximado por parcela:{' '}
                                            <strong>{formatarMoeda(parcela.valorParcela)}</strong>
                                        </p>

                                        <button
                                            type="button"
                                            className="botao-ver-parcelas"
                                            onClick={() => alternarParcelas(parcela.id)}
                                        >
                                            {parcelasAbertas.includes(parcela.id)
                                                ? 'Ocultar parcelas'
                                                : 'Ver parcelas'}
                                        </button>
                                    </div>

                                    {parcelasAbertas.includes(parcela.id) && (
                                        <div className="parcelas-individuais">
                                            <h4>Detalhamento das parcelas</h4>

                                            {parcela.parcelasIndividuais.map((item) => {
                                                const status = obterStatusVencimento(item)
                                                const listaComprovantes =
                                                    comprovantes[item.id] || []

                                                const atualizando =
                                                    parcelaEmAtualizacao === item.id

                                                return (
                                                    <div
                                                        key={item.id}
                                                        className="parcela-individual-item"
                                                    >
                                                        <div className="parcela-individual-cabecalho">
                                                            <h5>
                                                                Parcela {item.numero}/{parcela.quantidade}
                                                            </h5>

                                                            <span className={`alerta-vencimento alerta-${obterClasseStatus(status)}`}>
                                                                {status}
                                                            </span>
                                                        </div>

                                                        <div className="parcela-individual-dados">
                                                            <p>
                                                                <strong>Valor:</strong>{' '}
                                                                {formatarMoeda(item.valor)}
                                                            </p>

                                                            <p>
                                                                <strong>Vencimento:</strong>{' '}
                                                                {formatarData(item.vencimento)}
                                                            </p>

                                                            <p>
                                                                <strong>Situação:</strong>{' '}
                                                                {item.situacao}
                                                            </p>

                                                            {item.dataPagamento && (
                                                                <p>
                                                                    <strong>Data do pagamento:</strong>{' '}
                                                                    {formatarData(item.dataPagamento)}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div className="parcela-individual-acoes">
                                                            {item.situacao === 'Pendente' ? (
                                                                <button
                                                                    type="button"
                                                                    className="botao-confirmar-pagamento"
                                                                    disabled={atualizando}
                                                                    onClick={() =>
                                                                        alterarSituacaoParcela(
                                                                            parcela.id,
                                                                            item.id
                                                                        )
                                                                    }
                                                                >
                                                                    {atualizando
                                                                        ? 'Atualizando...'
                                                                        : '✓ Confirmar pagamento'}
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    className="botao-desfazer-pagamento"
                                                                    disabled={atualizando}
                                                                    onClick={() =>
                                                                        alterarSituacaoParcela(
                                                                            parcela.id,
                                                                            item.id
                                                                        )
                                                                    }
                                                                >
                                                                    {atualizando
                                                                        ? 'Atualizando...'
                                                                        : 'Desfazer pagamento'}
                                                                </button>
                                                            )}
                                                        </div>

                                                        <section className="parcela-comprovantes">
                                                            <h5>Comprovantes de pagamento</h5>

                                                            <label className="parcela-btn-anexar">
                                                                {enviandoComprovante[item.id]
                                                                    ? 'Enviando...'
                                                                    : '+ Anexar comprovante'}

                                                                <input
                                                                    type="file"
                                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                                    disabled={Boolean(enviandoComprovante[item.id])}
                                                                    onChange={(event) =>
                                                                        enviarComprovante(event, item.id)
                                                                    }
                                                                />
                                                            </label>

                                                            {listaComprovantes.length === 0 ? (
                                                                <p>Nenhum comprovante anexado.</p>
                                                            ) : (
                                                                <ul>
                                                                    {listaComprovantes.map((comprovante) => (
                                                                        <li key={comprovante.id}>
                                                                            <span>
                                                                                {comprovante.nome_original}
                                                                            </span>

                                                                            <div className="parcela-comprovante-acoes">
                                                                                <button
                                                                                    type="button"
                                                                                    disabled={baixandoComprovante === comprovante.id}
                                                                                    onClick={() =>
                                                                                        baixarComprovante(comprovante)
                                                                                    }
                                                                                >
                                                                                    {baixandoComprovante === comprovante.id
                                                                                        ? 'Baixando...'
                                                                                        : 'Baixar'}
                                                                                </button>

                                                                                <button
                                                                                    type="button"
                                                                                    disabled={excluindoComprovante === comprovante.id}
                                                                                    onClick={() =>
                                                                                        excluirComprovante(
                                                                                            comprovante,
                                                                                            item.id
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    {excluindoComprovante === comprovante.id
                                                                                        ? 'Excluindo...'
                                                                                        : 'Excluir'}
                                                                                </button>
                                                                            </div>
                                                                        </li>
                                                                    ))}
                                                                </ul>
                                                            )}

                                                            <small>
                                                                Arquivos aceitos: PDF, JPG ou PNG.
                                                            </small>
                                                        </section>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    <div className="parcela-compra-acoes">
                                        <button
                                            type="button"
                                            className="botao-editar-parcela"
                                            onClick={() => editarParcela(parcela)}
                                        >
                                            Editar compra
                                        </button>

                                        <button
                                            type="button"
                                            className="botao-excluir-parcela"
                                            onClick={() => excluirParcela(parcela.id)}
                                        >
                                            Excluir compra
                                        </button>
                                    </div>
                                </article>
                            )
                        })
                    )}
                </section>
            </section>
        </main>
    )
}

export default Parcelas
