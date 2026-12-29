import React from 'react';
import { Building2, Bus, Plane, TrainFront, Trash2, X } from 'lucide-react';
import { ConfirmedBooking, TravelMode } from '../types/booking';
import { formatINR } from '../utils/indiaCatalog';

interface MyTripsModalProps {
  open: boolean;
  trips: ConfirmedBooking[];
  onClose: () => void;
  onCancelTrip: (id: string) => void;
}

const MODE_ICON: Record<TravelMode, React.ComponentType<{ className?: string }>> = {
  flights: Plane,
  trains: TrainFront,
  buses: Bus,
  hotels: Building2,
};

export const MyTripsModal: React.FC<MyTripsModalProps> = ({
  open,
  trips,
  onClose,
  onCancelTrip,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Trips and Bookings"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex justify-end"
    >
      <div className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">My Trips</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {trips.length} {trips.length === 1 ? 'reservation' : 'reservations'} across India
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Trips"
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex-1 space-y-4">
          {trips.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-base font-semibold text-[#0F172A]">
                No upcoming bookings yet
              </p>
              <p className="mt-1.5 text-sm text-slate-500 max-w-xs mx-auto">
                Search any domestic flight, Indian Railways train, intercity bus, or hotel to issue your first digital ticket.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Start Exploring
              </button>
            </div>
          ) : (
            trips.map((trip) => {
              const Icon = MODE_ICON[trip.mode];
              return (
                <article
                  key={trip.id}
                  className="rounded-2xl border border-slate-200 p-5 space-y-3 bg-white"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-9 h-9 rounded-lg bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs text-slate-500 flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#EA580C]">
                            {trip.pnr}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              trip.status === 'Confirmed'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-slate-400 line-through'
                            }
                          >
                            {trip.status}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#0F172A]">
                          {trip.title}
                        </h3>
                      </div>
                    </div>

                    <span className="font-display text-base font-bold text-[#0F172A] tabular-nums">
                      {formatINR(trip.totalAmount)}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
                    <div>
                      <strong className="text-[#0F172A]">
                        {trip.toLabel ? `${trip.fromLabel} → ${trip.toLabel}` : trip.subtitle}
                      </strong>
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      {trip.dateLabel} · {trip.timeLabel}
                    </div>
                    <div className="text-slate-500">
                      {trip.passenger.fullName} · {trip.selectionLabel}
                    </div>
                  </div>

                  {trip.status === 'Confirmed' && (
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onCancelTrip(trip.id)}
                        aria-label={`Cancel booking ${trip.pnr}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Cancel reservation</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
