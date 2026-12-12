import { useEffect, useState } from 'react'
import { counsellor } from '../api.js'
import { fmtDate } from '../lib/files.jsx'
import Icon from '../lib/Icons.jsx'

export default function Accounts({ me }) {
  const [list, setList] = useState([])
  const [f, setF] = useState({ name: '', username: '', password: '' })
  const [err, setErr] = useState('')
  const load = () => counsellor.accounts().then(setList).catch((e) => setErr(e.message))
  useEffect(() => { load() }, [])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const add = async (e) => {
    e.preventDefault()
    setErr('')
    try {
      await counsellor.addAccount(f)
      setF({ name: '', username: '', password: '' })
      load()
    } catch (x) {
      setErr(x.message)
    }
  }
  return (
    <div className="cs-page narrow-page">
      <div className="cs-head"><div><h1>Counsellor accounts</h1>
        <p className="muted">Everyone here can review teams, generate files, approve reviews and use the project builder.</p></div></div>
      <div className="table-wrap card-table">
        <table>
          <thead><tr><th>Name</th><th>Username</th><th>Added</th><th /></tr></thead>
          <tbody>{list.map((a) => (
            <tr key={a.username}>
              <td>{a.name}{a.username === me.username && <span className="muted"> · you</span>}</td>
              <td>{a.username}</td>
              <td className="muted">{fmtDate(a.created_at)}</td>
              <td className="right">{a.username !== me.username && (
                <button className="btn sm" aria-label={`Remove ${a.name}`} onClick={async () => {
                  if (window.confirm(`Remove ${a.name}'s account?`)) { await counsellor.deleteAccount(a.username); load() }
                }}><Icon name="trash" size={16} /></button>
              )}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <form className="pane add-account" onSubmit={add}>
        <h2>Add a counsellor</h2>
        <div className="form-cols three">
          <div><label htmlFor="a-name">Name</label><input id="a-name" required minLength={2} value={f.name} onChange={set('name')} /></div>
          <div><label htmlFor="a-user">Username</label><input id="a-user" required minLength={3} pattern="[A-Za-z0-9._\-]+" value={f.username} onChange={set('username')} autoComplete="off" /></div>
          <div><label htmlFor="a-pass">Password</label><input id="a-pass" type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" /></div>
        </div>
        {err && <div className="error">{err}</div>}
        <div><button className="btn primary"><Icon name="plus" size={16} />Add account</button></div>
      </form>
    </div>
  )
}
