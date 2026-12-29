import React, { useEffect, useState } from 'react';
import { BookingDrawer } from './components/BookingDrawer';
import { BrandLogo } from './components/BrandLogo';
import { ExploreHome } from './components/ExploreHome';
import { MyTripsModal } from './components/MyTripsModal';
import { ResultsWorkspace, SelectedBookingTarget } from './components/ResultsWorkspace';
import { SearchConsole } from './components/SearchConsole';
import { TopNav } from './components/TopNav';
import { ASSET_IMAGES, QuickCorridor } from './data/indiaCities';
import { ConfirmedBooking, SearchQuery, TravelMode } from './types/booking';
import { getDefaultDates } from './utils/indiaCatalog';

const STORAGE_KEY = 'book_india_trips_v1';

function loadSavedTrips(): ConfirmedBooking[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const defaults = getDefaultDates();

  const [query, setQuery] = useState<SearchQuery>({
    mode: 'flights',
    tripType: 'oneway',
    fromCityId: 'hyderabad',
    toCityId: 'delhi',
    hotelCityId: 'jaipur',
    departDate: defaults.departDate,
    returnDate: defaults.returnDate,
    travellers: 1,
    rooms: 1,
    flightCabin: 'Economy',
    specialFare: 'regular',
    trainClass: 'ALL',
    trainQuota: 'General',
    busType: 'ALL',
    hotelCategory: 'ALL',
  });

  const [activeView, setActiveView] = useState<'home' | 'results'>('home');
  const [selectedTarget, setSelectedTarget] = useState<SelectedBookingTarget | null>(null);
  const [tripsOpen, setTripsOpen] = useState(false);
  const [trips, setTrips] = useState<ConfirmedBooking[]>(() => loadSavedTrips());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
    } catch {
      // Ignore storage quota errors
    }
  }, [trips]);

  const handleSelectModeFromNav = (mode: TravelMode) => {
    setQuery((prev) => ({ ...prev, mode }));
    if (activeView === 'results') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearch = () => {
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchDestinationHotel = (cityId: string) => {
    setQuery((prev) => ({
      ...prev,
      mode: 'hotels',
      hotelCityId: cityId,
    }));
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchCorridor = (corridor: QuickCorridor) => {
    setQuery((prev) => ({
      ...prev,
      mode: corridor.mode,
      fromCityId: corridor.fromCityId,
      toCityId: corridor.toCityId,
    }));
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchCityFlight = (cityId: string) => {
    setQuery((prev) => ({
      ...prev,
      mode: 'flights',
      fromCityId: cityId === 'delhi' ? 'mumbai' : 'delhi',
      toCityId: cityId,
    }));
    setActiveView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmBooking = (booking: ConfirmedBooking) => {
    setTrips((prev) => [booking, ...prev]);
  };

  const handleCancelTrip = (id: string) => {
    setTrips((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: 'Cancelled' } : t))
    );
  };

  const activeTripsCount = trips.filter((t) => t.status === 'Confirmed').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      <TopNav
        activeMode={query.mode}
        activeView={activeView}
        tripsCount={activeTripsCount}
        onSelectMode={handleSelectModeFromNav}
        onGoHome={() => {
          setActiveView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenTrips={() => setTripsOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'home' ? (
          <>
            {/* Editorial Atmospheric Hero + Elevated Booking Console */}
            <section className="relative">
              <div className="relative h-[350px] sm:h-[420px] w-full overflow-hidden bg-[#0F172A]">
                <img
                  src={ASSET_IMAGES.heroIndia}
                  alt="Udaipur Lake Pichola palace at golden hour in Rajasthan, India"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/55 to-slate-950/80 sm:from-slate-950/60 sm:via-slate-950/45 sm:to-slate-950/75"
                />

                <div className="absolute inset-0 max-w-[1240px] mx-auto px-4 sm:px-6 flex flex-col justify-center pb-20 sm:pb-24">
                  <p className="text-xs sm:text-sm font-medium text-white/90 tracking-wide">
                    Domestic Flights · Indian Railways · Intercity Coaches · Verified Hotels
                  </p>
                  <h1 className="mt-2 font-display text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] text-white leading-[1.08] max-w-2xl [text-wrap:balance]">
                    Travel across India, effortlessly.
                  </h1>
                  <p className="mt-3 text-sm sm:text-base text-white/90 max-w-xl leading-relaxed">
                    Compare every major Indian route and stay in one calm, transparent booking desk — from Srinagar to Thiruvananthapuram, Kutch to Shillong.
                  </p>
                </div>
              </div>

              {/* Anchored Unified Search Console */}
              <div className="max-w-[1240px] mx-auto px-4 sm:px-6 -mt-20 sm:-mt-24 relative z-20">
                <SearchConsole
                  query={query}
                  onChange={setQuery}
                  onSearch={handleSearch}
                />
              </div>
            </section>

            {/* Editorial Discovery Sections */}
            <ExploreHome
              onLaunchDestinationHotel={handleLaunchDestinationHotel}
              onLaunchCorridor={handleLaunchCorridor}
              onLaunchCityFlight={handleLaunchCityFlight}
            />
          </>
        ) : (
          <>
            {/* Compact Editable Search Header Band */}
            <div className="bg-[#EEF1F5] border-b border-slate-200/80 py-5">
              <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
                <SearchConsole
                  query={query}
                  compact
                  onChange={setQuery}
                  onSearch={handleSearch}
                />
              </div>
            </div>

            {/* Live Interactive Results Workspace */}
            <ResultsWorkspace
              query={query}
              onBackHome={() => setActiveView('home')}
              onSelectTarget={(target) => setSelectedTarget(target)}
            />
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-slate-200/80 mt-12">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandLogo compact />
            <p className="mt-2 text-xs text-slate-500">
              Dedicated India travel booking for domestic flights, trains, buses, and hotels.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-500">
            {(['flights', 'trains', 'buses', 'hotels'] as TravelMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setQuery((prev) => ({ ...prev, mode }));
                  setActiveView('results');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="capitalize hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                {mode}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTripsOpen(true)}
              className="hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              My Trips
            </button>
          </div>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Book India. All INR fares inclusive of GST estimates.
          </p>
        </div>
      </footer>

      {/* Booking & Digital Ticket Drawer */}
      <BookingDrawer
        target={selectedTarget}
        query={query}
        onClose={() => setSelectedTarget(null)}
        onConfirmBooking={handleConfirmBooking}
        onViewAllTrips={() => {
          setSelectedTarget(null);
          setTripsOpen(true);
        }}
      />

      {/* Saved Trips Drawer */}
      <MyTripsModal
        open={tripsOpen}
        trips={trips}
        onClose={() => setTripsOpen(false)}
        onCancelTrip={handleCancelTrip}
      />
    </div>
  );
}
