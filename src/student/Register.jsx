import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { student } from '../api.js'
import DomainIcon from '../lib/DomainIcon.jsx'
import { fmtSize } from '../lib/files.jsx'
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
// source: 'own' (Build your own project), 'ai' (a suggested idea) or 'catalog' (a catalogue project).
// Base paper files can't be stored, so they live in memory; paperNames remembers them to notice a reload.
const emptyMember = { name: '', roll: '' }
const blankDraft = {
  source: '', catalog_id: null, own: false, domain: '', title: '', description: '', tech_stack: '', features: [],
  paperNames: [],
  teamSize: 1, members: [{ ...emptyMember }], college: '', degree: '', department: '', guide: '', basePapers: 1, phone: '', email: '',
}
const DRAFT = 'pr_draft'
const loadDraft = () => {
  try {
    const d = { ...blankDraft, ...JSON.parse(sessionStorage.getItem(DRAFT) || '{}') }
    return { ...d, source: d.source || (d.own ? 'own' : d.catalog_id ? 'catalog' : '') }
  } catch {
    return blankDraft
  }
}

// Suggestions shown in this browser, with the end of their window (localStorage: the window is 4 hours).
const SUGGEST = 'pr_suggest'
const loadSuggest = () => {
  try {
    return { ideas: [], reset_at: null, field: '', degree: '', department: '', ...JSON.parse(localStorage.getItem(SUGGEST) || '{}') }
  } catch {
    return { ideas: [], reset_at: null, field: '', degree: '', department: '' }
  }
}
// "Build your own project" form as typed, before Continue (sessionStorage, like the draft).
const OWN_FORM = 'pr_own_form'
const clearStored = () => {
  for (const k of [DRAFT, OWN_FORM, 'pr_ideas', 'pr_ideas_form', 'pr_own_ideas']) sessionStorage.removeItem(k)
  try {
    localStorage.removeItem(SUGGEST)
  } catch { /* ignore */ }
}

// Suggestions for the degree, department and tech stack fields; students can type anything else.
// The department list follows the degree: B.Sc / M.Sc show science subjects, BCA / MCA computer applications, and so on.
const DEGREES = ['B.E.', 'B.Tech', 'M.E.', 'M.Tech', 'B.Sc', 'M.Sc', 'BCA', 'MCA', 'BBA', 'MBA', 'Diploma']
const ENGINEERING = [
  'Computer Science and Engineering', 'Information Technology', 'Artificial Intelligence and Data Science',
  'Artificial Intelligence and Machine Learning', 'Computer Science and Business Systems', 'Cyber Security',
  'Internet of Things', 'Information Science and Engineering', 'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering', 'Electronics and Instrumentation Engineering', 'Mechanical Engineering',
  'Mechatronics Engineering', 'Robotics and Automation', 'Civil Engineering', 'Biomedical Engineering', 'Biotechnology',
  'Chemical Engineering', 'Aeronautical Engineering', 'Automobile Engineering', 'Agricultural Engineering', 'Food Technology',
]
const SCIENCE_UG = [
  'Computer Science', 'Information Technology', 'Computer Technology', 'Software Systems', 'Data Science',
  'Artificial Intelligence and Machine Learning', 'Cyber Security', 'Computer Science with Data Analytics',
  'Mathematics', 'Mathematics with Computer Applications', 'Statistics', 'Physics', 'Chemistry', 'Electronics',
  'Biotechnology', 'Microbiology', 'Biochemistry', 'Bioinformatics', 'Botany', 'Zoology', 'Nutrition and Dietetics',
  'Psychology', 'Visual Communication', 'Agriculture', 'Environmental Science', 'Forensic Science',
]
const SCIENCE_PG = [
  'Computer Science', 'Software Engineering', 'Information Technology', 'Data Science', 'Artificial Intelligence and Machine Learning',
  'Cyber Security', 'Mathematics', 'Applied Mathematics', 'Statistics', 'Physics', 'Chemistry', 'Electronics and Communication',
  'Biotechnology', 'Microbiology', 'Biochemistry', 'Bioinformatics', 'Environmental Science', 'Nanoscience and Technology',
  'Geoinformatics', 'Food Science and Nutrition',
]
const COMPUTER_APPS = [
  'Computer Applications', 'Computer Applications (Data Science)', 'Computer Applications (Cloud Computing)',
  'Computer Applications (Artificial Intelligence and Machine Learning)', 'Computer Applications (Cyber Security)',
]
const MANAGEMENT = [
  'Business Analytics', 'Finance', 'Marketing', 'Human Resource Management', 'Operations Management',
  'Information Systems', 'Logistics and Supply Chain Management', 'Hospital Administration',
]
const DIPLOMA = [
  'Computer Engineering', 'Information Technology', 'Electronics and Communication Engineering',
  'Electrical and Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Automobile Engineering',
]
const DEPARTMENT_LISTS = { eng: ENGINEERING, sc: SCIENCE_UG, msc: SCIENCE_PG, ca: COMPUTER_APPS, mgmt: MANAGEMENT, dip: DIPLOMA }
const ALL_DEPARTMENTS = [...new Set(Object.values(DEPARTMENT_LISTS).flat())]
function degreeGroup(degree) {
  const d = String(degree || '').toLowerCase().replace(/[^a-z]/g, '')
  if (!d) return ''
  if (/^(be|btech|me|mtech|bachelorofengineering|bacheloroftechnology|masterofengineering|masteroftechnology)/.test(d)) return 'eng'
  if (/^(msc|masterofscience)/.test(d)) return 'msc'
  if (/^(bsc|bachelorofscience)/.test(d)) return 'sc'
  if (/^(bca|mca|bachelorofcomputerapplications|masterofcomputerapplications)/.test(d)) return 'ca'
  if (/^(mba|bba|bms|masterofbusiness|bachelorofbusiness)/.test(d)) return 'mgmt'
  if (/^(diploma|dip|polytechnic)/.test(d)) return 'dip'
  return ''
}
/** Departments (or subjects) that fit the degree; every list when the degree is unknown. */
export const departmentsFor = (degree) => DEPARTMENT_LISTS[degreeGroup(degree)] || ALL_DEPARTMENTS
/** "Subject" for science degrees, "Specialisation" for computer applications and management, else "Department". */
export const departmentLabel = (degree) => ({ sc: 'Subject', msc: 'Subject', ca: 'Specialisation', mgmt: 'Specialisation' }[degreeGroup(degree)] || 'Department')
const departmentExample = (degree) => departmentsFor(degree)[0]
/** A new degree: clear a department picked from another degree's list (a typed-in one is kept). */
export function withDegree(p, degree) {
  const dept = (p.department || '').trim()
  const fits = !dept || !ALL_DEPARTMENTS.includes(dept) || departmentsFor(degree).includes(dept)
  return { ...p, degree, department: fits ? p.department : '' }
}
const STACKS = ['FastAPI', 'Django', 'Flask', 'Node.js', 'Express', 'Spring Boot', 'React', 'Angular', 'Flutter',
  'React Native', 'MongoDB', 'MySQL', 'PostgreSQL', 'TensorFlow', 'PyTorch']
function FieldLists({ degree }) {
  return <>
    <datalist id="dl-degrees">{DEGREES.map((d) => <option key={d} value={d} />)}</datalist>
    <datalist id="dl-departments">{departmentsFor(degree).map((d) => <option key={d} value={d} />)}</datalist>
  </>
}

export default function Register({ onRegistered }) {
  const [f, setDraft] = useState(loadDraft)
  const [papers, setPaperFiles] = useState([]) // base paper File objects for "Build your own project"
  const [catalog, setCatalog] = useState(null)
  const [limits, setLimits] = useState({ max_papers: 5, max_upload_mb: 50 })
  const [loadErr, setLoadErr] = useState('')
  const setF = (fn) =>
    setDraft((p) => {
      const n = typeof fn === 'function' ? fn(p) : fn
      sessionStorage.setItem(DRAFT, JSON.stringify(n))
      return n
    })
  const setPapers = (list) => {
    setPaperFiles(list)
    setF((p) => ({ ...p, paperNames: list.map((x) => x.name) }))
  }
  useEffect(() => {
    student.catalog().then(setCatalog).catch((e) => setLoadErr(e.message))
    student.limits().then(setLimits).catch(() => {})
  }, [])

  const { pathname } = useLocation()
  const step = pathname.endsWith('/details') ? 3 : /^\/register\/?$/.test(pathname) ? 1 : 2
  const projectPath = { own: '/register/own', ai: '/register/suggested', catalog: `/register/d/${slugify(f.domain)}` }[f.source] || '/register'
  const crumbs = [
    { label: 'Start', to: '/register' },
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
          <Route index element={<StartPage />} />
          <Route path="own" element={<OwnProjectPage f={f} setF={setF} papers={papers} setPapers={setPapers} limits={limits} />} />
          <Route path="suggested" element={<SuggestedPage catalog={catalog} f={f} setF={setF} />} />
          <Route path="d/:slug" element={<ProjectsPage catalog={catalog} setF={setF} />} />
          <Route path="details" element={<DetailsPage f={f} setF={setF} papers={f.source === 'own' ? papers : []}
            projectPath={projectPath} onRegistered={onRegistered} />} />
          <Route path="*" element={<Navigate to="/register" replace />} />
        </Routes>
        <FieldLists degree={f.degree} />
      </div>
    </div>
  )
}

// /register
function StartPage() {
  return <>
    <div className="head">
      <h1>Register your project</h1>
      <p>Bring a project of your own, or choose one suggested for your degree and department.</p>
    </div>
    <div className="domains start">
      <Link to="/register/own" className="domain own start-card">
        <DomainIcon domain="own" />
        <h3>Build your own project</h3>
        <p>You already know what to build. Give its title and description, and if you like the tech stack and the base papers it follows.</p>
        <span className="meta">Start<Icon name="arrowRight" size={16} /></span>
      </Link>
      <Link to="/register/suggested" className="domain start-card">
        <DomainIcon domain="Artificial Intelligence" />
        <h3>Suggested projects</h3>
        <p>Not sure what to build? Get project ideas suggested for your degree, department and field of interest, and choose one.</p>
        <span className="meta">See suggestions<Icon name="arrowRight" size={16} /></span>
      </Link>
    </div>
  </>
}

// /register/own
function OwnProjectPage({ f, setF, papers, setPapers, limits }) {
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const [d, setForm] = useState(() => {
    const blank = { title: '', description: '', tech_stack: '' }
    try {
      const typed = JSON.parse(sessionStorage.getItem(OWN_FORM) || 'null')
      if (typed) return { ...blank, ...typed }
    } catch { /* ignore */ }
    return f.source === 'own' ? { title: f.title, description: f.description, tech_stack: f.tech_stack } : blank
  })
  const [err, setErr] = useState('')
  const [fileErr, setFileErr] = useState('')
  const setD = (fn) =>
    setForm((p) => {
      const n = fn(p)
      sessionStorage.setItem(OWN_FORM, JSON.stringify(n))
      return n
    })
  const set = (k) => (e) => {
    const v = e.target.value
    setD((p) => ({ ...p, [k]: v }))
  }
  const lost = f.paperNames.length > 0 && papers.length === 0

  const parts = (text) => text.split(',').map((t) => t.trim()).filter(Boolean)
  const hasStack = (t) => parts(d.tech_stack).some((x) => x.toLowerCase() === t.toLowerCase())
  const toggleStack = (t) => {
    const now = parts(d.tech_stack)
    const next = (hasStack(t) ? now.filter((x) => x.toLowerCase() !== t.toLowerCase()) : [...now, t]).join(', ')
    if (next.length > 300) return setErr('The tech stack can be at most 300 characters.')
    setErr('')
    setD((p) => ({ ...p, tech_stack: next }))
  }

  const addFiles = (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = ''
    const next = [...papers]
    const problems = []
    for (const file of picked) {
      if (next.some((x) => x.name === file.name && x.size === file.size)) continue
      if (!/\.pdf$/i.test(file.name)) problems.push(`${file.name} is not a PDF.`)
      else if (!file.size) problems.push(`${file.name} is empty.`)
      else if (file.size > limits.max_upload_mb * 1024 * 1024) problems.push(`${file.name} is larger than ${limits.max_upload_mb} MB.`)
      else if (next.length >= limits.max_papers) {
        problems.push(`You can attach at most ${limits.max_papers} base papers.`)
        break
      } else next.push(file)
    }
    setFileErr(problems.join(' '))
    setPapers(next)
  }

  const submit = (e) => {
    e.preventDefault()
    const title = d.title.trim(), description = d.description.trim(), tech_stack = d.tech_stack.trim()
    if (title.length < 3) return setErr('Give your project a title of at least 3 characters.')
    if (description.length < 10) return setErr('Describe your project in at least 10 characters.')
    setF((p) => ({ ...p, source: 'own', own: true, catalog_id: null, domain: '', features: [], title, description, tech_stack }))
    navigate('/register/details')
  }

  return <>
    <Link to="/register" className="back"><Icon name="arrowLeft" size={16} />Back</Link>
    <div className="head">
      <h1>Build your own project</h1>
      <p>Describe what you plan to build. You can still refine the title and description after you sign in, until you confirm the topic.</p>
    </div>
    <form className="narrow" onSubmit={submit}>
      <div><label htmlFor="own-title">Project title</label>
        <input id="own-title" required minLength={3} maxLength={200} value={d.title} onChange={set('title')}
          placeholder="For example, Crop Irrigation Planner Using Weather Data" /></div>

      <div>
        <span className="field-label" id="own-papers-l">Base papers <span className="opt">Optional</span></span>
        <p className="hint field-hint">The research papers (PDF) your project is based on. They are uploaded when you submit your registration,
          and used to build your project and for its literature survey. Up to {limits.max_papers}, {limits.max_upload_mb} MB each.</p>
        {lost && <p className="feat-hint"><Icon name="alert" size={14} /> The papers you attached were cleared when the page reloaded. Attach them again.</p>}
        {papers.map((file) => (
          <div className="slot has" key={`${file.name}-${file.size}`}>
            <div className="ic"><Icon name="file" /></div>
            <div><b>{file.name}</b><small>{fmtSize(file.size)}</small></div>
            <div className="acts">
              <button type="button" className="btn sm" onClick={() => setPapers(papers.filter((x) => x !== file))}>
                <Icon name="trash" size={16} />Remove
              </button>
            </div>
          </div>
        ))}
        {papers.length < limits.max_papers && (
          <div className="slot-add">
            <input ref={fileInput} type="file" accept=".pdf,application/pdf" multiple hidden onChange={addFiles} />
            <button type="button" className="btn sm" aria-describedby="own-papers-l" onClick={() => fileInput.current?.click()}>
              <Icon name="upload" size={16} />{papers.length ? 'Attach another PDF' : 'Attach PDF'}
            </button>
          </div>
        )}
        {fileErr && <div className="error">{fileErr}</div>}
      </div>

      <div><label htmlFor="own-desc">Description</label>
        <textarea id="own-desc" required minLength={10} maxLength={6000} rows="6" value={d.description} onChange={set('description')}
          placeholder="The problem, how you plan to solve it, and what you expect to deliver." /></div>

      <div>
        <label htmlFor="own-stack">Tech stack <span className="opt">Optional</span></label>
        <input id="own-stack" maxLength={300} value={d.tech_stack} onChange={set('tech_stack')} placeholder="For example, FastAPI, React, MongoDB" />
        <ul className="idea-chips stack-chips" aria-label="Add a technology">
          {STACKS.map((t) => {
            const on = hasStack(t)
            return (
              <li key={t}>
                <button type="button" className={on ? 'on' : ''} aria-pressed={on} onClick={() => toggleStack(t)}>
                  <Icon name={on ? 'check' : 'plus'} size={14} />{t}
                </button>
              </li>
            )
          })}
        </ul>
        <p className="hint">Leave it empty and a suitable stack is chosen for you.</p>
      </div>

      {err && <div className="error">{err}</div>}
      <div><button className="btn primary">Continue<Icon name="arrowRight" size={16} /></button></div>
    </form>
  </>
}

// /register/suggested
const fmtWhen = (iso) => {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

function SuggestedPage({ catalog, f, setF }) {
  const navigate = useNavigate()
  const [s, setS] = useState(loadSuggest)
  const [quota, setQuota] = useState(null) // { used, limit, reset_at } from the server
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [, setTick] = useState(0)
  const save = (patch) =>
    setS((p) => {
      const n = { ...p, ...patch }
      try {
        localStorage.setItem(SUGGEST, JSON.stringify(n))
      } catch { /* ignore */ }
      return n
    })
  useEffect(() => {
    // A new tab has no draft: bring back the degree and department these suggestions were made for.
    if (!f.degree && !f.department && (s.degree || s.department)) setF((p) => ({ ...p, degree: s.degree, department: s.department }))
    student.ideasQuota().then(setQuota).catch(() => {})
    const t = setInterval(() => setTick((n) => n + 1), 30000) // so "Refresh" appears when the window ends
    return () => clearInterval(t)
  }, [])

  const limit = quota?.limit ?? 15
  const windowOpen = !!quota?.reset_at && Date.parse(quota.reset_at) > Date.now()
  const used = windowOpen ? quota.used : 0
  const exhausted = windowOpen && used >= limit
  const current = windowOpen && s.reset_at === quota.reset_at // the ideas on screen are from the open window
  const stale = s.ideas.length > 0 && quota !== null && !current

  const setDraft = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const ask = async (e) => {
    e?.preventDefault()
    const degree = f.degree.trim(), department = f.department.trim(), domain = s.field.trim()
    if (!degree) return setErr('Type your degree, for example B.E.')
    if (department.length < 2) return setErr(`Type your ${departmentLabel(degree).toLowerCase()}, for example ${departmentExample(degree)}.`)
    setErr('')
    setBusy(true)
    try {
      const r = await student.projectIdeas({ degree, department, domain, exclude: s.ideas.map((i) => i.title).slice(-40) })
      const sameWindow = !!r.reset_at && r.reset_at === s.reset_at
      save({ ideas: sameWindow ? [...s.ideas, ...r.ideas] : r.ideas, reset_at: r.reset_at, degree, department })
      setQuota({ used: r.used, limit: r.limit, reset_at: r.reset_at })
    } catch (x) {
      setErr(x.message)
      if (x.status === 429) student.ideasQuota().then(setQuota).catch(() => {})
    } finally {
      setBusy(false)
    }
  }

  const pick = (idea) => {
    setF((p) => ({ ...p, source: 'ai', own: true, catalog_id: null, tech_stack: '', features: [],
      domain: idea.domain || s.field.trim(), title: idea.title, description: idea.intro }))
    navigate('/register/details')
  }

  const label = busy ? 'Finding ideas…' : stale ? 'Refresh suggestions' : s.ideas.length ? 'Suggest more' : 'Suggest projects'
  return <>
    <Link to="/register" className="back"><Icon name="arrowLeft" size={16} />Back</Link>
    <div className="head">
      <h1>Suggested projects</h1>
      <p>Tell us what you study and get project ideas suggested for you, each with a short introduction. Choose one to continue.</p>
    </div>

    <section className="ideas suggest" aria-label="Project suggestions">
      <form className="ideas-form suggest-form" onSubmit={ask}>
        <div>
          <label htmlFor="sg-degree">Degree</label>
          <input id="sg-degree" required list="dl-degrees" maxLength={80} value={f.degree} placeholder="e.g. B.E."
            onChange={(e) => { const v = e.target.value; setF((p) => withDegree(p, v)) }} />
        </div>
        <div>
          <label htmlFor="sg-dept">{departmentLabel(f.degree)}</label>
          <input id="sg-dept" required minLength={2} list="dl-departments" maxLength={200} value={f.department}
            placeholder={`e.g. ${departmentExample(f.degree)}`} onChange={setDraft('department')} />
        </div>
        <div>
          <label htmlFor="sg-field">Field of interest <span className="opt">Optional</span></label>
          <input id="sg-field" list="sg-fields" maxLength={120} value={s.field} placeholder="e.g. Healthcare"
            onChange={(e) => save({ field: e.target.value })} />
          <datalist id="sg-fields">{(catalog || []).map((g) => <option key={g.domain} value={g.domain} />)}</datalist>
        </div>
        <button className="btn primary" disabled={busy || exhausted}>
          <Icon name={stale ? 'refresh' : 'list'} size={16} />{label}
        </button>
      </form>
      <p className="muted ideas-hint">
        You get up to {limit} suggestions every 4 hours, {Math.min(5, limit)} at a time. Your degree and department are also used for your registration.
      </p>
      {err && <div className="error">{err}</div>}
      {busy && <p className="muted ideas-wait" aria-live="polite">Thinking of project ideas. This takes a few seconds…</p>}

      {s.ideas.length > 0 && (
        <ul className="projects ideas-list">
          {s.ideas.map((idea) => (
            <li key={idea.title}>
              <div>
                {idea.domain && <span className="idea-domain">{idea.domain}</span>}
                <h3>{idea.title}</h3>
                <p>{idea.intro}</p>
              </div>
              <button type="button" className="btn" onClick={() => pick(idea)}>Choose<Icon name="arrowRight" size={16} /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="ideas-foot" aria-live="polite">
        {exhausted ? (
          <p className="limit-note"><Icon name="clock" size={16} />
            <span>You have seen all {limit} suggestions. You can refresh them after <b>{fmtWhen(quota.reset_at)}</b>.</span></p>
        ) : stale ? (
          <>
            <button type="button" className="btn" disabled={busy} onClick={() => ask()}><Icon name="refresh" size={16} />Refresh suggestions</button>
            <span className="muted">These suggestions are from an earlier visit. Refresh for a new set, or choose one of them.</span>
          </>
        ) : s.ideas.length > 0 && (
          <>
            <button type="button" className="btn" disabled={busy} onClick={() => ask()}>
              <Icon name="refresh" size={16} />{busy ? 'Finding more…' : 'More ideas'}
            </button>
            <span className="muted">{used} of {limit} suggestions seen.</span>
          </>
        )}
        {s.ideas.length > 0 && <span className="muted">Check the topic with your guide before you confirm it.</span>}
      </div>
    </section>

    {catalog?.length > 0 && (
      <section className="ideas catalog-pick" aria-labelledby="cat-h">
        <div className="ideas-head">
          <h2 id="cat-h">Projects from our catalogue</h2>
          <p>Ready projects with a feature list and tech stack. Pick a domain to see them.</p>
        </div>
        <div className="domains">
          {catalog.map(({ domain, projects }) => (
            <Link key={domain} to={`/register/d/${slugify(domain)}`} className="domain">
              <DomainIcon domain={domain} />
              <h3>{domain}</h3>
              <p>{projects.slice(0, 2).map((p) => p.title).join(', ')}{projects.length > 2 ? '…' : ''}</p>
              <span className="meta">{projects.length} {projects.length === 1 ? 'project' : 'projects'}<Icon name="arrowRight" size={16} /></span>
            </Link>
          ))}
        </div>
      </section>
    )}
  </>
}

// /register/d/:slug
function ProjectsPage({ catalog, setF }) {
  const { slug } = useParams()
  const navigate = useNavigate()
  if (!catalog) return <p className="muted">Loading projects…</p>
  const group = catalog.find((g) => slugify(g.domain) === slug)
  if (!group) return <Navigate to="/register/suggested" replace />
  const pick = (pr) => {
    setF((p) => ({ ...p, source: 'catalog', own: false, catalog_id: pr.id, domain: group.domain, title: pr.title,
      description: pr.description, tech_stack: pr.tech_stack, features: pr.features }))
    navigate('/register/details')
  }
  return <>
    <Link to="/register/suggested" className="back"><Icon name="arrowLeft" size={16} />Suggested projects</Link>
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

// /register/details
function DetailsPage({ f, setF, papers, projectPath, onRegistered }) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('') // '' or what is happening
  const [done, setDone] = useState(null) // { team, failed } when registered but some papers did not upload
  if (!f.title) return <Navigate to="/register" replace />

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const setSize = (n) => {
    n = Math.min(Math.max(n || 1, 1), 6)
    setF((p) => ({ ...p, teamSize: n, members: Array.from({ length: n }, (_, i) => p.members[i] || { ...emptyMember }) }))
  }
  const setMember = (i, k, v) => setF((p) => ({ ...p, members: p.members.map((m, j) => (j === i ? { ...m, [k]: v } : m)) }))
  const basePapers = Math.min(Math.max(f.basePapers, papers.length), 20)
  const lostPapers = f.source === 'own' && f.paperNames.length > 0 && papers.length === 0

  const submit = async (e) => {
    e.preventDefault()
    if (busy || done) return
    if (f.members.some((m) => !m.name.trim() || !m.roll.trim())) return setErr('Add a name and roll number for every member.')
    setBusy('Registering…')
    setErr('')
    let team
    try {
      team = await student.register({
        catalog_id: f.own ? null : f.catalog_id,
        own: f.own ? { domain: f.domain.trim(), title: f.title.trim(), description: f.description.trim(), tech_stack: f.tech_stack.trim() } : null,
        members: f.members.map((m) => ({ name: m.name.trim(), roll: m.roll.trim() })),
        phone: f.phone, email: f.email.trim(), college: f.college.trim(), degree: f.degree.trim(), department: f.department.trim(),
        guide: f.guide.trim(), base_papers: basePapers,
      })
    } catch (x) {
      setErr(x.message)
      setBusy('')
      return
    }
    // Registered and signed in: now upload the base papers attached to "Build your own project".
    const failed = []
    for (const [i, file] of papers.entries()) {
      setBusy(`Uploading base papers (${i + 1} of ${papers.length})…`)
      try {
        team = await student.uploadPaper(file)
      } catch (x) {
        failed.push(`${file.name}: ${x.message}`)
      }
    }
    clearStored()
    setBusy('')
    if (failed.length) return setDone({ team, failed })
    onRegistered(team)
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
                <div><label htmlFor="reg-degree">Degree</label>
                  <input id="reg-degree" list="dl-degrees" maxLength={80} value={f.degree} placeholder="e.g. B.E." onChange={(e) => { const v = e.target.value; setF((p) => withDegree(p, v)) }} /></div>
                <div><label htmlFor="reg-dept">{departmentLabel(f.degree)}</label>
                  <input id="reg-dept" list="dl-departments" maxLength={200} value={f.department} placeholder={`e.g. ${departmentExample(f.degree)}`} onChange={(e) => set('department', e.target.value)} /></div>
              </div>
              <div><label htmlFor="reg-guide">Project guide</label>
                <input id="reg-guide" value={f.guide} placeholder="e.g. Dr. R. Kumar" onChange={(e) => set('guide', e.target.value)} /></div>
              <div>
                <label>Base papers</label>
                <Stepper value={basePapers} min={papers.length} max={20} onChange={(v) => set('basePapers', v)} label="base papers" />
                <p className="hint">
                  How many reference papers your department asks for.{' '}
                  {papers.length > 0
                    ? `${papers.length} attached; they are uploaded when you submit. You can add the rest after signing in.`
                    : 'You can upload them after signing in.'}
                </p>
                {lostPapers && <p className="feat-hint"><Icon name="alert" size={14} /> The base papers you attached were cleared when the page reloaded.{' '}
                  <Link to="/register/own">Attach them again</Link>, or upload them from your dashboard after signing in.</p>}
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
            {done ? (
              <div className="reg-done" role="alert">
                <p><b>Your team is registered.</b> These base papers could not be uploaded. You can upload them from your dashboard.</p>
                <ul>{done.failed.map((t) => <li key={t}>{t}</li>)}</ul>
                <button type="button" className="btn primary lg" onClick={() => onRegistered(done.team)}>Go to your dashboard<Icon name="arrowRight" size={16} /></button>
              </div>
            ) : (
              <button className="btn primary lg" disabled={!!busy}>{busy || 'Submit registration'}</button>
            )}
          </div>
        </form>
      </div>

      <aside className="summary">
        <div>
          <span className="lbl">{{
            own: 'Your own project',
            ai: [f.domain, 'Suggested project'].filter(Boolean).join(' · '),
          }[f.source] || f.domain}</span>
          <h3>{f.title}</h3>
          <p>{f.description}</p>
          {f.tech_stack && <p className="summary-stack"><b>Stack</b> {f.tech_stack}</p>}
          {papers.length > 0 && <p className="summary-stack"><b>Base papers</b> {papers.map((x) => x.name).join(', ')}</p>}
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
