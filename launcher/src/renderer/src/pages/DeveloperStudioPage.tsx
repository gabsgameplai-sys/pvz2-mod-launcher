import { useEffect, useState } from 'react'
import { detectKind, formatJson, minifyJson } from '@core/studio/json'
import type { ModInfo, SenRunResult, StudioEntry } from '@shared/models'

interface DeveloperStudioPageProps {
  mods: ModInfo[]
  onListFiles: (uuid: string) => Promise<StudioEntry[]>
  onRead: (uuid: string, relative: string) => Promise<string>
  onWrite: (uuid: string, relative: string, content: string) => Promise<void>
  onListAssets: (uuid: string) => Promise<StudioEntry[]>
  onRunSenRaw: (args: string[]) => Promise<SenRunResult>
}

export function DeveloperStudioPage(props: DeveloperStudioPageProps): JSX.Element {
  const [uuid, setUuid] = useState<string>(props.mods[0]?.uuid ?? '')
  const [files, setFiles] = useState<StudioEntry[]>([])
  const [assets, setAssets] = useState<StudioEntry[]>([])
  const [tab, setTab] = useState<'files' | 'assets'>('files')
  const [current, setCurrent] = useState<string | null>(null)
  const [content, setContent] = useState('')
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [senArgs, setSenArgs] = useState('-method rton_to_json {{file}}')
  const [senOut, setSenOut] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    if (!uuid) return
    void Promise.all([props.onListFiles(uuid), props.onListAssets(uuid)]).then(([f, a]) => {
      if (!alive) return
      setFiles(f)
      setAssets(a)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uuid])

  async function open(rel: string): Promise<void> {
    setBusy('open')
    setError(null)
    try {
      const text = await props.onRead(uuid, rel)
      setCurrent(rel)
      setContent(text)
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  async function save(): Promise<void> {
    if (!current) return
    setBusy('save')
    setError(null)
    try {
      await props.onWrite(uuid, current, content)
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  function applyFormat(kind: 'format' | 'minify'): void {
    const res = kind === 'format' ? formatJson(content) : minifyJson(content)
    if (!res.ok || res.value === undefined) {
      setError(res.error ?? 'Falha ao processar JSON')
      return
    }
    setContent(res.value)
    setDirty(true)
    setError(null)
  }

  async function runSen(): Promise<void> {
    if (!current) return
    setBusy('sen')
    setError(null)
    setSenOut(null)
    try {
      const args = senArgs
        .split(/\s+/)
        .filter(Boolean)
        .map((a) => a.replace('{{file}}', current).replace('{{name}}', current))
      const res = await props.onRunSenRaw(args)
      setSenOut(`${res.ok ? 'OK' : 'ERRO'} (exit ${res.exitCode})\n${res.stdout}\n${res.stderr}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const kind = current ? detectKind(current) : 'other'
  const visible = tab === 'assets' ? assets : files

  return (
    <div className="page">
      <header className="page-head">
        <h1>Developer Studio</h1>
        <p className="muted">Edite scripts, JSON e assets de um mod. Alterações geram backup automático.</p>
      </header>

      <section className="panel form">
        <div className="form-actions" style={{ flexWrap: 'wrap' }}>
          <select value={uuid} onChange={(e) => setUuid(e.target.value)}>
            {props.mods.length === 0 && <option value="">Nenhum mod</option>}
            {props.mods.map((m) => (
              <option key={m.uuid} value={m.uuid}>
                {m.name} ({m.uuid})
              </option>
            ))}
          </select>
          <div className="tabs" style={{ borderBottom: 'none', paddingBottom: 0 }}>
            <button type="button" className={'tab' + (tab === 'files' ? ' active' : '')} onClick={() => setTab('files')}>
              Arquivos
            </button>
            <button type="button" className={'tab' + (tab === 'assets' ? ' active' : '')} onClick={() => setTab('assets')}>
              Assets
            </button>
          </div>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>
      </section>

      {tab === 'assets' ? (
        <section className="panel">
          <h2>Assets</h2>
          {assets.length === 0 ? (
            <p className="muted">Nenhum asset. Use o Extractor (SEN) para extrair do jogo.</p>
          ) : (
            <div className="mod-grid">
              {assets.map((a) => (
                <article key={a.path} className="card">
                  <div className="mod-head">
                    <h3>{a.path.split('/').pop()}</h3>
                    <span className="badge">{a.kind}</span>
                  </div>
                  <p className="muted">{a.path}</p>
                  <p className="muted">{(a.size / 1024).toFixed(1)} KB</p>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="studio">
          <aside className="panel studio-tree">
            <h2>Arquivos</h2>
            {visible.length === 0 ? (
              <p className="muted">Nenhum arquivo.</p>
            ) : (
              <ul className="log-list">
                {visible.map((f) => (
                  <li key={f.path}>
                    <button
                      type="button"
                      className={'tree-btn' + (current === f.path ? ' active' : '')}
                      onClick={() => void open(f.path)}
                    >
                      <span>{f.path}</span>
                      <span className="muted">{f.kind}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className="panel studio-editor">
            {current ? (
              <>
                <div className="mod-head">
                  <h2>{current}</h2>
                  <div className="form-actions">
                    {kind === 'json' && (
                      <>
                        <button type="button" className="btn" onClick={() => applyFormat('format')}>
                          Formatar
                        </button>
                        <button type="button" className="btn" onClick={() => applyFormat('minify')}>
                          Minificar
                        </button>
                      </>
                    )}
                    {kind === 'rton' && (
                      <button type="button" className="btn" disabled={!!busy} onClick={() => void runSen()}>
                        Converter via SEN
                      </button>
                    )}
                    <button type="button" className="btn primary" disabled={!!busy || !dirty} onClick={() => void save()}>
                      Salvar
                    </button>
                  </div>
                </div>
                {kind === 'rton' && (
                  <label className="field">
                    <span>Comando SEN (use {'{{file}}'})</span>
                    <input value={senArgs} onChange={(e) => setSenArgs(e.target.value)} />
                  </label>
                )}
                {senOut && <pre className="pre">{senOut}</pre>}
                <textarea
                  className="code-editor"
                  rows={22}
                  value={content}
                  spellCheck={false}
                  onChange={(e) => {
                    setContent(e.target.value)
                    setDirty(true)
                  }}
                />
                <p className="muted">
                  {dirty ? '● alterado' : 'salvo'} · {content.length} chars
                </p>
              </>
            ) : (
              <p className="muted">Selecione um arquivo à esquerda.</p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}