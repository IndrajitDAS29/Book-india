import React, { useState } from 'react';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { BusOption, BusSeat } from '../types/booking';
import { formatINR } from '../utils/indiaCatalog';
import {
  FlightCabinLayout,
  FlightSeat,
  groupBusSeatsByDeck,
  TrainBerth,
  TrainCoachLayout,
} from '../utils/seatLayouts';

/* Shared Legend Swatch */
const LegendItem: React.FC<{ swatchClass: string; label: string }> = ({
  swatchClass,
  label,
}) => (
  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 whitespace-nowrap">
    <span aria-hidden="true" className={`w-3.5 h-3.5 rounded-[4px] border shrink-0 ${swatchClass}`} />
    <span>{label}</span>
  </span>
);

/* -------------------------------------------------------------------------- */
/* FLIGHT CABIN SEAT MAP                                                      */
/* -------------------------------------------------------------------------- */

interface FlightSeatMapProps {
  layout: FlightCabinLayout;
  selectedSeatIds: string[];
  maxSelectable: number;
  error?: string | null;
  onToggleSeat: (seatId: string) => void;
  onClearSelection: () => void;
}

export const FlightSeatMap: React.FC<FlightSeatMapProps> = ({
  layout,
  selectedSeatIds,
  maxSelectable,
  error,
  onToggleSeat,
  onClearSelection,
}) => {
  const [hoveredSeat, setHoveredSeat] = useState<FlightSeat | null>(null);
  const seatById = new Map(layout.seats.map((s) => [s.id, s]));

  const inspectedSeat =
    hoveredSeat ??
    (selectedSeatIds.length > 0 ? seatById.get(selectedSeatIds[selectedSeatIds.length - 1]) ?? null : null);

  const selectedFeeTotal = selectedSeatIds.reduce(
    (sum, id) => sum + (seatById.get(id)?.fee ?? 0),
    0
  );

  const isWideRow = layout.leftCols.length === 3;

  return (
    <div className="space-y-3" data-testid="flight-seat-map">
      {/* Header & Selection Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            1. Select Cabin {maxSelectable > 1 ? 'Seats' : 'Seat'}
          </h3>
          <p className="text-[11px] text-slate-500">
            {layout.aircraft} · {layout.cabin} · {layout.leftCols.length}-{layout.rightCols.length} layout
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-600 tabular-nums">
            <strong className="font-semibold text-[#0F172A]">
              {selectedSeatIds.length}/{maxSelectable}
            </strong>{' '}
            selected
            {selectedSeatIds.length > 0 && (
              <span className="ml-1.5 font-mono font-semibold text-[#0F172A]">
                ({selectedSeatIds.join(', ')})
              </span>
            )}
          </span>
          {selectedSeatIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 px-3 rounded-lg bg-slate-50 border border-slate-200/70">
        <LegendItem swatchClass="bg-white border-slate-300" label="Standard (Free)" />
        <LegendItem swatchClass="bg-sky-50 border-sky-400" label="Preferred / Window" />
        <LegendItem swatchClass="bg-amber-50 border-amber-500" label="Extra Legroom" />
        <LegendItem swatchClass="bg-[#EA580C] border-[#EA580C]" label="Selected" />
        <LegendItem swatchClass="bg-slate-200 border-slate-300" label="Occupied" />
      </div>

      {/* Fuselage Shell */}
      <div className="relative rounded-2xl border border-slate-200/90 bg-slate-50/70 px-3 sm:px-5 pt-4 pb-5 overflow-x-auto">
        <div className="mx-auto max-w-[390px]">
          {/* Nose / Cockpit Orientation */}
          <div className="mx-auto w-[86%] rounded-t-[48px] border-x-2 border-t-2 border-slate-200 bg-white pt-4 pb-3 px-4 text-center">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase text-slate-400">
              <ArrowUp className="w-3 h-3 text-slate-400" />
              <span>Front · Cockpit</span>
            </div>
          </div>

          {/* Main Cabin Body */}
          <div className="relative border-x-2 border-b-2 border-slate-200 rounded-b-3xl bg-white px-3 sm:px-5 pt-2 pb-5">
            {/* Column Headers */}
            <div
              className={`grid items-center gap-1.5 mb-2 text-center font-mono text-[11px] font-semibold text-slate-400 ${
                isWideRow ? 'grid-cols-[1fr_1fr_1fr_30px_1fr_1fr_1fr]' : 'grid-cols-[1fr_1fr_34px_1fr_1fr]'
              }`}
            >
              {layout.leftCols.map((c) => (
                <span key={c}>{c}</span>
              ))}
              <span aria-hidden="true" />
              {layout.rightCols.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>

            {/* Rows */}
            <div className="space-y-1.5">
              {layout.rows.map((row) => {
                const isExit = layout.exitRows.includes(row);
                const leftSeats = layout.leftCols
                  .map((c) => seatById.get(`${row}${c}`))
                  .filter(Boolean) as FlightSeat[];
                const rightSeats = layout.rightCols
                  .map((c) => seatById.get(`${row}${c}`))
                  .filter(Boolean) as FlightSeat[];

                return (
                  <div key={row} className={isExit ? 'pt-3 pb-1' : ''}>
                    {isExit && (
                      <div className="flex items-center justify-between text-[10px] font-semibold text-amber-700 mb-1.5 px-1">
                        <span>← Wing Exit</span>
                        <span className="h-[1px] flex-1 bg-amber-200 mx-2" />
                        <span>Extra Legroom</span>
                        <span className="h-[1px] flex-1 bg-amber-200 mx-2" />
                        <span>Exit Wing →</span>
                      </div>
                    )}

                    <div
                      className={`grid items-center gap-1.5 ${
                        isWideRow
                          ? 'grid-cols-[1fr_1fr_1fr_30px_1fr_1fr_1fr]'
                          : 'grid-cols-[1fr_1fr_34px_1fr_1fr]'
                      }`}
                    >
                      {leftSeats.map((seat) => (
                        <FlightSeatButton
                          key={seat.id}
                          seat={seat}
                          selected={selectedSeatIds.includes(seat.id)}
                          onClick={() => onToggleSeat(seat.id)}
                          onHover={setHoveredSeat}
                        />
                      ))}

                      <span className="text-center font-mono text-[11px] font-medium text-slate-400 tabular-nums">
                        {row}
                      </span>

                      {rightSeats.map((seat) => (
                        <FlightSeatButton
                          key={seat.id}
                          seat={seat}
                          selected={selectedSeatIds.includes(seat.id)}
                          onClick={() => onToggleSeat(seat.id)}
                          onHover={setHoveredSeat}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live Seat Inspector Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs">
        {inspectedSeat ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="font-mono font-bold text-[#0F172A]">{inspectedSeat.id}</span>
            <span aria-hidden="true">·</span>
            <span>{inspectedSeat.position}</span>
            <span aria-hidden="true">·</span>
            <span>{inspectedSeat.zone}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {inspectedSeat.occupied
                ? 'Occupied'
                : inspectedSeat.fee === 0
                  ? 'Free'
                  : `+${formatINR(inspectedSeat.fee)}`}
            </span>
          </div>
        ) : (
          <span className="text-slate-500">Tap any open seat to assign your position in the cabin.</span>
        )}

        <span className="font-medium text-slate-700 tabular-nums">
          Seat fee:{' '}
          <strong className="text-[#0F172A]">
            {selectedFeeTotal === 0 ? 'Free' : formatINR(selectedFeeTotal)}
          </strong>
        </span>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const FlightSeatButton: React.FC<{
  seat: FlightSeat;
  selected: boolean;
  onClick: () => void;
  onHover: (seat: FlightSeat | null) => void;
}> = ({ seat, selected, onClick, onHover }) => {
  const baseClass = seat.occupied
    ? 'bg-slate-200/90 border-slate-200 text-slate-400 cursor-not-allowed'
    : selected
      ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm cursor-pointer'
      : seat.exitRow
        ? 'bg-amber-50 border-amber-400 text-amber-950 hover:border-amber-600 cursor-pointer'
        : seat.fee > 0
          ? 'bg-sky-50/80 border-sky-300 text-sky-950 hover:border-sky-600 cursor-pointer'
          : 'bg-white border-slate-300 text-[#0F172A] hover:border-[#0F172A] cursor-pointer';

  return (
    <button
      type="button"
      disabled={seat.occupied}
      aria-pressed={selected}
      aria-label={`Seat ${seat.id}, ${seat.position}, ${seat.zone}, ${
        seat.occupied ? 'occupied' : seat.fee === 0 ? 'free' : formatINR(seat.fee)
      }`}
      onClick={onClick}
      onMouseEnter={() => onHover(seat)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(seat)}
      className={`h-9 rounded-t-lg rounded-b-[5px] border flex flex-col items-center justify-center transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-1 ${baseClass}`}
    >
      <span className="font-mono text-[11px] font-bold leading-none">{seat.id}</span>
      {!seat.occupied && seat.fee > 0 && (
        <span
          className={`text-[8px] font-medium leading-none mt-0.5 tabular-nums ${
            selected ? 'text-white/90' : 'text-slate-500'
          }`}
        >
          +{seat.fee}
        </span>
      )}
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* INDIAN RAILWAYS COACH & BERTH LAYOUT MAP                                   */
/* -------------------------------------------------------------------------- */

interface TrainBerthMapProps {
  layout: TrainCoachLayout;
  selectedBerthIds: string[];
  maxSelectable: number;
  error?: string | null;
  onToggleBerth: (berthId: string) => void;
  onClearSelection: () => void;
}

export const TrainBerthMap: React.FC<TrainBerthMapProps> = ({
  layout,
  selectedBerthIds,
  maxSelectable,
  error,
  onToggleBerth,
  onClearSelection,
}) => {
  const [hoveredBerth, setHoveredBerth] = useState<TrainBerth | null>(null);
  const berthById = new Map(layout.berths.map((b) => [b.id, b]));
  const inspectedBerth =
    hoveredBerth ??
    (selectedBerthIds.length > 0
      ? berthById.get(selectedBerthIds[selectedBerthIds.length - 1]) ?? null
      : null);

  return (
    <div className="space-y-3" data-testid="train-berth-map">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-sm font-bold text-[#0F172A]">
            Coach {layout.coachCode} · Interactive Berth Layout
          </h4>
          <p className="text-[11px] text-slate-500 tabular-nums">
            {layout.classLabel} · {layout.availableBerths} of {layout.totalBerths} open
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-600 tabular-nums">
            <strong className="font-semibold text-[#0F172A]">
              {selectedBerthIds.length}/{maxSelectable}
            </strong>{' '}
            selected
            {selectedBerthIds.length > 0 && (
              <span className="ml-1.5 font-mono font-semibold text-[#0F172A]">
                ({selectedBerthIds.join(', ')})
              </span>
            )}
          </span>
          {selectedBerthIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 px-3 rounded-lg bg-slate-50 border border-slate-200/70">
        <LegendItem swatchClass="bg-white border-slate-300" label="Available" />
        <LegendItem swatchClass="bg-[#EA580C] border-[#EA580C]" label="Selected" />
        <LegendItem swatchClass="bg-rose-50 border-rose-300" label="Ladies Quota" />
        <LegendItem swatchClass="bg-slate-200 border-slate-300" label="Booked" />
      </div>

      {/* Coach Shell */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3 sm:p-4 overflow-x-auto">
        <div className="mx-auto max-w-[480px] rounded-xl border-2 border-slate-300/80 bg-white overflow-hidden">
          {/* Coach Header */}
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Entry Door · Washroom</span>
            <span className="font-mono text-[#0F172A]">Coach {layout.coachCode} ({layout.classCode})</span>
            <span>Door →</span>
          </div>

          {layout.layoutType === 'chair-car' ? (
            <div className="p-3 sm:p-4 space-y-2">
              <div className="grid grid-cols-[1fr_1fr_32px_1fr_1fr_1fr] gap-1.5 text-center font-mono text-[10px] font-semibold text-slate-400">
                <span>WS</span>
                <span>AS</span>
                <span />
                <span>AS</span>
                <span>MS</span>
                <span>WS</span>
              </div>
              {layout.bays.map((rowNum) => {
                const rowSeats = layout.berths
                  .filter((b) => b.bay === rowNum)
                  .sort((a, b) => a.slotIndex - b.slotIndex);
                const left = rowSeats.filter((b) => b.side === 'left');
                const right = rowSeats.filter((b) => b.side === 'right');

                return (
                  <div
                    key={rowNum}
                    className="grid grid-cols-[1fr_1fr_32px_1fr_1fr_1fr] gap-1.5 items-center"
                  >
                    {left.map((b) => (
                      <TrainBerthButton
                        key={b.id}
                        berth={b}
                        selected={selectedBerthIds.includes(b.id)}
                        compact
                        onClick={() => onToggleBerth(b.id)}
                        onHover={setHoveredBerth}
                      />
                    ))}
                    <span className="text-center font-mono text-[10px] text-slate-400 tabular-nums">
                      R{rowNum}
                    </span>
                    {right.map((b) => (
                      <TrainBerthButton
                        key={b.id}
                        berth={b}
                        selected={selectedBerthIds.includes(b.id)}
                        compact
                        onClick={() => onToggleBerth(b.id)}
                        onHover={setHoveredBerth}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          ) : layout.layoutType === 'coupe' ? (
            <div className="p-3 sm:p-4 space-y-3">
              {layout.bays.map((bayNum) => {
                const bayBerths = layout.berths.filter((b) => b.bay === bayNum);
                const isCoupe = bayBerths.length === 2;
                const letter = ['A', 'B', 'C', 'D'][bayNum - 1] ?? String(bayNum);
                const row0 = bayBerths.filter((b) => b.rowInBay === 0);
                const row1 = bayBerths.filter((b) => b.rowInBay === 1);

                return (
                  <div
                    key={bayNum}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 grid grid-cols-[1fr_44px] gap-3 items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                        <span>{isCoupe ? `Coupe ${letter} (2-Berth Private)` : `Cabin ${letter} (4-Berth)`}</span>
                        <span>Window Side</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {row0.map((b) => (
                          <TrainBerthButton
                            key={b.id}
                            berth={b}
                            selected={selectedBerthIds.includes(b.id)}
                            onClick={() => onToggleBerth(b.id)}
                            onHover={setHoveredBerth}
                          />
                        ))}
                      </div>
                      {row1.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-dashed border-slate-200">
                          {row1.map((b) => (
                            <TrainBerthButton
                              key={b.id}
                              berth={b}
                              selected={selectedBerthIds.includes(b.id)}
                              onClick={() => onToggleBerth(b.id)}
                              onHover={setHoveredBerth}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="h-full min-h-[60px] rounded-lg border border-dashed border-slate-300 bg-white flex items-center justify-center">
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-400 [writing-mode:vertical-rl] rotate-180">
                        Corridor
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Standard 2A / 3A / SL Bays: Main Cabin | Aisle | Side Berths */
            <div className="p-3 sm:p-4 space-y-3">
              {layout.bays.map((bayNum) => {
                const bayBerths = layout.berths.filter((b) => b.bay === bayNum);
                const mainRow0 = bayBerths
                  .filter((b) => b.side === 'main' && b.rowInBay === 0)
                  .sort((a, b) => a.slotIndex - b.slotIndex);
                const mainRow1 = bayBerths
                  .filter((b) => b.side === 'main' && b.rowInBay === 1)
                  .sort((a, b) => a.slotIndex - b.slotIndex);
                const sideLower = bayBerths.find((b) => b.side === 'side' && b.rowInBay === 0);
                const sideUpper = bayBerths.find((b) => b.side === 'side' && b.rowInBay === 1);
                const isThreeTier = mainRow0.length === 3;

                return (
                  <div
                    key={bayNum}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-2.5 sm:p-3"
                  >
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 mb-2 px-0.5">
                      <span>Bay {bayNum} · Main Cabin</span>
                      <span>Side Window</span>
                    </div>

                    <div className="grid grid-cols-[1fr_24px_76px] sm:grid-cols-[1fr_30px_88px] gap-2 items-stretch">
                      {/* Main Facing Rows */}
                      <div className="flex flex-col justify-between gap-2">
                        <div
                          className={`grid gap-1.5 ${isThreeTier ? 'grid-cols-3' : 'grid-cols-2'}`}
                        >
                          {mainRow0.map((b) => (
                            <TrainBerthButton
                              key={b.id}
                              berth={b}
                              selected={selectedBerthIds.includes(b.id)}
                              onClick={() => onToggleBerth(b.id)}
                              onHover={setHoveredBerth}
                            />
                          ))}
                        </div>
                        <div
                          className={`grid gap-1.5 ${isThreeTier ? 'grid-cols-3' : 'grid-cols-2'}`}
                        >
                          {mainRow1.map((b) => (
                            <TrainBerthButton
                              key={b.id}
                              berth={b}
                              selected={selectedBerthIds.includes(b.id)}
                              onClick={() => onToggleBerth(b.id)}
                              onHover={setHoveredBerth}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Vertical Aisle Divider */}
                      <div className="flex flex-col items-center justify-center border-x border-dashed border-slate-200/90">
                        <span className="text-[8px] font-semibold uppercase tracking-widest text-slate-300 [writing-mode:vertical-rl] rotate-180">
                          Aisle
                        </span>
                      </div>

                      {/* Side Berths */}
                      <div className="flex flex-col justify-between gap-2">
                        {sideLower && (
                          <TrainBerthButton
                            berth={sideLower}
                            selected={selectedBerthIds.includes(sideLower.id)}
                            onClick={() => onToggleBerth(sideLower.id)}
                            onHover={setHoveredBerth}
                          />
                        )}
                        {sideUpper && (
                          <TrainBerthButton
                            berth={sideUpper}
                            selected={selectedBerthIds.includes(sideUpper.id)}
                            onClick={() => onToggleBerth(sideUpper.id)}
                            onHover={setHoveredBerth}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-slate-100 border-t border-slate-200 px-4 py-1.5 flex items-center justify-between text-[10px] font-medium text-slate-400">
            <span>Vestibule</span>
            <span>Direction of Travel</span>
            <span>Entry Door</span>
          </div>
        </div>
      </div>

      {/* Live Berth Inspector */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs">
        {inspectedBerth ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="font-mono font-bold text-[#0F172A]">
              {inspectedBerth.coachCode}-{inspectedBerth.number}
            </span>
            <span aria-hidden="true">·</span>
            <span>{inspectedBerth.label}</span>
            <span aria-hidden="true">·</span>
            <span>
              {layout.layoutType === 'chair-car'
                ? `Row ${inspectedBerth.bay}`
                : `Bay ${inspectedBerth.bay}`}
            </span>
            {inspectedBerth.ladiesQuota && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-rose-700">Ladies Quota</span>
              </>
            )}
          </div>
        ) : (
          <span className="text-slate-500">Tap any open berth to reserve your exact coach position.</span>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const TrainBerthButton: React.FC<{
  berth: TrainBerth;
  selected: boolean;
  compact?: boolean;
  onClick: () => void;
  onHover: (berth: TrainBerth | null) => void;
}> = ({ berth, selected, compact = false, onClick, onHover }) => {
  const colorClass = berth.occupied
    ? 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed'
    : selected
      ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm cursor-pointer'
      : berth.ladiesQuota
        ? 'bg-rose-50 border-rose-300 text-rose-900 hover:border-rose-500 cursor-pointer'
        : 'bg-white border-slate-300 text-[#0F172A] hover:border-[#0F172A] cursor-pointer';

  return (
    <button
      type="button"
      disabled={berth.occupied}
      aria-pressed={selected}
      aria-label={`Berth ${berth.coachCode}-${berth.number}, ${berth.label}, Bay ${berth.bay}${
        berth.occupied ? ', booked' : berth.ladiesQuota ? ', ladies quota' : ''
      }`}
      onClick={onClick}
      onMouseEnter={() => onHover(berth)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(berth)}
      className={`${
        compact ? 'h-9' : 'h-11'
      } px-1.5 rounded-lg border flex flex-col items-center justify-center transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-1 ${colorClass}`}
    >
      <span className="font-mono text-[11px] font-bold leading-none tabular-nums">
        {berth.number}
      </span>
      <span
        className={`text-[9px] font-semibold leading-none mt-1 ${
          selected ? 'text-white/90' : berth.occupied ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        {berth.type}
      </span>
    </button>
  );
};

/* -------------------------------------------------------------------------- */
/* BUS COACH DECK & SLEEPER/SEATER LAYOUT MAP                                 */
/* -------------------------------------------------------------------------- */

interface BusSeatMapProps {
  bus: BusOption;
  deck: 'lower' | 'upper';
  selectedSeatIds: string[];
  maxSelectable: number;
  error?: string | null;
  onDeckChange: (deck: 'lower' | 'upper') => void;
  onToggleSeat: (seatId: string) => void;
  onClearSelection: () => void;
}

export const BusSeatMap: React.FC<BusSeatMapProps> = ({
  bus,
  deck,
  selectedSeatIds,
  maxSelectable,
  error,
  onDeckChange,
  onToggleSeat,
  onClearSelection,
}) => {
  const [hoveredSeat, setHoveredSeat] = useState<BusSeat | null>(null);
  const hasUpperDeck = bus.seatMap.some((s) => s.deck === 'upper');
  const activeDeck = hasUpperDeck ? deck : 'lower';
  const deckLayout = groupBusSeatsByDeck(bus, activeDeck);
  const isSleeper = bus.seatMap[0]?.type === 'sleeper';

  const seatById = new Map(bus.seatMap.map((s) => [s.id, s]));
  const inspectedSeat =
    hoveredSeat ??
    (selectedSeatIds.length > 0
      ? seatById.get(selectedSeatIds[selectedSeatIds.length - 1]) ?? null
      : null);

  const selectedTotal = selectedSeatIds.reduce(
    (sum, id) => sum + (seatById.get(id)?.price ?? 0),
    0
  );

  return (
    <div className="space-y-3" data-testid="bus-seat-map">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            1. Select Coach {isSleeper ? 'Berths' : 'Seats'} (1+2 Layout)
          </h3>
          <p className="text-[11px] text-slate-500">
            {bus.busType} · {bus.seatsAvailable} available
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-600 tabular-nums">
            <strong className="font-semibold text-[#0F172A]">
              {selectedSeatIds.length}/{maxSelectable}
            </strong>{' '}
            selected
            {selectedSeatIds.length > 0 && (
              <span className="ml-1.5 font-mono font-semibold text-[#0F172A]">
                ({selectedSeatIds.join(', ')})
              </span>
            )}
          </span>
          {selectedSeatIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0F172A] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Deck Switcher */}
      {hasUpperDeck && (
        <div
          role="tablist"
          aria-label="Bus deck level"
          className="inline-flex gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {(['lower', 'upper'] as const).map((d) => {
            const openInDeck = bus.seatMap.filter((s) => s.deck === d && !s.booked).length;
            return (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={activeDeck === d}
                onClick={() => onDeckChange(d)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer tabular-nums ${
                  activeDeck === d
                    ? 'bg-white text-[#0F172A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {d} Deck ({openInDeck} open)
              </button>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 px-3 rounded-lg bg-slate-50 border border-slate-200/70">
        <LegendItem swatchClass="bg-white border-slate-300" label="Available" />
        <LegendItem swatchClass="bg-[#EA580C] border-[#EA580C]" label="Selected" />
        <LegendItem swatchClass="bg-rose-50 border-rose-300" label="Ladies Only" />
        <LegendItem swatchClass="bg-slate-200 border-slate-300" label="Booked" />
      </div>

      {/* Bus Chassis */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3 sm:p-5 overflow-x-auto">
        <div className="mx-auto max-w-[360px] rounded-t-3xl rounded-b-xl border-2 border-slate-300/80 bg-white overflow-hidden">
          {/* Driver Cabin Header (Right-Hand Drive — India) */}
          <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {activeDeck === 'lower' ? 'Entry Door' : 'Ladder Access'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
              {activeDeck === 'lower' && (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  aria-hidden="true"
                  className="text-slate-500"
                >
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="2" />
                  <path d="M12 14v7M4.5 9.5l5.8 1.8M19.5 9.5l-5.8 1.8" />
                </svg>
              )}
              <span>{activeDeck === 'lower' ? 'Driver · Front' : 'Upper Deck · Front'}</span>
            </span>
          </div>

          {/* 1 + 2 Seat/Sleeper Rows */}
          <div className="p-4 space-y-2.5">
            <div className="grid grid-cols-[1fr_34px_1fr_1fr] gap-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Single</span>
              <span />
              <span className="col-span-2">Double Side</span>
            </div>

            {deckLayout.rows.map((row) => (
              <div
                key={row.rowNumber}
                className="grid grid-cols-[1fr_34px_1fr_1fr] gap-2 items-center"
              >
                {row.leftSeat ? (
                  <BusSeatButton
                    seat={row.leftSeat}
                    isSleeper={isSleeper}
                    selected={selectedSeatIds.includes(row.leftSeat.id)}
                    onClick={() => onToggleSeat(row.leftSeat!.id)}
                    onHover={setHoveredSeat}
                  />
                ) : (
                  <div />
                )}

                <span className="text-center font-mono text-[10px] text-slate-300 tabular-nums">
                  {row.rowNumber}
                </span>

                {row.rightSeats.map((seat) => (
                  <BusSeatButton
                    key={seat.id}
                    seat={seat}
                    isSleeper={isSleeper}
                    selected={selectedSeatIds.includes(seat.id)}
                    onClick={() => onToggleSeat(seat.id)}
                    onHover={setHoveredSeat}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className="bg-slate-50 border-t border-slate-100 px-4 py-1.5 text-center text-[10px] font-medium text-slate-400">
            Rear of Coach
          </div>
        </div>
      </div>

      {/* Live Inspector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200/80 text-xs">
        {inspectedSeat ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <span className="font-mono font-bold text-[#0F172A]">{inspectedSeat.id}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{inspectedSeat.deck} Deck</span>
            <span aria-hidden="true">·</span>
            <span>{inspectedSeat.col === 1 ? 'Single Window' : inspectedSeat.col === 3 ? 'Double Window' : 'Aisle'}</span>
            {inspectedSeat.ladiesOnly && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-rose-700">Ladies Only</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {formatINR(inspectedSeat.price)}
            </span>
          </div>
        ) : (
          <span className="text-slate-500">Tap any open berth or seat on the coach layout.</span>
        )}

        <span className="font-medium text-slate-700 tabular-nums">
          Subtotal: <strong className="text-[#0F172A]">{formatINR(selectedTotal)}</strong>
        </span>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const BusSeatButton: React.FC<{
  seat: BusSeat;
  isSleeper: boolean;
  selected: boolean;
  onClick: () => void;
  onHover: (seat: BusSeat | null) => void;
}> = ({ seat, isSleeper, selected, onClick, onHover }) => {
  const stateClass = seat.booked
    ? 'bg-slate-200 border-slate-200 text-slate-400 cursor-not-allowed'
    : selected
      ? 'bg-[#EA580C] border-[#EA580C] text-white shadow-sm cursor-pointer'
      : seat.ladiesOnly
        ? 'bg-rose-50 border-rose-300 text-rose-900 hover:border-rose-500 cursor-pointer'
        : 'bg-white border-slate-300 text-[#0F172A] hover:border-[#0F172A] cursor-pointer';

  return (
    <button
      type="button"
      disabled={seat.booked}
      aria-pressed={selected}
      aria-label={`Bus ${isSleeper ? 'berth' : 'seat'} ${seat.id}, ${seat.deck} deck, ${formatINR(
        seat.price
      )}${seat.booked ? ', booked' : seat.ladiesOnly ? ', ladies only' : ''}`}
      onClick={onClick}
      onMouseEnter={() => onHover(seat)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(seat)}
      className={`${
        isSleeper ? 'h-[62px] rounded-lg relative' : 'h-11 rounded-t-lg rounded-b-[5px]'
      } border px-1.5 flex flex-col items-center justify-center transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-1 ${stateClass}`}
    >
      {/* Subtle pillow bar on sleeper berths */}
      {isSleeper && (
        <span
          aria-hidden="true"
          className={`w-7 h-1.5 rounded-full mb-1.5 ${
            seat.booked
              ? 'bg-slate-300'
              : selected
                ? 'bg-white/60'
                : seat.ladiesOnly
                  ? 'bg-rose-200'
                  : 'bg-slate-200'
          }`}
        />
      )}
      <span className="font-mono text-[11px] font-bold leading-none">{seat.id}</span>
      <span
        className={`text-[9px] leading-none mt-1 tabular-nums ${
          selected ? 'text-white/90' : seat.booked ? 'text-slate-400' : 'text-slate-500'
        }`}
      >
        {seat.booked ? 'Full' : formatINR(seat.price)}
      </span>
    </button>
  );
};
