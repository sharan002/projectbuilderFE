import { useState } from 'react'
import { api } from '../api'

const STACKS = [
  'React + FastAPI + MongoDB',
  'React + Node.js (Express) + MongoDB',
  'React + Spring Boot + MySQL',
  'Angular + Node.js + PostgreSQL',
  'Django + PostgreSQL',
  'Flask + SQLite + Bootstrap',
  'PHP + MySQL',
  'Python ML (scikit-learn) + Streamlit',
]

const EXAMPLE = {
  title: 'Smart Library Management System',
  description:
    'A web app for a college library. Admins manage books (add/edit/delete, categories, copies) and members. ' +
    'Students can register/login, search and filter books, reserve and borrow books, and see due dates. ' +
    'Automatic fine calculation for late returns. Dashboard with charts of most borrowed books and overdue items. ' +
    'Role-based access for admin and student.',
}

export default function NewProjectForm({ onCreated, config }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    tech_stack: STACKS[0],
    extra_requirements: '',
    student_name: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { project } = await api.createProject({ ...form, start_build: true })
      onCreated(project)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="new-project">
      <form className="card form" onSubmit={submit}>
        <h1>Build a new project</h1>
        <p className="muted">
          Describe the student's project. The AI writes the complete code, Docker setup and README, checks it, and
          gives you a ZIP the student can run with only Docker installed.
        </p>

        <div className="row2">
          <label>
            Project title
            <input required minLength={2} value={form.title} onChange={set('title')} placeholder="e.g. Hostel Management System" />
          </label>
          <label>
            Student name <span className="muted small">(optional)</span>
            <input value={form.student_name} onChange={set('student_name')} placeholder="e.g. Priya S." />
          </label>
        </div>

        <label>
          Description
          <textarea
            required
            minLength={10}
            rows={7}
            value={form.description}
            onChange={set('description')}
            placeholder="What should the project do? List the modules, user roles and key features…"
          />
        </label>
        <button
          type="button"
          className="link small"
          onClick={() => setForm({ ...form, title: EXAMPLE.title, description: EXAMPLE.description })}
        >
          Fill an example
        </button>

        <label>
          Tech stack
          <input list="stacks" value={form.tech_stack} onChange={set('tech_stack')} />
          <datalist id="stacks">
            {STACKS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <div className="chips">
          {STACKS.map((s) => (
            <button
              type="button"
              key={s}
              className={`chip ${form.tech_stack === s ? 'on' : ''}`}
              onClick={() => setForm({ ...form, tech_stack: s })}
            >
              {s}
            </button>
          ))}
        </div>

        <label>
          Extra requirements <span className="muted small">(optional)</span>
          <textarea
            rows={3}
            value={form.extra_requirements}
            onChange={set('extra_requirements')}
            placeholder="e.g. Use JWT login, include a PDF report export, blue colour theme, Tamil + English UI…"
          />
        </label>

        {error && <div className="banner error">{error}</div>}
        <div className="form-actions">
          <span className="muted small">{config ? `Model: ${config.model} · effort ${config.effort}` : ''}</span>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Starting…' : 'Build project'}
          </button>
        </div>
      </form>
    </div>
  )
}
