import { useState } from 'react'
import type { AppSettings } from '@shared/models'

interface SettingsPageProps {
  settings: AppSettings
  onSave: (patch: Partial<AppSettings>) => Promise<AppSettings>
}

export function SettingsPage({ settings, onSave }: SettingsPageProps): JSX.Element {
  const [form, setForm] = useState<AppSettings>(settings)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)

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
    </div>
  )
}