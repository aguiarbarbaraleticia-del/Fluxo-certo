
import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Cadastro.css'

const API_URL = 'http://localhost:3000/usuarios/cadastro'

function Cadastro() {
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')

  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function criarConta(event) {
    event.preventDefault()

    setErro('')
    setSucesso('')

    if (senha.length < 8) {
      setErro('A senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas não são iguais.')
      return
    }

    try {
      setCarregando(true)

      const resposta = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          senha
        })
      })

      const dados = await resposta.json()

      if (!resposta.ok) {
        throw new Error(
          dados.mensagem || 'Não foi possível criar sua conta.'
        )
      }

      setSucesso('Conta criada com sucesso! Agora você já pode fazer login.')

      setNome('')
      setEmail('')
      setSenha('')
      setConfirmarSenha('')

    } catch (erro) {
      console.error('Erro ao criar conta:', erro)
      setErro(erro.message || 'Erro ao conectar com o servidor.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="cadastro-container">
      <section className="cadastro-card">

        <div className="cadastro-brand">
          FLUXO <span>CERTO</span>
        </div>

        <h1>Crie sua conta</h1>

        <p className="cadastro-subtitle">
          Comece a organizar sua vida financeira.
        </p>

        <form onSubmit={criarConta}>

          <div className="form-group">
            <label htmlFor="nome">Nome completo</label>
            <input
              type="text"
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Digite seu nome"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">E-mail</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="senha">Senha</label>
            <input
              type="password"
              id="senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Crie uma senha com pelo menos 8 caracteres"
              minLength={8}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmarSenha">Confirmar senha</label>
            <input
              type="password"
              id="confirmarSenha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Digite a senha novamente"
              required
            />
          </div>

          {erro && (
            <p className="cadastro-erro" role="alert">
              {erro}
            </p>
          )}

          {sucesso && (
            <p className="cadastro-sucesso" role="status">
              {sucesso}
            </p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? 'Criando conta...' : 'Criar minha conta'}
          </button>

        </form>

        <p className="cadastro-login">
          Já possui uma conta?
          <Link to="/login"> Fazer login</Link>
        </p>

      </section>
    </main>
  )
}

export default Cadastro
