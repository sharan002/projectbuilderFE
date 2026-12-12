import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { counsellor } from '../api.js'
import DomainIcon, { KNOWN_DOMAINS } from '../lib/DomainIcon.jsx'
import Icon from '../lib/Icons.jsx'

const blank = { domain: '', title: '', description: '', tech_stack: '', features: '', base_project_id: '', published: true }

export default function Catalogue() {
  const [entries, setEntries] = useState(null)
  const [projects, setProjects] = useState([])
  const [form, setForm] = useState(null) // null = closed; {id?, ...fields}
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()

  const load = () => counsellor.catalog().then(setEntries).catch((e) => setError(e.message))
  useEffect(() => {
    load()
    counsellor.builderProjects().then(setProjects).catch(() => {})
  }, [])

  // ?from=<project id>: start a new entry pre-filled from a built project
  useEffect(() => {
    const from = params.get('from')
    if (!from) return
    counsellor.suggestEntry(from)
      .then((s) => setForm({ ...blank, ...s, features: s.features.join('\n') }))
      .catch((e) => setError(e.message))
      .finally(() => setParams({}, { replace: true }))
  }, [params, setParams])

  if (!entries) return <div className="cs-page">{error ? <div className="error">{error}</div> : <p className="muted">Loading…</p>}</div>

  const groups = entries.reduce((acc, e) => ((acc[e.domain] ||= []).push(e), acc), {})

  return (
    <div className="cs-page">
      <div className="cs-head">
        <div>
          <h1>Project catalogue</h1>
          <p className="muted">The projects students choose from when they register, grouped by domain. Link a built project so each team gets its own copy to customise.</p>
        </div>
        <button className="btn primary" onClick={() => setForm({ ...blank })}><Icon name="plus" size={16} />Add project</button>
      </div>
      {error && <div className="error">{error}</div>}

      {form && <EntryForm form={form} setForm={setForm} projects={projects} domains={Object.keys(groups)}
        onSaved={() => { setForm(null); load() }} />}

      {entries.length === 0 && !form && (
        <div className="empty-box">
          <h3>No projects yet</h3>
          <p className="muted">Build a project in the <Link to="/counsellor/builder">project builder</Link> and use <b>Add to catalogue</b>, or add one here.</p>
        </div>
      )}

      {Object.entries(groups).map(([domain, list]) => (
        <section key={domain} className="cat-group">
          <h2 className="cat-domain"><DomainIcon domain={domain} size={18} />{domain}<small className="muted">{list.length}</small></h2>
          <ul className="cat-list">
            {list.map((e) => (
              <li key={e.id} className={e.published ? '' : 'draft'}>
                <div>
                  <b>{e.title}</b>{!e.published && <span className="opt">Hidden</span>}
                  <p className="muted">{e.description}</p>
                  <small className="muted">
                    {e.tech_stack && <>{e.tech_stack} · </>}{e.features.length} features ·{' '}
                    {e.base_project ? <Link to={`/counsellor/builder/${e.base_project.id}`}>built project v{e.base_project.version}</Link> : 'no built project (teams get a new build)'}
                    {' '}· {e.teams} {e.teams === 1 ? 'team' : 'teams'}
                  </small>
                </div>
                <div className="acts">
                  <button className="btn sm" onClick={() => setForm({ ...e, features: e.features.join('\n'), base_project_id: e.base_project_id || '' })}><Icon name="edit" size={16} />Edit</button>
                  <button className="btn sm" onClick={async () => {
                    if (window.confirm(`Remove "${e.title}" from the catalogue? Teams that chose it keep their project.`)) {
                      await counsellor.deleteEntry(e.id).catch((x) => setError(x.message))
                      load()
                    }
                  }} aria-label={`Remove ${e.title}`}><Icon name="trash" size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function EntryForm({ form, setForm, projects, domains, onSaved }) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const prefill = async () => {
    if (!form.base_project_id) return
    try {
      const s = await counsellor.suggestEntry(form.base_project_id)
      setForm({ ...form, title: form.title || s.title, description: form.description || s.description,
        tech_stack: form.tech_stack || s.tech_stack, features: form.features || s.features.join('\n') })
    } catch (x) {
      setErr(x.message)
    }
  }
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const body = { domain: form.domain, title: form.title, description: form.description, tech_stack: form.tech_stack,
      features: form.features.split('\n').map((s) => s.replace(/^[-*•\s]+/, '').trim()).filter(Boolean),
      base_project_id: form.base_project_id || null, published: form.published }
    try {
      if (form.id) await counsellor.updateEntry(form.id, body)
      else await counsellor.createEntry(body)
      onSaved()
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  const allDomains = [...new Set([...domains, ...KNOWN_DOMAINS])]
  return (
    <form className="pane cat-form" onSubmit={save}>
      <div className="pane-head"><h2>{form.id ? 'Edit project' : 'Add a project'}</h2>
        <button type="button" className="icon-btn" onClick={() => setForm(null)} aria-label="Close"><Icon name="x" /></button></div>
      <div className="form-cols">
        <div>
          <label htmlFor="cat-base">Built project <span className="opt">Recommended</span></label>
          <div className="row-gap nowrap-row">
            <select id="cat-base" value={form.base_project_id} onChange={set('base_project_id')}>
              <option value="">None (teams get a new build)</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title} (v{p.version})</option>)}
            </select>
            <button type="button" className="btn sm" disabled={!form.base_project_id} onClick={prefill}>Fill from project</button>
          </div>
          <p className="hint">At the Second Review each team gets a separate copy of this project, customised with their features.</p>
        </div>
        <div>
          <label htmlFor="cat-domain">Domain</label>
          <input id="cat-domain" list="cat-domains" required minLength={2} value={form.domain} onChange={set('domain')} placeholder="e.g. Web Development" />
          <datalist id="cat-domains">{allDomains.map((d) => <option key={d} value={d} />)}</datalist>
        </div>
        <div className="span2"><label htmlFor="cat-title">Title</label>
          <input id="cat-title" required minLength={3} value={form.title} onChange={set('title')} /></div>
        <div className="span2"><label htmlFor="cat-desc">Description (students read this)</label>
          <textarea id="cat-desc" required minLength={10} rows="4" value={form.description} onChange={set('description')} /></div>
        <div><label htmlFor="cat-stack">Tech stack</label>
          <input id="cat-stack" value={form.tech_stack} onChange={set('tech_stack')} placeholder="e.g. React, FastAPI, MongoDB" /></div>
        <div className="check-cell">
          <label className="check"><input type="checkbox" checked={form.published} onChange={set('published')} /><span>Show to students</span></label>
        </div>
        <div className="span2"><label htmlFor="cat-feats">Features (one per line)</label>
          <textarea id="cat-feats" rows="8" value={form.features} onChange={set('features')}
            placeholder={'Student and admin login\nBook search with filters\nFine calculation for late returns'} />
          <p className="hint">Students start from this list in the Second Review and can remove items or add their own.</p></div>
      </div>
      {err && <div className="error">{err}</div>}
      <div className="row-gap">
        <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>
      </div>
    </form>
  )
}
