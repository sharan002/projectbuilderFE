import { useCallback, useEffect, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api.js'
import NewProjectForm from '../components/NewProjectForm.jsx'
import ProjectView from '../components/ProjectView.jsx'
import Sidebar from '../components/Sidebar.jsx'

// The project builder: build a project from a brief, chat to change it, download ZIPs.
export default function Builder() {
  return (
    <Routes>
      <Route index element={<BuilderLayout />} />
      <Route path=":projectId" element={<BuilderLayout />} />
    </Routes>
  )
}

function BuilderLayout() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [projects, setProjects] = useState([])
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
    return () => clearInterval(t)
  }, [refreshProjects])

  const select = (id) => navigate(id ? `/counsellor/builder/${id}` : '/counsellor/builder')

  const headerExtra = (project) =>
    project.team_id ? (
      <Link className="btn" to={`/counsellor/teams/${project.team_id}`} title="This is a team's own copy">Team page</Link>
    ) : project.current_version ? (
      <Link className="btn" to={`/counsellor/catalogue?from=${project.id}`} title="List this project for students to choose">
        Add to catalogue
      </Link>
    ) : null

  return (
    <div className="builder">
      <div className="b-app">
        <Sidebar projects={projects} selectedId={projectId} onSelect={select} onNew={() => select(null)} />
        <main className="b-main">
          {config && !config.api_key_configured && (
            <div className="banner warn">
              The build service key is not set on the server. Add it to the <code>.env</code> file and restart with{' '}
              <code>docker compose up -d</code>.
            </div>
          )}
          {error && <div className="banner error">{error}</div>}
          {projectId ? (
            <ProjectView
              key={projectId}
              projectId={projectId}
              config={config}
              headerExtra={headerExtra}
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
    </div>
  )
}
