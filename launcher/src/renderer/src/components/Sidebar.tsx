import type { NavPage } from '@shared/models'

export interface NavItem {
  id: NavPage
  label: string
  icon: string
  phase: number
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', icon: '🏠', phase: 1 },
  { id: 'explore', label: 'Explore Mods', icon: '🧭', phase: 5 },
  { id: 'mymods', label: 'My Mods', icon: '📦', phase: 3 },
  { id: 'gardenless', label: 'Gardenless', icon: '🌻', phase: 2 },
  { id: 'extractor', label: 'Extractor', icon: '🛠️', phase: 4 },
  { id: 'planteditor', label: 'Plant Editor', icon: '🌱', phase: 7 },
  { id: 'zombieeditor', label: 'Zombie Editor', icon: '🧟', phase: 9 },
  { id: 'developer', label: 'Developer Build', icon: '🐛', phase: 6 },
  { id: 'studio', label: 'Developer Studio', icon: '🧑‍💻', phase: 13 },
  { id: 'community', label: 'Community', icon: '👥', phase: 8 },
  { id: 'settings', label: 'Settings', icon: '⚙️', phase: 1 }
]

interface SidebarProps {
  current: NavPage
  onNavigate: (page: NavPage) => void
}

export function Sidebar({ current, onNavigate }: SidebarProps): JSX.Element {
  return (
    <nav className="sidebar" aria-label="Navegação principal">
      <div className="brand">
        <span className="brand-mark">🌻</span>
        <span className="brand-text">
          PVZ2 <small>Mod Launcher</small>
        </span>
      </div>
      <ul className="nav-list">
        {NAV_ITEMS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className={'nav-btn' + (current === item.id ? ' active' : '')}
              onClick={() => onNavigate(item.id)}
              aria-current={current === item.id ? 'page' : undefined}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="sidebar-foot">v0.2.0 · Fase 16</div>
    </nav>
  )
}