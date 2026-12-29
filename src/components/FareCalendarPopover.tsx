import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatINR, formatShortDate, generateFareCalendar } from '../utils/indiaCatalog';

interface FareCalendarPopoverProps {
  id: string;
  label: string;
  value: string;
  fromCityId: string;
  toCityId: string;
  showFares?: boolean;
  minDate?: string;
  onChange: (isoDate: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const FareCalendarPopover: React.FC<FareCalendarPopoverProps> = ({
  id,
  label,
  value,
  fromCityId,
  toCityId,
  showFares = false,
  minDate,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const parsed = useMemo(() => {
    const d = new Date(`${value}T00:00:00`);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [value]);

  const [viewYear, setViewYear] = useState(parsed.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed.getMonth());
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const days = useMemo(
    () => generateFareCalendar(fromCityId, toCityId, viewYear, viewMonth),
    [fromCityId, toCityId, viewYear, viewMonth]
  );

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-label={`${label}: ${formatShortDate(value)}`}
        className={`w-full text-left px-4 py-3 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
          open
            ? 'border-[#0F172A] bg-white shadow-sm'
            : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500">{label}</span>
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
        </div>
        <div className="mt-1 font-display text-sm sm:text-[15px] font-bold text-[#0F172A] truncate tabular-nums">
          {formatShortDate(value)}
        </div>
        <p className="mt-0.5 text-xs text-slate-500 truncate">
          {showFares ? 'View daily fare calendar' : 'Flexible date selection'}
        </p>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`${label} calendar`}
          className="absolute right-0 sm:left-0 top-[calc(100%+8px)] z-50 w-[320px] sm:w-[348px] bg-white rounded-xl border border-slate-200 shadow-xl p-4"
        >
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-display text-sm font-semibold text-[#0F172A]">{monthLabel}</span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((w) => (
              <div key={w} className="text-center text-[11px] font-medium text-slate-400 py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {days.map((day) => {
              const isSelected = day.date === value;
              const isDisabled = minDate ? day.date < minDate : false;
              return (
                <button
                  key={day.date}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(day.date);
                    setOpen(false);
                  }}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-lg transition-colors tabular-nums ${
                    isDisabled
                      ? 'opacity-30 cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#0F172A] text-white cursor-pointer'
                        : 'hover:bg-slate-100 text-[#0F172A] cursor-pointer'
                  }`}
                >
                  <span className="text-xs font-semibold leading-tight">{day.dayNum}</span>
                  {showFares && !isDisabled && (
                    <span
                      className={`text-[9px] leading-tight mt-0.5 ${
                        isSelected
                          ? 'text-slate-200'
                          : day.isLowest
                            ? 'text-emerald-700 font-semibold'
                            : 'text-slate-400'
                      }`}
                    >
                      {formatINR(day.price)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
