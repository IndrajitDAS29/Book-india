import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Bus,
  Minus,
  Plane,
  Plus,
  Search,
  TrainFront,
  Users,
} from 'lucide-react';
import {
  FlightCabin,
  SearchQuery,
  SpecialFareType,
  TrainClassCode,
  TravelMode,
} from '../types/booking';
import { getNightsBetween } from '../utils/indiaCatalog';
import { CityPickerInput } from './CityPickerInput';
import { FareCalendarPopover } from './FareCalendarPopover';

interface SearchConsoleProps {
  query: SearchQuery;
  compact?: boolean;
  onChange: (next: SearchQuery) => void;
  onSearch: () => void;
}

const MODE_TABS: Array<{ id: TravelMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'trains', label: 'Trains', icon: TrainFront },
  { id: 'buses', label: 'Buses', icon: Bus },
  { id: 'hotels', label: 'Hotels', icon: Building2 },
];

const SPECIAL_FARES: Array<{ id: SpecialFareType; label: string; note: string }> = [
  { id: 'regular', label: 'Regular', note: 'Standard fare' },
  { id: 'student', label: 'Student', note: '10% off' },
  { id: 'senior', label: 'Senior Citizen', note: '12% off' },
  { id: 'armed_forces', label: 'Armed Forces', note: '15% off' },
];

export const SearchConsole: React.FC<SearchConsoleProps> = ({
  query,
  compact = false,
  onChange,
  onSearch,
}) => {
  const [routeError, setRouteError] = useState<string | null>(null);
  const [guestMenuOpen, setGuestMenuOpen] = useState(false);

  const update = (patch: Partial<SearchQuery>) => {
    setRouteError(null);
    onChange({ ...query, ...patch });
  };

  const handleSwapCities = () => {
    update({
      fromCityId: query.toCityId,
      toCityId: query.fromCityId,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.mode !== 'hotels' && query.fromCityId === query.toCityId) {
      setRouteError('Origin and destination cities in India must be different.');
      return;
    }
    setGuestMenuOpen(false);
    onSearch();
  };

  const nights = getNightsBetween(query.departDate, query.returnDate);

  const searchButtonLabel =
    query.mode === 'flights'
      ? 'Search Flights'
      : query.mode === 'trains'
        ? 'Search Trains'
        : query.mode === 'buses'
          ? 'Search Buses'
          : 'Search Hotels';

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white rounded-2xl border border-slate-200/90 ${
        compact
          ? 'p-4 sm:p-5 shadow-sm'
          : 'p-4 sm:p-7 shadow-[0_12px_40px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Mode Selector Row + Secondary Mode Options */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-slate-100">
        <div
          role="tablist"
          aria-label="Travel booking category"
          className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl w-full sm:w-auto"
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = query.mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => update({ mode: tab.id })}
                className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${active ? 'text-[#EA580C]' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mode-specific inline toggle */}
        {query.mode === 'flights' && (
          <div className="inline-flex items-center gap-1.5 text-sm">
            {(['oneway', 'roundtrip'] as const).map((tt) => (
              <button
                key={tt}
                type="button"
                onClick={() => update({ tripType: tt })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  query.tripType === tt
                    ? 'bg-[#0F172A] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tt === 'oneway' ? 'One Way' : 'Round Trip'}
              </button>
            ))}
          </div>
        )}

        {query.mode === 'trains' && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Indian Railways</span>
            <span aria-hidden="true">·</span>
            <span>Quota:</span>
            <select
              aria-label="Train booking quota"
              value={query.trainQuota}
              onChange={(e) =>
                update({ trainQuota: e.target.value as SearchQuery['trainQuota'] })
              }
              className="font-semibold text-[#0F172A] bg-slate-100 rounded-md px-2.5 py-1 border border-slate-200 focus:outline-none focus:border-[#0F172A] cursor-pointer"
            >
              <option value="General">General</option>
              <option value="Tatkal">Tatkal</option>
              <option value="Ladies">Ladies</option>
              <option value="Senior Citizen">Senior Citizen</option>
            </select>
          </div>
        )}

        {query.mode === 'buses' && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Intercity Coaches</span>
            <span aria-hidden="true">·</span>
            <span>Live GPS Tracked</span>
          </div>
        )}

        {query.mode === 'hotels' && (
          <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>{nights} {nights === 1 ? 'Night' : 'Nights'}</span>
            <span aria-hidden="true">·</span>
            <span>Verified Indian Properties</span>
          </div>
        )}
      </div>

      {/* Main Input Fields Grid */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {query.mode === 'hotels' ? (
          <>
            <div className="lg:col-span-4 flex">
              <CityPickerInput
                id="hotel-city-picker"
                label="Destination in India"
                cityId={query.hotelCityId}
                mode="hotels"
                onChange={(id) => update({ hotelCityId: id })}
              />
            </div>

            <div className="lg:col-span-3 flex">
              <FareCalendarPopover
                id="checkin-date"
                label="Check-in"
                value={query.departDate}
                fromCityId={query.hotelCityId}
                toCityId={query.hotelCityId}
                onChange={(date) => {
                  const nextReturn = date >= query.returnDate ? date : query.returnDate;
                  update({ departDate: date, returnDate: nextReturn });
                }}
              />
            </div>

            <div className="lg:col-span-3 flex">
              <FareCalendarPopover
                id="checkout-date"
                label="Check-out"
                value={query.returnDate}
                fromCityId={query.hotelCityId}
                toCityId={query.hotelCityId}
                minDate={query.departDate}
                onChange={(date) => update({ returnDate: date })}
              />
            </div>
          </>
        ) : (
          <>
            {/* Origin + Swap + Destination */}
            <div className="lg:col-span-6 relative flex flex-col sm:flex-row items-stretch gap-3">
              <CityPickerInput
                id="from-city-picker"
                label="From"
                cityId={query.fromCityId}
                mode={query.mode}
                onChange={(id) => update({ fromCityId: id })}
              />

              <button
                type="button"
                onClick={handleSwapCities}
                aria-label="Swap origin and destination cities"
                className="self-center sm:self-center -my-1.5 sm:my-0 sm:-mx-1.5 z-10 w-9 h-9 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-600 hover:text-[#EA580C] hover:border-[#EA580C]/40 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>

              <CityPickerInput
                id="to-city-picker"
                label="To"
                cityId={query.toCityId}
                mode={query.mode}
                onChange={(id) => update({ toCityId: id })}
              />
            </div>

            {/* Date Picker(s) */}
            <div
              className={
                query.mode === 'flights' && query.tripType === 'roundtrip'
                  ? 'lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-3'
                  : 'lg:col-span-3 flex'
              }
            >
              <FareCalendarPopover
                id="depart-date"
                label="Departure"
                value={query.departDate}
                fromCityId={query.fromCityId}
                toCityId={query.toCityId}
                showFares={query.mode === 'flights'}
                onChange={(date) => update({ departDate: date })}
              />

              {query.mode === 'flights' && query.tripType === 'roundtrip' && (
                <FareCalendarPopover
                  id="return-date"
                  label="Return"
                  value={query.returnDate}
                  fromCityId={query.toCityId}
                  toCityId={query.fromCityId}
                  showFares={true}
                  minDate={query.departDate}
                  onChange={(date) => update({ returnDate: date })}
                />
              )}
            </div>
          </>
        )}

        {/* Travellers / Class / Rooms Picker */}
        <div
          className={`relative flex ${
            query.mode === 'flights' && query.tripType === 'roundtrip'
              ? 'lg:col-span-2'
              : query.mode === 'hotels'
                ? 'lg:col-span-2'
                : 'lg:col-span-3'
          }`}
        >
          <button
            type="button"
            onClick={() => setGuestMenuOpen((o) => !o)}
            aria-expanded={guestMenuOpen}
            aria-label="Configure travellers, rooms, or travel class"
            className={`w-full text-left px-4 py-3 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] ${
              guestMenuOpen
                ? 'border-[#0F172A] bg-white shadow-sm'
                : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {query.mode === 'hotels' ? 'Rooms & Guests' : 'Travellers & Class'}
              </span>
              <Users className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div className="mt-1 font-display text-sm sm:text-[15px] font-bold text-[#0F172A] truncate tabular-nums">
              {query.mode === 'hotels'
                ? `${query.rooms} ${query.rooms === 1 ? 'Room' : 'Rooms'} · ${query.travellers} ${
                    query.travellers === 1 ? 'Guest' : 'Guests'
                  }`
                : `${query.travellers} ${query.travellers === 1 ? 'Traveller' : 'Travellers'}`}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 truncate">
              {query.mode === 'flights'
                ? query.flightCabin
                : query.mode === 'trains'
                  ? query.trainClass === 'ALL'
                    ? 'All Coach Classes'
                    : `Class ${query.trainClass}`
                  : query.mode === 'buses'
                    ? query.busType === 'ALL'
                      ? 'All Coach Types'
                      : query.busType
                    : query.hotelCategory === 'ALL'
                      ? 'All Stay Types'
                      : query.hotelCategory}
            </p>
          </button>

          {guestMenuOpen && (
            <div
              role="dialog"
              aria-label="Travellers and cabin options"
              className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 bg-white rounded-xl border border-slate-200 shadow-xl p-4 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {query.mode === 'hotels' ? 'Guests' : 'Travellers'}
                  </div>
                  <div className="text-xs text-slate-500">Up to 6 per booking</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease travellers"
                    onClick={() => update({ travellers: Math.max(1, query.travellers - 1) })}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">
                    {query.travellers}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase travellers"
                    onClick={() => update({ travellers: Math.min(6, query.travellers + 1) })}
                    className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {query.mode === 'hotels' && (
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">Rooms</div>
                    <div className="text-xs text-slate-500">Up to 4 rooms</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease rooms"
                      onClick={() => update({ rooms: Math.max(1, query.rooms - 1) })}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-semibold tabular-nums">
                      {query.rooms}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase rooms"
                      onClick={() => update({ rooms: Math.min(4, query.rooms + 1) })}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {query.mode === 'flights' && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-medium text-slate-500 mb-2">Cabin Class</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(['Economy', 'Premium Economy', 'Business'] as FlightCabin[]).map((cabin) => (
                      <button
                        key={cabin}
                        type="button"
                        onClick={() => update({ flightCabin: cabin })}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          query.flightCabin === cabin
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {cabin}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {query.mode === 'trains' && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-xs font-medium text-slate-500 mb-2">Preferred Coach</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['ALL', '1A', '2A', '3A', 'CC', 'SL'] as Array<TrainClassCode | 'ALL'>).map(
                      (cls) => (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => update({ trainClass: cls })}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            query.trainClass === cls
                              ? 'bg-[#0F172A] text-white'
                              : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {cls === 'ALL' ? 'All' : cls}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setGuestMenuOpen(false)}
                className="w-full py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-[#0F172A] rounded-lg transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Special Fares (for Flights) + Primary Search CTA */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {query.mode === 'flights' ? (
            <>
              <span className="text-xs font-medium text-slate-500 mr-1">Special fare:</span>
              {SPECIAL_FARES.map((sf) => {
                const active = query.specialFare === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => update({ specialFare: sf.id })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0F172A]'
                    }`}
                  >
                    {sf.label}
                    {sf.id !== 'regular' && (
                      <span className={`ml-1.5 ${active ? 'text-slate-300' : 'text-emerald-700'}`}>
                        {sf.note}
                      </span>
                    )}
                  </button>
                );
              })}
            </>
          ) : query.mode === 'buses' ? (
            <>
              <span className="text-xs font-medium text-slate-500 mr-1">Coach preference:</span>
              {(
                ['ALL', 'Volvo Multi-Axle AC', 'AC Sleeper', 'Electric AC', 'AC Seater'] as const
              ).map((bt) => (
                <button
                  key={bt}
                  type="button"
                  onClick={() => update({ busType: bt })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    query.busType === bt
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {bt === 'ALL' ? 'All Buses' : bt}
                </button>
              ))}
            </>
          ) : query.mode === 'hotels' ? (
            <>
              <span className="text-xs font-medium text-slate-500 mr-1">Property style:</span>
              {(
                ['ALL', '5-Star Luxury', 'Heritage & Palace', 'Boutique Resort', 'Business Stay'] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => update({ hotelCategory: cat })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    query.hotelCategory === cat
                      ? 'border-[#0F172A] bg-[#0F172A] text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {cat === 'ALL' ? 'All Stays' : cat}
                </button>
              ))}
            </>
          ) : (
            <p className="text-xs text-slate-500">
              All Indian Railways zones covered · Live coach availability across 44+ major junctions
            </p>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
        >
          <Search className="w-4 h-4" />
          <span>{searchButtonLabel}</span>
        </button>
      </div>

      {routeError && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {routeError}
        </p>
      )}
    </form>
  );
};
