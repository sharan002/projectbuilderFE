import { useEffect, useState } from 'react'
import { student } from '../api.js'
import Icon from '../lib/Icons.jsx'

// One feature list for the whole project, used by the Features page, the Second Review and Modifications.
export default function FeaturesEditor({ team, setTeam }) {
  const list = team.features
  const editable = team.features_editable
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const active = list.filter((f) => !f.removed)
  const removed = list.filter((f) => f.removed)
  const save = async (next) => {
    setErr('')
    try {
      setTeam(await student.saveFeatures(next))
    } catch (x) {
      setErr(x.message)
    }
  }
  const add = (e) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    if (!active.some((f) => f.text.toLowerCase() === t.toLowerCase())) save([{ id: 'new', text: t, own: true, removed: false }, ...list])
    setText('')
  }
  const remove = (f) => save(f.own ? list.filter((x) => x.id !== f.id) : list.map((x) => (x.id === f.id ? { ...x, removed: true } : x)))
  const restore = (f) => save(list.map((x) => (x.id === f.id ? { ...x, removed: false } : x)))

  return (
    <section className="feat">
      <p className="muted feat-note">
        Everything the finished project will include. {editable
          ? 'Remove what you don’t need, or add your own. Your project is built from this list for the Second Review, and rebuilt from it for each approved modification.'
          : 'The list is locked while your counsellor prepares the current review or modification. It opens again when you prepare a modification request.'}
      </p>
      {team.own && list.length === 0 && (
        <p className="feat-hint">Your project isn’t one of our listed projects, so the list starts empty. Add the features your project should have{editable ? ', or pick from the suggestions below' : ''}.</p>
      )}
      {editable && (
        <form className="feat-add" onSubmit={add}>
          <input value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Add a feature, for example “Export results as PDF”" aria-label="New feature" />
          <button className="btn" disabled={!text.trim()}><Icon name="plus" size={16} />Add</button>
        </form>
      )}
      {err && <div className="error">{err}</div>}
      {active.length === 0
        ? <p className="feat-empty">No features yet.{editable ? ' Add the first one above.' : ''}</p>
        : <ul className="feat-list">
          {active.map((f) => (
            <li key={f.id}>
              <Icon name="check" size={16} />
              <span>{f.text}{f.own && <span className="opt">Added by you</span>}</span>
              {editable
                ? <button type="button" className="icon-btn sm" onClick={() => remove(f)} title="Remove" aria-label={`Remove ${f.text}`}><Icon name="x" size={16} /></button>
                : <span />}
            </li>
          ))}
        </ul>}
      {editable && <FeatureIdeas list={list} save={save} />}
      {removed.length > 0 && (
        <details className="feat-removed">
          <summary>Removed ({removed.length})</summary>
          <ul>
            {removed.map((f) => (
              <li key={f.id}><span>{f.text}</span>
                {editable && <button type="button" className="btn sm" onClick={() => restore(f)}><Icon name="undo" size={16} />Restore</button>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}

// Feature ideas from the project's domain, title and description. Click one to add it.
function FeatureIdeas({ list, save }) {
  const [ideas, setIdeas] = useState(null)
  const [state, setState] = useState('load') // load | ready | refresh | adding | error
  const [err, setErr] = useState('')
  const fetchIdeas = async (refresh) => {
    setErr('')
    setState(refresh ? 'refresh' : 'load')
    try {
      setIdeas((await student.featureIdeas(refresh)).suggestions)
      setState('ready')
    } catch (x) {
      setErr(x.message)
      setState(ideas ? 'ready' : 'error')
    }
  }
  useEffect(() => {
    fetchIdeas(false)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const have = new Set(list.map((f) => f.text.toLowerCase()))
  const open = (ideas || []).filter((t) => !have.has(t.toLowerCase()))
  const room = Math.max(0, 80 - list.length)
  const add = async (texts) => {
    if (!texts.length) return
    setState('adding')
    await save([...texts.map((text) => ({ id: 'new', text, own: true, removed: false })), ...list])
    setState('ready')
  }
  const busy = state !== 'ready'

  return (
    <div className="feat-ideas">
      <div className="feat-ideas-head">
        <b><Icon name="list" size={16} />Suggested features</b>
        {ideas && (
          <div className="row-gap">
            {open.length > 1 && room > 0 && <button type="button" className="btn sm" disabled={busy} onClick={() => add(open.slice(0, room))}><Icon name="plus" size={16} />Add all</button>}
            <button type="button" className="btn sm" disabled={busy} onClick={() => fetchIdeas(true)}>
              <Icon name="refresh" size={16} />{state === 'refresh' ? 'Refreshing…' : 'New ideas'}
            </button>
          </div>
        )}
      </div>
      <p className="muted feat-note">Suggestions based on your project’s domain, title and description. Click one to add it to your list.</p>
      {state === 'load' && <p className="muted feat-note" aria-live="polite">Finding features that fit your project…</p>}
      {state === 'error' && (
        <p className="muted feat-note">{err} <button type="button" className="link-btn" onClick={() => fetchIdeas(false)}>Try again</button></p>
      )}
      {err && state !== 'error' && <div className="error">{err}</div>}
      {ideas && (open.length
        ? <ul className="idea-chips">
          {open.map((t) => (
            <li key={t}><button type="button" disabled={busy || room === 0} onClick={() => add([t])} title="Add this feature">
              <Icon name="plus" size={14} />{t}
            </button></li>
          ))}
        </ul>
        : <p className="muted feat-note">All suggestions are in your list. Use “New ideas” for more.</p>)}
    </div>
  )
}
