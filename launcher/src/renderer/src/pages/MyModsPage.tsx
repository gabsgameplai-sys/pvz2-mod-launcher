import { useEffect, useState } from 'react'
import type { BackupRecord, ModInfo, ModVersionRecord } from '@shared/models'

interface MyModsPageProps {
  mods: ModInfo[]
  backups: BackupRecord[]
  onImport: (path: string) => Promise<ModInfo>
  onInstall: (uuid: string) => Promise<ModInfo>
  onUninstall: (uuid: string) => Promise<ModInfo>
  onSetVersion: (uuid: string, version: string) => Promise<ModInfo>
  onListVersions: (uuid: string) => Promise<ModVersionRecord[]>
  onRestoreBackup: (id: number) => Promise<void>
  onRefresh: () => Promise<void>
}

export function MyModsPage(props: MyModsPageProps): JSX.Element {
  const { mods, backups } = props
  const [importPath, setImportPath] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [versions, setVersions] = useState<ModVersionRecord[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    if (selected) {
      void props.onListVersions(selected).then((v) => {
        if (alive) setVersions(v)
      })
    } else {
      setVersions([])
    }
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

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

  const current = mods.find((m) => m.uuid === selected) ?? null
  const currentBackups = backups.filter((b) => b.modUuid === selected)

  return (
    <div className="page">
      <header className="page-head">
        <h1>My Mods</h1>
        <p className="muted">Importe, instale e gerencie mods (pacotes pack.json do Gardenless).</p>
      </header>

      <section className="panel form">
        <label className="field">
          <span>Importar mod (arquivo .zip ou pasta com pack.json)</span>
          <input
            type="text"
            value={importPath}
            placeholder="D:\\mods\\meu-mod.zip  ou  D:\\mods\\meu-mod\\"
            onChange={(e) => setImportPath(e.target.value)}
          />
        </label>
        <div className="form-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !importPath.trim()}
            onClick={() => void run('import', () => props.onImport(importPath))}
          >
            Importar
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>
      </section>

      {mods.length === 0 ? (
        <div className="panel empty">
          <p>Nenhum mod importado ainda.</p>
          <p className="muted">Importe um .zip ou pasta acima para começar.</p>
        </div>
      ) : (
        <section className="mod-grid">
          {mods.map((m) => (
            <article
              key={m.uuid}
              className={'card mod-card' + (selected === m.uuid ? ' selected' : '')}
              onClick={() => setSelected(m.uuid)}
            >
              <div className="mod-head">
                <h3>{m.name}</h3>
                <span className={'badge ' + (m.installed ? 'on' : 'off')}>
                  {m.installed ? 'instalado' : 'disponível'}
                </span>
              </div>
              <p className="muted">
                {m.uuid} · v{m.version}
              </p>
              {m.author && <p className="muted">por {m.author}</p>}
              <div className="mod-tags">
                {m.formats.slice(0, 5).map((f) => (
                  <span key={f} className="tag">
                    {f}
                  </span>
                ))}
              </div>
              {m.missingDeps.length > 0 && (
                <p style={{ color: 'var(--warn)' }}>Faltam deps: {m.missingDeps.join(', ')}</p>
              )}
              {!m.compat.ok && <p style={{ color: 'var(--err)' }}>{m.compat.reason}</p>}
            </article>
          ))}
        </section>
      )}

      {current && (
        <section className="panel">
          <div className="mod-head">
            <h2>{current.name}</h2>
            <div className="form-actions">
              {current.installed ? (
                <button
                  type="button"
                  className="btn"
                  disabled={!!busy}
                  onClick={() => void run('uninstall', () => props.onUninstall(current.uuid))}
                >
                  Desinstalar
                </button>
              ) : (
                <button
                  type="button"
                  className="btn primary"
                  disabled={!!busy}
                  onClick={() => void run('install', () => props.onInstall(current.uuid))}
                >
                  Instalar
                </button>
              )}
            </div>
          </div>

          {current.description && <p>{current.description}</p>}
          <p className="muted">
            Compatibilidade: {current.compat.ok ? '✅' : '⚠️'} {current.compat.reason}
          </p>
          {current.depends.length > 0 && (
            <p className="muted">
              Dependências: {current.depends.join(', ')}{' '}
              {current.missingDeps.length > 0 ? `(faltam: ${current.missingDeps.join(', ')})` : '(OK)'}
            </p>
          )}
          {current.requiredFeatures.length > 0 && (
            <p className="muted">Recursos necessários: {current.requiredFeatures.join(', ')}</p>
          )}

          <div className="form-actions" style={{ marginTop: 12 }}>
            <span className="muted">Versão:</span>
            <select
              value={current.activeVersion ?? current.version}
              disabled={!!busy || versions.length === 0}
              onChange={(e) => void run('version', () => props.onSetVersion(current.uuid, e.target.value))}
            >
              {versions.map((v) => (
                <option key={v.version + v.importedAt} value={v.version}>
                  {v.version}
                  {v.active ? ' (ativa)' : ''}
                </option>
              ))}
            </select>
          </div>

          <h3 style={{ marginTop: 18 }}>Backups</h3>
          {currentBackups.length === 0 ? (
            <p className="muted">Nenhum backup para este mod.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tipo</th>
                  <th>Versão</th>
                  <th>Motivo</th>
                  <th>Data</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {currentBackups.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td>
                    <td>{b.kind}</td>
                    <td>{b.version ?? '—'}</td>
                    <td>{b.reason}</td>
                    <td>{new Date(b.createdAt).toLocaleString()}</td>
                    <td>
                      <button
                        type="button"
                        className="btn"
                        disabled={!!busy}
                        onClick={() => void run('restore', () => props.onRestoreBackup(b.id))}
                      >
                        Restaurar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  )
}