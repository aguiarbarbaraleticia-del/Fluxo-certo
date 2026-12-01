
const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const conexao = require('../db')
const autenticarToken = require('../middlewares/auth')

const router = express.Router()

router.use(autenticarToken)

// Pasta onde os arquivos serão armazenados
const pastaComprovantes = path.join(
    __dirname,
    '../uploads/comprovantes'
)

if (!fs.existsSync(pastaComprovantes)) {
    fs.mkdirSync(pastaComprovantes, { recursive: true })
}

// Configuração do armazenamento
const armazenamento = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, pastaComprovantes)
    },

    filename: (req, file, callback) => {
        const extensao = path.extname(file.originalname).toLowerCase()
        const nomeArquivo = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extensao}`

        callback(null, nomeArquivo)
    }
})

// Validação dos arquivos
const upload = multer({
    storage: armazenamento,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, callback) => {
        const tiposPermitidos = [
            'application/pdf',
            'image/jpeg',
            'image/png'
        ]

        if (!tiposPermitidos.includes(file.mimetype)) {
            return callback(
                new Error('Formato inválido. Envie PDF, JPG ou PNG.')
            )
        }

        callback(null, true)
    }
})

// ==========================================
// COMPROVANTES DE DESPESAS
// ==========================================

// ENVIAR COMPROVANTE DE DESPESA
router.post('/despesa/:despesaId', (req, res) => {
    upload.single('comprovante')(req, res, async (erroUpload) => {
        if (erroUpload) {
            return res.status(400).json({
                mensagem: erroUpload.message
            })
        }

        if (!req.file) {
            return res.status(400).json({
                mensagem: 'Selecione um comprovante.'
            })
        }

        try {
            const despesaId = Number(req.params.despesaId)

            if (!Number.isInteger(despesaId) || despesaId <= 0) {
                fs.unlinkSync(req.file.path)

                return res.status(400).json({
                    mensagem: 'Despesa inválida.'
                })
            }

            const [despesas] = await conexao.query(
                `SELECT id FROM despesas
                 WHERE id = ? AND usuario_id = ?`,
                [despesaId, req.usuarioId]
            )

            if (despesas.length === 0) {
                fs.unlinkSync(req.file.path)

                return res.status(404).json({
                    mensagem: 'Despesa não encontrada.'
                })
            }

            const [resultado] = await conexao.query(
                `INSERT INTO comprovantes_despesas
                 (despesa_id, nome_original, nome_arquivo,
                  tipo_arquivo, tamanho)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    despesaId,
                    req.file.originalname,
                    req.file.filename,
                    req.file.mimetype,
                    req.file.size
                ]
            )

            return res.status(201).json({
                mensagem: 'Comprovante enviado com sucesso!',
                comprovanteId: resultado.insertId
            })

        } catch (erro) {
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path)
            }

            console.error('Erro ao salvar comprovante:', erro.message)

            return res.status(500).json({
                mensagem: 'Erro ao salvar comprovante.'
            })
        }
    })
})

// LISTAR COMPROVANTES DE UMA DESPESA
router.get('/despesa/:despesaId', async (req, res) => {
    try {
        const despesaId = Number(req.params.despesaId)

        const [comprovantes] = await conexao.query(
            `SELECT
                c.id,
                c.nome_original,
                c.tipo_arquivo,
                c.tamanho,
                c.data_upload
             FROM comprovantes_despesas c
             INNER JOIN despesas d ON d.id = c.despesa_id
             WHERE c.despesa_id = ?
             AND d.usuario_id = ?
             ORDER BY c.data_upload DESC`,
            [despesaId, req.usuarioId]
        )

        return res.json(comprovantes)

    } catch (erro) {
        console.error('Erro ao listar comprovantes:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao listar comprovantes.'
        })
    }
})

 // EXCLUIR COMPROVANTE DE DESPESA
router.delete('/despesa/:id', async (req, res) => {
    try {
        const comprovanteId = Number(req.params.id)

        if (!Number.isInteger(comprovanteId) || comprovanteId <= 0) {
            return res.status(400).json({
                mensagem: 'Comprovante inválido.'
            })
        }

        const [comprovantes] = await conexao.query(
            `SELECT c.id, c.nome_arquivo
             FROM comprovantes_despesas c
             INNER JOIN despesas d ON d.id = c.despesa_id
             WHERE c.id = ? AND d.usuario_id = ?`,
            [comprovanteId, req.usuarioId]
        )

        if (comprovantes.length === 0) {
            return res.status(404).json({
                mensagem: 'Comprovante não encontrado.'
            })
        }

        const comprovante = comprovantes[0]

        await conexao.query(
            'DELETE FROM comprovantes_despesas WHERE id = ?',
            [comprovanteId]
        )

        const caminhoArquivo = path.join(
            pastaComprovantes,
            path.basename(comprovante.nome_arquivo)
        )

        try {
            await fs.promises.unlink(caminhoArquivo)
        } catch (erroArquivo) {
            if (erroArquivo.code !== 'ENOENT') {
                console.error('Erro ao apagar arquivo:', erroArquivo.message)
            }
        }

        return res.json({
            mensagem: 'Comprovante excluído com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao excluir comprovante de despesa:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao excluir comprovante.'
        })
    }
})


// ABRIR COMPROVANTE DE DESPESA
router.get('/:id/arquivo', async (req, res) => {
    try {
        const comprovanteId = Number(req.params.id)

        const [comprovantes] = await conexao.query(
            `SELECT c.nome_arquivo, c.nome_original, c.tipo_arquivo
             FROM comprovantes_despesas c
             INNER JOIN despesas d ON d.id = c.despesa_id
             WHERE c.id = ? AND d.usuario_id = ?`,
            [comprovanteId, req.usuarioId]
        )

        if (comprovantes.length === 0) {
            return res.status(404).json({
                mensagem: 'Comprovante não encontrado.'
            })
        }

        const comprovante = comprovantes[0]

        const caminhoArquivo = path.join(
            pastaComprovantes,
            comprovante.nome_arquivo
        )

        if (!fs.existsSync(caminhoArquivo)) {
            return res.status(404).json({
                mensagem: 'Arquivo não encontrado no servidor.'
            })
        }

        res.setHeader('Content-Type', comprovante.tipo_arquivo)

        return res.download(
            caminhoArquivo,
            comprovante.nome_original
        )

    } catch (erro) {
        console.error('Erro ao abrir comprovante:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao abrir comprovante.'
        })
    }
})

// ==========================================
// COMPROVANTES DE PARCELAS
// ==========================================

// ENVIAR COMPROVANTE DE UMA PARCELA
router.post('/parcela/:parcelaId', (req, res) => {
    upload.single('comprovante')(req, res, async (erroUpload) => {
        if (erroUpload) {
            return res.status(400).json({
                mensagem: erroUpload.message
            })
        }

        if (!req.file) {
            return res.status(400).json({
                mensagem: 'Selecione um comprovante.'
            })
        }

        try {
            const parcelaId = Number(req.params.parcelaId)

            if (!Number.isInteger(parcelaId) || parcelaId <= 0) {
                fs.unlinkSync(req.file.path)

                return res.status(400).json({
                    mensagem: 'Parcela inválida.'
                })
            }

            const [parcelas] = await conexao.query(
                `SELECT id FROM parcelas
                 WHERE id = ? AND usuario_id = ?`,
                [parcelaId, req.usuarioId]
            )

            if (parcelas.length === 0) {
                fs.unlinkSync(req.file.path)

                return res.status(404).json({
                    mensagem: 'Parcela não encontrada.'
                })
            }

            const [resultado] = await conexao.query(
                `INSERT INTO comprovantes_parcelas
                 (parcela_id, nome_original, nome_arquivo,
                  tipo_arquivo, tamanho)
                 VALUES (?, ?, ?, ?, ?)`,
                [
                    parcelaId,
                    req.file.originalname,
                    req.file.filename,
                    req.file.mimetype,
                    req.file.size
                ]
            )

            return res.status(201).json({
                mensagem: 'Comprovante da parcela enviado com sucesso!',
                comprovanteId: resultado.insertId
            })

        } catch (erro) {
            if (req.file && fs.existsSync(req.file.path)) {
                fs.unlinkSync(req.file.path)
            }

            console.error('Erro ao salvar comprovante da parcela:', erro.message)

            return res.status(500).json({
                mensagem: 'Erro ao salvar comprovante da parcela.'
            })
        }
    })
})

// LISTAR COMPROVANTES DE UMA PARCELA
router.get('/parcela/:parcelaId', async (req, res) => {
    try {
        const parcelaId = Number(req.params.parcelaId)

        if (!Number.isInteger(parcelaId) || parcelaId <= 0) {
            return res.status(400).json({
                mensagem: 'Parcela inválida.'
            })
        }

        const [comprovantes] = await conexao.query(
            `SELECT
                c.id,
                c.nome_original,
                c.tipo_arquivo,
                c.tamanho,
                c.data_upload
             FROM comprovantes_parcelas c
             INNER JOIN parcelas p ON p.id = c.parcela_id
             WHERE c.parcela_id = ?
             AND p.usuario_id = ?
             ORDER BY c.data_upload DESC`,
            [parcelaId, req.usuarioId]
        )

        return res.json(comprovantes)

    } catch (erro) {
        console.error('Erro ao listar comprovantes da parcela:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao listar comprovantes da parcela.'
        })
    }
})


 // EXCLUIR COMPROVANTE DE PARCELA
router.delete('/parcela/:id', async (req, res) => {
    try {
        const comprovanteId = Number(req.params.id)

        if (!Number.isInteger(comprovanteId) || comprovanteId <= 0) {
            return res.status(400).json({
                mensagem: 'Comprovante inválido.'
            })
        }

        const [comprovantes] = await conexao.query(
            `SELECT c.id, c.nome_arquivo
             FROM comprovantes_parcelas c
             INNER JOIN parcelas p ON p.id = c.parcela_id
             WHERE c.id = ? AND p.usuario_id = ?`,
            [comprovanteId, req.usuarioId]
        )

        if (comprovantes.length === 0) {
            return res.status(404).json({
                mensagem: 'Comprovante não encontrado.'
            })
        }

        const comprovante = comprovantes[0]

        await conexao.query(
            'DELETE FROM comprovantes_parcelas WHERE id = ?',
            [comprovanteId]
        )

        const caminhoArquivo = path.join(
            pastaComprovantes,
            path.basename(comprovante.nome_arquivo)
        )

        try {
            await fs.promises.unlink(caminhoArquivo)
        } catch (erroArquivo) {
            if (erroArquivo.code !== 'ENOENT') {
                console.error('Erro ao apagar arquivo:', erroArquivo.message)
            }
        }

        return res.json({
            mensagem: 'Comprovante da parcela excluído com sucesso!'
        })

    } catch (erro) {
        console.error('Erro ao excluir comprovante da parcela:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao excluir comprovante da parcela.'
        })
    }
})

// ABRIR COMPROVANTE DE UMA PARCELA
router.get('/parcela/:id/arquivo', async (req, res) => {
    try {
        const comprovanteId = Number(req.params.id)

        if (!Number.isInteger(comprovanteId) || comprovanteId <= 0) {
            return res.status(400).json({
                mensagem: 'Comprovante inválido.'
            })
        }

        const [comprovantes] = await conexao.query(
            `SELECT
                c.nome_arquivo,
                c.nome_original,
                c.tipo_arquivo
             FROM comprovantes_parcelas c
             INNER JOIN parcelas p ON p.id = c.parcela_id
             WHERE c.id = ?
             AND p.usuario_id = ?`,
            [comprovanteId, req.usuarioId]
        )

        if (comprovantes.length === 0) {
            return res.status(404).json({
                mensagem: 'Comprovante não encontrado.'
            })
        }

        const comprovante = comprovantes[0]

        const caminhoArquivo = path.join(
            pastaComprovantes,
            comprovante.nome_arquivo
        )

        if (!fs.existsSync(caminhoArquivo)) {
            return res.status(404).json({
                mensagem: 'Arquivo não encontrado no servidor.'
            })
        }

        res.setHeader('Content-Type', comprovante.tipo_arquivo)

        return res.download(
            caminhoArquivo,
            comprovante.nome_original
        )

    } catch (erro) {
        console.error('Erro ao abrir comprovante da parcela:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro ao abrir comprovante da parcela.'
        })
    }
})

module.exports = router
