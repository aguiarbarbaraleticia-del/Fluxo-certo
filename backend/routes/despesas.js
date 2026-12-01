console.log('ARQUIVO DESPESAS.JS FOI CARREGADO!')

const express = require('express')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')
const fs = require('fs')
const path = require('path')

const router = express.Router()

// Todas as rotas exigem autenticação
router.use(autenticarToken)

// LISTAR DESPESAS
router.get('/', async (req, res) => {
    try {
        const [despesas] = await conexao.query(
            `SELECT
                id,
                descricao,
                valor,
                categoria,
                tipo,
                DATE_FORMAT(vencimento, '%Y-%m-%d') AS vencimento,
                status,
                observacoes,
                cartao_id
             FROM despesas
             WHERE usuario_id = ?
             ORDER BY vencimento ASC`,
            [req.usuarioId]
        )

        return res.status(200).json(despesas)

    } catch (erro) {
        console.error('Erro ao listar despesas:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao buscar despesas.'
        })
    }
})

// CADASTRAR DESPESA
router.post('/', async (req, res) => {
    try {
        const {
            descricao,
            valor,
            categoria,
            tipo,
            vencimento,
            status,
            observacoes,
            cartao_id
        } = req.body

        if (!descricao || !valor || !categoria || !tipo || !vencimento) {
            return res.status(400).json({
                mensagem: 'Preencha os campos obrigatórios.'
            })
        }

        const tiposPermitidos = ['fixa', 'parcelada', 'ocasional']
        const statusPermitidos = ['pendente', 'paga']

        if (!tiposPermitidos.includes(tipo)) {
            return res.status(400).json({
                mensagem: 'Tipo de despesa inválido.'
            })
        }

        if (status && !statusPermitidos.includes(status)) {
            return res.status(400).json({
                mensagem: 'Status da despesa inválido.'
            })
        }

        const valorNumerico = Number(valor)

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            return res.status(400).json({
                mensagem: 'Informe um valor válido para a despesa.'
            })
        }

        if (cartao_id) {
            const [cartoes] = await conexao.query(
                'SELECT id FROM cartoes_credito WHERE id = ? AND usuario_id = ?',
                [cartao_id, req.usuarioId]
            )

            if (cartoes.length === 0) {
                return res.status(400).json({
                    mensagem: 'Cartão não encontrado.'
                })
            }
        }

        const [resultado] = await conexao.query(
            `INSERT INTO despesas
            (usuario_id, descricao, valor, categoria, tipo, vencimento, status, observacoes, cartao_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.usuarioId,
                descricao.trim(),
                valorNumerico,
                categoria,
                tipo,
                vencimento,
                status || 'pendente',
                observacoes || null,
                cartao_id || null
            ]
        )

        return res.status(201).json({
            mensagem: 'Despesa cadastrada com sucesso!',
            id: resultado.insertId
        })

    } catch (erro) {
        console.error('Erro ao cadastrar despesa:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao cadastrar despesa.'
        })
    }
})

// EDITAR DESPESA
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const {
            descricao,
            valor,
            categoria,
            tipo,
            vencimento,
            status,
            observacoes,
            cartao_id
        } = req.body

        if (!descricao || !valor || !categoria || !tipo || !vencimento) {
            return res.status(400).json({
                mensagem: 'Preencha os campos obrigatórios.'
            })
        }

        const tiposPermitidos = ['fixa', 'parcelada', 'ocasional']
        const statusPermitidos = ['pendente', 'paga']

        if (!tiposPermitidos.includes(tipo)) {
            return res.status(400).json({
                mensagem: 'Tipo de despesa inválido.'
            })
        }

        if (status && !statusPermitidos.includes(status)) {
            return res.status(400).json({
                mensagem: 'Status da despesa inválido.'
            })
        }

        const valorNumerico = Number(valor)

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            return res.status(400).json({
                mensagem: 'Informe um valor válido para a despesa.'
            })
        }

        const [despesas] = await conexao.query(
            'SELECT id FROM despesas WHERE id = ? AND usuario_id = ?',
            [id, req.usuarioId]
        )

        if (despesas.length === 0) {
            return res.status(404).json({
                mensagem: 'Despesa não encontrada.'
            })
        }

        if (cartao_id) {
            const [cartoes] = await conexao.query(
                'SELECT id FROM cartoes_credito WHERE id = ? AND usuario_id = ?',
                [cartao_id, req.usuarioId]
            )

            if (cartoes.length === 0) {
                return res.status(400).json({
                    mensagem: 'Cartão não encontrado.'
                })
            }
        }

        await conexao.query(
            `UPDATE despesas
             SET descricao = ?,
                 valor = ?,
                 categoria = ?,
                 tipo = ?,
                 vencimento = ?,
                 status = ?,
                 observacoes = ?,
                 cartao_id = ?
             WHERE id = ? AND usuario_id = ?`,
            [
                descricao.trim(),
                valorNumerico,
                categoria,
                tipo,
                vencimento,
                status || 'pendente',
                observacoes || null,
                cartao_id || null,
                id,
                req.usuarioId
            ]
        )

        return res.status(200).json({
            mensagem: 'Despesa atualizada com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao editar despesa:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao atualizar despesa.'
        })
    }
})

// EXCLUIR DESPESA
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const [despesas] = await conexao.query(
            'SELECT id FROM despesas WHERE id = ? AND usuario_id = ?',
            [id, req.usuarioId]
        )

        if (despesas.length === 0) {
            return res.status(404).json({
                mensagem: 'Despesa não encontrada.'
            })
        }

        // Buscar arquivos dos comprovantes antes de excluir
        const [comprovantes] = await conexao.query(
            'SELECT nome_arquivo FROM comprovantes_despesas WHERE despesa_id = ?',
            [id]
        )

        const pastaComprovantes = path.join(
            __dirname,
            '../uploads/comprovantes'
        )

        // Remover arquivos físicos
        for (const comprovante of comprovantes) {
            const caminho = path.join(
                pastaComprovantes,
                comprovante.nome_arquivo
            )

            if (fs.existsSync(caminho)) {
                fs.unlinkSync(caminho)
            }
        }

        await conexao.query(
            'DELETE FROM despesas WHERE id = ? AND usuario_id = ?',
            [id, req.usuarioId]
        )

        return res.status(200).json({
            mensagem: 'Despesa excluída com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao excluir despesa:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao excluir despesa.'
        })
    }
})

module.exports = router
