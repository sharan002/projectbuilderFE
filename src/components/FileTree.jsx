import { useMemo, useState } from 'react'

function buildTree(files) {
  const root = { name: '', children: {}, files: [] }
  for (const f of files) {
    const parts = f.path.split('/')
    let node = root
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i]
      node.children[key] ??= { name: key, path: parts.slice(0, i + 1).join('/'), children: {}, files: [] }
      node = node.children[key]
    }
    node.files.push({ ...f, name: parts[parts.length - 1] })
  }
  return root
}

function Folder({ node, depth, openPath, onOpen, collapsed, toggle, changed }) {
  const dirs = Object.values(node.children).sort((a, b) => a.name.localeCompare(b.name))
  const files = [...node.files].sort((a, b) => a.name.localeCompare(b.name))
  return (
    <>
      {dirs.map((d) => (
        <div key={d.path}>
          <button className="tree-row dir" style={{ paddingLeft: 8 + depth * 12 }} onClick={() => toggle(d.path)}>
            <span className="caret">{collapsed.has(d.path) ? '▸' : '▾'}</span> {d.name}
          </button>
          {!collapsed.has(d.path) && (
            <Folder
              node={d}
              depth={depth + 1}
              openPath={openPath}
              onOpen={onOpen}
              collapsed={collapsed}
              toggle={toggle}
              changed={changed}
            />
          )}
        </div>
      ))}
      {files.map((f) => (
        <button
          key={f.path}
          className={`tree-row file ${openPath === f.path ? 'active' : ''} ${changed.has(f.path) ? 'changed' : ''}`}
          style={{ paddingLeft: 20 + depth * 12 }}
          onClick={() => onOpen(f.path)}
          title={`${f.path} · ${f.size} bytes`}
        >
          {f.name}
        </button>
      ))}
    </>
  )
}

export default function FileTree({ files, openPath, onOpen, onNewFile, changed, disabled }) {
  const tree = useMemo(() => buildTree(files), [files])
  const [collapsed, setCollapsed] = useState(new Set())
  const toggle = (p) =>
    setCollapsed((s) => {
      const n = new Set(s)
      n.has(p) ? n.delete(p) : n.add(p)
      return n
    })

  return (
    <div className="tree">
      <div className="pane-head">
        <span>Files ({files.length})</span>
        <button className="link small" onClick={onNewFile} disabled={disabled} title="New file">
          + New
        </button>
      </div>
      <div className="tree-body">
        {files.length === 0 ? (
          <div className="muted small pad">Files will appear here as the AI writes them.</div>
        ) : (
          <Folder
            node={tree}
            depth={0}
            openPath={openPath}
            onOpen={onOpen}
            collapsed={collapsed}
            toggle={toggle}
            changed={changed}
          />
        )}
      </div>
    </div>
  )
}
