
const express = require('express')
const crypto = require('crypto')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')

const router = express.Router()

// Todas as rotas exigem autenticação
router.use(autenticarToken)

// LISTAR PARCELAS DO USUÁRIO
router.get('/', async (req, res) => {
    try {
        const [parcelas] = await conexao.query(
            `SELECT *
             FROM parcelas
             WHERE usuario_id = ?
             ORDER BY vencimento ASC, numero_parcela ASC`,
            [req.usuarioId]
        )

        res.json(parcelas)
    } catch (erro) {
        console.error('Erro ao listar parcelas:', erro)
        res.status(500).json({
            mensagem: 'Erro ao buscar parcelas.'
        })
    }
})

// CADASTRAR UMA COMPRA PARCELADA
// Recebe um grupo de parcelas e salva todas juntas.
router.post('/', async (req, res) => {
    let conexaoTransacao

    try {
        const {
            descricao,
            categoria,
            total_parcelas,
            observacoes,
            cartao_id
        } = req.body

        let parcelas = req.body.parcelas

        // Compatibilidade com cadastro de uma única parcela
        if (!Array.isArray(parcelas)) {
            parcelas = [{
                numero_parcela: req.body.numero_parcela,
                valor: req.body.valor,
                vencimento: req.body.vencimento
            }]
        }

        if (
            !descricao ||
            !categoria ||
            !Array.isArray(parcelas) ||
            parcelas.length === 0
        ) {
            return res.status(400).json({
                mensagem: 'Informe a descrição, categoria e as parcelas da compra.'
            })
        }

        const quantidade = Number(total_parcelas || parcelas.length)

        if (
            !Number.isInteger(quantidade) ||
            quantidade < 1 ||
            parcelas.length !== quantidade
        ) {
            return res.status(400).json({
                mensagem: 'A quantidade de parcelas informada é inválida.'
            })
        }

        const numeros = new Set()

        for (const parcela of parcelas) {
            const numero = Number(parcela.numero_parcela)
            const valor = Number(parcela.valor)

            if (
                !Number.isInteger(numero) ||
                numero < 1 ||
                numero > quantidade ||
                numeros.has(numero) ||
                !Number.isFinite(valor) ||
                valor <= 0 ||
                !parcela.vencimento
            ) {
                return res.status(400).json({
                    mensagem: 'Confira os números, valores e vencimentos das parcelas.'
                })
            }

            numeros.add(numero)
        }

        const grupoId = crypto.randomUUID()

        conexaoTransacao = await conexao.getConnection()
        await conexaoTransacao.beginTransaction()

        const idsCriados = []

        for (const parcela of parcelas) {
            const [resultado] = await conexaoTransacao.query(
                `INSERT INTO parcelas
                (
                    usuario_id,
                    grupo_id,
                    descricao,
                    categoria,
                    numero_parcela,
                    total_parcelas,
                    valor,
                    vencimento,
                    observacoes,
                    cartao_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    req.usuarioId,
                    grupoId,
                    descricao,
                    categoria,
                    Number(parcela.numero_parcela),
                    quantidade,
                    Number(parcela.valor),
                    parcela.vencimento,
                    observacoes || null,
                    cartao_id || null
                ]
            )

            idsCriados.push(resultado.insertId)
        }

        await conexaoTransacao.commit()

        res.status(201).json({
            mensagem: 'Compra parcelada cadastrada com sucesso!',
            grupo_id: grupoId,
            ids: idsCriados
        })
    } catch (erro) {
        if (conexaoTransacao) {
            await conexaoTransacao.rollback()
        }

        console.error('Erro ao cadastrar parcelas:', erro)
        res.status(500).json({
            mensagem: 'Erro ao cadastrar a compra parcelada.'
        })
    } finally {
        if (conexaoTransacao) {
            conexaoTransacao.release()
        }
    }
})

// EDITAR UM GRUPO DE PARCELAS
router.put('/grupo/:grupoId', async (req, res) => {
    let conexaoTransacao

    try {
        const { grupoId } = req.params
        const {
            descricao,
            categoria,
            observacoes,
            cartao_id,
            parcelas
        } = req.body

        if (
            !descricao ||
            !categoria ||
            !Array.isArray(parcelas) ||
            parcelas.length === 0
        ) {
            return res.status(400).json({
                mensagem: 'Informe os dados da compra e suas parcelas.'
            })
        }

        const numeros = new Set()

        for (const parcela of parcelas) {
            const numero = Number(parcela.numero_parcela)
            const valor = Number(parcela.valor)

            if (
                !Number.isInteger(numero) ||
                numero < 1 ||
                numeros.has(numero) ||
                !Number.isFinite(valor) ||
                valor <= 0 ||
                !parcela.vencimento
            ) {
                return res.status(400).json({
                    mensagem: 'Confira os dados das parcelas.'
                })
            }

            numeros.add(numero)
        }

        conexaoTransacao = await conexao.getConnection()
        await conexaoTransacao.beginTransaction()

        const [existentes] = await conexaoTransacao.query(
            `SELECT *
             FROM parcelas
             WHERE grupo_id = ? AND usuario_id = ?
             FOR UPDATE`,
            [grupoId, req.usuarioId]
        )

        if (existentes.length === 0) {
            await conexaoTransacao.rollback()

            return res.status(404).json({
                mensagem: 'Compra parcelada não encontrada.'
            })
        }

        const totalParcelas = parcelas.length

        for (const parcela of parcelas) {
            const numero = Number(parcela.numero_parcela)
            const existente = existentes.find(
                item => Number(item.numero_parcela) === numero
            )

            if (existente) {
                await conexaoTransacao.query(
                    `UPDATE parcelas
                     SET descricao = ?,
                         categoria = ?,
                         total_parcelas = ?,
                         valor = ?,
                         vencimento = ?,
                         observacoes = ?,
                         cartao_id = ?
                     WHERE id = ? AND usuario_id = ?`,
                    [
                        descricao,
                        categoria,
                        totalParcelas,
                        Number(parcela.valor),
                        parcela.vencimento,
                        observacoes || null,
                        cartao_id || null,
                        existente.id,
                        req.usuarioId
                    ]
                )
            } else {
                await conexaoTransacao.query(
                    `INSERT INTO parcelas
                    (
                        usuario_id,
                        grupo_id,
                        descricao,
                        categoria,
                        numero_parcela,
                        total_parcelas,
                        valor,
                        vencimento,
                        observacoes,
                        cartao_id
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        req.usuarioId,
                        grupoId,
                        descricao,
                        categoria,
                        numero,
                        totalParcelas,
                        Number(parcela.valor),
                        parcela.vencimento,
                        observacoes || null,
                        cartao_id || null
                    ]
                )
            }
        }

        // Exclui parcelas que foram removidas durante a edição.
        const numerosMantidos = parcelas.map(
            parcela => Number(parcela.numero_parcela)
        )

        const placeholders = numerosMantidos.map(() => '?').join(', ')

        await conexaoTransacao.query(
            `DELETE FROM parcelas
             WHERE grupo_id = ?
             AND usuario_id = ?
             AND numero_parcela NOT IN (${placeholders})`,
            [grupoId, req.usuarioId, ...numerosMantidos]
        )

        await conexaoTransacao.commit()

        res.json({
            mensagem: 'Compra parcelada atualizada com sucesso!'
        })
    } catch (erro) {
        if (conexaoTransacao) {
            await conexaoTransacao.rollback()
        }

        console.error('Erro ao editar grupo de parcelas:', erro)
        res.status(500).json({
            mensagem: 'Erro ao atualizar a compra parcelada.'
        })
    } finally {
        if (conexaoTransacao) {
            conexaoTransacao.release()
        }
    }
})

// EDITAR UMA PARCELA INDIVIDUAL (COMPATIBILIDADE)
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const {
            descricao,
            categoria,
            numero_parcela,
            total_parcelas,
            valor,
            vencimento,
            status,
            data_pagamento,
            observacoes,
            cartao_id
        } = req.body

        const [resultado] = await conexao.query(
            `UPDATE parcelas
             SET descricao = ?,
                 categoria = ?,
                 numero_parcela = ?,
                 total_parcelas = ?,
                 valor = ?,
                 vencimento = ?,
                 status = ?,
                 data_pagamento = ?,
                 observacoes = ?,
                 cartao_id = ?
             WHERE id = ? AND usuario_id = ?`,
            [
                descricao,
                categoria,
                numero_parcela,
                total_parcelas,
                valor,
                vencimento,
                status || 'pendente',
                data_pagamento || null,
                observacoes || null,
                cartao_id || null,
                id,
                req.usuarioId
            ]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Parcela não encontrada.'
            })
        }

        res.json({
            mensagem: 'Parcela atualizada com sucesso!'
        })
    } catch (erro) {
        console.error('Erro ao editar parcela:', erro)
        res.status(500).json({
            mensagem: 'Erro ao atualizar parcela.'
        })
    }
})

// EXCLUIR UM GRUPO DE PARCELAS
router.delete('/grupo/:grupoId', async (req, res) => {
    try {
        const { grupoId } = req.params

        const [resultado] = await conexao.query(
            `DELETE FROM parcelas
             WHERE grupo_id = ? AND usuario_id = ?`,
            [grupoId, req.usuarioId]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Compra parcelada não encontrada.'
            })
        }

        res.json({
            mensagem: 'Compra parcelada excluída com sucesso!'
        })
    } catch (erro) {
        console.error('Erro ao excluir grupo de parcelas:', erro)
        res.status(500).json({
            mensagem: 'Erro ao excluir a compra parcelada.'
        })
    }
})

// EXCLUIR UMA PARCELA INDIVIDUAL (COMPATIBILIDADE)
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params

        const [resultado] = await conexao.query(
            `DELETE FROM parcelas
             WHERE id = ? AND usuario_id = ?`,
            [id, req.usuarioId]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Parcela não encontrada.'
            })
        }

        res.json({
            mensagem: 'Parcela excluída com sucesso!'
        })
    } catch (erro) {
        console.error('Erro ao excluir parcela:', erro)
        res.status(500).json({
            mensagem: 'Erro ao excluir parcela.'
        })
    }
})

// ALTERAR SITUAÇÃO DE UMA PARCELA
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params
        const { status, data_pagamento } = req.body

        if (!['pendente', 'paga'].includes(status)) {
            return res.status(400).json({
                mensagem: 'Status inválido.'
            })
        }

        const [resultado] = await conexao.query(
            `UPDATE parcelas
             SET status = ?,
                 data_pagamento = ?
             WHERE id = ? AND usuario_id = ?`,
            [
                status,
                status === 'paga'
                    ? (data_pagamento || new Date())
                    : null,
                id,
                req.usuarioId
            ]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Parcela não encontrada.'
            })
        }

        res.json({
            mensagem: 'Situação da parcela atualizada!'
        })
    } catch (erro) {
        console.error('Erro ao alterar situação:', erro)
        res.status(500).json({
            mensagem: 'Erro ao alterar situação da parcela.'
        })
    }
})

module.exports = router
