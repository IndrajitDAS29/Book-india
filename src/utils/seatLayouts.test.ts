import test from 'node:test';
import assert from 'node:assert/strict';
import { generateBuses, generateFlights, generateTrains } from './indiaCatalog';
import {
  calculateFlightSeatFees,
  generateFlightSeatLayout,
  generateTrainCoachLayout,
  groupBusSeatsByDeck,
  toggleMultiSelection,
} from './seatLayouts';

test('flight seat layout adapts geometry to cabin and aircraft type', () => {
  const econFlights = generateFlights({
    fromCityId: 'delhi',
    toCityId: 'mumbai',
    departDate: '2026-12-20',
    cabin: 'Economy',
    specialFare: 'regular',
  });
  const narrowbody = econFlights.find((f) => !f.aircraft.includes('ATR')) ?? econFlights[0];
  const econLayout = generateFlightSeatLayout(narrowbody);

  assert.equal(econLayout.leftCols.length, 3);
  assert.equal(econLayout.rightCols.length, 3);
  assert.ok(econLayout.exitRows.length === 1);
  assert.ok(econLayout.seats.some((s) => s.zone === 'Extra Legroom' && s.fee > 0));
  assert.ok(econLayout.seats.some((s) => !s.occupied));

  // ATR turboprop uses 2-2 seating
  const atrLayout = generateFlightSeatLayout({ ...narrowbody, aircraft: 'ATR 72-600' });
  assert.equal(atrLayout.leftCols.length, 2);
  assert.equal(atrLayout.rightCols.length, 2);

  // Business uses 2-2 seating with no seat fees
  const bizLayout = generateFlightSeatLayout({ ...narrowbody, cabin: 'Business' });
  assert.equal(bizLayout.leftCols.length, 2);
  assert.ok(bizLayout.seats.every((s) => s.fee === 0));
});

test('flight seat fee calculation sums selected seats accurately', () => {
  const flight = generateFlights({
    fromCityId: 'hyderabad',
    toCityId: 'delhi',
    departDate: '2026-12-22',
    cabin: 'Economy',
    specialFare: 'regular',
  })[0];
  const layout = generateFlightSeatLayout({ ...flight, aircraft: 'Airbus A320neo' });
  const exitSeat = layout.seats.find((s) => s.exitRow && s.position === 'Window');
  const stdMiddle = layout.seats.find((s) => s.zone === 'Standard' && s.position === 'Middle');
  assert.ok(exitSeat && stdMiddle);
  assert.equal(calculateFlightSeatFees(layout, [exitSeat.id, stdMiddle.id]), exitSeat.fee + stdMiddle.fee);
  assert.equal(calculateFlightSeatFees(layout, []), 0);
});

test('Indian Railways coach layouts match 1A, 2A, 3A, SL, and CC configurations', () => {
  const train = generateTrains({
    fromCityId: 'delhi',
    toCityId: 'varanasi',
    departDate: '2026-12-25',
    quota: 'General',
  })[2];

  const c3a = generateTrainCoachLayout(train, '3A');
  assert.equal(c3a.coachCode, 'B2');
  assert.equal(c3a.totalBerths, 32); // 4 bays * 8 berths
  assert.ok(c3a.berths.some((b) => b.type === 'MB'));
  assert.ok(c3a.berths.some((b) => b.type === 'SL'));
  assert.ok(c3a.berths.some((b) => b.type === 'SU'));

  const c2a = generateTrainCoachLayout(train, '2A');
  assert.equal(c2a.coachCode, 'A1');
  assert.equal(c2a.totalBerths, 24); // 4 bays * 6 berths
  assert.ok(!c2a.berths.some((b) => b.type === 'MB'));

  const c1a = generateTrainCoachLayout(train, '1A');
  assert.equal(c1a.coachCode, 'H1');
  assert.equal(c1a.layoutType, 'coupe');
  assert.equal(c1a.totalBerths, 12); // 2 cabins (4) + 2 coupes (2)

  const ccc = generateTrainCoachLayout(train, 'CC');
  assert.equal(ccc.coachCode, 'C4');
  assert.equal(ccc.layoutType, 'chair-car');
  assert.equal(ccc.totalBerths, 40); // 8 rows * 5 seats
});

test('bus seat grouping produces 1+2 rows preserving deck membership', () => {
  const bus = generateBuses({
    fromCityId: 'bengaluru',
    toCityId: 'goa',
    departDate: '2026-12-22',
  })[0];

  const lower = groupBusSeatsByDeck(bus, 'lower');
  assert.ok(lower.rows.length > 0);
  assert.ok(lower.rows.every((r) => r.leftSeat?.col === 1 && r.rightSeats.length === 2));
});

test('multi-selection toggle supports add, remove, and rolling cap replacement', () => {
  assert.deepEqual(toggleMultiSelection([], '4A', 2), ['4A']);
  assert.deepEqual(toggleMultiSelection(['4A'], '4B', 2), ['4A', '4B']);
  assert.deepEqual(toggleMultiSelection(['4A', '4B'], '4C', 2), ['4B', '4C']);
  assert.deepEqual(toggleMultiSelection(['4B', '4C'], '4B', 2), ['4C']);
  assert.deepEqual(toggleMultiSelection(['1A'], '2C', 1), ['2C']);
});
