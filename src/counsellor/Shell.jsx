import { useCallback, useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { counsellor } from '../api.js'
import Icon, { Brand } from '../lib/Icons.jsx'
import Accounts from './Accounts.jsx'
import Builder from './Builder.jsx'
import Catalogue from './Catalogue.jsx'
import CounsellorLogin from './Login.jsx'
import { MeContext } from './me.js'
import TeamPage from './TeamPage.jsx'
import Teams from './Teams.jsx'

export default function CounsellorShell() {
  const [me, setMe] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => counsellor.me().then(setMe).catch((e) => setError(e.message)), [])
  useEffect(() => {
    load()
    const onExpired = (e) => e.detail?.role === 'counsellor' && setMe((m) => (m ? { ...m, signed_in: false } : m))
    window.addEventListener('auth-expired', onExpired)
    return () => window.removeEventListener('auth-expired', onExpired)
  }, [load])

  if (error) return <div className="center-page"><div className="box"><h2>Can’t reach the server</h2><p>{error}</p></div></div>
  if (!me) return <div className="center-page"><p className="muted">Loading…</p></div>
  if (!me.signed_in) return <CounsellorLogin needsSetup={me.needs_setup} passwordLogin={me.password_login !== false} crmUrl={me.crm_url}
    onSignedIn={(m) => setMe({ ...me, ...m, signed_in: true })} />

  const signOut = async () => {
    await counsellor.logout().catch(() => {})
    load()
  }
  const link = ({ isActive }) => `cs-link${isActive ? ' active' : ''}`

  return (
    <MeContext.Provider value={me}>
    <div className="cs">
      <header className="cs-top">
        <Brand sub="Counsellor" />
        <nav className="cs-nav">
          <NavLink to="/counsellor/teams" className={link}><Icon name="users" size={17} />Teams &amp; reviews</NavLink>
          <NavLink to="/counsellor/catalogue" className={link}><Icon name="grid" size={17} />Catalogue</NavLink>
          <NavLink to="/counsellor/builder" className={link}><Icon name="code" size={17} />Project builder</NavLink>
          {me.password_login !== false && <NavLink to="/counsellor/accounts" className={link}><Icon name="key" size={17} />Accounts</NavLink>}
        </nav>
        <div className="cs-me">
          <span>{me.name || me.username}</span>
          <button className="icon-btn" onClick={signOut} title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
        </div>
      </header>
      <div className="cs-body">
        <Routes>
          <Route index element={<Navigate to="teams" replace />} />
          <Route path="teams" element={<Teams />} />
          <Route path="teams/:teamId/*" element={<TeamPage />} />
          <Route path="catalogue" element={<Catalogue />} />
          <Route path="builder/*" element={<Builder />} />
          <Route path="accounts" element={<Accounts me={me} />} />
          <Route path="*" element={<Navigate to="/counsellor/teams" replace />} />
        </Routes>
      </div>
    </div>
    </MeContext.Provider>
  )
}
