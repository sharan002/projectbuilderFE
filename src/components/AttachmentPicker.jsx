import { useRef } from 'react'
import { ATTACH_ACCEPT } from '../api'

/**
 * Lets the counsellor pick screenshots, PDFs or text files. Holds File objects locally;
 * the parent uploads them when the run starts.
 */
export default function AttachmentPicker({ files, onChange, disabled, maxFiles = 6, maxMb = 8, label = '📎 Attach' }) {
  const input = useRef(null)

  const add = (list) => {
    const next = [...files]
    const errors = []
    for (const f of list) {
      if (next.length >= maxFiles) {
        errors.push(`At most ${maxFiles} attachments.`)
        break
      }
      if (f.size > maxMb * 1024 * 1024) errors.push(`${f.name} is larger than ${maxMb} MB.`)
      else if (!next.some((x) => x.name === f.name && x.size === f.size)) next.push(f)
    }
    if (errors.length) alert(errors.join('\n'))
    onChange(next)
  }

  return (
    <div className="attachments">
      <button type="button" className="btn small" disabled={disabled} onClick={() => input.current?.click()}>
        {label}
      </button>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={ATTACH_ACCEPT}
        onChange={(e) => {
          add(Array.from(e.target.files || []))
          e.target.value = ''
        }}
      />
      {files.map((f, i) => (
        <span key={f.name + i} className="attachment-chip" title={`${(f.size / 1024).toFixed(0)} KB`}>
          {f.type.startsWith('image/') ? '🖼' : f.type === 'application/pdf' ? '📄' : '📝'} {f.name}
          <button type="button" className="link" disabled={disabled} onClick={() => onChange(files.filter((_, j) => j !== i))}>
            ✕
          </button>
        </span>
      ))}
    </div>
  )
}
