import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, X } from 'lucide-react';
import {
  ConfirmedBooking,
  HotelRoomPlan,
  PassengerDetails,
  SearchQuery,
  TrainClassAvailability,
} from '../types/booking';
import {
  formatINR,
  formatShortDate,
  generatePNR,
  getNightsBetween,
  validatePassengerForm,
  ValidationErrors,
} from '../utils/indiaCatalog';
import { SelectedBookingTarget } from './ResultsWorkspace';
import {
  BusSeatMap,
  FlightSeatMap,
  TrainBerthMap,
} from './SeatLayoutSelector';
import {
  calculateFlightSeatFees,
  generateFlightSeatLayout,
  generateTrainCoachLayout,
  toggleMultiSelection,
} from '../utils/seatLayouts';

interface BookingDrawerProps {
  target: SelectedBookingTarget | null;
  query: SearchQuery;
  onClose: () => void;
  onConfirmBooking: (booking: ConfirmedBooking) => void;
  onViewAllTrips: () => void;
}

const BERTH_PREFERENCES = ['Lower Berth', 'Upper Berth', 'Side Lower', 'Window Seat', 'No Preference'];

export const BookingDrawer: React.FC<BookingDrawerProps> = ({
  target,
  query,
  onClose,
  onConfirmBooking,
  onViewAllTrips,
}) => {
  const [selectedFlightSeats, setSelectedFlightSeats] = useState<string[]>([]);
  const [selectedTrainClass, setSelectedTrainClass] = useState<TrainClassAvailability | null>(
    target?.mode === 'trains' ? target.initialClass : null
  );
  const [selectedTrainBerths, setSelectedTrainBerths] = useState<string[]>([]);
  const [berthPreference, setBerthPreference] = useState<string>('Lower Berth');
  const [selectedBusSeats, setSelectedBusSeats] = useState<string[]>([]);
  const [busDeckTab, setBusDeckTab] = useState<'lower' | 'upper'>('lower');
  const [selectedRoom, setSelectedRoom] = useState<HotelRoomPlan | null>(
    target?.mode === 'hotels' ? target.item.rooms[1] ?? target.item.rooms[0] : null
  );

  const [passenger, setPassenger] = useState<PassengerDetails>({
    fullName: '',
    email: '',
    phone: '',
    age: '',
    gender: 'Male',
    specialRequest: '',
  });
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [seatError, setSeatError] = useState<string | null>(null);
  const [issuedBooking, setIssuedBooking] = useState<ConfirmedBooking | null>(null);

  const flightLayout = useMemo(
    () => (target?.mode === 'flights' ? generateFlightSeatLayout(target.item) : null),
    [target]
  );

  const activeTrainClass =
    target?.mode === 'trains' ? selectedTrainClass ?? target.initialClass : null;

  const trainCoachLayout = useMemo(
    () =>
      target?.mode === 'trains' && activeTrainClass
        ? generateTrainCoachLayout(target.item, activeTrainClass.code)
        : null,
    [target, activeTrainClass]
  );

  // Sync defaults if target changes
  React.useEffect(() => {
    setIssuedBooking(null);
    setErrors({});
    setSeatError(null);
    setSelectedBusSeats([]);
    setSelectedFlightSeats([]);
    setSelectedTrainBerths([]);
    setBusDeckTab('lower');

    if (target?.mode === 'flights') {
      const layout = generateFlightSeatLayout(target.item);
      const freePreferred = layout.seats
        .filter((s) => !s.occupied && s.fee === 0)
        .slice(0, query.travellers);
      const fallbackOpen =
        freePreferred.length > 0
          ? freePreferred
          : layout.seats.filter((s) => !s.occupied).slice(0, query.travellers);
      setSelectedFlightSeats(fallbackOpen.map((s) => s.id));
    }
    if (target?.mode === 'trains') {
      setSelectedTrainClass(target.initialClass);
      const coach = generateTrainCoachLayout(target.item, target.initialClass.code);
      const firstOpen = coach.berths.filter((b) => !b.occupied).slice(0, query.travellers);
      setSelectedTrainBerths(firstOpen.map((b) => b.id));
    }
    if (target?.mode === 'hotels') {
      setSelectedRoom(target.item.rooms[1] ?? target.item.rooms[0]);
    }
    if (target?.mode === 'buses') {
      const firstOpen = target.item.seatMap.filter((s) => !s.booked).slice(0, query.travellers);
      setSelectedBusSeats(firstOpen.map((s) => s.id));
    }
  }, [target, query.travellers]);

  const nights = getNightsBetween(query.departDate, query.returnDate);

  const pricing = useMemo(() => {
    if (!target) {
      return { baseFare: 0, seatFee: 0, taxes: 0, discount: 0, totalAmount: 0 };
    }

    if (target.mode === 'flights') {
      const count = query.travellers;
      const base = target.item.basePrice * count;
      const discount = target.item.discountApplied * count;
      const seatFee = flightLayout
        ? calculateFlightSeatFees(flightLayout, selectedFlightSeats)
        : 0;
      const afterDiscount = target.item.finalPrice * count + seatFee;
      const taxes = Math.round(afterDiscount * 0.12);
      return { baseFare: base, seatFee, taxes, discount, totalAmount: afterDiscount + taxes };
    }

    if (target.mode === 'trains') {
      const cls = selectedTrainClass ?? target.initialClass;
      const base = cls.price * query.travellers;
      const taxes = Math.round(base * 0.05);
      return { baseFare: base, seatFee: 0, taxes, discount: 0, totalAmount: base + taxes };
    }

    if (target.mode === 'buses') {
      const seatsPicked = target.item.seatMap.filter((s) => selectedBusSeats.includes(s.id));
      const base =
        seatsPicked.length > 0
          ? seatsPicked.reduce((acc, s) => acc + s.price, 0)
          : target.item.price * query.travellers;
      const taxes = Math.round(base * 0.05);
      return { baseFare: base, seatFee: 0, taxes, discount: 0, totalAmount: base + taxes };
    }

    const room = selectedRoom ?? target.item.rooms[0];
    const base = room.pricePerNight * nights * query.rooms;
    const taxes = Math.round(base * 0.12);
    return { baseFare: base, seatFee: 0, taxes, discount: 0, totalAmount: base + taxes };
  }, [
    target,
    query.travellers,
    query.rooms,
    nights,
    flightLayout,
    selectedFlightSeats,
    selectedTrainClass,
    selectedBusSeats,
    selectedRoom,
  ]);

  if (!target) return null;

  const handleToggleFlightSeat = (seatId: string) => {
    setSeatError(null);
    setSelectedFlightSeats((prev) => toggleMultiSelection(prev, seatId, query.travellers));
  };

  const handleSelectTrainClass = (cls: TrainClassAvailability) => {
    setSelectedTrainClass(cls);
    setSeatError(null);
    if (target.mode === 'trains') {
      const coach = generateTrainCoachLayout(target.item, cls.code);
      const firstOpen = coach.berths.filter((b) => !b.occupied).slice(0, query.travellers);
      setSelectedTrainBerths(firstOpen.map((b) => b.id));
    }
  };

  const handleToggleTrainBerth = (berthId: string) => {
    setSeatError(null);
    setSelectedTrainBerths((prev) => toggleMultiSelection(prev, berthId, query.travellers));
  };

  const toggleBusSeat = (seatId: string) => {
    setSeatError(null);
    setSelectedBusSeats((prev) => toggleMultiSelection(prev, seatId, query.travellers));
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validatePassengerForm(passenger);
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    if (target.mode === 'flights' && selectedFlightSeats.length === 0) {
      setSeatError('Please select at least one cabin seat before confirming.');
      return;
    }

    if (target.mode === 'trains' && selectedTrainBerths.length === 0) {
      setSeatError('Please choose at least one berth or seat in the coach layout.');
      return;
    }

    if (target.mode === 'buses' && selectedBusSeats.length === 0) {
      setSeatError('Please select at least one seat on the coach deck.');
      return;
    }

    setErrors({});
    setSeatError(null);

    const pnr = generatePNR(
      target.mode,
      `${target.item.id}-${passenger.fullName}-${Date.now()}`
    );

    let booking: ConfirmedBooking;

    const { baseFare, taxes, discount, totalAmount } = pricing;

    if (target.mode === 'flights') {
      const seatLabelPrefix = selectedFlightSeats.length > 1 ? 'Seats' : 'Seat';
      booking = {
        id: `bk-${Date.now()}`,
        pnr,
        mode: 'flights',
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        title: `${target.item.airline} · ${target.item.flightNumber}`,
        subtitle: `${target.item.aircraft} · ${target.item.cabin}`,
        fromCode: target.item.fromCity.airportCode,
        fromLabel: target.item.fromCity.name,
        toCode: target.item.toCity.airportCode,
        toLabel: target.item.toCity.name,
        dateLabel: formatShortDate(query.departDate),
        timeLabel: `${target.item.departTime} — ${target.item.arriveTime} (${target.item.durationLabel})`,
        selectionLabel: `${seatLabelPrefix} ${selectedFlightSeats.join(', ')} · ${target.item.cabin}`,
        travellersCount: query.travellers,
        passenger,
        baseFare,
        taxes,
        discount,
        totalAmount,
      };
    } else if (target.mode === 'trains') {
      const cls = selectedTrainClass ?? target.initialClass;
      const berthMap = new Map(trainCoachLayout?.berths.map((b) => [b.id, b]) ?? []);
      const berthSummary = selectedTrainBerths
        .map((id) => {
          const b = berthMap.get(id);
          return b ? `${b.number} (${b.type})` : id;
        })
        .join(', ');
      const coachPrefix = trainCoachLayout ? `Coach ${trainCoachLayout.coachCode} · ` : '';

      booking = {
        id: `bk-${Date.now()}`,
        pnr,
        mode: 'trains',
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        title: `${target.item.trainName} (#${target.item.trainNumber})`,
        subtitle: `${target.item.category} · ${query.trainQuota} Quota`,
        fromCode: target.item.fromCity.stationCode,
        fromLabel: target.item.fromCity.stationName,
        toCode: target.item.toCity.stationCode,
        toLabel: target.item.toCity.stationName,
        dateLabel: formatShortDate(query.departDate),
        timeLabel: `${target.item.departTime} — ${target.item.arriveTime} (${target.item.durationLabel})`,
        selectionLabel: `${coachPrefix}Berth ${berthSummary} · ${cls.code} (${berthPreference})`,
        travellersCount: query.travellers,
        passenger,
        baseFare,
        taxes,
        discount,
        totalAmount,
      };
    } else if (target.mode === 'buses') {
      booking = {
        id: `bk-${Date.now()}`,
        pnr,
        mode: 'buses',
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        title: `${target.item.operator}`,
        subtitle: target.item.busName,
        fromCode: target.item.fromCity.name.slice(0, 3).toUpperCase(),
        fromLabel: target.item.boardingPoint,
        toCode: target.item.toCity.name.slice(0, 3).toUpperCase(),
        toLabel: target.item.droppingPoint,
        dateLabel: formatShortDate(query.departDate),
        timeLabel: `${target.item.departTime} — ${target.item.arriveTime} (${target.item.durationLabel})`,
        selectionLabel: `Seats ${selectedBusSeats.join(', ')} · ${target.item.busType}`,
        travellersCount: selectedBusSeats.length,
        passenger,
        baseFare,
        taxes,
        discount,
        totalAmount,
      };
    } else {
      const room = selectedRoom ?? target.item.rooms[0];
      booking = {
        id: `bk-${Date.now()}`,
        pnr,
        mode: 'hotels',
        createdAt: new Date().toISOString(),
        status: 'Confirmed',
        title: target.item.name,
        subtitle: `${target.item.neighborhood}, ${target.item.city.name}`,
        fromLabel: `${formatShortDate(query.departDate)} to ${formatShortDate(query.returnDate)}`,
        dateLabel: `${nights} ${nights === 1 ? 'Night' : 'Nights'}`,
        timeLabel: 'Check-in 2:00 PM · Check-out 12:00 PM',
        selectionLabel: `${room.roomName} · ${query.rooms} ${query.rooms === 1 ? 'Room' : 'Rooms'}`,
        travellersCount: query.travellers,
        passenger,
        baseFare,
        taxes,
        discount,
        totalAmount,
      };
    }

    setIssuedBooking(booking);
    onConfirmBooking(booking);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Complete booking"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex justify-end"
    >
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
        {/* Drawer Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              {issuedBooking
                ? 'Booking Confirmed'
                : target.mode === 'hotels'
                  ? 'Select Room & Guest Details'
                  : target.mode === 'buses'
                    ? 'Choose Coach Seats & Passenger'
                    : target.mode === 'trains'
                      ? 'Choose Coach Berth & Passenger'
                      : 'Choose Cabin Seat & Passenger'}
            </h2>
            <p className="text-xs text-slate-500">
              {target.mode === 'hotels'
                ? `${target.item.name}, ${target.item.city.name}`
                : `${target.item.fromCity.name} to ${target.item.toCity.name} · ${formatShortDate(
                    query.departDate
                  )}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking panel"
            className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Confirmed Digital Ticket / Boarding Pass View */}
        {issuedBooking ? (
          <div className="p-6 sm:p-8 flex-1 space-y-6">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200/80">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-display text-sm font-bold text-emerald-950">
                  E-Ticket issued for {issuedBooking.passenger.fullName}
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Saved to My Trips · Confirmation sent to {issuedBooking.passenger.email}
                </p>
              </div>
            </div>

            {/* Boarding Pass / Voucher Card (inspired by Screenshot #6) */}
            <div
              data-testid="digital-boarding-pass"
              className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm"
            >
              <div className="bg-[#0F172A] text-white px-6 py-5">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-300">
                  <span>Book India Digital Pass</span>
                  <span className="font-mono font-semibold text-white">PNR {issuedBooking.pnr}</span>
                </div>
                <div className="mt-3 font-display text-xl font-bold">{issuedBooking.title}</div>
                <div className="text-xs text-slate-300 mt-0.5">{issuedBooking.subtitle}</div>
              </div>

              <div className="p-6 space-y-5">
                {issuedBooking.toLabel ? (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="font-mono text-2xl font-bold text-[#0F172A]">
                        {issuedBooking.fromCode}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{issuedBooking.fromLabel}</div>
                    </div>
                    <div className="flex-1 border-t border-dashed border-slate-300 mx-2" />
                    <div className="text-right">
                      <div className="font-mono text-2xl font-bold text-[#0F172A]">
                        {issuedBooking.toCode}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{issuedBooking.toLabel}</div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-xs text-slate-500">Stay Dates</div>
                    <div className="font-display text-base font-bold text-[#0F172A] mt-0.5">
                      {issuedBooking.fromLabel}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Passenger</div>
                    <div className="font-semibold text-[#0F172A] mt-0.5">
                      {issuedBooking.passenger.fullName}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Schedule</div>
                    <div className="font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                      {issuedBooking.timeLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Assignment</div>
                    <div className="font-semibold text-[#0F172A] mt-0.5">
                      {issuedBooking.selectionLabel}
                    </div>
                  </div>
                </div>

                {/* Perforated Divider & Clean SVG Barcode */}
                <div className="pt-5 border-t border-dashed border-slate-200 flex flex-col items-center">
                  <svg
                    viewBox="0 0 260 44"
                    className="w-full max-w-[260px] h-11 text-[#0F172A]"
                    aria-label={`Ticket barcode for ${issuedBooking.pnr}`}
                  >
                    {[
                      2, 6, 9, 14, 18, 21, 27, 30, 34, 40, 44, 48, 55, 58, 63, 68, 72, 77, 83, 86,
                      92, 97, 102, 106, 112, 118, 122, 127, 132, 138, 143, 147, 154, 159, 165, 170,
                      175, 181, 185, 191, 197, 202, 206, 212, 218, 224, 228, 234, 240, 246, 252,
                    ].map((x, i) => (
                      <rect
                        key={x}
                        x={x}
                        y={2}
                        width={i % 3 === 0 ? 3.2 : i % 2 === 0 ? 1.8 : 1.2}
                        height={40}
                        fill="currentColor"
                      />
                    ))}
                  </svg>
                  <span className="mt-2 font-mono text-[11px] tracking-[0.2em] text-slate-500">
                    {issuedBooking.pnr}
                  </span>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Total Paid (incl. taxes)</span>
                  <span className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                    {formatINR(issuedBooking.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onViewAllTrips}
                className="flex-1 py-3 text-sm font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Open My Trips
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 text-sm font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} noValidate className="p-6 space-y-7 flex-1">
            {/* STEP 1: MODE-SPECIFIC SELECTION */}
            {target.mode === 'flights' && flightLayout && (
              <FlightSeatMap
                layout={flightLayout}
                selectedSeatIds={selectedFlightSeats}
                maxSelectable={query.travellers}
                error={seatError}
                onToggleSeat={handleToggleFlightSeat}
                onClearSelection={() => setSelectedFlightSeats([])}
              />
            )}

            {target.mode === 'trains' && trainCoachLayout && (
              <div className="space-y-4">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  1. Choose Coach Class &amp; Berth
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {target.item.classes.map((cls) => {
                    const active = activeTrainClass?.code === cls.code;
                    return (
                      <button
                        key={cls.code}
                        type="button"
                        onClick={() => handleSelectTrainClass(cls)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-[#0F172A] bg-[#0F172A] text-white'
                            : 'border-slate-200 bg-white hover:border-slate-300 text-[#0F172A]'
                        }`}
                      >
                        <div className="font-mono text-xs font-bold">{cls.code}</div>
                        <div className="font-display text-sm font-bold mt-0.5 tabular-nums">
                          {formatINR(cls.price)}
                        </div>
                        <div className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-emerald-700'}`}>
                          {cls.status}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <TrainBerthMap
                  layout={trainCoachLayout}
                  selectedBerthIds={selectedTrainBerths}
                  maxSelectable={query.travellers}
                  error={seatError}
                  onToggleBerth={handleToggleTrainBerth}
                  onClearSelection={() => setSelectedTrainBerths([])}
                />

                <div>
                  <label
                    htmlFor="berth-preference"
                    className="block text-xs font-medium text-slate-600 mb-1.5"
                  >
                    Fallback Berth Preference (if auto-reassigned)
                  </label>
                  <select
                    id="berth-preference"
                    value={berthPreference}
                    onChange={(e) => setBerthPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F172A]"
                  >
                    {BERTH_PREFERENCES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {target.mode === 'buses' && (
              <BusSeatMap
                bus={target.item}
                deck={busDeckTab}
                selectedSeatIds={selectedBusSeats}
                maxSelectable={query.travellers}
                error={seatError}
                onDeckChange={setBusDeckTab}
                onToggleSeat={toggleBusSeat}
                onClearSelection={() => setSelectedBusSeats([])}
              />
            )}

            {target.mode === 'hotels' && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  1. Choose Room &amp; Rate Plan
                </h3>
                {target.item.rooms.map((room) => {
                  const active = selectedRoom?.id === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setSelectedRoom(room)}
                      className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[#0F172A] bg-slate-50/90 ring-1 ring-[#0F172A]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="font-display text-sm font-bold text-[#0F172A]">
                            {room.roomName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {room.bedConfig} · {room.sizeSqFt} sq ft
                          </div>
                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-emerald-700">
                            {room.perks.map((p) => (
                              <span key={p} className="inline-flex items-center gap-1">
                                <Check className="w-3 h-3" /> {p}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs text-slate-400 line-through tabular-nums">
                            {formatINR(room.originalPrice)}
                          </div>
                          <div className="font-display text-base font-bold text-[#0F172A] tabular-nums">
                            {formatINR(room.pricePerNight)}
                          </div>
                          <div className="text-[11px] text-slate-500">per night</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 2: PASSENGER / GUEST DETAILS WITH VALIDATION */}
            <div className="space-y-4 pt-5 border-t border-slate-100">
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                2. Primary {target.mode === 'hotels' ? 'Guest' : 'Passenger'} Details
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="bk-full-name" className="block text-xs font-medium text-slate-600 mb-1">
                    Full Name (as on Government ID)
                  </label>
                  <input
                    id="bk-full-name"
                    type="text"
                    value={passenger.fullName}
                    onChange={(e) => {
                      setPassenger({ ...passenger, fullName: e.target.value });
                      setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    placeholder="e.g. Aarav Sharma"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none ${
                      errors.fullName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 focus:border-[#0F172A]'
                    }`}
                  />
                  {errors.fullName && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="bk-email" className="block text-xs font-medium text-slate-600 mb-1">
                    Email Address
                  </label>
                  <input
                    id="bk-email"
                    type="email"
                    value={passenger.email}
                    onChange={(e) => {
                      setPassenger({ ...passenger, email: e.target.value });
                      setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder="name@example.in"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none ${
                      errors.email
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 focus:border-[#0F172A]'
                    }`}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="bk-phone" className="block text-xs font-medium text-slate-600 mb-1">
                    Indian Mobile (+91)
                  </label>
                  <input
                    id="bk-phone"
                    type="tel"
                    value={passenger.phone}
                    onChange={(e) => {
                      setPassenger({ ...passenger, phone: e.target.value });
                      setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    placeholder="9876543210"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none tabular-nums ${
                      errors.phone
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 focus:border-[#0F172A]'
                    }`}
                  />
                  {errors.phone && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="bk-age" className="block text-xs font-medium text-slate-600 mb-1">
                    Age
                  </label>
                  <input
                    id="bk-age"
                    type="number"
                    min={1}
                    max={110}
                    value={passenger.age}
                    onChange={(e) => {
                      setPassenger({ ...passenger, age: e.target.value });
                      setErrors((prev) => ({ ...prev, age: undefined }));
                    }}
                    placeholder="28"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none tabular-nums ${
                      errors.age
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-200 focus:border-[#0F172A]'
                    }`}
                  />
                  {errors.age && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {errors.age}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="bk-gender" className="block text-xs font-medium text-slate-600 mb-1">
                    Gender
                  </label>
                  <select
                    id="bk-gender"
                    value={passenger.gender}
                    onChange={(e) =>
                      setPassenger({
                        ...passenger,
                        gender: e.target.value as PassengerDetails['gender'],
                      })
                    }
                    className="w-full px-3.5 py-2.5 text-sm bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-[#0F172A]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* STEP 3: FARE SUMMARY & SUBMIT */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Base Fare</span>
                <span className="tabular-nums font-medium">{formatINR(pricing.baseFare)}</span>
              </div>
              {pricing.seatFee > 0 && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Seat Selection Fee</span>
                  <span className="tabular-nums font-medium">{formatINR(pricing.seatFee)}</span>
                </div>
              )}
              {pricing.discount > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Special Fare Discount</span>
                  <span className="tabular-nums font-medium">−{formatINR(pricing.discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-slate-600">
                <span>GST &amp; Convenience Taxes</span>
                <span className="tabular-nums font-medium">{formatINR(pricing.taxes)}</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-display font-bold text-[#0F172A]">Total Payable</span>
                <span className="font-display text-xl font-bold text-[#0F172A] tabular-nums">
                  {formatINR(pricing.totalAmount)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 text-sm font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              Confirm &amp; Issue E-Ticket ({formatINR(pricing.totalAmount)})
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
