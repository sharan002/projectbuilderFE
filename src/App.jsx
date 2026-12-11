import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import Sidebar from './components/Sidebar'
import NewProjectForm from './components/NewProjectForm'
import ProjectView from './components/ProjectView'

function readHash() {
  const m = window.location.hash.match(/^#\/project\/(\w+)/)
  return m ? m[1] : null
}

export default function App() {
  const [projects, setProjects] = useState([])
  const [selectedId, setSelectedId] = useState(readHash())
  const [config, setConfig] = useState(null)
  const [error, setError] = useState('')

  const refreshProjects = useCallback(async () => {
    try {
      setProjects(await api.listProjects())
      setError('')
    } catch (e) {
      setError(`Cannot reach the backend: ${e.message}`)
    }
  }, [])

  useEffect(() => {
    refreshProjects()
    api.config().then(setConfig).catch(() => {})
    const t = setInterval(refreshProjects, 8000)
    const onHash = () => setSelectedId(readHash())
    window.addEventListener('hashchange', onHash)
    return () => {
      clearInterval(t)
      window.removeEventListener('hashchange', onHash)
    }
  }, [refreshProjects])

  const select = (id) => {
    window.location.hash = id ? `#/project/${id}` : '#/new'
    setSelectedId(id)
  }

  return (
    <div className="app">
      <Sidebar projects={projects} selectedId={selectedId} onSelect={select} onNew={() => select(null)} />
      <main className="main">
        {config && !config.api_key_configured && (
          <div className="banner warn">
            ANTHROPIC_API_KEY is not set on the server. Add it to the <code>.env</code> file and restart with{' '}
            <code>docker compose up -d</code>.
          </div>
        )}
        {error && <div className="banner error">{error}</div>}
        {selectedId ? (
          <ProjectView
            key={selectedId}
            projectId={selectedId}
            config={config}
            onChanged={refreshProjects}
            onDeleted={() => {
              select(null)
              refreshProjects()
            }}
          />
        ) : (
          <NewProjectForm
            config={config}
            onCreated={(project) => {
              refreshProjects()
              select(project.id)
            }}
          />
        )}
      </main>
    </div>
  )
}
