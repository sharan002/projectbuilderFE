import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import ChangesModal from './ChangesModal'
import ChatPanel from './ChatPanel'
import CodeEditor from './CodeEditor'
import DetailsModal from './DetailsModal'
import FileTree from './FileTree'
import VersionsMenu from './VersionsMenu'
import { STATUS_LABEL } from './Sidebar'
import { useCanDownload } from '../counsellor/me.js'

export default function ProjectView({ projectId, config, onChanged, onDeleted, headerExtra }) {
  const canDownload = useCanDownload()
  const [changesVersion, setChangesVersion] = useState(null)
  const [project, setProject] = useState(null)
  const [files, setFiles] = useState([])
  const [messages, setMessages] = useState([])
  const [runs, setRuns] = useState([])
  const [openPath, setOpenPath] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [changed, setChanged] = useState(new Set())
  const [showDetails, setShowDetails] = useState(false)
  const [loadError, setLoadError] = useState('')
  const openPathRef = useRef(openPath)
  openPathRef.current = openPath
  const fileTimer = useRef(null)

  const refreshFiles = useCallback(async () => {
    const list = await api.listFiles(projectId)
    setFiles(list)
    setOpenPath((cur) => {
      if (cur && list.some((f) => f.path === cur)) return cur
      return list.find((f) => f.path.toLowerCase() === 'readme.md')?.path ?? null
    })
  }, [projectId])

  const loadAll = useCallback(async () => {
    try {
      const [p, m, r] = await Promise.all([api.getProject(projectId), api.messages(projectId), api.runs(projectId)])
      setProject(p)
      setMessages(m)
      setRuns(r)
      await refreshFiles()
      setLoadError('')
    } catch (e) {
      setLoadError(e.message)
    }
  }, [projectId, refreshFiles])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // Safety net: if the live stream drops, notice when the run ends.
  useEffect(() => {
    if (!project?.active_run_id) return
    const t = setInterval(async () => {
      const p = await api.getProject(projectId).catch(() => null)
      if (p && !p.active_run_id) {
        loadAll()
        onChanged()
      }
    }, 6000)
    return () => clearInterval(t)
  }, [project?.active_run_id, projectId, loadAll, onChanged])

  const onLiveEvent = useCallback(
    (ev) => {
      if (ev.kind === 'file') {
        setChanged((s) => new Set(s).add(ev.data.path))
        if (ev.data.path === openPathRef.current) setReloadKey((k) => k + 1)
        clearTimeout(fileTimer.current)
        fileTimer.current = setTimeout(() => refreshFiles().catch(() => {}), 500)
      } else if (ev.kind === 'done') {
        setTimeout(() => {
          loadAll()
          onChanged()
          setReloadKey((k) => k + 1)
        }, 300)
      }
    },
    [refreshFiles, loadAll, onChanged],
  )

  const runsById = useMemo(() => Object.fromEntries(runs.map((r) => [r.id, r])), [runs])

  if (loadError && !project) return <div className="banner error">{loadError}</div>
  if (!project) return <div className="muted pad">Loading…</div>

  const busy = !!project.active_run_id

  const startRun = async (instruction, kind, options = {}) => {
    setChanged(new Set())
    await api.startRun(projectId, instruction, kind, options)
    await loadAll()
    onChanged()
  }

  const runOptions = (run) => ({ model: run.model, effort: run.effort, web: !!run.web, mcp: !!run.mcp })

  /** From the chat box. The AI decides whether the message needs a change or a reply. */
  const start = async (text, options, files = []) => {
    const attachment_ids = []
    for (const f of files) attachment_ids.push((await api.uploadAttachment(projectId, f, 'message')).id)
    await startRun(text, 'chat', { ...options, attachment_ids })
  }

  const retry = (run) =>
    startRun(run.instruction || '', run.kind, { ...runOptions(run), approved_plan: run.approved_plan || '' })
  const cancel = () => api.cancelRun(project.active_run_id).catch(() => {})

  const remove = async () => {
    if (!window.confirm(`Delete "${project.title}" and all its versions? This cannot be undone.`)) return
    await api.deleteProject(projectId)
    onDeleted()
  }

  const newFile = async () => {
    const path = window.prompt('New file path (e.g. backend/app/utils.py):')
    if (!path) return
    try {
      await api.writeFile(projectId, path, '')
      await refreshFiles()
      setOpenPath(path.replace(/\\/g, '/').replace(/^\.\//, ''))
      loadAll()
    } catch (e) {
      alert(e.message)
    }
  }

  const saveVersion = async () => {
    await api.saveVersion(projectId)
    loadAll()
    onChanged()
  }

  return (
    <div className="project">
      <header className="project-head">
        <div className="project-head-info">
          <h1>{project.title}</h1>
          <div className="meta">
            <span className={`status ${project.status}`}>{STATUS_LABEL[project.status] || project.status}</span>
            {project.current_version ? <span className="tag">v{project.current_version}</span> : null}
            {project.dirty && <span className="tag warn">unsaved manual edits</span>}
            <span className="muted small">{project.tech_stack}</span>
            {project.student_name && <span className="muted small">· {project.student_name}</span>}
          </div>
        </div>
        <div className="project-actions">
          {project.dirty && !busy && (
            <button className="btn" onClick={saveVersion} title="Snapshot your manual edits as a new version">
              Save as version
            </button>
          )}
          <VersionsMenu
            projectId={projectId}
            refreshKey={project.current_version}
            disabled={busy}
            onRestored={loadAll}
            onViewChanges={setChangesVersion}
          />
          {headerExtra?.(project)}
          <button className="btn" onClick={() => setShowDetails(true)}>
            Details
          </button>
          {canDownload && (
            <a
              className={`btn primary ${files.length ? '' : 'disabled'}`}
              href={files.length ? api.downloadUrl(projectId) : undefined}
              title="Download the latest files as a ZIP"
            >
              ⬇ Download ZIP
            </a>
          )}
          <button className="btn ghost danger" onClick={remove} title="Delete project">
            🗑
          </button>
        </div>
      </header>

      <div className="workspace">
        <ChatPanel
          project={project}
          config={config}
          messages={messages}
          runsById={runsById}
          activeRunId={project.active_run_id}
          onStart={start}
          onCancel={cancel}
          onRetry={retry}
          onViewChanges={setChangesVersion}
          onLiveEvent={onLiveEvent}
        />
        <FileTree
          files={files}
          openPath={openPath}
          onOpen={setOpenPath}
          onNewFile={newFile}
          changed={changed}
          disabled={busy}
        />
        <CodeEditor
          projectId={projectId}
          path={openPath}
          reloadKey={reloadKey}
          readOnly={busy}
          onSaved={() => loadAll()}
          onDeleted={() => {
            setOpenPath(null)
            loadAll()
          }}
        />
      </div>

      {changesVersion && (
        <ChangesModal projectId={projectId} version={changesVersion} onClose={() => setChangesVersion(null)} />
      )}

      {showDetails && (
        <DetailsModal
          project={project}
          onClose={() => setShowDetails(false)}
          onSaved={() => {
            setShowDetails(false)
            loadAll()
            onChanged()
          }}
        />
      )}
    </div>
  )
}
