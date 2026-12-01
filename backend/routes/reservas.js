
const express = require('express')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')

const router = express.Router()

console.log('ARQUIVO RESERVAS.JS FOI CARREGADO!')

// Monitorar requisições recebidas na rota
router.use((req, res, next) => {
    console.log(
        'REQUISIÇÃO RECEBIDA NA ROTA RESERVA:',
        req.method,
        req.originalUrl
    )

    next()
})

// Todas as rotas exigem autenticação
router.use(autenticarToken)

// CONSULTAR RESERVA E SALDO
router.get('/', async (req, res) => {
    console.log('Rota GET /reserva foi acessada!')

    try {
        const [reservas] = await conexao.query(
            `SELECT
                r.id,
                r.valor_meta,
                r.data_criacao,
                COALESCE(
                    SUM(
                        CASE
                            WHEN m.tipo = 'deposito' THEN m.valor
                            WHEN m.tipo = 'retirada' THEN -m.valor
                            ELSE 0
                        END
                    ), 0
                ) AS saldo
            FROM reserva_emergencia r
            LEFT JOIN movimentacoes_reserva m
                ON m.reserva_id = r.id
            WHERE r.usuario_id = ?
            GROUP BY r.id`,
            [req.usuarioId]
        )

        if (reservas.length === 0) {
            return res.status(404).json({
                mensagem: 'Você ainda não possui uma reserva de emergência.'
            })
        }

        return res.json(reservas[0])

    } catch (erro) {
        console.error('Erro ao consultar reserva:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao consultar reserva.'
        })
    }
})

// CRIAR RESERVA
router.post('/', async (req, res) => {
    try {
        const valorMeta = Number(req.body.valor_meta)

        if (!Number.isFinite(valorMeta) || valorMeta <= 0) {
            return res.status(400).json({
                mensagem: 'Informe uma meta válida.'
            })
        }

        const [resultado] = await conexao.query(
            `INSERT INTO reserva_emergencia
                (usuario_id, valor_meta)
             VALUES (?, ?)`,
            [req.usuarioId, valorMeta]
        )

        return res.status(201).json({
            mensagem: 'Reserva criada com sucesso!',
            reservaId: resultado.insertId,
            valor_meta: valorMeta
        })

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Você já possui uma reserva cadastrada.'
            })
        }

        console.error('Erro ao criar reserva:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao criar reserva.'
        })
    }
})

// ATUALIZAR META
router.put('/meta', async (req, res) => {
    try {
        const valorMeta = Number(req.body.valor_meta)

        if (!Number.isFinite(valorMeta) || valorMeta <= 0) {
            return res.status(400).json({
                mensagem: 'Informe uma meta válida.'
            })
        }

        const [resultado] = await conexao.query(
            `UPDATE reserva_emergencia
             SET valor_meta = ?
             WHERE usuario_id = ?`,
            [valorMeta, req.usuarioId]
        )

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Reserva não encontrada.'
            })
        }

        return res.json({
            mensagem: 'Meta atualizada com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao atualizar meta:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao atualizar meta.'
        })
    }
})

// CONSULTAR HISTÓRICO
router.get('/movimentacoes', async (req, res) => {
    try {
        const [movimentacoes] = await conexao.query(
            `SELECT
                m.id,
                m.tipo,
                m.valor,
                m.descricao,
                m.data_movimentacao
             FROM movimentacoes_reserva m
             INNER JOIN reserva_emergencia r
                ON r.id = m.reserva_id
             WHERE r.usuario_id = ?
             ORDER BY m.data_movimentacao DESC, m.id DESC`,
            [req.usuarioId]
        )

        return res.json(movimentacoes)

    } catch (erro) {
        console.error('Erro ao consultar movimentações:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao consultar histórico.'
        })
    }
})

// REGISTRAR DEPÓSITO OU RETIRADA
router.post('/movimentacoes', async (req, res) => {
    const { tipo, valor, descricao, data_movimentacao } = req.body

    const valorNumerico = Number(valor)

    if (!['deposito', 'retirada'].includes(tipo)) {
        return res.status(400).json({
            mensagem: 'Tipo de movimentação inválido.'
        })
    }

    if (
        !Number.isFinite(valorNumerico) ||
        valorNumerico <= 0 ||
        Math.round(valorNumerico * 100) !== valorNumerico * 100
    ) {
        return res.status(400).json({
            mensagem: 'Informe um valor válido, com até duas casas decimais.'
        })
    }

    if (
        typeof data_movimentacao !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(data_movimentacao) ||
        !Number.isFinite(Date.parse(`${data_movimentacao}T00:00:00Z`)) ||
        new Date(`${data_movimentacao}T00:00:00Z`).toISOString().slice(0, 10) !== data_movimentacao
    ) {
        return res.status(400).json({
            mensagem: 'Informe uma data válida.'
        })
    }

    if (descricao && typeof descricao !== 'string') {
        return res.status(400).json({
            mensagem: 'A descrição deve ser um texto.'
        })
    }

    let conexaoIndividual

    try {
        conexaoIndividual = await conexao.getConnection()

        await conexaoIndividual.beginTransaction()

        // Localizar e bloquear a reserva durante a movimentação
        const [reservas] = await conexaoIndividual.query(
            `SELECT id
             FROM reserva_emergencia
             WHERE usuario_id = ?
             FOR UPDATE`,
            [req.usuarioId]
        )

        if (reservas.length === 0) {
            await conexaoIndividual.rollback()

            return res.status(404).json({
                mensagem: 'Crie sua reserva antes de registrar movimentações.'
            })
        }

        const reservaId = reservas[0].id

        // Calcular o saldo atual
        const [saldos] = await conexaoIndividual.query(
            `SELECT COALESCE(
                SUM(
                    CASE
                        WHEN tipo = 'deposito' THEN valor
                        WHEN tipo = 'retirada' THEN -valor
                        ELSE 0
                    END
                ), 0
            ) AS saldo
            FROM movimentacoes_reserva
            WHERE reserva_id = ?`,
            [reservaId]
        )

        const saldoAtual = Number(saldos[0].saldo)

        // Impedir retiradas maiores que o saldo disponível
        if (tipo === 'retirada' && valorNumerico > saldoAtual) {
            await conexaoIndividual.rollback()

            return res.status(400).json({
                mensagem: 'Saldo insuficiente para realizar essa retirada.'
            })
        }

        // Registrar movimentação
        await conexaoIndividual.query(
            `INSERT INTO movimentacoes_reserva
                (reserva_id, tipo, valor, descricao, data_movimentacao)
             VALUES (?, ?, ?, ?, ?)`,
            [
                reservaId,
                tipo,
                valorNumerico,
                descricao?.trim() || null,
                data_movimentacao
            ]
        )

        await conexaoIndividual.commit()

        return res.status(201).json({
            mensagem: 'Movimentação registrada com sucesso!'
        })

    } catch (erro) {
        if (conexaoIndividual) {
            await conexaoIndividual.rollback()
        }

        console.error('Erro ao registrar movimentação:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao registrar movimentação.'
        })

    } finally {
        if (conexaoIndividual) {
            conexaoIndividual.release()
        }
    }
})

module.exports = router
