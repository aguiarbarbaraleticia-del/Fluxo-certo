
import { createContext, useState } from 'react'

export const FinanceiroContext = createContext()

export function FinanceiroProvider({ children }) {
    const [receitas, setReceitas] = useState([])
    const [despesas, setDespesas] = useState([])
    const [parcelas, setParcelas] = useState([])

    // SOMAR RECEITAS
    const totalReceitas = receitas.reduce((total, receita) => {
        return total + (Number(receita.valor) || 0)
    }, 0)

    // SOMAR DESPESAS
    const totalDespesas = despesas.reduce((total, despesa) => {
        return total + (Number(despesa.valor) || 0)
    }, 0)

    // SALDO DISPONÍVEL
    const saldoDisponivel = totalReceitas - totalDespesas

    return (
        <FinanceiroContext.Provider
            value={{
                receitas,
                setReceitas,
                despesas,
                setDespesas,
                parcelas,
                setParcelas,
                totalReceitas,
                totalDespesas,
                saldoDisponivel
            }}
        >
            {children}
        </FinanceiroContext.Provider>
    )
}
