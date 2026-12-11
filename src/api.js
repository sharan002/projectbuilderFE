const BASE = '/api'

async function request(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    let msg = data?.detail ?? `Request failed (${res.status})`
    if (Array.isArray(msg)) msg = msg.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(', ')
    throw new Error(msg)
  }
  return data
}

export const api = {
  config: () => request('GET', '/config'),
  listProjects: () => request('GET', '/projects'),
  createProject: (body) => request('POST', '/projects', body),
  getProject: (id) => request('GET', `/projects/${id}`),
  updateProject: (id, body) => request('PATCH', `/projects/${id}`, body),
  deleteProject: (id) => request('DELETE', `/projects/${id}`),
  listFiles: (id) => request('GET', `/projects/${id}/files`),
  readFile: (id, path) => request('GET', `/projects/${id}/file?path=${encodeURIComponent(path)}`),
  writeFile: (id, path, content) => request('PUT', `/projects/${id}/file`, { path, content }),
  deleteFile: (id, path) => request('DELETE', `/projects/${id}/file?path=${encodeURIComponent(path)}`),
  messages: (id) => request('GET', `/projects/${id}/messages`),
  runs: (id) => request('GET', `/projects/${id}/runs`),
  startRun: (id, instruction, kind = 'edit') => request('POST', `/projects/${id}/runs`, { instruction, kind }),
  cancelRun: (runId) => request('POST', `/runs/${runId}/cancel`),
  versions: (id) => request('GET', `/projects/${id}/versions`),
  saveVersion: (id) => request('POST', `/projects/${id}/versions`),
  restoreVersion: (id, v) => request('POST', `/projects/${id}/versions/${v}/restore`),
  downloadUrl: (id) => `${BASE}/projects/${id}/download`,
  versionDownloadUrl: (id, v) => `${BASE}/projects/${id}/versions/${v}/download`,
  eventsUrl: (runId, after = 0) => `${BASE}/runs/${runId}/events?after=${after}`,
}

/** Subscribe to a run's activity stream. Returns an unsubscribe function. */
export function subscribeRun(runId, onEvent, onEnd) {
  let last = 0
  let closed = false
  let es = null
  const open = () => {
    es = new EventSource(api.eventsUrl(runId, last))
    es.onmessage = (msg) => {
      const ev = JSON.parse(msg.data)
      last = ev.seq
      onEvent(ev)
      if (ev.kind === 'done') {
        closed = true
        es.close()
        onEnd?.()
      }
    }
    es.addEventListener('end', () => {
      closed = true
      es.close()
      onEnd?.()
    })
    es.onerror = () => {
      es.close()
      if (!closed) setTimeout(() => !closed && open(), 1500)
    }
  }
  open()
  return () => {
    closed = true
    es?.close()
  }
}
