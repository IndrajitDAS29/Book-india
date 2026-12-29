import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { getCityById } from '../data/indiaCities';
import {
  BusOption,
  FlightOption,
  HotelOption,
  SearchQuery,
  TrainClassAvailability,
  TrainOption,
} from '../types/booking';
import {
  formatINR,
  formatShortDate,
  generateBuses,
  generateFlights,
  generateHotels,
  generateTrains,
  getNightsBetween,
} from '../utils/indiaCatalog';

export type SelectedBookingTarget =
  | { mode: 'flights'; item: FlightOption }
  | { mode: 'trains'; item: TrainOption; initialClass: TrainClassAvailability }
  | { mode: 'buses'; item: BusOption }
  | { mode: 'hotels'; item: HotelOption };

interface ResultsWorkspaceProps {
  query: SearchQuery;
  onBackHome: () => void;
  onSelectTarget: (target: SelectedBookingTarget) => void;
}

type SortOption = 'cheapest' | 'fastest' | 'earliest' | 'rating';

export const ResultsWorkspace: React.FC<ResultsWorkspaceProps> = ({
  query,
  onBackHome,
  onSelectTarget,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>('cheapest');
  const [nonStopOnly, setNonStopOnly] = useState(false);
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [refundableOnly, setRefundableOnly] = useState(false);
  const [trainAvailableOnly, setTrainAvailableOnly] = useState(false);
  const [selectedTrainCategories, setSelectedTrainCategories] = useState<string[]>([]);
  const [busTopRatedOnly, setBusTopRatedOnly] = useState(false);
  const [busWashroomOnly, setBusWashroomOnly] = useState(false);
  const [minHotelStars, setMinHotelStars] = useState<number>(0);
  const [breakfastOnly, setBreakfastOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  React.useEffect(() => {
    setSortBy('cheapest');
  }, [query.mode]);

  const fromCity = getCityById(query.fromCityId);
  const toCity = getCityById(query.toCityId);
  const hotelCity = getCityById(query.hotelCityId);
  const nights = getNightsBetween(query.departDate, query.returnDate);

  // Generate mode-specific pan-India inventory
  const rawFlights = useMemo(
    () =>
      query.mode === 'flights'
        ? generateFlights({
            fromCityId: query.fromCityId,
            toCityId: query.toCityId,
            departDate: query.departDate,
            cabin: query.flightCabin,
            specialFare: query.specialFare,
          })
        : [],
    [query.mode, query.fromCityId, query.toCityId, query.departDate, query.flightCabin, query.specialFare]
  );

  const rawTrains = useMemo(
    () =>
      query.mode === 'trains'
        ? generateTrains({
            fromCityId: query.fromCityId,
            toCityId: query.toCityId,
            departDate: query.departDate,
            quota: query.trainQuota,
          })
        : [],
    [query.mode, query.fromCityId, query.toCityId, query.departDate, query.trainQuota]
  );

  const rawBuses = useMemo(
    () =>
      query.mode === 'buses'
        ? generateBuses({
            fromCityId: query.fromCityId,
            toCityId: query.toCityId,
            departDate: query.departDate,
          })
        : [],
    [query.mode, query.fromCityId, query.toCityId, query.departDate]
  );

  const rawHotels = useMemo(
    () => (query.mode === 'hotels' ? generateHotels(query.hotelCityId) : []),
    [query.mode, query.hotelCityId]
  );

  const uniqueAirlines = useMemo(
    () => Array.from(new Set(rawFlights.map((f) => f.airline))),
    [rawFlights]
  );

  const flights = useMemo(() => {
    let list = [...rawFlights];
    if (nonStopOnly) list = list.filter((f) => f.stops === 0);
    if (refundableOnly) list = list.filter((f) => f.refundable);
    if (selectedAirlines.length > 0) {
      list = list.filter((f) => selectedAirlines.includes(f.airline));
    }
    if (sortBy === 'cheapest') list.sort((a, b) => a.finalPrice - b.finalPrice);
    if (sortBy === 'fastest') list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    if (sortBy === 'earliest') list.sort((a, b) => a.departTime.localeCompare(b.departTime));
    return list;
  }, [rawFlights, nonStopOnly, refundableOnly, selectedAirlines, sortBy]);

  const trains = useMemo(() => {
    let list = [...rawTrains];
    if (query.trainClass !== 'ALL') {
      list = list.filter((t) => t.classes.some((c) => c.code === query.trainClass));
    }
    if (trainAvailableOnly) {
      list = list.filter((t) => t.classes.some((c) => c.available));
    }
    if (selectedTrainCategories.length > 0) {
      list = list.filter((t) => selectedTrainCategories.includes(t.category));
    }
    if (sortBy === 'cheapest') {
      list.sort((a, b) => Math.min(...a.classes.map((c) => c.price)) - Math.min(...b.classes.map((c) => c.price)));
    } else if (sortBy === 'fastest') {
      list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    } else {
      list.sort((a, b) => a.departTime.localeCompare(b.departTime));
    }
    return list;
  }, [rawTrains, query.trainClass, trainAvailableOnly, selectedTrainCategories, sortBy]);

  const buses = useMemo(() => {
    let list = [...rawBuses];
    if (query.busType !== 'ALL') {
      list = list.filter((b) => b.busType === query.busType);
    }
    if (busTopRatedOnly) {
      list = list.filter((b) => b.rating >= 4.5);
    }
    if (busWashroomOnly) {
      list = list.filter((b) => b.amenities.includes('Clean Washroom'));
    }
    if (sortBy === 'cheapest') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'fastest') list.sort((a, b) => a.durationMinutes - b.durationMinutes);
    else if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    else list.sort((a, b) => a.departTime.localeCompare(b.departTime));
    return list;
  }, [rawBuses, query.busType, busTopRatedOnly, busWashroomOnly, sortBy]);

  const hotels = useMemo(() => {
    let list = [...rawHotels];
    if (query.hotelCategory !== 'ALL') {
      list = list.filter((h) => h.category === query.hotelCategory);
    }
    if (minHotelStars > 0) list = list.filter((h) => h.stars >= minHotelStars);
    if (breakfastOnly) list = list.filter((h) => h.breakfastIncluded);
    if (sortBy === 'cheapest') list.sort((a, b) => a.pricePerNight - b.pricePerNight);
    else list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [rawHotels, query.hotelCategory, minHotelStars, breakfastOnly, sortBy]);

  const resultCount =
    query.mode === 'flights'
      ? flights.length
      : query.mode === 'trains'
        ? trains.length
        : query.mode === 'buses'
          ? buses.length
          : hotels.length;

  const hasActiveFilters =
    nonStopOnly ||
    refundableOnly ||
    selectedAirlines.length > 0 ||
    trainAvailableOnly ||
    selectedTrainCategories.length > 0 ||
    busTopRatedOnly ||
    busWashroomOnly ||
    minHotelStars > 0 ||
    breakfastOnly;

  const clearFilters = () => {
    setNonStopOnly(false);
    setRefundableOnly(false);
    setSelectedAirlines([]);
    setTrainAvailableOnly(false);
    setSelectedTrainCategories([]);
    setBusTopRatedOnly(false);
    setBusWashroomOnly(false);
    setMinHotelStars(0);
    setBreakfastOnly(false);
  };

  const toggleTrainCategory = (cat: string) => {
    setSelectedTrainCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleAirline = (airline: string) => {
    setSelectedAirlines((prev) =>
      prev.includes(airline) ? prev.filter((a) => a !== airline) : [...prev, airline]
    );
  };

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-bold text-[#0F172A]">Filters</h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-medium text-[#EA580C] hover:underline cursor-pointer"
          >
            Reset all
          </button>
        )}
      </div>

      {query.mode === 'flights' && (
        <>
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Stops &amp; Flexibility</div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={nonStopOnly}
                onChange={(e) => setNonStopOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
              />
              <span>Non-stop flights only</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={refundableOnly}
                onChange={(e) => setRefundableOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
              />
              <span>Refundable fares</span>
            </label>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Indian Airlines</div>
            {uniqueAirlines.map((airline) => (
              <label
                key={airline}
                className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={selectedAirlines.includes(airline)}
                  onChange={() => toggleAirline(airline)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
                />
                <span>{airline}</span>
              </label>
            ))}
          </div>
        </>
      )}

      {query.mode === 'trains' && (
        <>
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Availability</div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={trainAvailableOnly}
                onChange={(e) => setTrainAvailableOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
              />
              <span>Confirmed / RAC seats only</span>
            </label>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Train Tier</div>
            {['Vande Bharat', 'Rajdhani', 'Duronto', 'Tejas', 'Humsafar', 'Superfast'].map((cat) => (
              <label key={cat} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedTrainCategories.includes(cat)}
                  onChange={() => toggleTrainCategory(cat)}
                  className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
                />
                <span>{cat}</span>
              </label>
            ))}
          </div>
        </>
      )}

      {query.mode === 'buses' && (
        <div className="space-y-2.5 pt-4 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-500">Coach Amenities &amp; Rating</div>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={busTopRatedOnly}
              onChange={(e) => setBusTopRatedOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
            />
            <span>Rated 4.5 &amp; above</span>
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={busWashroomOnly}
              onChange={(e) => setBusWashroomOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
            />
            <span>Onboard Washroom</span>
          </label>
        </div>
      )}

      {query.mode === 'hotels' && (
        <>
          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Star Rating</div>
            {[
              { label: 'All ratings', value: 0 },
              { label: '5-Star Luxury', value: 5 },
              { label: '4-Star & above', value: 4 },
            ].map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
              >
                <input
                  type="radio"
                  name="hotel-stars"
                  checked={minHotelStars === opt.value}
                  onChange={() => setMinHotelStars(opt.value)}
                  className="w-4 h-4 accent-[#0F172A]"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Stay Perks</div>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={breakfastOnly}
                onChange={(e) => setBreakfastOnly(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 accent-[#0F172A]"
              />
              <span>Complimentary Breakfast</span>
            </label>
          </div>
        </>
      )}
    </div>
  );

  return (
    <section
      aria-label="Search results"
      data-testid="results-workspace"
      className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 sm:py-10"
    >
      {/* Results Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200/80">
        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A] mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Explore India</span>
          </button>

          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {query.mode === 'hotels'
              ? `Hotels in ${hotelCity.name}`
              : `${fromCity.name} to ${toCity.name}`}
          </h2>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-500 tabular-nums">
            <span className="font-semibold text-[#0F172A]">{resultCount} available</span>
            <span aria-hidden="true">·</span>
            <span>{formatShortDate(query.departDate)}</span>
            {query.mode === 'hotels' ? (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {nights} {nights === 1 ? 'Night' : 'Nights'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {query.rooms} {query.rooms === 1 ? 'Room' : 'Rooms'}, {query.travellers}{' '}
                  {query.travellers === 1 ? 'Guest' : 'Guests'}
                </span>
              </>
            ) : (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {query.travellers} {query.travellers === 1 ? 'Traveller' : 'Travellers'}
                </span>
                {query.mode === 'flights' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{query.flightCabin}</span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-[#0F172A] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {query.mode === 'hotels' ? (
              <>
                {(
                  [
                    { id: 'cheapest', label: 'Lowest Price' },
                    { id: 'rating', label: 'Top Rated' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortBy === s.id
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </>
            ) : (
              <>
                {(
                  [
                    { id: 'cheapest', label: 'Cheapest' },
                    { id: 'fastest', label: 'Fastest' },
                    { id: 'earliest', label: 'Earliest' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      sortBy === s.id
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout: Filters Sidebar + Results List */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 p-5 sticky top-24">
          {filterPanel}
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="fixed inset-0 z-50 lg:hidden bg-black/40 flex justify-end">
            <div className="w-80 max-w-full bg-white h-full p-5 overflow-y-auto shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <span className="font-display font-bold text-[#0F172A]">Refine Results</span>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        {/* Results Stream */}
        <div className="lg:col-span-9 space-y-4">
          {resultCount === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
              <p className="font-display text-lg font-semibold text-[#0F172A]">
                No matches for these filter settings
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Try resetting your filters to view all available Indian schedules and properties.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* FLIGHTS LIST */}
              {query.mode === 'flights' &&
                flights.map((flight) => {
                  const isOpen = expandedId === flight.id;
                  return (
                    <article
                      key={flight.id}
                      className="bg-white rounded-2xl border border-slate-200/85 hover:border-slate-300 transition-all overflow-hidden"
                    >
                      <div className="p-5 sm:p-6">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                          {/* Airline Identity */}
                          <div className="md:w-44 shrink-0">
                            <div className="flex items-center gap-2.5">
                              <span className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/80 font-mono text-xs font-bold text-[#0F172A] flex items-center justify-center shrink-0">
                                {flight.airlineCode}
                              </span>
                              <div className="min-w-0">
                                <div className="font-display text-sm font-bold text-[#0F172A] truncate">
                                  {flight.airline}
                                </div>
                                <div className="font-mono text-xs text-slate-500 tabular-nums">
                                  {flight.flightNumber}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Route Timeline */}
                          <div className="flex-1 flex items-center justify-between gap-4 sm:gap-6">
                            <div>
                              <div className="font-mono text-xl sm:text-2xl font-semibold text-[#0F172A] tabular-nums">
                                {flight.departTime}
                              </div>
                              <div className="font-mono text-xs font-semibold text-slate-500 mt-0.5">
                                {flight.fromCity.airportCode}
                              </div>
                            </div>

                            <div className="flex-1 flex flex-col items-center min-w-[110px]">
                              <span className="text-xs font-medium text-slate-500 tabular-nums">
                                {flight.durationLabel}
                              </span>
                              <div className="w-full my-1.5 flex items-center">
                                <div className="h-[1px] flex-1 bg-slate-300" />
                                <span className="mx-1.5 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                                  {flight.stops === 0
                                    ? 'Non-stop'
                                    : `1 stop · ${flight.stopoverCity}`}
                                </span>
                                <div className="h-[1px] flex-1 bg-slate-300" />
                              </div>
                              <span className="text-[11px] text-slate-400">{flight.aircraft}</span>
                            </div>

                            <div className="text-right">
                              <div className="font-mono text-xl sm:text-2xl font-semibold text-[#0F172A] tabular-nums">
                                {flight.arriveTime}
                              </div>
                              <div className="font-mono text-xs font-semibold text-slate-500 mt-0.5">
                                {flight.toCity.airportCode}
                              </div>
                            </div>
                          </div>

                          {/* Price & Select Action */}
                          <div className="md:w-44 shrink-0 flex md:flex-col items-center md:items-end justify-between gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                            <div className="md:text-right">
                              {flight.discountApplied > 0 && (
                                <div className="text-xs text-slate-400 line-through tabular-nums">
                                  {formatINR(flight.basePrice)}
                                </div>
                              )}
                              <div className="font-display text-xl font-bold text-[#0F172A] tabular-nums">
                                {formatINR(flight.finalPrice)}
                              </div>
                              <div className="text-[11px] text-slate-500">per traveller</div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectTarget({ mode: 'flights', item: flight })}
                              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#EA580C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Select Flight
                            </button>
                          </div>
                        </div>

                        {/* Quiet Unboxed Footer Metadata */}
                        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                          <div className="flex flex-wrap items-center gap-2">
                            {flight.tag && (
                              <>
                                <span className="font-semibold text-emerald-700">{flight.tag}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>Check-in {flight.baggageCheckIn}</span>
                            <span aria-hidden="true">·</span>
                            <span>{flight.refundable ? 'Partially refundable' : 'Standard fare'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{flight.seatsLeft} seats left</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setExpandedId(isOpen ? null : flight.id)}
                            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
                          >
                            <span>{isOpen ? 'Hide details' : 'Flight details'}</span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        {isOpen && (
                          <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 bg-slate-50/70 -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 px-5 sm:px-6 py-4">
                            <div>
                              <div className="font-semibold text-[#0F172A]">Departure Terminal</div>
                              <div className="mt-0.5">{flight.fromCity.airportName}</div>
                            </div>
                            <div>
                              <div className="font-semibold text-[#0F172A]">Arrival Terminal</div>
                              <div className="mt-0.5">{flight.toCity.airportName}</div>
                            </div>
                            <div>
                              <div className="font-semibold text-[#0F172A]">In-Flight Policy</div>
                              <div className="mt-0.5">
                                Cabin {flight.baggageCabin} ·{' '}
                                {flight.mealIncluded ? 'Complimentary hot meal' : 'Meals available for purchase'}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}

              {/* TRAINS LIST */}
              {query.mode === 'trains' &&
                trains.map((train) => (
                  <article
                    key={train.id}
                    className="bg-white rounded-2xl border border-slate-200/85 hover:border-slate-300 transition-all p-5 sm:p-6"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#EA580C]">
                            #{train.trainNumber}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{train.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{train.distanceKm} km</span>
                          {train.pantryAvailable && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Pantry Car</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-[#0F172A]">
                          {train.trainName}
                        </h3>
                      </div>

                      <div className="flex items-center gap-5 sm:gap-8">
                        <div>
                          <div className="font-mono text-lg sm:text-xl font-semibold text-[#0F172A] tabular-nums">
                            {train.departTime}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {train.fromCity.stationCode}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-xs font-medium text-slate-500 tabular-nums">
                            {train.durationLabel}
                          </div>
                          <div className="w-20 h-[1px] bg-slate-300 my-1" />
                          <div className="text-[11px] text-slate-400">
                            {train.runningDays.length === 7
                              ? 'Runs Daily'
                              : train.runningDays.slice(0, 4).join(' · ')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-lg sm:text-xl font-semibold text-[#0F172A] tabular-nums">
                            {train.arriveTime}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {train.toCity.stationCode}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Coach Classes Selector Strip */}
                    <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {train.classes.map((cls) => (
                        <button
                          key={cls.code}
                          type="button"
                          onClick={() =>
                            onSelectTarget({
                              mode: 'trains',
                              item: train,
                              initialClass: cls,
                            })
                          }
                          className="text-left p-3 rounded-xl border border-slate-200 hover:border-[#0F172A] hover:bg-slate-50/70 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#0F172A]">
                              {cls.code}
                            </span>
                            <span className="font-display text-sm font-bold text-[#0F172A] tabular-nums">
                              {formatINR(cls.price)}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-1 text-[11px]">
                            <span className="text-slate-500 truncate">{cls.name}</span>
                            <span
                              className={`font-semibold whitespace-nowrap ${
                                cls.status.startsWith('AVL')
                                  ? 'text-emerald-700'
                                  : cls.status.startsWith('RAC')
                                    ? 'text-amber-700'
                                    : 'text-slate-500'
                              }`}
                            >
                              {cls.status}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </article>
                ))}

              {/* BUSES LIST */}
              {query.mode === 'buses' &&
                buses.map((bus) => (
                  <article
                    key={bus.id}
                    className="bg-white rounded-2xl border border-slate-200/85 hover:border-slate-300 transition-all p-5 sm:p-6"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                      <div className="md:w-56 shrink-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0F172A] tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {bus.rating}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{bus.reviewCount} reviews</span>
                        </div>
                        <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                          {bus.operator}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">{bus.busName}</p>
                      </div>

                      <div className="flex-1 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
                            {bus.departTime}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[140px]">
                            {bus.boardingPoint}
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col items-center">
                          <span className="text-xs font-medium text-slate-500 tabular-nums">
                            {bus.durationLabel}
                          </span>
                          <div className="w-full h-[1px] bg-slate-200 my-1.5" />
                          <span className="text-[11px] text-slate-500">{bus.busType}</span>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
                            {bus.arriveTime}
                          </div>
                          <div className="text-xs text-slate-500 truncate max-w-[140px]">
                            {bus.droppingPoint}
                          </div>
                        </div>
                      </div>

                      <div className="md:w-44 shrink-0 flex md:flex-col items-center md:items-end justify-between gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                        <div className="md:text-right">
                          <div className="font-display text-xl font-bold text-[#0F172A] tabular-nums">
                            {formatINR(bus.price)}
                          </div>
                          <div className="text-[11px] text-emerald-700 font-medium tabular-nums">
                            {bus.seatsAvailable} seats left
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectTarget({ mode: 'buses', item: bus })}
                          className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#EA580C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Select Seats
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {bus.amenities.map((a, idx) => (
                        <React.Fragment key={a}>
                          {idx > 0 && <span aria-hidden="true">·</span>}
                          <span>{a}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  </article>
                ))}

              {/* HOTELS LIST */}
              {query.mode === 'hotels' &&
                hotels.map((hotel) => (
                  <article
                    key={hotel.id}
                    className="bg-white rounded-2xl border border-slate-200/85 hover:border-slate-300 transition-all overflow-hidden grid grid-cols-1 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-4 relative bg-slate-200 min-h-[210px]">
                      <img
                        src={hotel.image}
                        alt={`${hotel.name} in ${hotel.city.name}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="sm:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            <span className="font-medium text-slate-700">{hotel.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{hotel.stars}-Star</span>
                          </div>
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{hotel.rating}</span>
                            <span className="font-normal text-slate-500">
                              ({hotel.reviewCount.toLocaleString('en-IN')})
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-1.5 font-display text-xl font-bold text-[#0F172A]">
                          {hotel.name}
                        </h3>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {hotel.neighborhood} · {hotel.distanceFromLandmark}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          {hotel.freeCancellation && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Check className="w-3.5 h-3.5" /> Free cancellation
                            </span>
                          )}
                          {hotel.breakfastIncluded && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Check className="w-3.5 h-3.5" /> Breakfast included
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-end justify-between gap-4">
                        <div className="text-xs text-slate-500 flex flex-wrap gap-2">
                          {hotel.amenities.slice(0, 3).map((a, idx) => (
                            <React.Fragment key={a}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span>{a}</span>
                            </React.Fragment>
                          ))}
                        </div>

                        <div className="flex items-end gap-4 ml-auto">
                          <div className="text-right">
                            <div className="text-xs text-slate-400 line-through tabular-nums">
                              {formatINR(hotel.originalPrice)}
                            </div>
                            <div className="font-display text-xl font-bold text-[#0F172A] tabular-nums">
                              {formatINR(hotel.pricePerNight)}
                              <span className="text-xs font-normal text-slate-500"> / night</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectTarget({ mode: 'hotels', item: hotel })}
                            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#EA580C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            View Rooms
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
};
