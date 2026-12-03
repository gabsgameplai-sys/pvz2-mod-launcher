import { useState } from 'react'
import type { AppSettings, Diagnostics, SnapshotRecord } from '@shared/models'

interface SettingsPageProps {
  settings: AppSettings
  onSave: (patch: Partial<AppSettings>) => Promise<AppSettings>
  snapshots: SnapshotRecord[]
  diagnostics: Diagnostics | null
  onCreateSnapshot: (label?: string) => Promise<SnapshotRecord>
  onRestoreSnapshot: (id: number) => Promise<void>
  onDeleteSnapshot: (id: number) => Promise<void>
  onRefreshRecovery: () => Promise<void>
}

export function SettingsPage(props: SettingsPageProps): JSX.Element {
  const { settings, onSave } = props
  const [form, setForm] = useState<AppSettings>(settings)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [label, setLabel] = useState('')

  function update<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
    setForm((f) => ({ ...f, [key]: value }))
  }

  async function save(): Promise<void> {
    setSaving(true)
    try {
      const next = await onSave({
        theme: form.theme,
        gardenlessPath: form.gardenlessPath,
        senPath: form.senPath,
        gpNextVersion: form.gpNextVersion,
        dataRoot: form.dataRoot,
        reduceMotion: form.reduceMotion
      })
      setForm(next)
      setSavedAt(new Date().toLocaleTimeString())
    } finally {
      setSaving(false)
    }
  }

  async function recovery(label: string, fn: () => Promise<unknown>): Promise<void> {
    setBusy(label)
    setError(null)
    try {
      await fn()
      await props.onRefreshRecovery()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Settings</h1>
        <p className="muted">Preferências persistidas no banco local (SQLite).</p>
      </header>

      <section className="panel form">
        <label className="field">
          <span>Tema</span>
          <select
            value={form.theme}
            onChange={(e) => update('theme', e.target.value as AppSettings['theme'])}
          >
            <option value="dark">Escuro</option>
            <option value="light">Claro</option>
          </select>
        </label>

        <label className="field">
          <span>Caminho do Gardenless (pvzge.exe)</span>
          <input
            type="text"
            value={form.gardenlessPath ?? ''}
            placeholder="D:\\plant\\pvzge-0.16.31.exe"
            onChange={(e) => update('gardenlessPath', e.target.value || null)}
          />
        </label>

        <label className="field">
          <span>Caminho do SEN (sen.exe)</span>
          <input
            type="text"
            value={form.senPath ?? ''}
            placeholder="C:\\Sen\\sen.exe"
            onChange={(e) => update('senPath', e.target.value || null)}
          />
        </label>

        <label className="field">
          <span>Versão do GP-Next instalado (para checar compatibilidade dos mods)</span>
          <input
            type="text"
            value={form.gpNextVersion ?? ''}
            placeholder="ex.: 1.5.2"
            onChange={(e) => update('gpNextVersion', e.target.value || null)}
          />
        </label>

        <label className="field">
          <span>Diretório de dados do launcher</span>
          <input
            type="text"
            value={form.dataRoot}
            placeholder="D:\\plant\\data"
            onChange={(e) => update('dataRoot', e.target.value)}
          />
        </label>

        <label className="field checkbox">
          <input
            type="checkbox"
            checked={form.reduceMotion}
            onChange={(e) => update('reduceMotion', e.target.checked)}
          />
          <span>Reduzir animações</span>
        </label>

        <div className="form-actions">
          <button type="button" className="btn primary" onClick={() => void save()} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
          {savedAt && <span className="saved">Salvo às {savedAt}</span>}
        </div>
      </section>

      <section className="panel form">
        <h2>Segurança &amp; Recuperação</h2>
        <p className="muted">
          Snapshots copiam o banco local (launcher.db). Restaurar exige reiniciar o launcher.
        </p>

        {props.diagnostics && (
          <div className="grid-3">
            <div className="card">
              <div className="card-title">Mods</div>
              <div className="card-value">{props.diagnostics.counts.mods}</div>
            </div>
            <div className="card">
              <div className="card-title">Perfis</div>
              <div className="card-value">{props.diagnostics.counts.profiles}</div>
            </div>
            <div className="card">
              <div className="card-title">Snapshots</div>
              <div className="card-value">{props.diagnostics.counts.snapshots}</div>
            </div>
          </div>
        )}

        <div className="form-actions">
          <input
            type="text"
            placeholder="Rótulo (opcional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <button
            type="button"
            className="btn primary"
            disabled={!!busy}
            onClick={() => void recovery('snapshot', () => props.onCreateSnapshot(label || undefined))}
          >
            Criar snapshot
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>

        {props.snapshots.length === 0 ? (
          <p className="muted">Nenhum snapshot.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Rótulo</th>
                <th>Data</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {props.snapshots.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{s.label ?? '—'}</td>
                  <td>{new Date(s.createdAt).toLocaleString()}</td>
                  <td>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn"
                        disabled={!!busy}
                        onClick={() => void recovery('restore', () => props.onRestoreSnapshot(s.id))}
                      >
                        Restaurar
                      </button>
                      <button
                        type="button"
                        className="btn"
                        disabled={!!busy}
                        onClick={() => void recovery('delete', () => props.onDeleteSnapshot(s.id))}
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}