
const express = require('express')
const bcrypt = require('bcryptjs')
const conexao = require('../db')

const router = express.Router()

// Cadastro de usuário
router.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, senha } = req.body

        // Verificar se os campos foram preenchidos
        if (!nome || !email || !senha) {
            return res.status(400).json({
                mensagem: 'Preencha todos os campos.'
            })
        }

        // Verificar tamanho mínimo da senha
        if (senha.length < 8) {
            return res.status(400).json({
                mensagem: 'A senha deve ter pelo menos 8 caracteres.'
            })
        }

        // Verificar se o e-mail já está cadastrado
        const [usuariosExistentes] = await conexao.query(
            'SELECT id FROM usuarios WHERE email = ?',
            [email]
        )

        if (usuariosExistentes.length > 0) {
            return res.status(409).json({
                mensagem: 'Este e-mail já está cadastrado.'
            })
        }

        // Gerar hash da senha
        const senhaHash = await bcrypt.hash(senha, 12)

        // Salvar usuário no MySQL
        const [resultado] = await conexao.query(
            `INSERT INTO usuarios (nome, email, senha_hash)
             VALUES (?, ?, ?)`,
            [nome.trim(), email.trim().toLowerCase(), senhaHash]
        )

        return res.status(201).json({
            mensagem: 'Usuário cadastrado com sucesso!',
            usuario: {
                id: resultado.insertId,
                nome: nome.trim(),
                email: email.trim().toLowerCase()
            }
        })

    } catch (erro) {
        console.error('Erro no cadastro:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro interno ao cadastrar usuário.'
        })
    }
})

// Login de usuário
router.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body

        // Verificar se os campos foram preenchidos
        if (!email || !senha) {
            return res.status(400).json({
                mensagem: 'Informe seu e-mail e sua senha.'
            })
        }

        // Buscar usuário pelo e-mail
        const [usuarios] = await conexao.query(
            'SELECT * FROM usuarios WHERE email = ?',
            [email.trim().toLowerCase()]
        )

        // Verificar se o usuário existe
        if (usuarios.length === 0) {
            return res.status(401).json({
                mensagem: 'E-mail ou senha incorretos.'
            })
        }

        const usuario = usuarios[0]

        // Comparar a senha digitada com o hash salvo no banco
        const senhaCorreta = await bcrypt.compare(
            senha,
            usuario.senha_hash
        )

        if (!senhaCorreta) {
            return res.status(401).json({
                mensagem: 'E-mail ou senha incorretos.'
            })
        }

        // Gerar token de autenticação
        const jwt = require('jsonwebtoken')

        const token = jwt.sign(
            { id: usuario.id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        )

        // Retornar os dados do usuário e o token
        return res.status(200).json({
            mensagem: 'Login realizado com sucesso!',
            token,
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email
            }
        })

    } catch (erro) {
        console.error('Erro no login:', erro.message)

        return res.status(500).json({
            mensagem: 'Erro interno ao realizar login.'
        })
    }
})

module.exports = router
