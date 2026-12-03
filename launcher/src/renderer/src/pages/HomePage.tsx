import type { AppInfo, GardenlessStatus, LogEntry, ModInfo } from '@shared/models'

interface HomePageProps {
  info: AppInfo | null
  gardenless: GardenlessStatus | null
  mods: ModInfo[]
  logs: LogEntry[]
}

function StatusCard(props: {
  title: string
  value: string
  ok: boolean
  hint: string
}): JSX.Element {
  return (
    <div className={'card status ' + (props.ok ? 'ok' : 'warn')}>
      <div className="card-title">{props.title}</div>
      <div className="card-value">{props.value}</div>
      <div className="card-hint">{props.hint}</div>
    </div>
  )
}

export function HomePage({ info, gardenless, mods, logs }: HomePageProps): JSX.Element {
  const installed = mods.filter((m) => m.installed).length
  return (
    <div className="page">
      <header className="page-head">
        <h1>Home</h1>
        <p className="muted">Visão geral do launcher e do ambiente Gardenless.</p>
      </header>

      <section className="grid-3">
        <StatusCard
          title="Gardenless"
          value={gardenless?.detected ? `v${gardenless.version ?? '?'}` : 'Não detectado'}
          ok={!!gardenless?.valid}
          hint={gardenless?.path ?? 'Configure o caminho em Settings (Fase 2).'}
        />
        <StatusCard
          title="Mods instalados"
          value={String(installed)}
          ok={installed > 0}
          hint={`${mods.length} mod(s) no catálogo local.`}
        />
        <StatusCard
          title="Launcher"
          value={info ? `v${info.version}` : '—'}
          ok={!!info}
          hint={info ? `Electron ${info.electron} · Node ${info.node}` : 'Carregando…'}
        />
      </section>

      <section className="panel">
        <h2>Atividade recente</h2>
        {logs.length === 0 ? (
          <p className="muted">Sem registros ainda.</p>
        ) : (
          <ul className="log-list">
            {logs.slice(0, 12).map((l) => (
              <li key={l.id} className={'log ' + l.level}>
                <span className="log-ts">{new Date(l.ts).toLocaleString()}</span>
                <span className="log-mod">{l.module}</span>
                <span className="log-msg">{l.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}