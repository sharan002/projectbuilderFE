import { useState } from 'react'
import { api } from '../api'

export default function DetailsModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: project.title,
    student_name: project.student_name || '',
    tech_stack: project.tech_stack,
    description: project.description,
    extra_requirements: project.extra_requirements || '',
  })
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    try {
      await api.updateProject(project.id, form)
      onSaved()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="card form modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>Project details</h2>
        <p className="muted small">
          These details are given to the AI on every future change. Editing them does not change the code by itself —
          send a change request to apply new requirements.
        </p>
        <div className="row2">
          <label>
            Title
            <input value={form.title} onChange={set('title')} required minLength={2} />
          </label>
          <label>
            Student name
            <input value={form.student_name} onChange={set('student_name')} />
          </label>
        </div>
        <label>
          Tech stack
          <input value={form.tech_stack} onChange={set('tech_stack')} />
        </label>
        <label>
          Description
          <textarea rows={6} value={form.description} onChange={set('description')} required minLength={10} />
        </label>
        <label>
          Extra requirements
          <textarea rows={3} value={form.extra_requirements} onChange={set('extra_requirements')} />
        </label>
        {error && <div className="banner error">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary">Save</button>
        </div>
      </form>
    </div>
  )
}
