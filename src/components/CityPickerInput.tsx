import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search } from 'lucide-react';
import { getCityById } from '../data/indiaCities';
import { IndiaCity, TravelMode } from '../types/booking';
import { searchIndiaCities } from '../utils/indiaCatalog';

interface CityPickerInputProps {
  id: string;
  label: string;
  cityId: string;
  mode: TravelMode;
  excludeCityId?: string;
  onChange: (cityId: string) => void;
}

export const CityPickerInput: React.FC<CityPickerInputProps> = ({
  id,
  label,
  cityId,
  mode,
  excludeCityId,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedCity = getCityById(cityId);
  const matches = searchIndiaCities(query).filter((c) => c.id !== excludeCityId);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const getCode = (city: IndiaCity) => {
    if (mode === 'flights') return city.airportCode;
    if (mode === 'trains') return city.stationCode;
    return city.state.slice(0, 3).toUpperCase();
  };

  const getSubline = (city: IndiaCity) => {
    if (mode === 'flights') return city.airportName;
    if (mode === 'trains') return city.stationName;
    if (mode === 'buses') return city.busHub;
    return `${city.state} · ${city.landmark}`;
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${selectedCity.name} (${getCode(selectedCity)})`}
        className={`w-full text-left px-4 py-3 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
          open
            ? 'border-[#0F172A] bg-white shadow-sm'
            : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">{label}</span>
          <span className="font-mono text-xs font-semibold text-[#EA580C] tabular-nums">
            {getCode(selectedCity)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="font-display text-base sm:text-[17px] font-bold text-[#0F172A] truncate">
            {selectedCity.name}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
        <p className="mt-0.5 text-xs text-slate-500 truncate">{getSubline(selectedCity)}</p>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Select ${label} city in India`}
          className="absolute left-0 top-[calc(100%+8px)] z-50 w-full sm:w-[360px] bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
        >
          <div className="p-3 border-b border-slate-100 bg-slate-50/60">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any Indian city, state, or code..."
                aria-label={`Search ${label} Indian city`}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#0F172A]"
              />
            </div>
          </div>

          <ul
            role="listbox"
            aria-label={`${label} Indian cities`}
            className="max-h-72 overflow-y-auto divide-y divide-slate-100"
          >
            {matches.length === 0 ? (
              <li className="px-4 py-6 text-center text-sm text-slate-500">
                No Indian destination matched &ldquo;{query}&rdquo;.
              </li>
            ) : (
              matches.map((city) => {
                const isSelected = city.id === cityId;
                return (
                  <li key={city.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(city.id);
                        setOpen(false);
                        setQuery('');
                      }}
                      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-[#EA580C]/8' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0F172A] truncate">
                            {city.name}
                            <span className="font-normal text-slate-500"> · {city.state}</span>
                          </div>
                          <div className="text-xs text-slate-500 truncate">{getSubline(city)}</div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-600 shrink-0">
                        {getCode(city)}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
