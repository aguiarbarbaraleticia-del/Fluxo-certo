import { Link } from 'react-router-dom'
import './RecuperarSenha.css'

function RecuperarSenha() {
  return (
    <main className="recuperar-container">
      <section className="recuperar-card">

        <div className="recuperar-brand">
          FLUXO <span>CERTO</span>
        </div>

        <h1>Esqueceu sua senha?</h1>

        <p className="recuperar-subtitle">
          Não se preocupe! Informe seu e-mail
          para solicitar a recuperação da senha.
        </p>

        <form>
          <div className="form-group">
            <label htmlFor="email">E-mail cadastrado</label>

            <input
              type="email"
              id="email"
              placeholder="Digite seu e-mail"
              required
            />
          </div>

          <button type="submit">
            Recuperar senha
          </button>
        </form>

        <p className="voltar-login">
          Lembrou sua senha?
          <Link to="/login"> Voltar ao login</Link>
        </p>

      </section>
    </main>
  )
}

export default RecuperarSenha