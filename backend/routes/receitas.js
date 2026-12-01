
const express = require('express')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')

const router = express.Router()

// Todas as rotas exigem autenticação
router.use(autenticarToken)

// LISTAR RECEITAS
router.get('/', async (req, res) => {
    try {
        const [receitas] = await conexao.query(
            `SELECT
                id,
                descricao,
                valor,
                categoria,
                DATE_FORMAT(data_recebimento, '%Y-%m-%d') AS data,
                observacoes
             FROM receitas
             WHERE usuario_id = ?
             ORDER BY data_recebimento DESC`,
            [req.usuarioId]
        )

        return res.status(200).json(receitas)

    } catch (erro) {
        console.error('Erro ao listar receitas:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao buscar receitas.'
        })
    }
})

// CADASTRAR RECEITA
router.post('/', async (req, res) => {
    try {
        const {
            descricao,
            valor,
            categoria,
            data,
            observacoes
        } = req.body

        if (!descricao?.trim() || !valor || !categoria || !data) {
            return res.status(400).json({
                mensagem: 'Preencha os campos obrigatórios.'
            })
        }

        const valorNumerico = Number(valor)

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            return res.status(400).json({
                mensagem: 'Informe um valor válido para a receita.'
            })
        }

        const [resultado] = await conexao.query(
            `INSERT INTO receitas
                (usuario_id, descricao, valor, categoria, data_recebimento, observacoes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.usuarioId,
                descricao.trim(),
                valorNumerico,
                categoria,
                data,
                observacoes?.trim() || null
            ]
        )

        return res.status(201).json({
            mensagem: 'Receita cadastrada com sucesso!',
            id: resultado.insertId
        })

    } catch (erro) {
        console.error('Erro ao cadastrar receita:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao cadastrar receita.'
        })
    }
})

// EDITAR RECEITA
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const {
            descricao,
            valor,
            categoria,
            data,
            observacoes
        } = req.body

        if (!descricao?.trim() || !valor || !categoria || !data) {
            return res.status(400).json({
                mensagem: 'Preencha os campos obrigatórios.'
            })
        }

        const valorNumerico = Number(valor)

        if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
            return res.status(400).json({
                mensagem: 'Informe um valor válido para a receita.'
            })
        }

        const [resultado] = await conexao.query(
            `UPDATE receitas
             SET descricao = ?,
                 valor = ?,
                 categoria = ?,
                 data_recebimento = ?,
                 observacoes = ?
             WHERE id = ? AND usuario_id = ?`,
            [
                descricao.trim(),
                valorNumerico,
                categoria,
                data,
                observacoes?.trim() || null,
                id,
                req.usuarioId
            ]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Receita não encontrada.'
            })
        }

        return res.status(200).json({
            mensagem: 'Receita atualizada com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao editar receita:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao atualizar receita.'
        })
    }
})

// EXCLUIR RECEITA
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const [resultado] = await conexao.query(
            'DELETE FROM receitas WHERE id = ? AND usuario_id = ?',
            [id, req.usuarioId]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Receita não encontrada.'
            })
        }

        return res.status(200).json({
            mensagem: 'Receita excluída com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao excluir receita:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao excluir receita.'
        })
    }
})

module.exports = router
