const EFFORT_LABEL = {
  low: 'Quick (low)',
  medium: 'Standard (medium)',
  high: 'Thorough (high)',
  xhigh: 'Extra thorough (xhigh)',
  max: 'Maximum (max)',
}

/** Default per-run options for a mode, from the server config. */
export function defaultOptions(config, mode) {
  return {
    model: config?.model_choices?.[0] || '',
    effort: config?.default_effort?.[mode] || '',
    web: false,
    mcp: false,
  }
}

/** Model / effort / web / MCP controls shared by the new-project form and the chat composer. */
export default function RunOptions({ config, value, onChange, disabled }) {
  if (!config) return null
  const set = (k, v) => onChange({ ...value, [k]: v })
  const models = config.model_choices || []
  return (
    <div className="run-options">
      {models.length > 1 && (
        <select
          className="select"
          value={value.model}
          disabled={disabled}
          onChange={(e) => set('model', e.target.value)}
          title="Model for this run"
        >
          {models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      )}
      <select
        className="select"
        value={value.effort}
        disabled={disabled}
        onChange={(e) => set('effort', e.target.value)}
        title="Effort: higher is more thorough and uses more tokens"
      >
        {(config.efforts || []).map((e) => (
          <option key={e} value={e}>
            {EFFORT_LABEL[e] || e}
          </option>
        ))}
      </select>
      {config.web_tools && (
        <label className="toggle" title="Allow web search for current package versions and docs (extra cost per search)">
          <input type="checkbox" checked={value.web} disabled={disabled} onChange={(e) => set('web', e.target.checked)} />
          Web search
        </label>
      )}
      {config.mcp_servers?.length > 0 && (
        <label className="toggle" title={`MCP connectors: ${config.mcp_servers.join(', ')}`}>
          <input type="checkbox" checked={value.mcp} disabled={disabled} onChange={(e) => set('mcp', e.target.checked)} />
          Connectors ({config.mcp_servers.length})
        </label>
      )}
    </div>
  )
}
