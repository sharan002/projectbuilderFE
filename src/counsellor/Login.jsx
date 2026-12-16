import { useState } from 'react'
import { Link } from 'react-router-dom'
import { counsellor } from '../api.js'
import { Brand } from '../lib/Icons.jsx'

export default function CounsellorLogin({ needsSetup, onSignedIn, passwordLogin = true, crmUrl }) {
  const [f, setF] = useState({ name: '', username: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      onSignedIn(needsSetup ? await counsellor.setup(f) : await counsellor.login({ username: f.username, password: f.password }))
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  if (!passwordLogin) {
    return (
      <div className="auth">
        <div className="auth-card narrow-card">
          <section className="auth-main">
            <div className="auth-form">
              <Brand sub="Counsellor" />
              <div>
                <h2>Sign in through the CRM</h2>
                <p className="muted lead-in">
                  Counsellors work final-year teams from the CRM, under <b>Final Year Project</b>. Admins can open the
                  project builder from there too.
                </p>
              </div>
              {crmUrl && <a className="btn primary lg" href={crmUrl}>Open the CRM</a>}
              <p className="switch"><Link to="/login">Student sign-in</Link></p>
            </div>
          </section>
        </div>
      </div>
    )
  }
  return (
    <div className="auth">
      <div className="auth-card narrow-card">
        <section className="auth-main">
          <form onSubmit={submit} className="auth-form">
            <Brand sub="Counsellor" />
            <div>
              <h2>{needsSetup ? 'Create the counsellor account' : 'Counsellor sign-in'}</h2>
              <p className="muted lead-in">
                {needsSetup
                  ? 'No counsellor account exists yet. The first account you create here can add the others.'
                  : 'Review teams, generate presentations and projects, and approve each review.'}
              </p>
            </div>
            {needsSetup && (
              <div><label htmlFor="c-name">Your name</label>
                <input id="c-name" required minLength={2} value={f.name} onChange={set('name')} autoComplete="name" /></div>
            )}
            <div><label htmlFor="c-user">Username</label>
              <input id="c-user" required minLength={3} pattern="[A-Za-z0-9._\-]+" title="Letters, numbers, dot, dash or underscore"
                value={f.username} onChange={set('username')} autoComplete="username" /></div>
            <div><label htmlFor="c-pass">Password</label>
              <input id="c-pass" type="password" required minLength={8} value={f.password} onChange={set('password')}
                autoComplete={needsSetup ? 'new-password' : 'current-password'} />
              {needsSetup && <p className="hint">At least 8 characters.</p>}</div>
            {err && <div className="error">{err}</div>}
            <button className="btn primary lg" disabled={busy}>{busy ? 'Please wait…' : needsSetup ? 'Create account' : 'Sign in'}</button>
            <p className="switch"><Link to="/login">Student sign-in</Link></p>
          </form>
        </section>
      </div>
    </div>
  )
}
