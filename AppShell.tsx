import { useState, type ReactNode } from 'react';
import { BookOpen, FolderOpen, Menu, Settings, X } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { IconButton } from '@/components/Button';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { useAppStore, type Screen } from '@/stores/appStore';
import { cls } from '@/utils/format';
import { APP_VERSION } from '@aether/shared';

const NAV: { screen: Screen; label: string; icon: ReactNode }[] = [
  { screen: 'dashboard', label: 'Projects', icon: <FolderOpen size={20} /> },
  { screen: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  { screen: 'help', label: 'Help', icon: <BookOpen size={20} /> },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const screen = useAppStore((s) => s.screen);
  const navigate = useAppStore((s) => s.navigate);
  return (
    <nav aria-label="Main">
      <ul className="nav-list">
        {NAV.map((item) => (
          <li key={item.screen}>
            <button
              type="button"
              className={cls('nav-item', screen === item.screen && 'is-active')}
              aria-current={screen === item.screen ? 'page' : undefined}
              onClick={() => {
                navigate(item.screen);
                onNavigate?.();
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Sidebar on wide screens, top bar + slide-in drawer on phones. */
export function AppShell({ children }: { children: ReactNode }) {
  const desktop = useIsDesktop();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (desktop) {
    return (
      <div className="shell shell--desktop">
        <aside className="sidebar">
          <Brand />
          <NavList />
          <p className="sidebar__foot">v{APP_VERSION} · foundation release</p>
        </aside>
        <main className="shell__main">{children}</main>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Brand />
        <IconButton label="Open navigation menu" icon={<Menu size={24} />} onClick={() => setDrawerOpen(true)} />
      </header>
      <main className="shell__main">{children}</main>
      {drawerOpen && (
        <div className="drawer-backdrop" onMouseDown={() => setDrawerOpen(false)}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="drawer__head">
              <Brand />
              <IconButton label="Close navigation menu" icon={<X size={22} />} onClick={() => setDrawerOpen(false)} />
            </div>
            <NavList onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}
    </div>
  );
}
