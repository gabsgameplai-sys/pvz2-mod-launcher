import { useEffect, useState } from 'react'
import type {
  CommunityMod,
  CommunityReview,
  CommunitySource,
  CommunityStatus,
  ModInfo
} from '@shared/models'

interface CommunityPageProps {
  mods: CommunityMod[]
  status: CommunityStatus
  onImport: (path: string) => Promise<number>
  onSeed: () => Promise<number>
  onAddReview: (
    modId: string,
    author: string,
    rating: number,
    body: string
  ) => Promise<CommunityReview>
  onToggleFeatured: (id: string, featured: boolean) => Promise<CommunityMod>
  onListReviews: (modId: string) => Promise<CommunityReview[]>
  onSearchOnline: (query: string) => Promise<CommunityMod[]>
  onDownload: (id: string) => Promise<ModInfo>
  onRefresh: () => Promise<void>
}

const SOURCE_LABEL: Record<CommunitySource, string> = {
  local: 'Local',
  modrinth: 'Modrinth',
  curseforge: 'CurseForge',
  gardenest: 'Gardenest'
}

function stars(rating: number): string {
  const full = Math.round(rating)
  return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full))
}

export function CommunityPage(props: CommunityPageProps): JSX.Element {
  const { mods, status } = props
  const [query, setQuery] = useState('')
  const [source, setSource] = useState<CommunitySource | 'all'>('all')
  const [importPath, setImportPath] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [reviews, setReviews] = useState<CommunityReview[]>([])
  const [author, setAuthor] = useState('')
  const [rating, setRating] = useState(5)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [onlineQuery, setOnlineQuery] = useState('')
  const [online, setOnline] = useState<CommunityMod[]>([])

  useEffect(() => {
    let alive = true
    if (selected) {
      void props.onListReviews(selected).then((r) => {
        if (alive) setReviews(r)
      })
    } else {
      setReviews([])
    }
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected])

  async function run(label: string, fn: () => Promise<unknown>): Promise<void> {
    setBusy(label)
    setError(null)
    setNotice(null)
    try {
      const result = await fn()
      if (typeof result === 'number') setNotice(`${result} item(ns).`)
      await props.onRefresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  const filtered = mods.filter((m) => {
    if (source !== 'all' && m.source !== source) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      m.name.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q) ||
      (m.author ?? '').toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q))
    )
  })
  const featured = filtered.filter((m) => m.featured)
  const current = mods.find((m) => m.id === selected) ?? null

  function card(m: CommunityMod): JSX.Element {
    return (
      <article
        key={m.id}
        className={'card mod-card' + (selected === m.id ? ' selected' : '')}
        onClick={() => setSelected(m.id)}
      >
        <div className="mod-head">
          <h3>{m.name}</h3>
          {m.featured && <span className="badge on">★ destaque</span>}
        </div>
        <p className="muted">
          {SOURCE_LABEL[m.source]} · {m.id}
        </p>
        {m.author && <p className="muted">por {m.author}</p>}
        {m.summary && <p>{m.summary.slice(0, 140)}{m.summary.length > 140 ? '…' : ''}</p>}
        <div className="mod-tags">
          {m.tags.slice(0, 5).map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 8 }}>
          <span style={{ color: 'var(--warn)' }}>{stars(m.rating)}</span> {m.rating || '—'} (
          {m.reviewCount}) · ⬇ {m.downloads}
        </p>
      </article>
    )
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Community</h1>
        <p className="muted">
          Hub comunitário local-first: catálogo, versões, autores, avaliações e destaques.
          Pronto para conectar um backend online.
        </p>
      </header>

      <section className="panel form">
        <div className="form-actions" style={{ flexWrap: 'wrap' }}>
          <span className="badge on">{status.total} mods</span>
          <span className="badge">★ {status.featured} destaques</span>
          <span className="badge">{status.reviews} reviews</span>
          <span className="badge">
            fontes: {status.sources.length > 0 ? status.sources.map((s) => SOURCE_LABEL[s]).join(', ') : '—'}
          </span>
        </div>
        <div className="form-actions" style={{ flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Buscar nome, autor, tag…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select value={source} onChange={(e) => setSource(e.target.value as CommunitySource | 'all')}>
            <option value="all">Todas as fontes</option>
            {(Object.keys(SOURCE_LABEL) as CommunitySource[]).map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </select>
          <button type="button" className="btn" disabled={!!busy} onClick={() => void run('seed', props.onSeed)}>
            Popular com meus mods
          </button>
        </div>
        <div className="form-actions">
          <input
            type="text"
            placeholder="D:\\catalogo.json"
            value={importPath}
            onChange={(e) => setImportPath(e.target.value)}
          />
          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !importPath.trim()}
            onClick={() => void run('import', () => props.onImport(importPath))}
          >
            Importar catálogo
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {notice && <span className="saved">{notice}</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>
      </section>

      <section className="panel form">
        <h2>Buscar online (Modrinth)</h2>
        <div className="form-actions">
          <input
            type="text"
            placeholder="Buscar mods no Modrinth…"
            value={onlineQuery}
            onChange={(e) => setOnlineQuery(e.target.value)}
          />
          <button
            type="button"
            className="btn primary"
            disabled={!!busy || !onlineQuery.trim()}
            onClick={() =>
              void run('online', async () => {
                setOnline(await props.onSearchOnline(onlineQuery))
              })
            }
          >
            Buscar
          </button>
          {busy && <span className="muted">Processando: {busy}…</span>}
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
        </div>
        {online.length > 0 && (
          <div className="mod-grid">
            {online.map((m) => (
              <article key={m.id} className="card">
                <div className="mod-head">
                  <h3>{m.name}</h3>
                  <span className="badge on">online</span>
                </div>
                <p className="muted">{m.author ?? '—'} · ⬇ {m.downloads}</p>
                {m.summary && <p>{m.summary.slice(0, 120)}{m.summary.length > 120 ? '…' : ''}</p>}
                <div className="form-actions" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={!!busy}
                    onClick={() =>
                      void run('download', async () => {
                        const info = await props.onDownload(m.id)
                        setNotice(`Baixado: ${info.name}`)
                      })
                    }
                  >
                    Baixar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {mods.length === 0 ? (
        <div className="panel empty">
          <p>Catálogo vazio.</p>
          <p className="muted">Clique em “Popular com meus mods” ou importe um catálogo JSON.</p>
        </div>
      ) : (
        <>
          {featured.length > 0 && (
            <section>
              <h2>Destaques</h2>
              <div className="mod-grid">{featured.map(card)}</div>
            </section>
          )}
          <section>
            <h2>Catálogo</h2>
            {filtered.length === 0 ? (
              <p className="muted">Nenhum resultado para o filtro atual.</p>
            ) : (
              <div className="mod-grid">{filtered.map(card)}</div>
            )}
          </section>
        </>
      )}

      {current && (
        <section className="panel">
          <div className="mod-head">
            <h2>{current.name}</h2>
            <div className="form-actions">
              <button
                type="button"
                className="btn"
                disabled={!!busy}
                onClick={() => void run('featured', () => props.onToggleFeatured(current.id, !current.featured))}
              >
                {current.featured ? 'Remover destaque' : 'Destacar'}
              </button>
              <button type="button" className="btn" onClick={() => setSelected(null)}>
                Fechar
              </button>
            </div>
          </div>

          <p className="muted">
            {SOURCE_LABEL[current.source]} · <code>{current.id}</code>
            {current.author ? ` · por ${current.author}` : ''}
          </p>
          {current.url && (
            <p className="muted">
              Fonte: <span className="tag">{current.url}</span>
            </p>
          )}
          {current.summary && <p>{current.summary}</p>}

          <p className="muted">
            <span style={{ color: 'var(--warn)' }}>{stars(current.rating)}</span> {current.rating || '—'} (
            {current.reviewCount} reviews) · ⬇ {current.downloads} · ★ {current.followers}
          </p>

          {current.tags.length > 0 && (
            <div className="mod-tags">
              {current.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                </span>
              ))}
            </div>
          )}

          {current.versions.length > 0 && (
            <p className="muted">Versões: {current.versions.join(', ')}</p>
          )}
          {current.updatedAt && (
            <p className="muted">Atualizado: {new Date(current.updatedAt).toLocaleString()}</p>
          )}

          <h3 style={{ marginTop: 18 }}>Avaliações</h3>
          {reviews.length === 0 ? (
            <p className="muted">Nenhuma avaliação ainda.</p>
          ) : (
            <ul className="log-list">
              {reviews.map((r) => (
                <li key={r.id} className="log info">
                  <span className="log-ts">{new Date(r.createdAt).toLocaleString()}</span>
                  <span className="log-mod" style={{ color: 'var(--warn)' }}>
                    {stars(r.rating)}
                  </span>
                  <span>
                    <strong>{r.author}</strong>
                    {r.body ? ` — ${r.body}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="form" style={{ marginTop: 16, maxWidth: 560 }}>
            <div className="grid-2">
              <label className="field">
                <span>Seu nome</span>
                <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} />
              </label>
              <label className="field">
                <span>Nota</span>
                <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} ★
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Comentário</span>
              <textarea rows={2} value={body} onChange={(e) => setBody(e.target.value)} />
            </label>
            <div className="form-actions">
              <button
                type="button"
                className="btn primary"
                disabled={!!busy}
                onClick={() =>
                  void run('review', async () => {
                    await props.onAddReview(current.id, author, rating, body)
                    setAuthor('')
                    setBody('')
                    setRating(5)
                  })
                }
              >
                Enviar avaliação
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}