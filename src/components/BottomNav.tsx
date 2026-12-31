import { Activity, Brain, Radar } from 'lucide-react';
import { RouteView } from '../types/hacknet';

interface BottomNavProps {
  currentView: RouteView;
  onNavigate: (view: 'monitor' | 'scanner' | 'ai-engine') => void;
}

export function BottomNav({ currentView, onNavigate }: BottomNavProps) {
  const activeTab: 'monitor' | 'scanner' | 'ai-engine' =
    currentView === 'scanner' || currentView === 'capture-detail'
      ? 'scanner'
      : currentView === 'ai-engine'
      ? 'ai-engine'
      : 'monitor';

  const items: Array<{
    id: 'monitor' | 'scanner' | 'ai-engine';
    label: string;
    Icon: typeof Activity;
  }> = [
    { id: 'monitor', label: 'Monitor', Icon: Activity },
    { id: 'scanner', label: 'Scanner', Icon: Radar },
    { id: 'ai-engine', label: 'AI Engine', Icon: Brain },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-20 max-w-[390px] mx-auto bg-dark-surface-container-lowest border-t border-dark-outline-variant px-page-margin pt-gutter-xs pb-[max(4px,env(safe-area-inset-bottom))] grid grid-cols-3 gap-gutter-xs"
    >
      {items.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-gutter-xs py-1.5 rounded cursor-pointer transition-colors duration-100 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-dark-primary ${
              isActive
                ? 'text-dark-primary bg-dark-surface-container-low'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface hover:bg-dark-surface-container-low'
            }`}
          >
            <Icon
              className="w-[18px] h-[18px]"
              strokeWidth={isActive ? 2.4 : 1.8}
              aria-hidden="true"
            />
            <span className="font-label text-label-sm whitespace-nowrap">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
