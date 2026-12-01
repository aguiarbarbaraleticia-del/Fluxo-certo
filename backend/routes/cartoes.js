
const express = require('express')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')

const router = express.Router()

// Todas as rotas exigem autenticação
router.use(autenticarToken)

// CADASTRAR CARTÃO
router.post('/', async (req, res) => {
    try {
        const {
            banco,
            nome_cartao,
            ultimos_quatro,
            dia_vencimento,
            dia_fechamento
        } = req.body

        if (
            !banco?.trim() ||
            !nome_cartao?.trim() ||
            !/^\d{4}$/.test(ultimos_quatro || '')
        ) {
            return res.status(400).json({
                mensagem: 'Preencha corretamente os dados do cartão.'
            })
        }

        const vencimento = Number(dia_vencimento)
        const fechamento = dia_fechamento === '' ||
            dia_fechamento == null
            ? null
            : Number(dia_fechamento)

        if (
            !Number.isInteger(vencimento) ||
            vencimento < 1 ||
            vencimento > 31
        ) {
            return res.status(400).json({
                mensagem: 'Informe um dia de vencimento válido.'
            })
        }

        if (
            fechamento !== null &&
            (!Number.isInteger(fechamento) ||
             fechamento < 1 ||
             fechamento > 31)
        ) {
            return res.status(400).json({
                mensagem: 'Informe um dia de fechamento válido.'
            })
        }

        const [resultado] = await conexao.query(
            `INSERT INTO cartoes_credito
                (usuario_id, banco, nome_cartao, ultimos_quatro,
                 dia_vencimento, dia_fechamento)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
                req.usuarioId,
                banco.trim(),
                nome_cartao.trim(),
                ultimos_quatro,
                vencimento,
                fechamento
            ]
        )

        return res.status(201).json({
            mensagem: 'Cartão cadastrado com sucesso!',
            cartaoId: resultado.insertId
        })

    } catch (erro) {
        console.error('Erro ao cadastrar cartão:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao cadastrar cartão.'
        })
    }
})

// LISTAR CARTÕES DO USUÁRIO
router.get('/', async (req, res) => {
    try {
        const [cartoes] = await conexao.query(
            `SELECT
                id,
                banco,
                nome_cartao,
                ultimos_quatro,
                dia_vencimento,
                dia_fechamento,
                ativo
             FROM cartoes_credito
             WHERE usuario_id = ?
             ORDER BY data_criacao DESC`,
            [req.usuarioId]
        )

        return res.json(cartoes)

    } catch (erro) {
        console.error('Erro ao listar cartões:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao listar cartões.'
        })
    }
})

// EDITAR CARTÃO
router.put('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)

        const {
            banco,
            nome_cartao,
            ultimos_quatro,
            dia_vencimento,
            dia_fechamento
        } = req.body

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'Cartão inválido.'
            })
        }

        if (
            !banco?.trim() ||
            !nome_cartao?.trim() ||
            !/^\d{4}$/.test(ultimos_quatro || '')
        ) {
            return res.status(400).json({
                mensagem: 'Preencha corretamente os dados do cartão.'
            })
        }

        const vencimento = Number(dia_vencimento)
        const fechamento = dia_fechamento === '' ||
            dia_fechamento == null
            ? null
            : Number(dia_fechamento)

        if (
            !Number.isInteger(vencimento) ||
            vencimento < 1 ||
            vencimento > 31
        ) {
            return res.status(400).json({
                mensagem: 'Informe um dia de vencimento válido.'
            })
        }

        if (
            fechamento !== null &&
            (!Number.isInteger(fechamento) ||
             fechamento < 1 ||
             fechamento > 31)
        ) {
            return res.status(400).json({
                mensagem: 'Informe um dia de fechamento válido.'
            })
        }

        const [resultado] = await conexao.query(
            `UPDATE cartoes_credito
             SET banco = ?,
                 nome_cartao = ?,
                 ultimos_quatro = ?,
                 dia_vencimento = ?,
                 dia_fechamento = ?
             WHERE id = ? AND usuario_id = ?`,
            [
                banco.trim(),
                nome_cartao.trim(),
                ultimos_quatro,
                vencimento,
                fechamento,
                id,
                req.usuarioId
            ]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Cartão não encontrado.'
            })
        }

        return res.json({
            mensagem: 'Cartão atualizado com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao editar cartão:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao editar cartão.'
        })
    }
})

// EXCLUIR CARTÃO
router.delete('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id)

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                mensagem: 'Cartão inválido.'
            })
        }

        const [resultado] = await conexao.query(
            `DELETE FROM cartoes_credito
             WHERE id = ? AND usuario_id = ?`,
            [id, req.usuarioId]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Cartão não encontrado.'
            })
        }

        return res.json({
            mensagem: 'Cartão excluído com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao excluir cartão:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao excluir cartão.'
        })
    }
})

module.exports = router
