import { useEffect, useState } from 'react'
import type { CompatibilityReport, DevDashboard, ModInfo } from '@shared/models'

interface DeveloperPageProps {
  dashboard: DevDashboard
  mods: ModInfo[]
  onRunTest: () => Promise<CompatibilityReport>
  onGetFiles: (uuid: string) => Promise<string[]>
  onReload: () => Promise<void>
  onRefresh: () => Promise<void>
}

export function DeveloperPage(props: DeveloperPageProps): JSX.Element {
  const { dashboard, mods } = props
  const { report, testRuns } = dashboard
  const [selected, setSelected] = useState<string | null>(null)
  const [files, setFiles] = useState<string[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    if (selected) {
      void props.onGetFiles(selected).then((f) => {
        if (alive) setFiles(f)
      })
    } else {
      setFiles([])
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

  const enabledMods = mods.filter((m) => report.profile.enabledMods.includes(m.uuid))

  return (
    <div className="page">
      <header className="page-head">
        <h1>Developer Build</h1>
        <p className="muted">
          Dashboard de debug, teste de compatibilidade e conflitos de arquivos do perfil ativo.
        </p>
      </header>

      <section className="grid-3">
        <div className={'card status ' + (report.ok ? 'ok' : 'warn')}>
          <div className="card-title">Perfil</div>
          <div className="card-value">{report.profile.name}</div>
          <div className="card-hint">{report.mods.length} mod(s) ativo(s)</div>
        </div>
        <div className="card">
          <div className="card-title">Conflitos</div>
          <div className="card-value">{report.conflicts.length}</div>
          <div className="card-hint">arquivos em mais de um mod</div>
        </div>
        <div className="card">
          <div className="card-title">Resultado</div>
          <div className="card-value">{report.ok ? 'OK' : 'Atenção'}</div>
          <div className="card-hint">{report.summary}</div>
        </div>
      </section>

      <section className="panel form">
        <div className="form-actions">
          <button
            type="button"
            className="btn primary"
            disabled={!!busy}
            onClick={() => void run('test', () => props.onRunTest())}
          >
            Executar teste de compatibilidade
          </button>
          <button
            type="button"
            className="btn"
            disabled={!!busy}
            onClick={() => void run('reload', () => props.onReload())}
          >
            Recarregar recursos
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>
      </section>

      <section className="panel">
        <h2>Compatibilidade dos mods ativos</h2>
        {report.mods.length === 0 ? (
          <p className="muted">Nenhum mod ativo no perfil.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Mod</th>
                <th>Versão</th>
                <th>Instalado</th>
                <th>Deps ausentes</th>
                <th>GP-Next</th>
                <th>Features</th>
              </tr>
            </thead>
            <tbody>
              {report.mods.map((m) => (
                <tr key={m.uuid}>
                  <td>{m.name}</td>
                  <td>v{m.version}</td>
                  <td>{m.installed ? '✅' : '❌'}</td>
                  <td style={m.missingDeps.length ? { color: 'var(--warn)' } : undefined}>
                    {m.missingDeps.join(', ') || '—'}
                  </td>
                  <td style={!m.compat.ok ? { color: 'var(--err)' } : undefined}>{m.compat.reason}</td>
                  <td>{m.requiredFeatures.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Conflitos de arquivos</h2>
        {report.conflicts.length === 0 ? (
          <p className="muted">Sem conflitos entre os mods ativos.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Arquivo</th>
                <th>Mods</th>
              </tr>
            </thead>
            <tbody>
              {report.conflicts.map((c) => (
                <tr key={c.file} style={{ color: 'var(--err)' }}>
                  <td style={{ fontFamily: 'monospace' }}>{c.file}</td>
                  <td>{c.uuids.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Arquivos modificados</h2>
        <label className="field" style={{ maxWidth: 420 }}>
          <span>Mod</span>
          <select value={selected ?? ''} onChange={(e) => setSelected(e.target.value || null)}>
            <option value="">Selecione…</option>
            {enabledMods.map((m) => (
              <option key={m.uuid} value={m.uuid}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        {selected &&
          (files.length === 0 ? (
            <p className="muted">Sem arquivos extraídos.</p>
          ) : (
            <ul className="bullets" style={{ fontFamily: 'monospace' }}>
              {files.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          ))}
      </section>

      <section className="panel">
        <h2>Histórico de testes</h2>
        {testRuns.length === 0 ? (
          <p className="muted">Nenhum teste executado.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Data</th>
                <th>OK</th>
                <th>Resumo</th>
              </tr>
            </thead>
            <tbody>
              {testRuns.map((t) => (
                <tr key={t.id}>
                  <td>{t.id}</td>
                  <td>{new Date(t.ts).toLocaleString()}</td>
                  <td>{t.ok ? '✅' : '⚠️'}</td>
                  <td>{t.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <p className="muted" style={{ fontSize: 12 }}>
        A recarga de recursos é feita dentro do GP-Next (F9). O launcher não a dispara remotamente.
      </p>
    </div>
  )
}