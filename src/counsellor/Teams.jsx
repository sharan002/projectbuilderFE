import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { counsellor } from '../api.js'
import { fmtDate } from '../lib/files.jsx'
import { MOD_KEY, REVIEWS, statusText } from '../lib/reviews.js'

const FILTERS = [
  ['action', 'Waiting for you'],
  ['progress', 'In progress'],
  ['mods', 'Modifications'],
  ['all', 'All teams'],
]

// Done: the three reviews approved and no modification request open (Modifications are optional).
const isDone = (t) => REVIEWS.every((r) => (r.key === MOD_KEY
  ? ['open', 'approved'].includes(t.reviews[r.key].status) : t.reviews[r.key].status === 'approved'))
const hasMods = (t) => (t.modifications?.count || 0) > 0

export default function Teams() {
  const [teams, setTeams] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('action')

  useEffect(() => {
    const load = () => counsellor.teams().then(setTeams).catch((e) => setError(e.message))
    load()
    const t = setInterval(load, 20000)
    return () => clearInterval(t)
  }, [])

  if (error) return <div className="cs-page"><div className="error">{error}</div></div>
  if (!teams) return <div className="cs-page"><p className="muted">Loading…</p></div>

  const needle = q.trim().toLowerCase()
  const waiting = teams.filter((t) => t.waiting.length)
  const shown = teams
    .filter((t) => filter === 'all' || (filter === 'action' ? t.waiting.length : filter === 'mods' ? hasMods(t) : !isDone(t)))
    .filter((t) => !needle || [t.title, t.domain, t.lead, t.phone, t.college].join(' ').toLowerCase().includes(needle))

  return (
    <div className="cs-page">
      <div className="cs-head">
        <div>
          <h1>Teams &amp; reviews</h1>
          <p className="muted">{teams.length} registered · {waiting.length} {waiting.length === 1 ? 'team is' : 'teams are'} waiting for approval</p>
        </div>
      </div>
      <div className="cs-toolbar">
        <div className="seg" role="group" aria-label="Filter teams">
          {FILTERS.map(([k, label]) => (
            <button key={k} className={filter === k ? 'on' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}{k === 'action' && waiting.length ? ` (${waiting.length})` : ''}{k === 'mods' ? ` (${teams.filter(hasMods).length})` : ''}
            </button>
          ))}
        </div>
        <input className="search" type="search" placeholder="Search by project, student, phone or college" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {shown.length === 0 ? (
        <p className="muted empty">{filter === 'action' ? 'Nothing is waiting for you. Submitted reviews appear here.' : filter === 'mods' ? 'No team has asked for modifications yet.' : 'No teams match.'}</p>
      ) : (
        <div className="table-wrap card-table">
          <table>
            <thead>
              <tr><th>Project</th><th>Team</th><th>Reviews</th><th>Updated</th></tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Link to={`/counsellor/teams/${t.id}`} className="row-title">{t.title}</Link>
                    <small className="muted block">{[t.domain, t.own && 'own project', !t.confirmed && 'topic not confirmed'].filter(Boolean).join(' · ')}</small>
                  </td>
                  <td>{t.lead}<small className="muted block">{t.members} {t.members === 1 ? 'member' : 'members'} · {t.college}</small>
                    {hasMods(t) && <small className="muted block">{t.modifications.count} modification {t.modifications.count === 1 ? 'request' : 'requests'}</small>}</td>
                  <td>
                    <div className="pills">
                      {REVIEWS.map((r, i) => {
                        const st = t.reviews[r.key]
                        const busy = Object.values(st.jobs || {}).includes('running')
                        return (
                          <Link key={r.key} to={`/counsellor/teams/${t.id}/${r.key}`} className={`pill ${st.status}${busy ? ' busy' : ''}`}
                            title={`${r.label}: ${statusText(r.key, st)}${busy ? ' (generating)' : ''}`}>
                            {r.key === MOD_KEY ? 'M' : i}
                          </Link>
                        )
                      })}
                    </div>
                  </td>
                  <td className="muted nowrap">{fmtDate(t.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="legend muted">
        <span className="pill open">·</span> to do <span className="pill submitted">·</span> waiting for you
        <span className="pill returned">·</span> sent back <span className="pill approved">·</span> approved
      </p>
    </div>
  )
}
