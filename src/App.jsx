import React, { useEffect, useMemo, useState } from 'react'

const initialData = {
  profile: { name: 'Aline', income: 4200, goal: 5000, emergencyTarget: 12600 },
  transactions: [
    {
      id: 1,
      type: 'expense',
      category: 'Moradia',
      description: 'Aluguel',
      value: 1200,
      date: '2026-08-05'
    },
    {
      id: 2,
      type: 'expense',
      category: 'Alimentação',
      description: 'Mercado',
      value: 520,
      date: '2026-08-06'
    },
    {
      id: 3,
      type: 'expense',
      category: 'Transporte',
      description: 'Combustível',
      value: 280,
      date: '2026-08-07'
    },
    {
      id: 4,
      type: 'expense',
      category: 'Lazer',
      description: 'Passeio',
      value: 180,
      date: '2026-08-08'
    },
    {
      id: 5,
      type: 'expense',
      category: 'Assinaturas',
      description: 'Streaming',
      value: 79.9,
      date: '2026-08-09'
    },
    {
      id: 6,
      type: 'saving',
      category: 'Reserva',
      description: 'Aporte mensal',
      value: 400,
      date: '2026-08-10'
    }
  ],
  limits: {
    Moradia: 1400,
    Alimentação: 700,
    Transporte: 450,
    Lazer: 300,
    Assinaturas: 120
  }
}

const categories = [
  'Moradia',
  'Alimentação',
  'Transporte',
  'Lazer',
  'Assinaturas',
  'Saúde',
  'Educação',
  'Outros'
]

function money(value) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function pct(value, total) {
  if (!total) return 0
  return Math.round((value / total) * 100)
}

function getAdvice(income, expenses, saved, limits) {
  const free = income - expenses - saved
  const saveRate = pct(saved, income)
  const alerts = Object.entries(limits)
    .map(([category, limit]) => {
      const spent = expensesByCategory[category] || 0
      return { category, limit, spent, ratio: limit ? spent / limit : 0 }
    })
    .filter(x => x.ratio >= 0.85)
    .sort((a, b) => b.ratio - a.ratio)

  if (free < 0) {
    return {
      title: 'Primeiro, vamos recuperar o controle.',
      text: 'Seus gastos estão acima da renda. A prioridade agora é reduzir os gastos variáveis e evitar novas parcelas. Depois voltamos a aumentar os aportes.',
      tone: 'danger'
    }
  }
  if (saveRate < 5) {
    return {
      title: 'Comece pequeno, mas comece.',
      text: 'Sua reserva ainda está recebendo pouco. Tente separar um valor automático assim que o salário cair, mesmo que seja 5% da renda.',
      tone: 'warning'
    }
  }
  if (alerts.length) {
    return {
      title: `Olho em ${alerts[0].category.toLowerCase()}.`,
      text: `Você já usou ${pct(alerts[0].spent, alerts[0].limit)}% do limite. Antes de gastar mais, pergunte: “isso ajuda minha meta ou só resolve uma vontade de agora?”`,
      tone: 'warning'
    }
  }
  return {
    title: 'Você está no caminho certo.',
    text: `Você já separou ${money(saved)}. Continue protegendo esse dinheiro e tente aumentar o aporte gradualmente quando sua rotina permitir.`,
    tone: 'success'
  }
}

let expensesByCategory = {}

export default function App() {
  const [data, setData] = useState(() => {
    const saved = localStorage.getItem('educa-financeiro-data')
    return saved ? JSON.parse(saved) : initialData
  })
  const [page, setPage] = useState('dashboard')
  const [showExpense, setShowExpense] = useState(false)
  const [showIncome, setShowIncome] = useState(false)
  const [showGoal, setShowGoal] = useState(false)

  useEffect(() => {
    localStorage.setItem('educa-financeiro-data', JSON.stringify(data))
  }, [data])

  const expenses = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.value, 0),
    [data.transactions]
  )

  const saved = useMemo(
    () =>
      data.transactions
        .filter(t => t.type === 'saving')
        .reduce((sum, t) => sum + t.value, 0),
    [data.transactions]
  )

  expensesByCategory = useMemo(() => {
    return data.transactions
      .filter(t => t.type === 'expense')
      .reduce(
        (acc, t) => ({
          ...acc,
          [t.category]: (acc[t.category] || 0) + t.value
        }),
        {}
      )
  }, [data.transactions])

  const remaining = data.profile.income - expenses
  const advice = getAdvice(data.profile.income, expenses, saved, data.limits)

  function addTransaction(transaction) {
    setData(prev => ({
      ...prev,
      transactions: [{ ...transaction, id: Date.now() }, ...prev.transactions]
    }))
    setShowExpense(false)
    setShowIncome(false)
  }

  function updateIncome(value) {
    setData(prev => ({ ...prev, profile: { ...prev.profile, income: value } }))
    setShowIncome(false)
  }

  function updateGoal(value) {
    setData(prev => ({ ...prev, profile: { ...prev.profile, goal: value } }))
    setShowGoal(false)
  }

  return (
    <div className="app">
      <Sidebar page={page} setPage={setPage} />

      <main className="main">
        <header className="topbar">
          <div>
            <h1>
              {page === 'dashboard'
                ? `Olá, ${data.profile.name}`
                : pageTitle(page)}
            </h1>
          </div>
          <div className="top-actions">
            <div className="avatar">{data.profile.name.charAt(0)}</div>
          </div>
        </header>

        {page === 'dashboard' && (
          <Dashboard
            data={data}
            expenses={expenses}
            saved={saved}
            remaining={remaining}
            advice={advice}
            setShowExpense={setShowExpense}
            setShowIncome={setShowIncome}
            setShowGoal={setShowGoal}
            setPage={setPage}
          />
        )}

        {page === 'planning' && (
          <Planning
            data={data}
            expenses={expenses}
            saved={saved}
          />
        )}

        {page === 'limits' && (
          <Limits
            data={data}
            expensesByCategory={expensesByCategory}
            setData={setData}
          />
        )}

        {page === 'categories' && (
          <Categories expensesByCategory={expensesByCategory} />
        )}

        {page === 'transactions' && (
          <Transactions
            data={data}
            setData={setData}
            setShowExpense={setShowExpense}
          />
        )}
      </main>

      {showExpense && (
        <TransactionModal
          type="expense"
          onClose={() => setShowExpense(false)}
          onSave={addTransaction}
        />
      )}
      {showIncome && (
        <IncomeModal
          current={data.profile.income}
          onClose={() => setShowIncome(false)}
          onSave={updateIncome}
        />
      )}
      {showGoal && (
        <GoalModal
          current={data.profile.goal}
          onClose={() => setShowGoal(false)}
          onSave={updateGoal}
        />
      )}
    </div>
  )
}

function pageTitle(page) {
  return {
    planning: 'Planejamento',
    limits: 'Limites',
    categories: 'Categorias',
    transactions: 'Movimentações'
  }[page]
}

function Sidebar({ page, setPage }) {
  const items = [
    ['dashboard', '⌂', 'Visão geral'],
    ['planning', '◷', 'Planejamento'],
    ['limits', '◈', 'Limites'],
    ['categories', '▦', 'Categorias'],
    ['transactions', '↕', 'Movimentações']
  ]

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">E</div>
        <div>
          <strong>educador</strong>
          <small>financeiro</small>
        </div>
      </div>

      <nav>
        {items.map(([key, icon, label]) => (
          <button
            key={key}
            className={`nav-item ${page === key ? 'active' : ''}`}
            onClick={() => setPage(key)}
          >
            <i>{icon}</i>
            {label}
          </button>
        ))}
      </nav>
    </aside>
  )
}

function Dashboard({
  data,
  expenses,
  saved,
  remaining,
  advice,
  setShowExpense,
  setShowIncome,
  setShowGoal,
  setPage
}) {
  const saveProgress = Math.min(pct(saved, data.profile.goal), 100)
  const expenseProgress = Math.min(pct(expenses, data.profile.income), 100)

  return (
    <>
      <section className="welcome-grid">
        <div className="hero-card">
          <div>
            <h2>Guardar dinheiro antes de gastar.</h2>
            <button className="primary" onClick={() => setPage('planning')}>
              Ver planejamento
            </button>
          </div>
        </div>

        <div className="coach-card">
          <div className={`coach-icon ${advice.tone}`}>✦</div>
          <h3>{advice.title}</h3>
          <p>{advice.text}</p>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard
          label="Renda"
          value={money(data.profile.income)}
          action={() => setShowIncome(true)}
        />
        <StatCard
          label="Gastos"
          value={money(expenses)}
          sub={`${expenseProgress}% da renda`}
        />
        <StatCard
          label="Guardado"
          value={money(saved)}
          sub={`${saveProgress}% da meta`}
          highlight
        />
        <StatCard label="Disponível" value={money(remaining)} />
      </section>

      <section className="content-grid">
        <div className="panel">
          <div className="panel-heading">
            <h3>Este mês</h3>
            <button
              className="link-button"
              onClick={() => setPage('transactions')}
            >
              Ver tudo →
            </button>
          </div>

          <div className="progress-row">
            <div className="progress-label">
              <span>Gastos</span>
              <strong>{money(expenses)}</strong>
            </div>
            <div className="progress">
              <span style={{ width: `${expenseProgress}%` }} />
            </div>
          </div>

          <div className="progress-row">
            <div className="progress-label">
              <span>Meta</span>
              <strong>
                {money(saved)} / {money(data.profile.goal)}
              </strong>
            </div>
            <div className="progress">
              <span className="saving" style={{ width: `${saveProgress}%` }} />
            </div>
          </div>

          <div className="quick-actions">
            <button onClick={() => setShowExpense(true)}>
              <b>+</b> Registrar gasto
            </button>
            <button onClick={() => setShowGoal(true)}>
              <b>◈</b> Ajustar meta
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <h3>Últimas movimentações</h3>
          </div>
          <div className="transaction-list">
            {data.transactions.slice(0, 5).map(t => (
              <TransactionItem key={t.id} transaction={t} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function StatCard({ label, value, sub, highlight, action }) {
  return (
    <div className={`stat-card ${highlight ? 'highlight' : ''}`}>
      <div className="stat-top">
        <span>{label}</span>
      </div>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
      {action && (
        <button className="edit-mini" onClick={action}>
          editar
        </button>
      )}
    </div>
  )
}

function Planning({ data, expenses, saved }) {
  const suggested = Math.max(data.profile.income * 0.1, 50)

  return (
    <div className="page-stack">
      <section className="panel">
        <div className="panel-heading">
          <h3>Divisão sugerida</h3>
          <strong className="suggested-chip">{money(suggested)} / mês</strong>
        </div>
        <div className="budget-bars">
          <BudgetBar
            label="Essenciais"
            value={Math.min(expenses * 0.7, data.profile.income)}
            colorClass="essential"
            income={data.profile.income}
          />
          <BudgetBar
            label="Flexíveis"
            value={Math.min(expenses * 0.3, data.profile.income)}
            colorClass="flexible"
            income={data.profile.income}
          />
          <BudgetBar
            label="Reserva"
            value={saved || suggested}
            colorClass="saving"
            income={data.profile.income}
          />
        </div>
      </section>

      <section className="panel two-column">
        <div>
          <h3>Reserva de emergência</h3>
          <p className="muted">
            Meta de <strong>{money(data.profile.emergencyTarget)}</strong> para
            imprevistos.
          </p>
        </div>
        <div className="goal-ring">
          <strong>
            {Math.round((saved / data.profile.emergencyTarget) * 100)}%
          </strong>
          <span>da reserva</span>
        </div>
      </section>
    </div>
  )
}

function BudgetBar({ label, value, colorClass, income }) {
  return (
    <div className="budget-row">
      <div>
        <span>{label}</span>
        <strong>{money(value)}</strong>
      </div>
      <div className="progress">
        <span
          className={colorClass}
          style={{ width: `${Math.min(pct(value, income), 100)}%` }}
        />
      </div>
    </div>
  )
}

function Limits({ data, expensesByCategory, setData }) {
  function changeLimit(category, value) {
    setData(prev => ({
      ...prev,
      limits: { ...prev.limits, [category]: Number(value) }
    }))
  }

  return (
    <div className="page-stack">
      <section className="panel">
        <div className="limit-list">
          {Object.entries(data.limits).map(([category, limit]) => {
            const spent = expensesByCategory[category] || 0
            const percent = pct(spent, limit)
            const state =
              percent >= 100 ? 'danger' : percent >= 85 ? 'warning' : 'ok'
            return (
              <div className="limit-item" key={category}>
                <div className="limit-head">
                  <div>
                    <strong>{category}</strong>
                    <span>{money(spent)} gastos</span>
                  </div>
                  <label>
                    Limite{' '}
                    <input
                      type="number"
                      value={limit}
                      onChange={e => changeLimit(category, e.target.value)}
                    />
                  </label>
                </div>
                <div className="progress">
                  <span
                    className={state}
                    style={{ width: `${Math.min(percent, 100)}%` }}
                  />
                </div>
                <small className={`status ${state}`}>
                  {percent >= 100
                    ? 'Limite ultrapassado'
                    : percent >= 85
                      ? 'Atenção: chegando ao limite'
                      : `${percent}% utilizado`}
                </small>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Categories({ expensesByCategory }) {
  const total = Object.values(expensesByCategory).reduce((a, b) => a + b, 0)
  const rows = Object.entries(expensesByCategory).sort((a, b) => b[1] - a[1])

  return (
    <div className="page-stack">
      <section className="panel">
        {rows.map(([category, value], index) => (
          <div className="category-row" key={category}>
            <div className="category-icon">{index + 1}</div>
            <div className="category-main">
              <div>
                <strong>{category}</strong>
                <span>
                  {money(value)} · {pct(value, total)}%
                </span>
              </div>
              <div className="progress">
                <span style={{ width: `${pct(value, total)}%` }} />
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}

function Transactions({ data, setData, setShowExpense }) {
  function remove(id) {
    setData(prev => ({
      ...prev,
      transactions: prev.transactions.filter(t => t.id !== id)
    }))
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <h3>Histórico</h3>
        <button className="primary" onClick={() => setShowExpense(true)}>
          + Novo gasto
        </button>
      </div>
      <section className="panel">
        <div className="transaction-list large">
          {data.transactions.map(t => (
            <TransactionItem
              key={t.id}
              transaction={t}
              onRemove={() => remove(t.id)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

function TransactionItem({ transaction, onRemove }) {
  return (
    <div className="transaction">
      <div className={`transaction-icon ${transaction.type}`}>
        {transaction.type === 'saving' ? '◈' : '−'}
      </div>
      <div className="transaction-info">
        <strong>{transaction.description}</strong>
        <span>
          {transaction.category} ·{' '}
          {transaction.date.split('-').reverse().join('/')}
        </span>
      </div>
      <strong className={transaction.type === 'saving' ? 'positive' : ''}>
        {transaction.type === 'saving' ? '+' : '-'} {money(transaction.value)}
      </strong>
      {onRemove && (
        <button className="remove" onClick={onRemove}>
          ×
        </button>
      )}
    </div>
  )
}

function TransactionModal({ type, onClose, onSave }) {
  const [form, setForm] = useState({
    description: '',
    category: 'Alimentação',
    value: ''
  })
  function submit(e) {
    e.preventDefault()
    if (!form.description || !form.value) return
    onSave({
      ...form,
      type,
      value: Number(form.value),
      date: new Date().toISOString().slice(0, 10)
    })
  }
  return (
    <Modal title="Registrar gasto" onClose={onClose}>
      <form onSubmit={submit}>
        <Field
          label="O que você comprou?"
          value={form.description}
          onChange={v => setForm({ ...form, description: v })}
        />
        <label>
          Categoria
          <select
            value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })}
          >
            {categories.map(c => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <Field
          label="Valor"
          type="number"
          value={form.value}
          onChange={v => setForm({ ...form, value: v })}
        />
        <button className="primary full">Salvar gasto</button>
      </form>
    </Modal>
  )
}

function IncomeModal({ current, onClose, onSave }) {
  const [value, setValue] = useState(current)
  return (
    <Modal title="Renda mensal" onClose={onClose}>
      <Field
        label="Quanto você recebe por mês?"
        type="number"
        value={value}
        onChange={setValue}
      />
      <button className="primary full" onClick={() => onSave(Number(value))}>
        Salvar
      </button>
    </Modal>
  )
}

function GoalModal({ current, onClose, onSave }) {
  const [value, setValue] = useState(current)
  return (
    <Modal title="Meta de economia" onClose={onClose}>
      <Field
        label="Quanto quer guardar no mês?"
        type="number"
        value={value}
        onChange={setValue}
      />
      <button className="primary full" onClick={() => onSave(Number(value))}>
        Salvar meta
      </button>
    </Modal>
  )
}

function Field({ label, value, onChange, type = 'text' }) {
  return (
    <label>
      {label}
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={type === 'number' ? '0,00' : 'Ex.: supermercado'}
      />
    </label>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>
          ×
        </button>
        <span className="eyebrow">EDUCADOR</span>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
