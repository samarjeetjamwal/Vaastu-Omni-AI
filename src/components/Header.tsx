import { Printer } from 'lucide-react';
import type { AppMode } from '../lib/types';
import { SacredWatermark } from './SacredWatermark';

interface HeaderProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  hasConsultation: boolean;
  onPrintReport: () => void;
}

const NAV_ITEMS: Array<{ id: AppMode; label: string }> = [
  { id: 'ask', label: 'Ask Grandmaster' },
  { id: 'compass', label: '16-Zone Compass' },
  { id: 'report', label: 'Client Report' },
];

export function Header({
  activeMode,
  onModeChange,
  hasConsultation,
  onPrintReport,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 overflow-hidden border-b border-[#E6E0D4] bg-[#FAF8F4]/95 backdrop-blur-sm">
      {/* Subtle 3.5% opacity geometric mandala watermark */}
      <div className="pointer-events-none absolute -right-24 -top-40 text-[#1F2421] opacity-[0.035]">
        <SacredWatermark className="h-[360px] w-[360px]" />
      </div>

      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => onModeChange('ask')}
          className="font-serif text-xl font-semibold tracking-[0.14em] text-[#1F2421] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]/50 sm:text-[22px]"
        >
          VAASTU OMNI
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary Workspace Modes"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onModeChange(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D]/50 ${
                  isActive
                    ? 'text-[#1F2421]'
                    : 'text-[#5C615D] hover:text-[#1F2421]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-[1.5px] bg-[#B5893D]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrintReport}
            disabled={!hasConsultation}
            className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B5893D] ${
              hasConsultation
                ? 'bg-[#1F2421] text-[#FAF8F4] hover:bg-[#313834]'
                : 'cursor-not-allowed border border-[#DCD5C8] bg-transparent text-[#8A8F8B]'
            }`}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* Compact mobile mode bar */}
      <nav
        aria-label="Mobile Workspace Modes"
        className="flex items-center justify-between border-t border-[#E6E0D4] px-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onModeChange(item.id)}
              className={`relative flex-1 py-2.5 text-center text-xs font-medium whitespace-nowrap transition-colors ${
                isActive ? 'text-[#1F2421]' : 'text-[#5C615D]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#B5893D]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
