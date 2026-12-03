import { useState } from 'react'
import {
  ZOMBIE_ABILITY_KINDS,
  createDefaultZombieDraft,
  normalizeCodename
} from '@core/zombies/draft'
import { RARITIES, UNLOCK_KINDS } from '@core/plants/draft'
import type {
  AnimFrame,
  Rarity,
  UnlockKind,
  UpgradeLevel,
  ValidationResult,
  ZombieAbility,
  ZombieAbilityKind,
  ZombieDraft,
  ZombieExportResult
} from '@shared/models'

type Tab = 'creator' | 'ability' | 'upgrade' | 'visual' | 'animation' | 'export'

const TABS: { id: Tab; label: string }[] = [
  { id: 'creator', label: 'Creator' },
  { id: 'ability', label: 'Ability' },
  { id: 'upgrade', label: 'Upgrade' },
  { id: 'visual', label: 'Visual' },
  { id: 'animation', label: 'Animation' },
  { id: 'export', label: 'Export' }
]

interface ZombieEditorPageProps {
  onExport: (draft: ZombieDraft) => Promise<ZombieExportResult>
  onValidate: (draft: ZombieDraft) => Promise<ValidationResult>
  onImport: (dir: string) => Promise<ZombieDraft | null>
}

function num(value: string): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseParams(value: string): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {}
  for (const line of value.split(/\r?\n/)) {
    const idx = line.indexOf('=')
    if (idx < 0) continue
    const key = line.slice(0, idx).trim()
    const raw = line.slice(idx + 1).trim()
    if (!key) continue
    out[key] = raw === 'true' ? true : raw === 'false' ? false : Number.isFinite(Number(raw)) ? Number(raw) : raw
  }
  return out
}

export function ZombieEditorPage(props: ZombieEditorPageProps): JSX.Element {
  const [tab, setTab] = useState<Tab>('creator')
  const [draft, setDraft] = useState<ZombieDraft>(createDefaultZombieDraft)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [result, setResult] = useState<ZombieExportResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [importDir, setImportDir] = useState('')

  const TEMPLATES: Record<string, Partial<ZombieDraft>> = {
    basic: { name: 'Basic Zombie', toughness: 200, speed: 1, damage: 10, family: 'Basic' },
    conehead: {
      name: 'Conehead Zombie',
      toughness: 370,
      armor: 370,
      speed: 1,
      damage: 10,
      family: 'Basic'
    }
  }

  function applyTemplate(key: string): void {
    const tpl = TEMPLATES[key]
    if (!tpl) return
    setDraft((d) => ({ ...d, ...tpl }))
    setResult(null)
    setError(null)
  }

  async function doImport(): Promise<void> {
    if (!importDir.trim()) return
    setBusy(true)
    setError(null)
    try {
      const draft = await props.onImport(importDir)
      if (draft) {
        setDraft(draft)
        setResult(null)
      } else {
        setError('Não foi possível ler ZombieFeatures.json da pasta')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  function patch(update: Partial<ZombieDraft>): void {
    setDraft((d) => ({ ...d, ...update }))
    setResult(null)
  }

  async function doExport(): Promise<void> {
    setBusy(true)
    setError(null)
    try {
      const v = await props.onValidate(draft)
      setValidation(v)
      if (!v.ok) return
      setResult(await props.onExport(draft))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  function addAbility(): void {
    const ability: ZombieAbility = {
      id: `a${draft.abilities.length + 1}`,
      kind: 'melee',
      name: 'Nova habilidade',
      params: {}
    }
    patch({ abilities: [...draft.abilities, ability] })
  }

  function updateAbility(id: string, update: Partial<ZombieAbility>): void {
    patch({ abilities: draft.abilities.map((a) => (a.id === id ? { ...a, ...update } : a)) })
  }

  function addUpgrade(): void {
    patch({ upgrades: [...draft.upgrades, { level: draft.upgrades.length + 1 }] })
  }

  function updateUpgrade(index: number, update: Partial<UpgradeLevel>): void {
    patch({ upgrades: draft.upgrades.map((u, i) => (i === index ? { ...u, ...update } : u)) })
  }

  function addFrame(): void {
    patch({ animFrames: [...draft.animFrames, { frame: draft.animFrames.length, path: '', durationMs: 100 }] })
  }

  function updateFrame(index: number, update: Partial<AnimFrame>): void {
    patch({ animFrames: draft.animFrames.map((f, i) => (i === index ? { ...f, ...update } : f)) })
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Zombie Editor</h1>
        <p className="muted">
          Crie zumbis e exporte um mod Gardenless (pack.json + jsons/). Integrado ao Developer Build.
        </p>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={'tab' + (tab === t.id ? ' active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'creator' && (
        <section className="panel form">
          <div className="form-actions" style={{ flexWrap: 'wrap' }}>
            <select defaultValue="" onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Carregar template…</option>
              {Object.keys(TEMPLATES).map((k) => (
                <option key={k} value={k}>
                  {TEMPLATES[k].name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Importar de pasta (jsons/)"
              value={importDir}
              onChange={(e) => setImportDir(e.target.value)}
            />
            <button type="button" className="btn" disabled={busy || !importDir.trim()} onClick={() => void doImport()}>
              Importar
            </button>
            {busy && <span className="muted">Processando…</span>}
            {error && <span style={{ color: 'var(--err)' }}>{error}</span>}
          </div>
          <div className="grid-2">
            <label className="field">
              <span>CODENAME (id único)</span>
              <input value={draft.codename} onChange={(e) => patch({ codename: e.target.value })} />
            </label>
            <label className="field">
              <span>Nome</span>
              <input value={draft.name} onChange={(e) => patch({ name: e.target.value })} />
            </label>
            <label className="field">
              <span>Toughness (HP)</span>
              <input type="number" value={draft.toughness} onChange={(e) => patch({ toughness: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>Speed</span>
              <input type="number" value={draft.speed} onChange={(e) => patch({ speed: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>Damage</span>
              <input type="number" value={draft.damage} onChange={(e) => patch({ damage: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>AttackCooldown (s)</span>
              <input type="number" value={draft.attackCooldown} onChange={(e) => patch({ attackCooldown: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>Armor</span>
              <input type="number" value={draft.armor} onChange={(e) => patch({ armor: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>SunDrop</span>
              <input type="number" value={draft.sunDrop} onChange={(e) => patch({ sunDrop: num(e.target.value) })} />
            </label>
            <label className="field">
              <span>Família</span>
              <input value={draft.family} onChange={(e) => patch({ family: e.target.value })} />
            </label>
            <label className="field">
              <span>Raridade</span>
              <select value={draft.rarity} onChange={(e) => patch({ rarity: e.target.value as Rarity })}>
                {RARITIES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Desbloqueio</span>
              <select value={draft.unlock} onChange={(e) => patch({ unlock: e.target.value as UnlockKind })}>
                {UNLOCK_KINDS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
            {draft.unlock === 'level' && (
              <label className="field">
                <span>Nível de desbloqueio</span>
                <input type="number" value={draft.unlockLevel} onChange={(e) => patch({ unlockLevel: num(e.target.value) })} />
              </label>
            )}
            {draft.unlock === 'shop' && (
              <label className="field">
                <span>Custo (gem/coin)</span>
                <input type="number" value={draft.unlockCost} onChange={(e) => patch({ unlockCost: num(e.target.value) })} />
              </label>
            )}
            <label className="field">
              <span>CardSprite (nome do recurso)</span>
              <input value={draft.cardSprite} onChange={(e) => patch({ cardSprite: e.target.value })} />
            </label>
            <label className="field">
              <span>ObtainWorld</span>
              <input value={draft.obtainWorld} onChange={(e) => patch({ obtainWorld: e.target.value })} />
            </label>
          </div>
          <label className="field">
            <span>Descrição</span>
            <textarea rows={3} value={draft.description} onChange={(e) => patch({ description: e.target.value })} />
          </label>
          <label className="field">
            <span>TypeTags (separados por vírgula)</span>
            <input value={draft.typeTags.join(', ')} onChange={(e) => patch({ typeTags: splitList(e.target.value) })} />
          </label>
        </section>
      )}

      {tab === 'ability' && (
        <section className="panel form">
          <div className="form-actions">
            <button type="button" className="btn" onClick={addAbility}>
              + Habilidade
            </button>
          </div>
          {draft.abilities.length === 0 && <p className="muted">Nenhuma habilidade. Comportamento real requer scripts JS.</p>}
          {draft.abilities.map((a) => (
            <div key={a.id} className="subcard">
              <div className="grid-2">
                <label className="field">
                  <span>Tipo</span>
                  <select value={a.kind} onChange={(e) => updateAbility(a.id, { kind: e.target.value as ZombieAbilityKind })}>
                    {ZOMBIE_ABILITY_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Nome</span>
                  <input value={a.name} onChange={(e) => updateAbility(a.id, { name: e.target.value })} />
                </label>
              </div>
              <label className="field">
                <span>Parâmetros (chave=valor por linha)</span>
                <textarea
                  rows={3}
                  value={Object.entries(a.params).map(([k, v]) => `${k}=${v}`).join('\n')}
                  onChange={(e) => updateAbility(a.id, { params: parseParams(e.target.value) })}
                />
              </label>
              <button type="button" className="btn" onClick={() => patch({ abilities: draft.abilities.filter((x) => x.id !== a.id) })}>
                Remover
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === 'upgrade' && (
        <section className="panel form">
          <div className="form-actions">
            <button type="button" className="btn" onClick={addUpgrade}>
              + Nível
            </button>
          </div>
          {draft.upgrades.length === 0 && <p className="muted">Nenhum nível de upgrade.</p>}
          {draft.upgrades.map((u, i) => (
            <div key={i} className="subcard">
              <div className="grid-2">
                <label className="field">
                  <span>Nível</span>
                  <input type="number" value={u.level} onChange={(e) => updateUpgrade(i, { level: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span>SunCost</span>
                  <input type="number" value={u.sunCost ?? ''} onChange={(e) => updateUpgrade(i, { sunCost: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span>Damage</span>
                  <input type="number" value={u.damage ?? ''} onChange={(e) => updateUpgrade(i, { damage: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span>Toughness</span>
                  <input type="number" value={u.toughness ?? ''} onChange={(e) => updateUpgrade(i, { toughness: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span>Cooldown</span>
                  <input type="number" value={u.cooldown ?? ''} onChange={(e) => updateUpgrade(i, { cooldown: num(e.target.value) })} />
                </label>
              </div>
              <button type="button" className="btn" onClick={() => patch({ upgrades: draft.upgrades.filter((_, x) => x !== i) })}>
                Remover
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === 'visual' && (
        <section className="panel form">
          <div className="grid-2">
            <label className="field">
              <span>Card sprite</span>
              <input value={draft.visual.cardSprite} onChange={(e) => patch({ visual: { ...draft.visual, cardSprite: e.target.value } })} />
            </label>
            <label className="field">
              <span>Almanac</span>
              <input value={draft.visual.almanac} onChange={(e) => patch({ visual: { ...draft.visual, almanac: e.target.value } })} />
            </label>
          </div>
          {(['sprites', 'animations', 'projectiles', 'effects'] as const).map((key) => (
            <label key={key} className="field">
              <span>{key} (caminhos separados por vírgula)</span>
              <input
                value={draft.visual[key].join(', ')}
                onChange={(e) => patch({ visual: { ...draft.visual, [key]: splitList(e.target.value) } })}
              />
            </label>
          ))}
          <p className="muted">
            Editor de referências de recursos. A edição de imagem/animação em si usa o SEN (PAM/PTX).
          </p>
        </section>
      )}

      {tab === 'animation' && (
        <section className="panel form">
          <div className="form-actions">
            <button type="button" className="btn" onClick={addFrame}>
              + Frame
            </button>
          </div>
          {draft.animFrames.length === 0 && <p className="muted">Nenhum frame. A timeline exporta um manifesto JSON.</p>}
          {draft.animFrames.map((f, i) => (
            <div key={i} className="subcard">
              <div className="grid-2">
                <label className="field">
                  <span>Frame</span>
                  <input type="number" value={f.frame} onChange={(e) => updateFrame(i, { frame: num(e.target.value) })} />
                </label>
                <label className="field">
                  <span>Duração (ms)</span>
                  <input type="number" value={f.durationMs} onChange={(e) => updateFrame(i, { durationMs: num(e.target.value) })} />
                </label>
              </div>
              <label className="field">
                <span>Caminho do frame</span>
                <input value={f.path} onChange={(e) => updateFrame(i, { path: e.target.value })} />
              </label>
              <button type="button" className="btn" onClick={() => patch({ animFrames: draft.animFrames.filter((_, x) => x !== i) })}>
                Remover
              </button>
            </div>
          ))}
        </section>
      )}

      {tab === 'export' && (
        <section className="panel form">
          <p className="muted">
            CODENAME normalizado: <code>{normalizeCodename(draft.codename) || '—'}</code>. O pacote é
            importado automaticamente no Mod Manager.
          </p>
          <div className="form-actions">
            <button type="button" className="btn primary" disabled={busy} onClick={() => void doExport()}>
              {busy ? 'Exportando…' : 'Validar e exportar'}
            </button>
          </div>
          {error && <span style={{ color: 'var(--err)' }}>Erro: {error}</span>}
          {validation && (
            <div>
              <strong>{validation.ok ? '✅ Draft válido' : '⚠️ Draft inválido'}</strong>
              {!validation.ok && (
                <ul className="bullets">
                  {validation.errors.map((e) => (
                    <li key={e} style={{ color: 'var(--err)' }}>
                      {e}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {result && (
            <div>
              <strong>Exportado em:</strong>
              <pre className="pre">{result.dir}</pre>
              <p className="muted">Arquivos: {result.files.join(', ')}</p>
              <p className="muted">Mod importado: {result.modUuid}</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}