
const express = require('express')
const cors = require('cors')
require('dotenv').config()

// ==============================
// CONEXÃO COM O BANCO DE DADOS
// ==============================

const conexao = require('./db')

// ==============================
// IMPORTAÇÃO DAS ROTAS
// ==============================

const usuariosRoutes = require('./routes/usuarios')
const cartoesRoutes = require('./routes/cartoes')
const reservaRoutes = require('./routes/reservas')
const comprovantesRoutes = require('./routes/comprovantes')
const despesasRoutes = require('./routes/despesas')
const parcelasRoutes = require('./routes/parcelas')
const receitasRoutes = require('./routes/receitas')

// ==============================
// INICIALIZAÇÃO DO EXPRESS
// ==============================

const app = express()

// Configurações gerais
app.use(cors())
app.use(express.json())

// ==============================
// ROTA INICIAL
// ==============================

app.get('/', (req, res) => {
    res.json({
        mensagem: 'Servidor do FLUXO CERTO funcionando!'
    })
})

// ==============================
// TESTE DE CONEXÃO COM MYSQL
// ==============================

app.get('/teste-banco', async (req, res) => {
    try {
        const [resultado] = await conexao.query(
            'SELECT DATABASE() AS banco'
        )

        res.json({
            mensagem: 'Conexão com MySQL realizada com sucesso!',
            banco: resultado[0].banco
        })

    } catch (erro) {
        console.error('Erro ao conectar com MySQL:', erro.message)

        res.status(500).json({
            mensagem: 'Não foi possível conectar ao banco de dados.'
        })
    }
})

// ==============================
// ROTAS DA APLICAÇÃO
// ==============================

// Usuários
app.use('/usuarios', usuariosRoutes)

// Cartões
app.use('/cartoes', cartoesRoutes)

// Reserva de emergência
app.use('/reserva', reservaRoutes)

// Comprovantes
app.use('/comprovantes', comprovantesRoutes)

// Despesas
app.use('/despesas', despesasRoutes)

// Parcelas
app.use('/parcelas', parcelasRoutes)

// Receitas
app.use('/receitas', receitasRoutes)

// ==============================
// ROTAS TEMPORÁRIAS DE TESTE
// ==============================

app.get('/teste-reserva', (req, res) => {
    res.json({
        mensagem: 'Rota de teste da reserva funcionando!'
    })
})

app.get('/teste-despesas', (req, res) => {
    res.json({
        mensagem: 'Rota de teste de despesas funcionando!'
    })
})

// ==============================
// DIAGNÓSTICO DAS ROTAS
// ==============================

console.log('VERSÃO DO EXPRESS:', require('express/package.json').version)

console.log('ROTAS REGISTRADAS:')

console.log(
    app.router.stack
        .filter(item => item.route)
        .map(item => ({
            caminho: item.route.path,
            metodos: Object.keys(item.route.methods)
        }))
)

// ==============================
// REGISTRO DAS ROTAS
// ==============================

console.log('Rotas de usuários registradas!')
console.log('Rotas de cartões registradas!')
console.log('Rotas de reserva registradas!')
console.log('Rotas de comprovantes registradas!')
console.log('Rotas de despesas registradas!')
console.log('Rotas de parcelas registradas!')
console.log('Rotas de receitas registradas!')


// ==============================
// INICIALIZAÇÃO DO SERVIDOR
// ==============================

const PORT = process.env.PORT || 3000

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`)
})
