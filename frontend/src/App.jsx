
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

import Login from './pages/Login'
import Cadastro from './pages/Cadastro'
import RecuperarSenha from './pages/RecuperarSenha'
import Dashboard from './pages/Dashboard'
import Receitas from './pages/Receitas'
import Despesas from './pages/Despesas'
import Parcelas from './pages/Parcelas'
import Relatorios from './pages/Relatorios'
import Cartoes from './pages/Cartoes'
import Reserva from './pages/Reserva'

import { FinanceiroProvider } from './context/FinanceiroContext'
import './App.css'

function Home() {
  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          FLUXO <span>CERTO</span>
        </div>

        <p>Organize suas finanças com inteligência.</p>
      </header>

      <section className="welcome">
        <p className="eyebrow">CONTROLE FINANCEIRO PESSOAL</p>

        <h1>
          Cuide do seu dinheiro.
          <br />
          Planeje seu futuro.
        </h1>

        <p className="description">
          Acompanhe suas receitas, despesas e objetivos
          financeiros em um só lugar.
        </p>

        <div className="actions">
          <Link to="/login" className="button-link">
            Entrar
          </Link>

          <Link to="/cadastro" className="button-link secondary">
            Criar minha conta
          </Link>
        </div>
      </section>

      <footer className="footer">
        FLUXO CERTO — Sua vida financeira em equilíbrio.
      </footer>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <FinanceiroProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/recuperar-senha" element={<RecuperarSenha />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/receitas" element={<Receitas />} />
          <Route path="/despesas" element={<Despesas />} />
          <Route path="/parcelas" element={<Parcelas />} />
          <Route path="/relatorios" element={<Relatorios />} />
          <Route path="/cartoes" element={<Cartoes />} />
          <Route path="/reserva" element={<Reserva />} />
        </Routes>
      </FinanceiroProvider>
    </BrowserRouter>
  )
}

export default App
