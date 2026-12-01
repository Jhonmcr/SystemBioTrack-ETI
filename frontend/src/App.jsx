import { useState } from 'react'
import './App.css'
import PersonalPage from './features/personal/pages/PersonalPage'
import DashboardPage from './features/dashboard/pages/DashboardPage'

export default function App() {
  const [page, setPage] = useState('personal')

  return (
    <>
      <nav className="app-navigation" aria-label="Navegación principal">
        <button
          type="button"
          className={page === 'personal' ? 'active' : ''}
          onClick={() => setPage('personal')}
        >
          Personal
        </button>
        <button
          type="button"
          className={page === 'dashboard' ? 'active' : ''}
          onClick={() => setPage('dashboard')}
        >
          Dashboard
        </button>
      </nav>
      {page === 'personal' ? <PersonalPage /> : <DashboardPage />}
    </>
  )
}
