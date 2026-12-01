
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Login.css'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function realizarLogin(event) {
    event.preventDefault()

    setMensagem('')
    setCarregando(true)

    try {
      const resposta = await fetch(
        'http://localhost:3000/usuarios/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email,
            senha
          })
        }
      )

      const dados = await resposta.json()

      if (!resposta.ok) {
        setMensagem(dados.mensagem || 'Não foi possível entrar.')
        return
      }

      sessionStorage.setItem('token', dados.token)

      sessionStorage.setItem(
        'usuario',
        JSON.stringify(dados.usuario)
      )

      navigate('/dashboard')

    } catch (erro) {
      console.error('Erro ao realizar login:', erro)

      setMensagem(
        'Não foi possível conectar ao servidor. Tente novamente.'
      )

    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="login-container">


      {/* PAINEL DE APRESENTAÇÃO */}
      <section className="login-presentation">

        <div className="login-brand">
          <img
            src="/login-fluxo-gatinho.png"
            alt="Mascote do Fluxo Certo: gatinho siamês segurando um celular ao lado da logo"
          />
        </div>

      </section>


      {/* PAINEL DE LOGIN */}
      <section className="login-form-section">

        <div className="login-card">

          <div className="login-card-heading">
            <span className="login-welcome-label">
              SEJA BEM-VINDO(A)
            </span>

            <h2>Bem-vindo de volta!</h2>

            <p>
              Acesse sua conta e organize suas finanças.
            </p>
          </div>

          <form onSubmit={realizarLogin}>

            <div className="form-group">
              <label htmlFor="email">
                E-mail
              </label>

              <input
                type="email"
                id="email"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">
                Senha
              </label>

              <input
                type="password"
                id="password"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                required
              />
            </div>

            <div className="login-options">
              <Link
                to="/recuperar-senha"
                className="forgot-password"
              >
                Esqueceu sua senha?
              </Link>
            </div>

            {mensagem && (
              <p className="login-error">
                {mensagem}
              </p>
            )}

            <button type="submit" disabled={carregando}>
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>

          </form>

          <div className="login-divider">
            <span>ou</span>
          </div>

          <p className="register-text">
            Ainda não possui uma conta?

            <Link to="/cadastro">
              Criar uma conta
            </Link>
          </p>

        </div>

      </section>

    </main>
  )
}

export default Login
