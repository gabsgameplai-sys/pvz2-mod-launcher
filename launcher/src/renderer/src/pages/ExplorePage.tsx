import { useState } from 'react'
import type { ModInfo, PlayerStatus, Profile } from '@shared/models'

interface ExplorePageProps {
  mods: ModInfo[]
  profiles: Profile[]
  status: PlayerStatus
  onPrepare: (uuid: string) => Promise<Profile>
  onToggle: (uuid: string, enabled: boolean) => Promise<Profile>
  onLaunch: () => Promise<void>
  onCreateProfile: (name: string) => Promise<Profile>
  onSetActive: (id: number) => Promise<Profile>
  onRefresh: () => Promise<void>
}

export function ExplorePage(props: ExplorePageProps): JSX.Element {
  const { mods, profiles, status } = props
  const [search, setSearch] = useState('')
  const [newProfile, setNewProfile] = useState('')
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

  const enabled = new Set(status.profile.enabledMods)
  const filtered = mods.filter((m) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      m.name.toLowerCase().includes(q) ||
      m.uuid.toLowerCase().includes(q) ||
      (m.author ?? '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="page">
      <header className="page-head">
        <h1>Explore Mods</h1>
        <p className="muted">
          Explore, prepare e ative mods no perfil atual. Só os mods ativos do perfil são carregados.
        </p>
      </header>

      <section className="panel">
        <div className="profile-bar">
          <label className="field" style={{ minWidth: 220 }}>
            <span>Perfil ativo</span>
            <select
              value={status.profile.id}
              disabled={!!busy}
              onChange={(e) => void run('profile', () => props.onSetActive(Number(e.target.value)))}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.isActive ? ' (ativo)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="field" style={{ flex: 1 }}>
            <span>Novo perfil</span>
            <input
              type="text"
              value={newProfile}
              placeholder="ex.: Testes A"
              onChange={(e) => setNewProfile(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn"
            disabled={!!busy || !newProfile.trim()}
            onClick={() => void run('create', () => props.onCreateProfile(newProfile))}
          >
            Criar
          </button>

          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !status.canRun}
            onClick={() => void run('launch', () => props.onLaunch())}
          >
            ▶ Executar Gardenless
          </button>
        </div>
        <p className="muted" style={{ marginTop: 10 }}>
          Gardenless: {status.gardenless.detected ? `v${status.gardenless.version ?? '?'}` : 'não detectado'}{' '}
          · {enabled.size} mod(s) ativo(s) neste perfil
          {status.canRun ? '' : ' · configure o pvzge.exe em Settings para executar'}
        </p>
        {busy && <span className="muted">Processando: {busy}…</span>}
        {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
      </section>

      <section className="panel form">
        <label className="field">
          <span>Buscar</span>
          <input
            type="text"
            value={search}
            placeholder="nome, id ou autor"
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </section>

      {filtered.length === 0 ? (
        <div className="panel empty">
          <p>Nenhum mod encontrado.</p>
          <p className="muted">Importe mods na aba “My Mods”.</p>
        </div>
      ) : (
        <section className="mod-grid">
          {filtered.map((m) => {
            const isEnabled = enabled.has(m.uuid)
            const missing = m.missingDeps
            return (
              <article key={m.uuid} className={'card mod-card' + (isEnabled ? ' selected' : '')}>
                <div className="mod-head">
                  <h3>{m.name}</h3>
                  <span className={'badge ' + (isEnabled ? 'on' : 'off')}>
                    {isEnabled ? 'ativo' : 'inativo'}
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
                {missing.length > 0 && (
                  <p style={{ color: 'var(--warn)' }}>Faltam deps: {missing.join(', ')}</p>
                )}
                {!m.compat.ok && <p style={{ color: 'var(--err)' }}>{m.compat.reason}</p>}
                <div className="form-actions" style={{ marginTop: 10 }}>
                  {isEnabled ? (
                    <button
                      type="button"
                      className="btn"
                      disabled={!!busy}
                      onClick={() => void run('toggle', () => props.onToggle(m.uuid, false))}
                    >
                      Desativar
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn primary"
                      disabled={!!busy}
                      onClick={() => void run('prepare', () => props.onPrepare(m.uuid))}
                    >
                      Preparar / Ativar
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </section>
      )}
    </div>
  )
}