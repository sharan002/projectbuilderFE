import { Fragment, useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { student } from '../api.js'
import DomainIcon from '../lib/DomainIcon.jsx'
import Icon, { Brand } from '../lib/Icons.jsx'
import { REVIEWS, listText, slugify } from '../lib/reviews.js'

export function AuthShell({ children }) {
  return (
    <div className="auth">
      <div className="auth-card">
        <section className="auth-info">
          <Brand />
          <div className="auth-copy">
            <h1>Final-year project reviews</h1>
            <p>Register your team, choose your project, and get every review’s presentation built in your college’s own template.</p>
          </div>
          <ol className="track">
            {REVIEWS.map((r) => (
              <li key={r.key}><b>{r.label}</b><span>{listText(r.get)}</span></li>
            ))}
          </ol>
        </section>
        <section className="auth-main">
          <div className="auth-brand-m"><Brand /></div>
          {children}
        </section>
      </div>
    </div>
  )
}

// ---- registration draft: kept in sessionStorage so refresh / back / forward keep the data ----
const emptyMember = { name: '', roll: '' }
const blankDraft = {
  catalog_id: null, own: false, domain: '', title: '', description: '', tech_stack: '', features: [],
  teamSize: 1, members: [{ ...emptyMember }], college: '', department: '', guide: '', basePapers: 1, phone: '', email: '',
}
const DRAFT = 'pr_draft'
const loadDraft = () => {
  try {
    return { ...blankDraft, ...JSON.parse(sessionStorage.getItem(DRAFT) || '{}') }
  } catch {
    return blankDraft
  }
}

export default function Register({ onRegistered }) {
  const [f, setDraft] = useState(loadDraft)
  const [catalog, setCatalog] = useState(null)
  const [loadErr, setLoadErr] = useState('')
  const setF = (fn) =>
    setDraft((p) => {
      const n = typeof fn === 'function' ? fn(p) : fn
      sessionStorage.setItem(DRAFT, JSON.stringify(n))
      return n
    })
  useEffect(() => {
    student.catalog().then(setCatalog).catch((e) => setLoadErr(e.message))
  }, [])

  const { pathname } = useLocation()
  const step = pathname.endsWith('/details') ? 3 : /^\/register\/?$/.test(pathname) ? 1 : 2
  const projectPath = f.own ? '/register/own' : f.domain ? `/register/d/${slugify(f.domain)}` : '/register'
  const crumbs = [
    { label: 'Domain', to: '/register' },
    { label: 'Project', to: projectPath },
    { label: 'Team details', to: '/register/details' },
  ]

  return (
    <div className="reg">
      <header className="topbar">
        <Brand />
        <Link to="/login" className="link">Already registered? <b>Sign in</b></Link>
      </header>
      <div className="reg-body">
        <nav className="steps" aria-label="Registration steps">
          {crumbs.map((c, i) => {
            const state = step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''
            const inner = <><span className="n">{state === 'done' ? <Icon name="check" size={13} /> : i + 1}</span>{c.label}</>
            return (
              <Fragment key={c.label}>
                {i > 0 && <span className="sep" />}
                {state === 'done' ? <Link to={c.to} className="st done">{inner}</Link> : <span className={`st ${state}`}>{inner}</span>}
              </Fragment>
            )
          })}
        </nav>
        {loadErr && <div className="error">{loadErr}</div>}
        <Routes>
          <Route index element={<DomainPage catalog={catalog} />} />
          <Route path="own" element={<OwnProjectPage f={f} setF={setF} />} />
          <Route path="details" element={<DetailsPage f={f} setF={setF} projectPath={projectPath} onRegistered={onRegistered} />} />
          <Route path="d/:slug" element={<ProjectsPage catalog={catalog} setF={setF} />} />
          <Route path="*" element={<Navigate to="/register" replace />} />
        </Routes>
      </div>
    </div>
  )
}

// /register
function DomainPage({ catalog }) {
  return <>
    <div className="head">
      <h1>Choose a domain</h1>
      <p>Pick the area your project belongs to. Next you’ll see the projects available in it.</p>
    </div>
    {!catalog && <p className="muted">Loading projects…</p>}
    <div className="domains">
      {catalog?.map(({ domain, projects }) => (
        <Link key={domain} to={`/register/d/${slugify(domain)}`} className="domain">
          <DomainIcon domain={domain} />
          <h3>{domain}</h3>
          <p>{projects.slice(0, 2).map((p) => p.title).join(', ')}{projects.length > 2 ? '…' : ''}</p>
          <span className="meta">{projects.length} {projects.length === 1 ? 'project' : 'projects'}<Icon name="arrowRight" size={16} /></span>
        </Link>
      ))}
      <Link to="/register/own" className="domain own">
        <DomainIcon domain="own" />
        <h3>Your own project</h3>
        <p>Have an idea that isn’t listed? Describe it in your own words.</p>
        <span className="meta">Start<Icon name="arrowRight" size={16} /></span>
      </Link>
    </div>
    {catalog?.length === 0 && <p className="muted empty">No projects are listed yet. You can still register with your own project.</p>}
  </>
}

// /register/d/:slug
function ProjectsPage({ catalog, setF }) {
  const { slug } = useParams()
  const navigate = useNavigate()
  if (!catalog) return <p className="muted">Loading projects…</p>
  const group = catalog.find((g) => slugify(g.domain) === slug)
  if (!group) return <Navigate to="/register" replace />
  const pick = (pr) => {
    setF((p) => ({ ...p, own: false, catalog_id: pr.id, domain: group.domain, title: pr.title,
      description: pr.description, tech_stack: pr.tech_stack, features: pr.features }))
    navigate('/register/details')
  }
  return <>
    <Link to="/register" className="back"><Icon name="arrowLeft" size={16} />All domains</Link>
    <div className="head">
      <h1>{group.domain}</h1>
      <p>{group.projects.length} {group.projects.length === 1 ? 'project' : 'projects'}. Choose one to continue.</p>
    </div>
    <ul className="projects">
      {group.projects.map((pr) => (
        <li key={pr.id}>
          <div>
            <h3>{pr.title}</h3>
            <p>{pr.description}</p>
            {pr.tech_stack && <small><b>Stack</b>{pr.tech_stack}</small>}
            {pr.features.length > 0 && (
              <details className="pr-feats">
                <summary>{pr.features.length} features</summary>
                <ul>{pr.features.map((t) => <li key={t}>{t}</li>)}</ul>
              </details>
            )}
          </div>
          <button className="btn" onClick={() => pick(pr)}>Choose<Icon name="arrowRight" size={16} /></button>
        </li>
      ))}
    </ul>
  </>
}

// /register/own
function OwnProjectPage({ f, setF }) {
  const navigate = useNavigate()
  const [d, setD] = useState(f.own ? { domain: f.domain, title: f.title, description: f.description } : { domain: '', title: '', description: '' })
  const set = (k) => (e) => setD((p) => ({ ...p, [k]: e.target.value }))
  const submit = (e) => {
    e.preventDefault()
    setF((p) => ({ ...p, own: true, catalog_id: null, tech_stack: '', features: [], ...d }))
    navigate('/register/details')
  }
  return <>
    <Link to="/register" className="back"><Icon name="arrowLeft" size={16} />All domains</Link>
    <div className="head">
      <h1>Your own project</h1>
      <p>Describe what you plan to build. You can still refine it after you sign in, until you confirm the topic.</p>
    </div>
    <form className="narrow" onSubmit={submit}>
      <div><label htmlFor="own-domain">Domain</label>
        <input id="own-domain" required minLength={2} value={d.domain} onChange={set('domain')} placeholder="For example, Smart Cities" /></div>
      <div><label htmlFor="own-title">Project title</label>
        <input id="own-title" required minLength={3} value={d.title} onChange={set('title')} /></div>
      <div><label htmlFor="own-desc">Description</label>
        <textarea id="own-desc" required minLength={10} rows="6" value={d.description} onChange={set('description')}
          placeholder="The problem, how you plan to solve it, and what you expect to deliver." /></div>
      <div><button className="btn primary">Continue<Icon name="arrowRight" size={16} /></button></div>
    </form>
  </>
}

// /register/details
function DetailsPage({ f, setF, projectPath, onRegistered }) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  if (!f.title) return <Navigate to="/register" replace />

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const setSize = (n) => {
    n = Math.min(Math.max(n || 1, 1), 6)
    setF((p) => ({ ...p, teamSize: n, members: Array.from({ length: n }, (_, i) => p.members[i] || { ...emptyMember }) }))
  }
  const setMember = (i, k, v) => setF((p) => ({ ...p, members: p.members.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }))

  const submit = async (e) => {
    e.preventDefault()
    if (f.members.some((m) => !m.name.trim() || !m.roll.trim())) return setErr('Add a name and roll number for every member.')
    setBusy(true)
    setErr('')
    try {
      const team = await student.register({
        catalog_id: f.own ? null : f.catalog_id,
        own: f.own ? { domain: f.domain.trim(), title: f.title.trim(), description: f.description.trim() } : null,
        members: f.members.map((m) => ({ name: m.name.trim(), roll: m.roll.trim() })),
        phone: f.phone, email: f.email.trim(), college: f.college.trim(), department: f.department.trim(),
        guide: f.guide.trim(), base_papers: f.basePapers,
      })
      sessionStorage.removeItem(DRAFT)
      onRegistered(team)
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="details">
      <div className="details-main">
        <Link to={projectPath} className="back"><Icon name="arrowLeft" size={16} />Change project</Link>
        <div className="head"><h1>Team details</h1></div>
        <form onSubmit={submit}>
          <section className="fs">
            <div className="fs-head"><h3>Team</h3><p>Names and roll numbers. The first member is the team lead.</p></div>
            <div className="fs-body">
              <div><label>Members</label><Stepper value={f.teamSize} min={1} max={6} onChange={setSize} label="members" /></div>
              <div className="members">
                {f.members.map((m, i) => (
                  <div className="mrow" key={i}>
                    <span className="idx">{i + 1}</span>
                    <input required aria-label={`Member ${i + 1} name`} placeholder={i === 0 ? 'Team lead’s name' : 'Name'}
                      value={m.name} onChange={(e) => setMember(i, 'name', e.target.value)} />
                    <input required aria-label={`Member ${i + 1} roll number`} placeholder="Roll number"
                      value={m.roll} onChange={(e) => setMember(i, 'roll', e.target.value.toUpperCase())} />
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="fs">
            <div className="fs-head"><h3>College</h3><p>Shown on your title slide and report cover.</p></div>
            <div className="fs-body">
              <div><label htmlFor="reg-college">College name</label>
                <input id="reg-college" required minLength={2} value={f.college} onChange={(e) => set('college', e.target.value)} /></div>
              <div className="pair2">
                <div><label htmlFor="reg-dept">Department</label>
                  <input id="reg-dept" value={f.department} placeholder="e.g. Computer Science and Engineering" onChange={(e) => set('department', e.target.value)} /></div>
                <div><label htmlFor="reg-guide">Project guide</label>
                  <input id="reg-guide" value={f.guide} placeholder="e.g. Dr. R. Kumar" onChange={(e) => set('guide', e.target.value)} /></div>
              </div>
              <div>
                <label>Base papers</label>
                <Stepper value={f.basePapers} min={0} max={20} onChange={(v) => set('basePapers', v)} label="base papers" />
                <p className="hint">How many reference papers your department asks for. You can upload them after signing in.</p>
              </div>
            </div>
          </section>

          <section className="fs">
            <div className="fs-head"><h3>Contact</h3><p>You’ll sign in to your dashboard with this number.</p></div>
            <div className="fs-body">
              <div>
                <label htmlFor="reg-phone">Team lead’s phone number</label>
                <div className="phone"><span>+91</span>
                  <input id="reg-phone" required pattern="\d{10}" title="10-digit phone number" inputMode="numeric" autoComplete="tel"
                    value={f.phone} placeholder="10-digit number" onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                </div>
              </div>
              <div><label htmlFor="reg-email">Email <span className="opt">Optional</span></label>
                <input id="reg-email" type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
            </div>
          </section>

          <div className="submit">
            {err && <div className="error">{err}</div>}
            <button className="btn primary lg" disabled={busy}>{busy ? 'Registering…' : 'Submit registration'}</button>
          </div>
        </form>
      </div>

      <aside className="summary">
        <div>
          <span className="lbl">{f.domain}{f.own ? ' · your own project' : ''}</span>
          <h3>{f.title}</h3>
          <p>{f.description}</p>
          {f.tech_stack && <p className="summary-stack"><b>Stack</b> {f.tech_stack}</p>}
        </div>
        <hr />
        <div>
          <span className="lbl">Reviews</span>
          <ul className="stages">
            {REVIEWS.map((r) => (
              <li key={r.key}>
                <b>{r.label}</b>
                <dl>
                  <dt>You send</dt><dd>{listText(r.send)}</dd>
                  <dt>You get</dt><dd>{listText(r.get)}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <p className="hint">Your counsellor approves every review before its files are released.</p>
        </div>
      </aside>
    </div>
  )
}

export function Stepper({ value, min, max, onChange, label }) {
  return (
    <div className="stepper">
      <button type="button" disabled={value <= min} onClick={() => onChange(value - 1)} aria-label={`Fewer ${label}`}><Icon name="minus" size={16} /></button>
      <b aria-live="polite">{value}</b>
      <button type="button" disabled={value >= max} onClick={() => onChange(value + 1)} aria-label={`More ${label}`}><Icon name="plus" size={16} /></button>
    </div>
  )
}
