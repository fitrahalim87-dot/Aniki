import { ImagePlus, SlidersHorizontal, Wand2, History } from 'lucide-react';
import type { TabId } from '../types';

interface Props {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  imagesCount: number;
  historyCount: number;
}

const TABS: { id: TabId; label: string; icon: typeof ImagePlus }[] = [
  { id: 'upload', label: 'Panel', icon: ImagePlus },
  { id: 'setup', label: 'Atur', icon: SlidersHorizontal },
  { id: 'studio', label: 'Studio', icon: Wand2 },
  { id: 'archive', label: 'Arsip', icon: History },
];

export function BottomNav({ activeTab, setActiveTab, imagesCount, historyCount }: Props) {
  return (
    <nav
      className="shrink-0 bg-white border-t-[3px] border-black grid grid-cols-4"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {TABS.map((tab) => {
        const active = activeTab === tab.id;
        const badge = tab.id === 'upload' ? imagesCount : tab.id === 'archive' ? historyCount : 0;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 py-3 transition-colors duration-150
              ${active ? 'bg-emerald-400 text-black' : 'bg-white text-zinc-400 active:bg-zinc-100'}`}
          >
            <div className="relative">
              <Icon className="w-6 h-6" strokeWidth={active ? 2.75 : 2.25} />
              {badge > 0 && (
                <span className="absolute -top-2 -right-3 bg-black text-white text-[9px] font-mono font-bold min-w-[16px] h-4 px-1 flex items-center justify-center border-2 border-white rounded-full">
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </div>
            <span className={`font-mono text-[10px] uppercase tracking-wider ${active ? 'font-bold' : 'font-semibold'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
