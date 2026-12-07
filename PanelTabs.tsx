import { useState, type ReactNode } from 'react';
import { cls } from '@/utils/format';

export interface PanelTab {
  id: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
}

interface PanelTabsProps {
  tabs: PanelTab[];
  /** Controlled active tab (optional). */
  activeId?: string;
  onActiveChange?: (id: string) => void;
  className?: string;
}

/** Tab strip + scrollable content area. Used for the editor side panels. */
export function PanelTabs({ tabs, activeId, onActiveChange, className }: PanelTabsProps) {
  const [internal, setInternal] = useState(tabs[0]?.id ?? '');
  const current = activeId ?? internal;
  const active = tabs.find((t) => t.id === current) ?? tabs[0];

  const select = (id: string) => {
    setInternal(id);
    onActiveChange?.(id);
  };

  return (
    <div className={cls('panel-tabs', className)}>
      <div className="panel-tabs__strip" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === active?.id}
            aria-controls={`tabpanel-${tab.id}`}
            className={cls('panel-tabs__tab', tab.id === active?.id && 'is-active')}
            onClick={() => select(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
      {active && (
        <div
          className="panel-tabs__body"
          role="tabpanel"
          id={`tabpanel-${active.id}`}
          aria-labelledby={`tab-${active.id}`}
        >
          {active.content}
        </div>
      )}
    </div>
  );
}
