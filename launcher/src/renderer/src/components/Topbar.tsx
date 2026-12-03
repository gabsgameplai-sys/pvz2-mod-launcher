import type { NavPage, ThemeName } from '@shared/models'
import { NAV_ITEMS } from './Sidebar'

interface TopbarProps {
  page: NavPage
  theme: ThemeName
  onToggleTheme: () => void
}

const SUBTITLE: Record<NavPage, string> = {
  home: 'Visão geral do launcher',
  explore: 'Prepare e execute seu build',
  mymods: 'Biblioteca local de mods',
  gardenless: 'Instalação e integridade',
  extractor: 'Extração de ativos com SEN',
  planteditor: 'Crie e exporte plantas',
  zombieeditor: 'Crie e exporte zumbis',
  developer: 'Compatibilidade e testes',
  studio: 'Edite scripts, JSON e assets',
  community: 'Catálogo e avaliações',
  settings: 'Preferências e recuperação'
}

export function Topbar({ page, theme, onToggleTheme }: TopbarProps): JSX.Element {
  const item = NAV_ITEMS.find((n) => n.id === page)
  return (
    <header className="topbar">
      <div className="topbar-title">
        <span className="topbar-icon" aria-hidden="true">
          {item?.icon ?? '🌻'}
        </span>
        <div>
          <h1>{item?.label ?? page}</h1>
          <p className="muted">{SUBTITLE[page]}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <a
          className="btn topbar-link"
          href="https://github.com/gabsgameplai-sys/pvz2-mod-launcher"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
        <button
          type="button"
          className="btn topbar-theme"
          onClick={onToggleTheme}
          title="Alternar tema"
        >
          {theme === 'dark' ? '☀️ Claro' : '🌙 Escuro'}
        </button>
      </div>
    </header>
  )
}