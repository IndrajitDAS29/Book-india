import React from 'react';
import { ArrowUpRight, Building2, Bus, Plane, TrainFront } from 'lucide-react';
import {
  FEATURED_ESCAPES,
  INDIA_CITIES,
  POPULAR_CORRIDORS,
  QuickCorridor,
} from '../data/indiaCities';
import { TravelMode } from '../types/booking';
import { formatINR } from '../utils/indiaCatalog';

interface ExploreHomeProps {
  onLaunchDestinationHotel: (cityId: string) => void;
  onLaunchCorridor: (corridor: QuickCorridor) => void;
  onLaunchCityFlight: (cityId: string) => void;
}

const MODE_ICONS: Record<TravelMode, React.ComponentType<{ className?: string }>> = {
  flights: Plane,
  trains: TrainFront,
  buses: Bus,
  hotels: Building2,
};

export const ExploreHome: React.FC<ExploreHomeProps> = ({
  onLaunchDestinationHotel,
  onLaunchCorridor,
  onLaunchCityFlight,
}) => {
  const regionalHighlights = INDIA_CITIES.filter((c) =>
    ['udaipur', 'varanasi', 'srinagar', 'shimla', 'guwahati', 'mysuru', 'jodhpur', 'portblair'].includes(
      c.id
    )
  );

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-20">
      {/* Section 1: Curated Indian Escapes */}
      <section aria-labelledby="escapes-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#EA580C]">Curated Indian Stays</p>
            <h2
              id="escapes-heading"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]"
            >
              Handpicked destinations across India
            </h2>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            From Rajasthan palace courtyards to Himalayan lakes and coastal villas — select any destination to browse verified rooms and fares.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_ESCAPES.map((dest) => (
            <button
              key={dest.cityId}
              type="button"
              onClick={() => onLaunchDestinationHotel(dest.cityId)}
              className="group text-left bg-white rounded-2xl border border-slate-200/85 overflow-hidden hover:border-slate-300 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
            >
              <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                <img
                  src={dest.image}
                  alt={`${dest.title}, ${dest.state}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{dest.state}</span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#EA580C] transition-colors" />
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-[#0F172A]">
                  {dest.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">
                  {dest.subtitle}
                </p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-500">Stays from</span>
                  <span className="font-display font-bold text-[#0F172A]">
                    {formatINR(dest.startingHotelFare)}
                    <span className="font-normal text-slate-400"> / night</span>
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Section 2: Popular Pan-India Routes across Flights, Trains & Buses */}
      <section aria-labelledby="corridors-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#EA580C]">Direct India Corridors</p>
            <h2
              id="corridors-heading"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]"
            >
              Frequent flights, express trains &amp; coaches
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            One click opens live schedules, seat maps, and instant INR pricing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {POPULAR_CORRIDORS.map((corridor) => {
            const Icon = MODE_ICONS[corridor.mode];
            return (
              <button
                key={corridor.id}
                type="button"
                onClick={() => onLaunchCorridor(corridor)}
                className="group text-left bg-white rounded-2xl border border-slate-200/85 hover:border-[#0F172A] p-5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 capitalize">
                    <Icon className="w-4 h-4 text-[#EA580C]" />
                    <span>{corridor.mode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{corridor.duration}</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0F172A] transition-colors" />
                </div>

                <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
                  {corridor.label}
                </h3>
                <p className="mt-1 text-xs text-slate-500">{corridor.operatorHighlight}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-slate-500">Starting fare</span>
                  <span className="font-display text-sm font-bold text-[#0F172A]">
                    {formatINR(corridor.startingFare)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 3: Pan-India Network Directory (Clean Typographic Grid) */}
      <section
        aria-labelledby="pan-india-heading"
        className="bg-white rounded-3xl border border-slate-200/85 p-6 sm:p-10"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-[#EA580C]">Pan-India Coverage</p>
            <h2
              id="pan-india-heading"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] [text-wrap:balance]"
            >
              Every corner of India, one booking desk
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-8 tabular-nums">
            <div>
              <div className="font-display text-2xl font-bold text-[#0F172A]">44+</div>
              <div className="text-xs text-slate-500">Indian Cities &amp; Hubs</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#0F172A]">4 Modes</div>
              <div className="text-xs text-slate-500">Air, Rail, Road &amp; Stays</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold text-[#0F172A]">100%</div>
              <div className="text-xs text-slate-500">India-Exclusive Network</div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {regionalHighlights.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => onLaunchCityFlight(city.id)}
              className="group text-left p-4 rounded-xl border border-slate-100 hover:border-slate-300 hover:bg-slate-50/70 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#EA580C]">
                  {city.airportCode} / {city.stationCode}
                </span>
                <span className="text-[11px] text-slate-400">{city.region}</span>
              </div>
              <div className="mt-1.5 font-display text-base font-bold text-[#0F172A] group-hover:text-[#EA580C] transition-colors">
                {city.name}
              </div>
              <div className="mt-0.5 text-xs text-slate-500 truncate">{city.state}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
