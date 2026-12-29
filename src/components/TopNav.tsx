import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { TravelMode } from '../types/booking';
import { BrandLogo } from './BrandLogo';

interface TopNavProps {
  activeMode: TravelMode;
  activeView: 'home' | 'results';
  tripsCount: number;
  onSelectMode: (mode: TravelMode) => void;
  onGoHome: () => void;
  onOpenTrips: () => void;
}

const NAV_ITEMS: Array<{ id: TravelMode; label: string }> = [
  { id: 'flights', label: 'Flights' },
  { id: 'trains', label: 'Trains' },
  { id: 'buses', label: 'Buses' },
  { id: 'hotels', label: 'Hotels' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeMode,
  activeView,
  tripsCount,
  onSelectMode,
  onGoHome,
  onOpenTrips,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          aria-label="Book India Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded-lg"
        >
          <BrandLogo />
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary travel modes" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isCurrent = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMode(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded ${
                  isCurrent
                    ? 'text-[#0F172A]'
                    : 'text-slate-500 hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#EA580C]"
                  />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onGoHome}
            className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded ${
              activeView === 'home' ? 'text-slate-500 hover:text-[#0F172A]' : 'text-slate-500 hover:text-[#0F172A]'
            }`}
          >
            Destinations
          </button>
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenTrips}
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
          >
            {tripsCount > 0 ? `My Trips (${tripsCount})` : 'My Trips'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isCurrent = activeMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isCurrent
                      ? 'bg-slate-100 text-[#0F172A]'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Explore India
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
