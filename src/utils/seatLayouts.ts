import { BusOption, BusSeat, FlightOption, TrainClassCode, TrainOption } from '../types/booking';
import { hashString } from './indiaCatalog';

export type FlightSeatPosition = 'Window' | 'Middle' | 'Aisle';
export type FlightSeatZone = 'Business' | 'Preferred' | 'Extra Legroom' | 'Standard';

export interface FlightSeat {
  id: string;
  row: number;
  col: string;
  position: FlightSeatPosition;
  zone: FlightSeatZone;
  fee: number;
  occupied: boolean;
  exitRow: boolean;
}

export interface FlightCabinLayout {
  aircraft: string;
  cabin: FlightOption['cabin'];
  leftCols: string[];
  rightCols: string[];
  rows: number[];
  exitRows: number[];
  seats: FlightSeat[];
}

export function generateFlightSeatLayout(flight: FlightOption): FlightCabinLayout {
  const isTurboprop = flight.aircraft.toUpperCase().includes('ATR');
  const isBusiness = flight.cabin === 'Business';
  const isPremium = flight.cabin === 'Premium Economy';

  const leftCols = isBusiness || isTurboprop ? ['A', 'C'] : ['A', 'B', 'C'];
  const rightCols = isBusiness || isTurboprop ? ['D', 'F'] : ['D', 'E', 'F'];
  const allCols = [...leftCols, ...rightCols];
  const rowCount = isBusiness ? 4 : isPremium ? 5 : isTurboprop ? 7 : 10;
  const rows = Array.from({ length: rowCount }, (_, i) => i + 1);
  const exitRows = isBusiness ? [] : isTurboprop ? [4] : isPremium ? [3] : [6];

  const seed = hashString(`FLSEAT-${flight.id}-${flight.cabin}`);
  const seats: FlightSeat[] = [];

  for (const row of rows) {
    const isExit = exitRows.includes(row);
    for (let cIdx = 0; cIdx < allCols.length; cIdx++) {
      const col = allCols[cIdx];
      const seatId = `${row}${col}`;
      const isLeftOuter = cIdx === 0;
      const isRightOuter = cIdx === allCols.length - 1;
      const isAisle = cIdx === leftCols.length - 1 || cIdx === leftCols.length;
      const position: FlightSeatPosition =
        isLeftOuter || isRightOuter ? 'Window' : isAisle ? 'Aisle' : 'Middle';

      let zone: FlightSeatZone = 'Standard';
      let fee = 0;

      if (isBusiness) {
        zone = 'Business';
        fee = 0;
      } else if (isExit) {
        zone = 'Extra Legroom';
        fee = position === 'Middle' ? 400 : 550;
      } else if (row <= 2) {
        zone = 'Preferred';
        fee = position === 'Middle' ? 200 : 350;
      } else {
        zone = 'Standard';
        fee = position === 'Window' ? 150 : 0;
      }

      const roll = (seed + row * 19 + cIdx * 31) % 10;
      const occupied = roll < (isBusiness ? 3 : 3);

      seats.push({
        id: seatId,
        row,
        col,
        position,
        zone,
        fee,
        occupied,
        exitRow: isExit,
      });
    }
  }

  // Guarantee at least 6 open seats even on unusual seeds
  const openCount = seats.filter((s) => !s.occupied).length;
  if (openCount < 6) {
    seats.slice(0, 6).forEach((s) => {
      s.occupied = false;
    });
  }

  return {
    aircraft: flight.aircraft,
    cabin: flight.cabin,
    leftCols,
    rightCols,
    rows,
    exitRows,
    seats,
  };
}

export type TrainBerthType = 'LB' | 'MB' | 'UB' | 'SL' | 'SU' | 'WS' | 'MS' | 'AS';

export const TRAIN_BERTH_LABEL: Record<TrainBerthType, string> = {
  LB: 'Lower Berth',
  MB: 'Middle Berth',
  UB: 'Upper Berth',
  SL: 'Side Lower',
  SU: 'Side Upper',
  WS: 'Window Seat',
  MS: 'Middle Seat',
  AS: 'Aisle Seat',
};

export interface TrainBerth {
  id: string; // e.g. "B2-19"
  coachCode: string;
  number: number;
  bay: number;
  type: TrainBerthType;
  label: string;
  side: 'main' | 'side' | 'left' | 'right';
  rowInBay: 0 | 1; // 0 = front/left facing, 1 = rear/right facing (or chair row)
  slotIndex: number;
  occupied: boolean;
  ladiesQuota?: boolean;
}

export interface TrainCoachLayout {
  coachCode: string;
  classCode: TrainClassCode;
  classLabel: string;
  layoutType: 'sleeper-bay' | 'chair-car' | 'coupe';
  bays: number[];
  berths: TrainBerth[];
  totalBerths: number;
  availableBerths: number;
}

const COACH_CODE_BY_CLASS: Record<TrainClassCode, { prefix: string; label: string }> = {
  '1A': { prefix: 'H1', label: 'First AC Coupe & Cabin' },
  '2A': { prefix: 'A1', label: 'AC 2-Tier (4+2 Bays)' },
  '3A': { prefix: 'B2', label: 'AC 3-Tier (6+2 Bays)' },
  SL: { prefix: 'S4', label: 'Sleeper Class (6+2 Bays)' },
  CC: { prefix: 'C4', label: 'AC Chair Car (2+3 Layout)' },
};

export function generateTrainCoachLayout(
  train: TrainOption,
  classCode: TrainClassCode
): TrainCoachLayout {
  const meta = COACH_CODE_BY_CLASS[classCode];
  const coachCode = meta.prefix;
  const seed = hashString(`TRCOACH-${train.id}-${classCode}`);
  const berths: TrainBerth[] = [];

  if (classCode === 'CC') {
    const rows = 8;
    const bays = Array.from({ length: rows }, (_, i) => i + 1);
    const pattern: Array<{ side: 'left' | 'right'; type: TrainBerthType; slotIndex: number }> = [
      { side: 'left', type: 'WS', slotIndex: 0 },
      { side: 'left', type: 'AS', slotIndex: 1 },
      { side: 'right', type: 'AS', slotIndex: 2 },
      { side: 'right', type: 'MS', slotIndex: 3 },
      { side: 'right', type: 'WS', slotIndex: 4 },
    ];
    let num = 1;
    for (const row of bays) {
      pattern.forEach((p, idx) => {
        const roll = (seed + row * 17 + idx * 23) % 10;
        const occupied = roll < 3;
        berths.push({
          id: `${coachCode}-${num}`,
          coachCode,
          number: num,
          bay: row,
          type: p.type,
          label: TRAIN_BERTH_LABEL[p.type],
          side: p.side,
          rowInBay: 0,
          slotIndex: p.slotIndex,
          occupied,
        });
        num++;
      });
    }
    return {
      coachCode,
      classCode,
      classLabel: meta.label,
      layoutType: 'chair-car',
      bays,
      berths,
      totalBerths: berths.length,
      availableBerths: berths.filter((b) => !b.occupied).length,
    };
  }

  if (classCode === '1A') {
    const bays = [1, 2, 3, 4]; // 2 cabins (4-berth) + 2 coupes (2-berth)
    let num = 1;
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    bays.forEach((bay) => {
      const isCoupe = bay === 2 || bay === 4;
      const defs: Array<{ type: TrainBerthType; rowInBay: 0 | 1; slotIndex: number }> = isCoupe
        ? [
            { type: 'LB', rowInBay: 0, slotIndex: 0 },
            { type: 'UB', rowInBay: 0, slotIndex: 1 },
          ]
        : [
            { type: 'LB', rowInBay: 0, slotIndex: 0 },
            { type: 'UB', rowInBay: 0, slotIndex: 1 },
            { type: 'LB', rowInBay: 1, slotIndex: 0 },
            { type: 'UB', rowInBay: 1, slotIndex: 1 },
          ];

      defs.forEach((d, idx) => {
        const roll = (seed + bay * 29 + idx * 13) % 10;
        const occupied = roll < 2;
        const berthLabelCode = `${letters[bay - 1]}-${num}`;
        berths.push({
          id: `${coachCode}-${berthLabelCode}`,
          coachCode,
          number: num,
          bay,
          type: d.type,
          label: `${TRAIN_BERTH_LABEL[d.type]} · ${isCoupe ? 'Coupe' : 'Cabin'} ${letters[bay - 1]}`,
          side: 'main',
          rowInBay: d.rowInBay,
          slotIndex: d.slotIndex,
          occupied,
        });
        num++;
      });
    });

    return {
      coachCode,
      classCode,
      classLabel: meta.label,
      layoutType: 'coupe',
      bays,
      berths,
      totalBerths: berths.length,
      availableBerths: berths.filter((b) => !b.occupied).length,
    };
  }

  // 2A (6 berths per bay), 3A / SL (8 berths per bay)
  const bayCount = 4;
  const bays = Array.from({ length: bayCount }, (_, i) => i + 1);
  let num = 1;

  for (const bay of bays) {
    const mainDefs: Array<{ type: TrainBerthType; rowInBay: 0 | 1; slotIndex: number }> =
      classCode === '2A'
        ? [
            { type: 'LB', rowInBay: 0, slotIndex: 0 },
            { type: 'UB', rowInBay: 0, slotIndex: 1 },
            { type: 'LB', rowInBay: 1, slotIndex: 0 },
            { type: 'UB', rowInBay: 1, slotIndex: 1 },
          ]
        : [
            { type: 'LB', rowInBay: 0, slotIndex: 0 },
            { type: 'MB', rowInBay: 0, slotIndex: 1 },
            { type: 'UB', rowInBay: 0, slotIndex: 2 },
            { type: 'LB', rowInBay: 1, slotIndex: 0 },
            { type: 'MB', rowInBay: 1, slotIndex: 1 },
            { type: 'UB', rowInBay: 1, slotIndex: 2 },
          ];

    const sideDefs: Array<{ type: TrainBerthType; rowInBay: 0 | 1 }> = [
      { type: 'SL', rowInBay: 0 },
      { type: 'SU', rowInBay: 1 },
    ];

    mainDefs.forEach((d, idx) => {
      const roll = (seed + bay * 23 + idx * 17) % 10;
      const occupied = roll < 3;
      const ladiesQuota = !occupied && roll === 4 && d.type === 'LB';
      berths.push({
        id: `${coachCode}-${num}`,
        coachCode,
        number: num,
        bay,
        type: d.type,
        label: TRAIN_BERTH_LABEL[d.type],
        side: 'main',
        rowInBay: d.rowInBay,
        slotIndex: d.slotIndex,
        occupied,
        ladiesQuota,
      });
      num++;
    });

    sideDefs.forEach((s, idx) => {
      const roll = (seed + bay * 37 + (idx + 6) * 19) % 10;
      const occupied = roll < 3;
      berths.push({
        id: `${coachCode}-${num}`,
        coachCode,
        number: num,
        bay,
        type: s.type,
        label: TRAIN_BERTH_LABEL[s.type],
        side: 'side',
        rowInBay: s.rowInBay,
        slotIndex: 0,
        occupied,
      });
      num++;
    });
  }

  return {
    coachCode,
    classCode,
    classLabel: meta.label,
    layoutType: 'sleeper-bay',
    bays,
    berths,
    totalBerths: berths.length,
    availableBerths: berths.filter((b) => !b.occupied).length,
  };
}

export interface BusDeckRows {
  deck: 'lower' | 'upper';
  rows: Array<{
    rowNumber: number;
    leftSeat?: BusSeat;
    rightSeats: BusSeat[];
  }>;
}

export function groupBusSeatsByDeck(bus: BusOption, deck: 'lower' | 'upper'): BusDeckRows {
  const deckSeats = bus.seatMap.filter((s) => s.deck === deck);
  const rowMap = new Map<number, BusSeat[]>();

  for (const seat of deckSeats) {
    const arr = rowMap.get(seat.row) ?? [];
    arr.push(seat);
    rowMap.set(seat.row, arr);
  }

  const rowNumbers = Array.from(rowMap.keys()).sort((a, b) => a - b);
  const rows = rowNumbers.map((rowNumber) => {
    const sorted = (rowMap.get(rowNumber) ?? []).sort((a, b) => a.col - b.col);
    return {
      rowNumber,
      leftSeat: sorted.find((s) => s.col === 1),
      rightSeats: sorted.filter((s) => s.col >= 2),
    };
  });

  return { deck, rows };
}

export function toggleMultiSelection(
  current: string[],
  id: string,
  maxCount: number
): string[] {
  if (current.includes(id)) {
    return current.filter((item) => item !== id);
  }
  const limit = Math.max(1, maxCount);
  if (limit === 1) {
    return [id];
  }
  if (current.length >= limit) {
    return [...current.slice(1), id];
  }
  return [...current, id];
}

export function calculateFlightSeatFees(
  layout: FlightCabinLayout,
  selectedSeatIds: string[]
): number {
  const seatById = new Map(layout.seats.map((s) => [s.id, s]));
  return selectedSeatIds.reduce((sum, id) => sum + (seatById.get(id)?.fee ?? 0), 0);
}
