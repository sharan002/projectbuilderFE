import { useState } from 'react'
import { Link } from 'react-router-dom'
import { student } from '../api.js'
import { AuthShell } from './Register.jsx'

export default function Login({ onLogin }) {
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      onLogin(await student.login(phone))
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthShell>
      <form onSubmit={submit} className="auth-form">
        <div>
          <h2>Sign in</h2>
          <p className="muted lead-in">Use the phone number your team registered with.</p>
        </div>
        <div>
          <label htmlFor="login-phone">Phone number</label>
          <div className="phone"><span>+91</span>
            <input id="login-phone" value={phone} inputMode="numeric" autoComplete="tel" placeholder="10-digit number"
              onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '').slice(0, 10)); setErr('') }} />
          </div>
        </div>
        {err && <div className="error">{err}</div>}
        <button className="btn primary lg" disabled={phone.length !== 10 || busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="switch">New team? <Link to="/register">Register your project</Link></p>
        <p className="switch staff-link"><Link to="/counsellor">Counsellor sign-in</Link></p>
      </form>
    </AuthShell>
  )
}
