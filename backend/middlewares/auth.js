
const jwt = require('jsonwebtoken')

function autenticarToken(req, res, next) {
    const cabecalho = req.headers['authorization']

    console.log('CABEÇALHO RECEBIDO:', !!cabecalho)

    const token = cabecalho && cabecalho.split(' ')[1]

    console.log('TOKEN RECEBIDO:', !!token)

    if (!token) {
        return res.status(401).json({
            mensagem: 'Acesso não autorizado. Faça login.'
        })
    }

    jwt.verify(token, process.env.JWT_SECRET, (erro, usuario) => {
        if (erro) {
            console.log('ERRO NA VALIDAÇÃO:', erro.message)

            return res.status(403).json({
                mensagem: 'Token inválido ou expirado.'
            })
        }

        console.log('USUÁRIO AUTENTICADO:', usuario.id)

        req.usuarioId = usuario.id

        next()
    })
}

module.exports = autenticarToken
