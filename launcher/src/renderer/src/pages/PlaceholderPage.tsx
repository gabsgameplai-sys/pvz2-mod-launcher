interface PlaceholderPageProps {
  title: string
  phase: number
  description: string
  bullets: string[]
}

export function PlaceholderPage({
  title,
  phase,
  description,
  bullets
}: PlaceholderPageProps): JSX.Element {
  return (
    <div className="page">
      <header className="page-head">
        <h1>{title}</h1>
        <p className="muted">{description}</p>
      </header>
      <section className="panel">
        <div className={'phase-pill phase-' + phase}>Fase {phase}</div>
        <p className="muted">
          Esta seção é construída na <strong>Fase {phase}</strong>. O esqueleto de navegação e o
          contrato de dados já estão prontos; a funcionalidade real será implementada
          progressivamente (sem mocks).
        </p>
        <ul className="bullets">
          {bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}