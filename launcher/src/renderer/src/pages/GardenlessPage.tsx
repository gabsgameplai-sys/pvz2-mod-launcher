import { useState } from 'react'
import type {
  GardenlessProgress,
  GardenlessStatus,
  GardenlessVersionRecord
} from '@shared/models'

interface GardenlessPageProps {
  status: GardenlessStatus
  versions: GardenlessVersionRecord[]
  progress: GardenlessProgress | null
  onDetect: (path?: string) => Promise<GardenlessStatus>
  onImport: (path?: string) => Promise<GardenlessStatus>
  onValidate: () => Promise<GardenlessStatus>
  onSetPath: (path: string) => Promise<GardenlessStatus>
  onSetExpected: (sum: string) => Promise<GardenlessStatus>
  onRefreshVersions: () => Promise<void>
}

function short(value: string | null, size = 10): string {
  if (!value) return '—'
  const n = value.replace(/[^a-f0-9]/gi, '').toLowerCase()
  return n.length > size * 2 ? `${n.slice(0, size)}…${n.slice(-size)}` : n
}

const PHASE_LABEL: Record<GardenlessProgress['phase'], string> = {
  detect: 'Detectando',
  copy: 'Copiando',
  hash: 'Calculando hash',
  validate: 'Validando'
}

export function GardenlessPage(props: GardenlessPageProps): JSX.Element {
  const { status, versions, progress } = props
  const [path, setPath] = useState(status.path ?? '')
  const [expected, setExpected] = useState(status.expectedSha256 ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(label: string, fn: () => Promise<unknown>): Promise<void> {
    setBusy(label)
    setError(null)
    try {
      await fn()
      await props.onRefreshVersions()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const pct = progress && progress.total > 0 ? Math.floor((progress.received / progress.total) * 100) : 0

  return (
    <div className="page">
      <header className="page-head">
        <h1>Gardenless</h1>
        <p className="muted">
          Detecte, importe e valide os arquivos brutos do Gardenless fornecidos por você.
        </p>
      </header>

      <section className="grid-3">
        <div className={'card status ' + (status.valid ? 'ok' : 'warn')}>
          <div className="card-title">Status</div>
          <div className="card-value">{status.detected ? (status.valid ? 'Válido' : 'Detectado') : 'Não detectado'}</div>
          <div className="card-hint">Versão {status.version ?? '—'}</div>
        </div>
        <div className="card">
          <div className="card-title">Diretório de dados</div>
          <div className="card-value" style={{ fontSize: 14 }}>
            {status.dataDir ?? '—'}
          </div>
          <div className="card-hint">Onde ficam packs/, patches/ (GP-Next).</div>
        </div>
        <div className="card">
          <div className="card-title">SHA-256</div>
          <div className="card-value" style={{ fontSize: 14, fontFamily: 'monospace' }}>
            {short(status.sha256, 12)}
          </div>
          <div className="card-hint">
            {status.checkedAt ? `Verificado ${new Date(status.checkedAt).toLocaleString()}` : 'Ainda não validado'}
          </div>
        </div>
      </section>

      <section className="panel form">
        <label className="field">
          <span>Caminho do executável (pvzge.exe)</span>
          <input
            type="text"
            value={path}
            placeholder="D:\\plant\\pvzge-0.16.31.exe"
            onChange={(e) => setPath(e.target.value)}
          />
        </label>

        <div className="form-actions" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={!!busy} onClick={() => void run('detect', () => props.onDetect(path))}>
            Detectar
          </button>
          <button type="button" className="btn primary" disabled={!!busy} onClick={() => void run('import', () => props.onImport(path))}>
            Importar (Raw/)
          </button>
          <button type="button" className="btn" disabled={!!busy} onClick={() => void run('validate', () => props.onValidate())}>
            Validar integridade
          </button>
          <button type="button" className="btn" disabled={!!busy} onClick={() => void run('path', () => props.onSetPath(path))}>
            Definir caminho
          </button>
        </div>

        {busy && <span className="muted">Processando: {busy}…</span>}
        {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
      </section>

      {progress && (
        <section className="panel">
          <div className="progress-head">
            <strong>{PHASE_LABEL[progress.phase]}</strong>
            <span className="muted">
              {pct}% · {(progress.received / 1048576).toFixed(1)} / {(progress.total / 1048576).toFixed(1)} MB
            </span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
        </section>
      )}

      <section className="panel form">
        <label className="field">
          <span>Checksum SHA-256 esperado (opcional, publicado pelo autor)</span>
          <input
            type="text"
            value={expected}
            placeholder="cole o SHA-256 oficial para validar a procedência"
            onChange={(e) => setExpected(e.target.value)}
          />
        </label>
        <div className="form-actions">
          <button type="button" className="btn" disabled={!!busy} onClick={() => void run('expected', () => props.onSetExpected(expected))}>
            Definir checksum esperado
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>Versões importadas</h2>
        {versions.length === 0 ? (
          <p className="muted">Nenhuma versão importada ainda.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Versão</th>
                <th>Ativa</th>
                <th>SHA-256</th>
                <th>Importado em</th>
              </tr>
            </thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.version + v.importedAt}>
                  <td>v{v.version}</td>
                  <td>{v.active ? '✅' : ''}</td>
                  <td style={{ fontFamily: 'monospace' }}>{short(v.sha256, 8)}</td>
                  <td>{new Date(v.importedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="muted" style={{ fontSize: 12 }}>
        Não redistribua arquivos protegidos sem autorização. O launcher apenas gerencia os arquivos
        que você fornece localmente.
      </p>
    </div>
  )
}