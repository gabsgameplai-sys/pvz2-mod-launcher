import { useState } from 'react'
import type {
  SenOperation,
  SenOperationVerification,
  SenProbeResult,
  SenRunResult,
  SenStatus
} from '@shared/models'

interface ExtractorPageProps {
  status: SenStatus
  operations: SenOperation[]
  onProbe: () => Promise<SenProbeResult>
  onRunRaw: (args: string[]) => Promise<SenRunResult>
  onRunBatch: (template: string[], files: string[], outDir: string) => Promise<SenRunResult[]>
  onIdentifyFormats: (files: string[]) => Promise<string[]>
  onVerify: (subcommands: string[]) => Promise<SenOperationVerification[]>
  onRefresh: () => Promise<void>
}

function splitArgs(value: string): string[] {
  return value.trim().split(/\s+/).filter(Boolean)
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
}

export function ExtractorPage(props: ExtractorPageProps): JSX.Element {
  const { status, operations } = props
  const [probe, setProbe] = useState<SenProbeResult | null>(null)
  const [verifications, setVerifications] = useState<SenOperationVerification[]>([])
  const [rawArgs, setRawArgs] = useState('')
  const [rawFile, setRawFile] = useState('')
  const [template, setTemplate] = useState('')
  const [filesInput, setFilesInput] = useState('')
  const [outDir, setOutDir] = useState('')
  const [results, setResults] = useState<SenRunResult[]>([])
  const [formats, setFormats] = useState<string[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(label: string, fn: () => Promise<unknown>): Promise<void> {
    setBusy(label)
    setError(null)
    try {
      await fn()
      await props.onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const lastResult = results.length > 0 ? results[results.length - 1] : null
  const invalid = results.filter((r) => !r.ok)

  return (
    <div className="page">
      <header className="page-head">
        <h1>Extractor</h1>
        <p className="muted">
          Integração com o SEN (binário real). Descubra capacidades com <code>sen --help</code> e
          execute comandos reais — sem comandos inventados.
        </p>
      </header>

      <section className="grid-3">
        <div className={'card status ' + (status.available ? 'ok' : 'warn')}>
          <div className="card-title">SEN</div>
          <div className="card-value">
            {!status.configured ? 'Não configurado' : status.available ? 'Disponível' : 'Caminho inválido'}
          </div>
          <div className="card-hint">{status.path ?? 'Configure em Settings → sen.exe'}</div>
        </div>
        <div className="card">
          <div className="card-title">Versão</div>
          <div className="card-value">{probe?.version ?? '—'}</div>
          <div className="card-hint">Obtida via <code>sen --version</code>.</div>
        </div>
        <div className="card">
          <div className="card-title">Subcomandos</div>
          <div className="card-value">{probe ? probe.subcommands.length : '—'}</div>
          <div className="card-hint">Detectados no <code>--help</code>.</div>
        </div>
      </section>

      <section className="panel form">
        <div className="form-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !status.configured}
            onClick={() =>
              void run('probe', async () => {
                const p = await props.onProbe()
                setProbe(p)
                setVerifications(await props.onVerify(p.subcommands))
              })
            }
          >
            Sondar SEN (--help)
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>

        {probe && probe.subcommands.length > 0 && (
          <div className="mod-tags">
            {probe.subcommands.map((s) => (
              <span key={s} className="tag">
                {s}
              </span>
            ))}
          </div>
        )}

        {probe && (
          <details>
            <summary className="muted">Saída de sen --help</summary>
            <pre className="pre">{probe.help}</pre>
          </details>
        )}
      </section>

      {operations.length > 0 && (
        <section className="panel">
          <h2>Operações do catálogo</h2>
          <p className="muted">
            Defina templates em <code>data/sen/operations.json</code>. Use <code>{'{{file}}'}</code>,{' '}
            <code>{'{{out}}'}</code> e <code>{'{{name}}'}</code>.
          </p>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Label</th>
                <th>Subcomando</th>
                <th>Verificado</th>
              </tr>
            </thead>
            <tbody>
              {operations.map((op) => {
                const v = verifications.find((x) => x.id === op.id)
                return (
                  <tr key={op.id}>
                    <td>{op.id}</td>
                    <td>{op.label}</td>
                    <td>
                      <code>{op.subcommand}</code>
                    </td>
                    <td>{v ? (v.verified ? '✅' : '⚠️ não verificado') : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      )}

      <section className="panel form">
        <h2>Executar comando (raw)</h2>
        <label className="field">
          <span>Argumentos (ex.: <code>unpack-scg {'{{file}}'} --out {'{{out}}'}</code>)</span>
          <input type="text" value={rawArgs} placeholder="sen &lt;args&gt;" onChange={(e) => setRawArgs(e.target.value)} />
        </label>
        <label className="field">
          <span>Arquivo de entrada (opcional, substitui {'{{file}}'})</span>
          <input type="text" value={rawFile} placeholder="D:\\assets\\arquivo.rton" onChange={(e) => setRawFile(e.target.value)} />
        </label>
        <div className="form-actions">
          <button
            type="button"
            className="btn"
            disabled={!!busy || !rawArgs.trim()}
            onClick={() =>
              void run('raw', async () => {
                const args = splitArgs(rawArgs).map((a) => (a === '{{file}}' && rawFile ? rawFile : a))
                setResults([await props.onRunRaw(args)])
              })
            }
          >
            Executar
          </button>
        </div>
        {lastResult && !results.some((r) => r.file) && (
          <div className="muted">
            exit {lastResult.exitCode} · {lastResult.durationMs}ms
            <details>
              <summary>stdout/stderr</summary>
              <pre className="pre">{lastResult.stdout || lastResult.stderr}</pre>
            </details>
          </div>
        )}
      </section>

      <section className="panel form">
        <h2>Processamento em lote</h2>
        <label className="field">
          <span>Template de argumentos</span>
          <input type="text" value={template} placeholder="{{file}} --out {{out}}" onChange={(e) => setTemplate(e.target.value)} />
        </label>
        <label className="field">
          <span>Arquivos (um por linha)</span>
          <textarea value={filesInput} rows={4} onChange={(e) => setFilesInput(e.target.value)} />
        </label>
        <label className="field">
          <span>Diretório de saída</span>
          <input type="text" value={outDir} placeholder="D:\\plant\\data\\gardenless\\Extracted" onChange={(e) => setOutDir(e.target.value)} />
        </label>
        <div className="form-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !template.trim() || !filesInput.trim()}
            onClick={() =>
              void run('batch', () => props.onRunBatch(splitArgs(template), splitLines(filesInput), outDir))
            }
          >
            Processar lote
          </button>
          <button
            type="button"
            className="btn"
            disabled={!!busy || !filesInput.trim()}
            onClick={() => void run('formats', async () => setFormats(await props.onIdentifyFormats(splitLines(filesInput))))}
          >
            Identificar formatos
          </button>
        </div>

        {formats.length > 0 && (
          <div className="mod-tags">
            {formats.map((f) => (
              <span key={f} className="tag">
                {f}
              </span>
            ))}
          </div>
        )}

        {results.some((r) => r.file) && (
          <>
            <p className="muted">
              {results.length} arquivo(s) · {invalid.length} inválido(s)
            </p>
            <table className="table">
              <thead>
                <tr>
                  <th>Arquivo</th>
                  <th>OK</th>
                  <th>Exit</th>
                  <th>Tempo</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={r.file ?? i} style={r.ok ? undefined : { color: 'var(--err)' }}>
                    <td>{r.file}</td>
                    <td>{r.ok ? '✅' : '❌'}</td>
                    <td>{r.exitCode}</td>
                    <td>{r.durationMs}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <p className="muted" style={{ fontSize: 12 }}>
        O SEN é GPL-3.0. Este launcher apenas invoca o binário que você instalar; não distribui
        arquivos protegidos nem implementa um extrator fictício.
      </p>
    </div>
  )
}