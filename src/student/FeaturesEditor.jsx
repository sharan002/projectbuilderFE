import { useState } from 'react'
import { student } from '../api.js'
import Icon from '../lib/Icons.jsx'

// One feature list for the whole project, used by the Features page and the second and third reviews.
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
          ? 'Remove what you don’t need, or add your own. The project for the second and third reviews is built from this list.'
          : 'The list is locked while your counsellor prepares the current review. It opens again for the Third Review.'}
      </p>
      {team.own && list.length === 0 && (
        <p className="feat-hint">Your project isn’t one of our listed projects, so the list starts empty. Add the features your project should have.</p>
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
