import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceKm,
  formatINR,
  generateBuses,
  generateFareCalendar,
  generateFlights,
  generateHotels,
  generatePNR,
  generateTrains,
  getNightsBetween,
  searchIndiaCities,
  validatePassengerForm,
} from './indiaCatalog';
import { getCityById, INDIA_CITIES } from '../data/indiaCities';

test('pan-India cities list has wide India-only coverage across regions', () => {
  assert.ok(INDIA_CITIES.length >= 40, 'Should list at least 40 Indian destinations');
  const regions = new Set(INDIA_CITIES.map((c) => c.region));
  assert.ok(regions.has('North'));
  assert.ok(regions.has('South'));
  assert.ok(regions.has('East'));
  assert.ok(regions.has('West'));
  assert.ok(regions.has('Northeast'));
  assert.ok(regions.has('Central'));
});

test('distance math between Delhi and Mumbai is geographically realistic', () => {
  const delhi = getCityById('delhi');
  const mumbai = getCityById('mumbai');
  const km = calculateDistanceKm(delhi, mumbai);
  assert.ok(km > 1100 && km < 1250, `Expected ~1150 km, got ${km}`);
});

test('formatINR formats Indian lakh and thousand separators accurately', () => {
  assert.equal(formatINR(4190), '₹4,190');
  assert.equal(formatINR(125450), '₹1,25,450');
});

test('any Indian city pair generates deterministic flights, trains, and buses', () => {
  // Obscure cross-country pair: Guwahati -> Kochi
  const flights = generateFlights({
    fromCityId: 'guwahati',
    toCityId: 'kochi',
    departDate: '2026-12-10',
    cabin: 'Economy',
    specialFare: 'regular',
  });
  assert.ok(flights.length >= 6, 'Should generate flights for Guwahati -> Kochi');
  assert.equal(flights[0].fromCity.airportCode, 'GAU');
  assert.equal(flights[0].toCity.airportCode, 'COK');

  // Same query is deterministic
  const flightsAgain = generateFlights({
    fromCityId: 'guwahati',
    toCityId: 'kochi',
    departDate: '2026-12-10',
    cabin: 'Economy',
    specialFare: 'regular',
  });
  assert.equal(flights[0].flightNumber, flightsAgain[0].flightNumber);
  assert.equal(flights[0].finalPrice, flightsAgain[0].finalPrice);

  const trains = generateTrains({
    fromCityId: 'amritsar',
    toCityId: 'udaipur',
    departDate: '2026-12-10',
    quota: 'General',
  });
  assert.ok(trains.length >= 5, 'Should generate trains for Amritsar -> Udaipur');
  assert.ok(trains.every((t) => t.classes.length >= 2));

  const buses = generateBuses({
    fromCityId: 'bengaluru',
    toCityId: 'goa',
    departDate: '2026-12-10',
  });
  assert.ok(buses.length >= 5, 'Should generate buses for Bengaluru -> Goa');
  assert.ok(buses[0].seatMap.length > 0);
});

test('special fares apply exact discounts on flights', () => {
  const regular = generateFlights({
    fromCityId: 'hyderabad',
    toCityId: 'delhi',
    departDate: '2026-12-15',
    cabin: 'Economy',
    specialFare: 'regular',
  });
  const student = generateFlights({
    fromCityId: 'hyderabad',
    toCityId: 'delhi',
    departDate: '2026-12-15',
    cabin: 'Economy',
    specialFare: 'student',
  });
  assert.ok(student[0].finalPrice < regular[0].finalPrice);
  assert.ok(student[0].discountApplied > 0);
});

test('every Indian city has listed hotels with selectable room plans', () => {
  for (const cityId of ['jaipur', 'varanasi', 'guwahati', 'shillong', 'portblair']) {
    const hotels = generateHotels(cityId);
    assert.ok(hotels.length >= 5, `Expected >=5 hotels in ${cityId}`);
    assert.ok(hotels[0].rooms.length === 3);
  }
});

test('fare calendar produces a full month of prices with lowest-fare highlight', () => {
  const dec = generateFareCalendar('delhi', 'mumbai', 2026, 11);
  assert.equal(dec.length, 31);
  assert.ok(dec.some((d) => d.isLowest));
});

test('nights calculation and city search work properly', () => {
  assert.equal(getNightsBetween('2026-12-10', '2026-12-13'), 3);
  assert.equal(getNightsBetween('2026-12-10', '2026-12-10'), 1);
  const matches = searchIndiaCities('HYD');
  assert.equal(matches[0].id, 'hyderabad');
});

test('passenger form validation catches empty and invalid values', () => {
  const invalid = validatePassengerForm({
    fullName: '',
    email: 'not-an-email',
    phone: '12345',
    age: '',
    gender: 'Male',
    specialRequest: '',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.age);

  const valid = validatePassengerForm({
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@example.in',
    phone: '9876543210',
    age: '29',
    gender: 'Male',
    specialRequest: 'Window seat',
  });
  assert.deepEqual(valid, {});
});

test('PNR generator prefixes by travel mode', () => {
  assert.ok(generatePNR('flights', 'seed1').startsWith('BIFL-'));
  assert.ok(generatePNR('trains', 'seed1').startsWith('BITR-'));
  assert.ok(generatePNR('buses', 'seed1').startsWith('BIBS-'));
  assert.ok(generatePNR('hotels', 'seed1').startsWith('BIHT-'));
});
