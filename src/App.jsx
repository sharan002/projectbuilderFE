import { Component, useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { student } from './api.js'
import CounsellorShell from './counsellor/Shell.jsx'
import Login from './student/Login.jsx'
import Portal from './student/Portal.jsx'
import Register from './student/Register.jsx'

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="center-page"><div className="box">
        <h2>Something went wrong</h2>
        <p className="muted">{String(this.state.error.message || this.state.error)}</p>
        <button className="btn primary" onClick={() => location.reload()}>Reload</button>
      </div></div>
    )
  }
}

function NotFound() {
  return (
    <div className="center-page"><div className="box">
      <h2>Page not found</h2>
      <p className="muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn primary">Go to home</Link>
    </div></div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  return (
    // keyed by section so an error on one page clears when the user navigates away
    <ErrorBoundary key={pathname.split('/')[1]}>
      <Routes>
        <Route path="/counsellor/*" element={<CounsellorShell />} />
        <Route path="/*" element={<StudentArea />} />
      </Routes>
    </ErrorBoundary>
  )
}

function StudentArea() {
  const navigate = useNavigate()
  const [team, setTeam] = useState(undefined) // undefined = loading, null = signed out

  useEffect(() => {
    student.me().then(setTeam).catch(() => setTeam(null))
    const onExpired = (e) => e.detail?.role === 'student' && setTeam(null)
    window.addEventListener('auth-expired', onExpired)
    return () => window.removeEventListener('auth-expired', onExpired)
  }, [])

  if (team === undefined) return <div className="center-page"><p className="muted">Loading…</p></div>

  const signedIn = (t) => {
    setTeam(t)
    navigate('/portal', { replace: true })
  }
  const signOut = async () => {
    await student.logout().catch(() => {})
    setTeam(null)
    navigate('/login', { replace: true })
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={team ? '/portal' : '/login'} replace />} />
      <Route path="/login" element={team ? <Navigate to="/portal" replace /> : <Login onLogin={signedIn} />} />
      <Route path="/register/*" element={team ? <Navigate to="/portal" replace /> : <Register onRegistered={signedIn} />} />
      <Route path="/portal/*" element={team ? <Portal team={team} setTeam={setTeam} onLogout={signOut} /> : <Navigate to="/login" replace />} />
      <Route path="/admin" element={<Navigate to="/counsellor" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
