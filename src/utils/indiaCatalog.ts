import { ASSET_IMAGES, getCityById, INDIA_CITIES } from '../data/indiaCities';
import {
  BusOption,
  BusSeat,
  FlightCabin,
  FlightOption,
  HotelOption,
  HotelRoomPlan,
  IndiaCity,
  PassengerDetails,
  SpecialFareType,
  TrainClassAvailability,
  TrainClassCode,
  TrainOption,
  TravelMode,
} from '../types/booking';

export function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

export function seededRand(seed: number, offset: number): number {
  const x = Math.sin(seed + offset * 101.37) * 10000;
  return x - Math.floor(x);
}

export function calculateDistanceKm(from: IndiaCity, to: IndiaCity): number {
  if (from.id === to.id) return 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(85, Math.round(R * c));
}

export function formatDuration(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function addMinutesToTime(startMinutes: number, deltaMinutes: number): string {
  const normalized = ((startMinutes + deltaMinutes) % 1440 + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export function getNightsBetween(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(30, diff));
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function searchIndiaCities(query: string): IndiaCity[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDIA_CITIES;
  return INDIA_CITIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.state.toLowerCase().includes(q) ||
      c.airportCode.toLowerCase().includes(q) ||
      c.stationCode.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q)
  );
}

const SPECIAL_FARE_DISCOUNTS: Record<SpecialFareType, number> = {
  regular: 0,
  student: 0.1,
  senior: 0.12,
  armed_forces: 0.15,
};

export function getSpecialFareDiscountRate(type: SpecialFareType): number {
  return SPECIAL_FARE_DISCOUNTS[type] ?? 0;
}

const CABIN_MULTIPLIERS: Record<FlightCabin, number> = {
  Economy: 1,
  'Premium Economy': 1.48,
  Business: 2.65,
};

const INDIAN_AIRLINES = [
  { name: 'IndiGo', code: '6E', aircraft: 'Airbus A320neo', meal: false, refundable: false },
  { name: 'Air India', code: 'AI', aircraft: 'Airbus A321neo', meal: true, refundable: true },
  { name: 'Akasa Air', code: 'QP', aircraft: 'Boeing 737 MAX 8', meal: false, refundable: false },
  { name: 'SpiceJet', code: 'SG', aircraft: 'Boeing 737-800', meal: false, refundable: false },
  { name: 'Air India Express', code: 'IX', aircraft: 'Boeing 737 MAX', meal: false, refundable: true },
  { name: 'Alliance Air', code: '9I', aircraft: 'ATR 72-600', meal: false, refundable: true },
] as const;

const MAJOR_HUBS = ['New Delhi', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Kolkata'];

export function generateFlights(params: {
  fromCityId: string;
  toCityId: string;
  departDate: string;
  cabin: FlightCabin;
  specialFare: SpecialFareType;
}): FlightOption[] {
  const fromCity = getCityById(params.fromCityId);
  const toCity = getCityById(params.toCityId);
  if (fromCity.id === toCity.id) return [];

  const distKm = calculateDistanceKm(fromCity, toCity);
  const seed = hashString(`FL-${fromCity.id}-${toCity.id}-${params.departDate}`);
  const count = 8;
  const cabinMult = CABIN_MULTIPLIERS[params.cabin];
  const discountRate = getSpecialFareDiscountRate(params.specialFare);

  const directDuration = Math.max(55, Math.round((distKm / 760) * 60 + 38));
  const baseDistanceFare = Math.round((2450 + distKm * 2.35) / 10) * 10;

  const departSlots = [315, 435, 560, 695, 845, 990, 1135, 1275];

  const flights: FlightOption[] = [];
  for (let i = 0; i < count; i++) {
    const airline = INDIAN_AIRLINES[(seed + i) % INDIAN_AIRLINES.length];
    const isOneStop = i === 2 || i === 5 || (distKm > 1750 && i === 6);
    const layoverMins = isOneStop ? 70 + Math.floor(seededRand(seed, i + 10) * 65) : 0;
    const durationMinutes = directDuration + layoverMins + Math.floor(seededRand(seed, i + 20) * 18);

    const departMins = departSlots[i] + Math.floor(seededRand(seed, i + 30) * 25);
    const departTime = addMinutesToTime(departMins, 0);
    const arriveTime = addMinutesToTime(departMins, durationMinutes);

    const airlineAdj =
      airline.code === 'AI' ? 1.16 : airline.code === '6E' ? 1.04 : airline.code === 'QP' ? 0.96 : 1.0;
    const stopAdj = isOneStop ? 0.88 : 1.0;
    const slotVariance = 0.9 + seededRand(seed, i + 40) * 0.28;

    const rawBase = Math.round((baseDistanceFare * airlineAdj * stopAdj * slotVariance * cabinMult) / 10) * 10;
    const discountApplied = Math.round((rawBase * discountRate) / 10) * 10;
    const finalPrice = Math.max(1850, rawBase - discountApplied);

    const candidateHubs = MAJOR_HUBS.filter((h) => h !== fromCity.name && h !== toCity.name);
    const stopoverCity = isOneStop ? candidateHubs[(seed + i) % candidateHubs.length] : undefined;

    const flightNumDigits = 100 + ((seed + i * 79) % 889);

    flights.push({
      id: `fl-${fromCity.id}-${toCity.id}-${i}-${params.departDate}`,
      airline: airline.name,
      airlineCode: airline.code,
      flightNumber: `${airline.code} ${flightNumDigits}`,
      aircraft: airline.aircraft,
      fromCity,
      toCity,
      departTime,
      arriveTime,
      durationMinutes,
      durationLabel: formatDuration(durationMinutes),
      stops: isOneStop ? 1 : 0,
      stopoverCity,
      cabin: params.cabin,
      basePrice: rawBase,
      finalPrice,
      discountApplied,
      baggageCheckIn: params.cabin === 'Business' ? '30 kg' : params.cabin === 'Premium Economy' ? '20 kg' : '15 kg',
      baggageCabin: '7 kg',
      refundable: airline.refundable || params.cabin !== 'Economy',
      mealIncluded: airline.meal || params.cabin !== 'Economy',
      seatsLeft: 2 + ((seed + i * 5) % 11),
    });
  }

  // Mark cheapest and fastest tags quietly
  let cheapestIdx = 0;
  let fastestIdx = 0;
  flights.forEach((f, idx) => {
    if (f.finalPrice < flights[cheapestIdx].finalPrice) cheapestIdx = idx;
    if (f.durationMinutes < flights[fastestIdx].durationMinutes) fastestIdx = idx;
  });
  flights[cheapestIdx].tag = 'Lowest Fare';
  if (fastestIdx !== cheapestIdx) {
    flights[fastestIdx].tag = 'Fastest';
  }

  return flights;
}

export interface FareCalendarDay {
  date: string;
  dayNum: number;
  price: number;
  isLowest: boolean;
}

export function generateFareCalendar(
  fromCityId: string,
  toCityId: string,
  year: number,
  monthIndex: number
): FareCalendarDay[] {
  const fromCity = getCityById(fromCityId);
  const toCity = getCityById(toCityId);
  const distKm = Math.max(300, calculateDistanceKm(fromCity, toCity));
  const baseFare = Math.round((2450 + distKm * 2.2) / 10) * 10;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const days: FareCalendarDay[] = [];
  let minPrice = Number.POSITIVE_INFINITY;

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayOfWeek = new Date(year, monthIndex, d).getDay();
    const weekendBump = dayOfWeek === 5 || dayOfWeek === 0 ? 1.16 : dayOfWeek === 2 || dayOfWeek === 3 ? 0.91 : 1.0;
    const s = hashString(`CAL-${fromCityId}-${toCityId}-${iso}`);
    const jitter = 0.92 + (s % 22) / 100;
    const price = Math.round((baseFare * weekendBump * jitter) / 10) * 10;
    if (price < minPrice) minPrice = price;
    days.push({ date: iso, dayNum: d, price, isLowest: false });
  }

  return days.map((day) => ({
    ...day,
    isLowest: day.price <= minPrice + 150,
  }));
}

const TRAIN_TEMPLATES = [
  {
    category: 'Vande Bharat' as const,
    suffix: 'Vande Bharat Express',
    speedKmh: 92,
    classes: ['CC', '1A'] as TrainClassCode[],
    pantry: true,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  {
    category: 'Rajdhani' as const,
    suffix: 'Rajdhani Express',
    speedKmh: 84,
    classes: ['1A', '2A', '3A'] as TrainClassCode[],
    pantry: true,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  {
    category: 'Duronto' as const,
    suffix: 'AC Duronto Express',
    speedKmh: 80,
    classes: ['1A', '2A', '3A', 'SL'] as TrainClassCode[],
    pantry: true,
    days: ['Mon', 'Wed', 'Fri', 'Sun'],
  },
  {
    category: 'Tejas' as const,
    suffix: 'Tejas Express',
    speedKmh: 86,
    classes: ['CC', '2A', '3A'] as TrainClassCode[],
    pantry: true,
    days: ['Mon', 'Tue', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
  {
    category: 'Humsafar' as const,
    suffix: 'Humsafar Express',
    speedKmh: 68,
    classes: ['3A', 'SL'] as TrainClassCode[],
    pantry: true,
    days: ['Tue', 'Thu', 'Sat'],
  },
  {
    category: 'Superfast' as const,
    suffix: 'Superfast Mail',
    speedKmh: 62,
    classes: ['2A', '3A', 'SL'] as TrainClassCode[],
    pantry: false,
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  },
];

const TRAIN_CLASS_META: Record<TrainClassCode, { name: string; ratePerKm: number; minFare: number }> = {
  '1A': { name: 'First AC', ratePerKm: 3.1, minFare: 1250 },
  '2A': { name: 'AC 2-Tier', ratePerKm: 1.9, minFare: 760 },
  '3A': { name: 'AC 3-Tier', ratePerKm: 1.35, minFare: 540 },
  CC: { name: 'AC Chair Car', ratePerKm: 1.55, minFare: 490 },
  SL: { name: 'Sleeper', ratePerKm: 0.56, minFare: 220 },
};

export function generateTrains(params: {
  fromCityId: string;
  toCityId: string;
  departDate: string;
  quota: string;
}): TrainOption[] {
  const fromCity = getCityById(params.fromCityId);
  const toCity = getCityById(params.toCityId);
  if (fromCity.id === toCity.id) return [];

  const straightKm = calculateDistanceKm(fromCity, toCity);
  const railDistKm = Math.round(straightKm * 1.18);
  const seed = hashString(`TR-${fromCity.id}-${toCity.id}-${params.departDate}`);
  const quotaMult = params.quota === 'Tatkal' ? 1.28 : 1.0;

  const departSlots = [360, 485, 670, 960, 1140, 1305];

  return TRAIN_TEMPLATES.map((tpl, idx) => {
    const durationMinutes = Math.max(125, Math.round((railDistKm / tpl.speedKmh) * 60));
    const departMins = departSlots[idx] + ((seed + idx * 17) % 35);
    const departTime = addMinutesToTime(departMins, 0);
    const arriveTime = addMinutesToTime(departMins, durationMinutes);
    const trainNumPrefix = tpl.category === 'Vande Bharat' ? 22 : tpl.category === 'Rajdhani' ? 12 : 12 + (idx % 8);
    const trainNumSuffix = 100 + ((seed + idx * 137) % 890);

    const classes: TrainClassAvailability[] = tpl.classes.map((code, cIdx) => {
      const meta = TRAIN_CLASS_META[code];
      const rawFare = Math.max(meta.minFare, Math.round((railDistKm * meta.ratePerKm * quotaMult) / 5) * 5);
      const roll = (seed + idx * 19 + cIdx * 31) % 10;
      let status: string;
      let available = true;
      if (roll < 7) {
        status = `AVL ${8 + ((seed + cIdx * 13 + idx * 7) % 64)}`;
      } else if (roll < 9) {
        status = `RAC ${2 + ((seed + cIdx * 3) % 11)}`;
      } else {
        status = `WL ${3 + ((seed + cIdx * 5) % 9)}`;
        available = false;
      }

      return {
        code,
        name: meta.name,
        price: rawFare,
        status,
        available,
      };
    });

    const shortCityName = (name: string) =>
      name === 'New Delhi' ? 'Delhi' : name.split(' ')[0];
    const routePrefix =
      idx % 2 === 0
        ? `${shortCityName(fromCity.name)}–${shortCityName(toCity.name)}`
        : `${shortCityName(toCity.name)}`;

    return {
      id: `tr-${fromCity.id}-${toCity.id}-${idx}-${params.departDate}`,
      trainNumber: `${trainNumPrefix}${trainNumSuffix}`,
      trainName: `${routePrefix} ${tpl.suffix}`,
      category: tpl.category,
      fromCity,
      toCity,
      departTime,
      arriveTime,
      durationMinutes,
      durationLabel: formatDuration(durationMinutes),
      runningDays: tpl.days,
      pantryAvailable: tpl.pantry,
      classes,
      distanceKm: railDistKm,
    };
  });
}

const BUS_OPERATORS = [
  {
    operator: 'IntrCity SmartBus',
    busName: 'Volvo 9600 Multi-Axle AC Sleeper',
    busType: 'Volvo Multi-Axle AC' as const,
    amenities: ['Live GPS', 'Clean Washroom', 'Reading Light', 'USB-C Charging', 'Blanket'],
    rateMult: 1.24,
  },
  {
    operator: 'Zingbus Maxx',
    busName: 'Scania Metrolink AC Sleeper (2+1)',
    busType: 'AC Sleeper' as const,
    amenities: ['Live GPS', 'Water Bottle', 'Lounge Access', 'Charging Point'],
    rateMult: 1.15,
  },
  {
    operator: 'NueGo Electric',
    busName: 'Zero-Emission AC Executive Coach',
    busType: 'Electric AC' as const,
    amenities: ['Silent Electric', 'Live GPS', 'CCTV', 'Charging Point'],
    rateMult: 1.05,
  },
  {
    operator: 'VRL Travels',
    busName: 'BharatBenz AC Sleeper Express',
    busType: 'AC Sleeper' as const,
    amenities: ['Live GPS', 'Blanket', 'Charging Point', 'Emergency SOS'],
    rateMult: 1.0,
  },
  {
    operator: 'Orange Tours & Travels',
    busName: 'Volvo B11R Multi-Axle Semi-Sleeper',
    busType: 'Volvo Multi-Axle AC' as const,
    amenities: ['Live GPS', 'Pushback Seats', 'Water Bottle', 'Wi-Fi'],
    rateMult: 1.18,
  },
  {
    operator: 'State Express Volvo',
    busName: 'Airavat / Shivneri AC Seater',
    busType: 'AC Seater' as const,
    amenities: ['Live GPS', 'On-Time Guarantee', 'Charging Point'],
    rateMult: 0.86,
  },
];

function createBusSeatMap(seed: number, basePrice: number, busType: BusOption['busType']): BusSeat[] {
  const isSeater = busType === 'AC Seater' || busType === 'Electric AC';
  const seats: BusSeat[] = [];
  const decks: Array<'lower' | 'upper'> = isSeater ? ['lower'] : ['lower', 'upper'];
  const rows = isSeater ? 7 : 5;

  decks.forEach((deck, dIdx) => {
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= 3; c++) {
        const prefix = deck === 'lower' ? 'L' : 'U';
        const seatId = `${prefix}${r}${String.fromCharCode(64 + c)}`;
        const roll = (seed + dIdx * 41 + r * 17 + c * 11) % 10;
        const booked = roll < 3;
        const ladiesOnly = !booked && roll === 4;
        const deckAdj = deck === 'lower' && !isSeater ? 80 : 0;
        seats.push({
          id: seatId,
          deck,
          row: r,
          col: c,
          type: isSeater ? 'seater' : 'sleeper',
          booked,
          ladiesOnly,
          price: basePrice + deckAdj,
        });
      }
    }
  });
  return seats;
}

export function generateBuses(params: {
  fromCityId: string;
  toCityId: string;
  departDate: string;
}): BusOption[] {
  const fromCity = getCityById(params.fromCityId);
  const toCity = getCityById(params.toCityId);
  if (fromCity.id === toCity.id) return [];

  const roadKm = Math.round(calculateDistanceKm(fromCity, toCity) * 1.24);
  const seed = hashString(`BUS-${fromCity.id}-${toCity.id}-${params.departDate}`);
  const baseFare = Math.max(420, Math.round((roadKm * 1.65) / 10) * 10);
  const departSlots = [420, 615, 1110, 1215, 1290, 1350];

  return BUS_OPERATORS.map((op, idx) => {
    const avgSpeed = op.busType === 'Volvo Multi-Axle AC' ? 60 : op.busType === 'Electric AC' ? 58 : 54;
    const durationMinutes = Math.max(150, Math.round((roadKm / avgSpeed) * 60));
    const departMins = departSlots[idx] + ((seed + idx * 13) % 30);
    const price = Math.round((baseFare * op.rateMult) / 10) * 10;
    const seatMap = createBusSeatMap(seed + idx * 29, price, op.busType);
    const seatsAvailable = seatMap.filter((s) => !s.booked).length;

    return {
      id: `bus-${fromCity.id}-${toCity.id}-${idx}-${params.departDate}`,
      operator: op.operator,
      busName: op.busName,
      busType: op.busType,
      fromCity,
      toCity,
      departTime: addMinutesToTime(departMins, 0),
      arriveTime: addMinutesToTime(departMins, durationMinutes),
      durationMinutes,
      durationLabel: formatDuration(durationMinutes),
      rating: Number((4.2 + ((seed + idx * 7) % 8) * 0.1).toFixed(1)),
      reviewCount: 240 + ((seed + idx * 173) % 2400),
      price,
      seatsAvailable,
      amenities: op.amenities,
      boardingPoint: fromCity.busHub,
      droppingPoint: toCity.busHub,
      liveTracking: true,
      seatMap,
    };
  });
}

interface CuratedHotelSeed {
  name: string;
  brand: string;
  neighborhood: string;
  category: HotelOption['category'];
  stars: 3 | 4 | 5;
  baseNight: number;
  image: string;
}

const CITY_CURATED_HOTELS: Record<string, CuratedHotelSeed[]> = {
  delhi: [
    {
      name: 'The Leela Palace New Delhi',
      brand: 'The Leela',
      neighborhood: 'Chanakyapuri Diplomatic Enclave',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 14800,
      image: ASSET_IMAGES.luxurySuite,
    },
    {
      name: 'Taj Diplomatic Enclave',
      brand: 'Taj Hotels',
      neighborhood: 'Sardar Patel Marg',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 11900,
      image: ASSET_IMAGES.jaipurPalace,
    },
    {
      name: 'The Imperial New Delhi',
      brand: 'Heritage Luxury',
      neighborhood: 'Janpath, Connaught Place',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 13200,
      image: ASSET_IMAGES.jaipurPalace,
    },
  ],
  mumbai: [
    {
      name: 'The Taj Mahal Palace',
      brand: 'Taj Hotels',
      neighborhood: 'Apollo Bunder, Colaba',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 18500,
      image: ASSET_IMAGES.jaipurPalace,
    },
    {
      name: 'The Oberoi Mumbai',
      brand: 'Oberoi Hotels',
      neighborhood: 'Nariman Point, Marine Drive',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 16200,
      image: ASSET_IMAGES.luxurySuite,
    },
    {
      name: 'Trident Bandra Kurla',
      brand: 'Trident',
      neighborhood: 'Bandra Kurla Complex',
      category: 'Business Stay',
      stars: 5,
      baseNight: 9400,
      image: ASSET_IMAGES.luxurySuite,
    },
  ],
  jaipur: [
    {
      name: 'Rambagh Palace Jaipur',
      brand: 'Taj Palaces',
      neighborhood: 'Bhawani Singh Road',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 21500,
      image: ASSET_IMAGES.jaipurPalace,
    },
    {
      name: 'Samode Haveli Courtyard',
      brand: 'Heritage Boutique',
      neighborhood: 'Gangapole Old City',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 9800,
      image: ASSET_IMAGES.jaipurPalace,
    },
    {
      name: 'Alila Fort Bishangarh',
      brand: 'Alila',
      neighborhood: 'Aravalli Ridge, Jaipur',
      category: 'Boutique Resort',
      stars: 5,
      baseNight: 14600,
      image: ASSET_IMAGES.luxurySuite,
    },
  ],
  goa: [
    {
      name: 'Ahilya by the Sea',
      brand: 'Boutique Collection',
      neighborhood: 'Nerul, North Goa',
      category: 'Boutique Resort',
      stars: 5,
      baseNight: 11400,
      image: ASSET_IMAGES.goaResort,
    },
    {
      name: 'Taj Exotica Resort & Spa',
      brand: 'Taj Hotels',
      neighborhood: 'Benaulim, South Goa',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 15800,
      image: ASSET_IMAGES.goaResort,
    },
    {
      name: 'Postcard Cuelim Heritage Villa',
      brand: 'The Postcard',
      neighborhood: 'Cuelim, South Goa',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 12900,
      image: ASSET_IMAGES.luxurySuite,
    },
  ],
  varanasi: [
    {
      name: 'BrijRama Palace Ghat',
      brand: 'Brij Hospitality',
      neighborhood: 'Darbhanga Ghat',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 14200,
      image: ASSET_IMAGES.jaipurPalace,
    },
    {
      name: 'Taj Ganges Varanasi',
      brand: 'Taj Hotels',
      neighborhood: 'Nadesar Palace Grounds',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 10600,
      image: ASSET_IMAGES.luxurySuite,
    },
  ],
  kochi: [
    {
      name: 'Brunton Boatyard CGH Earth',
      brand: 'CGH Earth',
      neighborhood: 'Fort Kochi Harbour',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 11200,
      image: ASSET_IMAGES.keralaBackwaters,
    },
    {
      name: 'Kumarakom Lake Resort',
      brand: 'Luxury Backwaters',
      neighborhood: 'Vembanad Waterfront',
      category: 'Boutique Resort',
      stars: 5,
      baseNight: 13800,
      image: ASSET_IMAGES.keralaBackwaters,
    },
  ],
  udaipur: [
    {
      name: 'Taj Lake Palace Udaipur',
      brand: 'Taj Palaces',
      neighborhood: 'Lake Pichola Island',
      category: 'Heritage & Palace',
      stars: 5,
      baseNight: 24500,
      image: ASSET_IMAGES.heroIndia,
    },
    {
      name: 'The Oberoi Udaivilas',
      brand: 'Oberoi Hotels',
      neighborhood: 'Haridasji Ki Magri',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 22900,
      image: ASSET_IMAGES.jaipurPalace,
    },
  ],
  leh: [
    {
      name: 'The Grand Dragon Ladakh',
      brand: 'Ladakh Signature',
      neighborhood: 'Old Road Sheynam, Leh',
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 11800,
      image: ASSET_IMAGES.ladakhHimalayas,
    },
    {
      name: 'Nimmu House Heritage Retreat',
      brand: 'Boutique Himalaya',
      neighborhood: 'Indus Valley, Leh',
      category: 'Boutique Resort',
      stars: 4,
      baseNight: 8400,
      image: ASSET_IMAGES.ladakhHimalayas,
    },
  ],
};

function buildRoomPlans(hotelId: string, basePrice: number): HotelRoomPlan[] {
  return [
    {
      id: `${hotelId}-superior`,
      roomName: 'Superior King Room',
      bedConfig: '1 King Bed · City or Courtyard View',
      sizeSqFt: 340,
      maxGuests: 2,
      freeCancellation: true,
      breakfastIncluded: false,
      pricePerNight: basePrice,
      originalPrice: Math.round((basePrice * 1.14) / 10) * 10,
      perks: ['Free High-Speed Wi-Fi', 'Free Cancellation until 24h prior', 'Express Check-in'],
    },
    {
      id: `${hotelId}-deluxe`,
      roomName: 'Deluxe Room with Breakfast',
      bedConfig: '1 King or 2 Twin Beds · Balcony',
      sizeSqFt: 420,
      maxGuests: 3,
      freeCancellation: true,
      breakfastIncluded: true,
      pricePerNight: Math.round((basePrice * 1.18) / 10) * 10,
      originalPrice: Math.round((basePrice * 1.34) / 10) * 10,
      perks: ['Complimentary Breakfast Buffet', 'Free Cancellation', 'Late Checkout 2 PM'],
    },
    {
      id: `${hotelId}-suite`,
      roomName: 'Signature Club Suite',
      bedConfig: '1 King Bed + Living Lounge · Panoramic View',
      sizeSqFt: 680,
      maxGuests: 4,
      freeCancellation: true,
      breakfastIncluded: true,
      pricePerNight: Math.round((basePrice * 1.62) / 10) * 10,
      originalPrice: Math.round((basePrice * 1.85) / 10) * 10,
      perks: ['Breakfast & Evening Hi-Tea', '1-Way Airport/Station Transfer', 'Club Lounge Access'],
    },
  ];
}

export function generateHotels(cityId: string): HotelOption[] {
  const city = getCityById(cityId);
  const seed = hashString(`HTL-${city.id}`);
  const curated = CITY_CURATED_HOTELS[city.id] ?? [];

  const cityBaseImage = city.image ?? ASSET_IMAGES.luxurySuite;
  const fallbackImages = [
    cityBaseImage,
    ASSET_IMAGES.luxurySuite,
    ASSET_IMAGES.jaipurPalace,
    ASSET_IMAGES.goaResort,
    ASSET_IMAGES.keralaBackwaters,
    ASSET_IMAGES.ladakhHimalayas,
  ];

  const dynamicTemplates: CuratedHotelSeed[] = [
    {
      name: `Taj ${city.name} Residency`,
      brand: 'Taj Hotels',
      neighborhood: `Near ${city.landmark}`,
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 9800 + (seed % 32) * 100,
      image: cityBaseImage,
    },
    {
      name: `ITC Welcomhotel ${city.name}`,
      brand: 'ITC Hotels',
      neighborhood: `${city.name} Central Avenue`,
      category: '5-Star Luxury',
      stars: 5,
      baseNight: 8200 + ((seed + 7) % 24) * 100,
      image: ASSET_IMAGES.luxurySuite,
    },
    {
      name: `The Verandah Heritage ${city.name}`,
      brand: 'Heritage Boutique',
      neighborhood: `Old Quarter, ${city.name}`,
      category: 'Heritage & Palace',
      stars: 4,
      baseNight: 6100 + ((seed + 13) % 18) * 100,
      image: fallbackImages[(seed + 2) % fallbackImages.length],
    },
    {
      name: `Lemon Tree Premier ${city.name}`,
      brand: 'Lemon Tree',
      neighborhood: `Civic Centre, ${city.name}`,
      category: 'Business Stay',
      stars: 4,
      baseNight: 4650 + ((seed + 19) % 15) * 100,
      image: ASSET_IMAGES.luxurySuite,
    },
    {
      name: `Saffron Courtyard Retreat`,
      brand: 'Boutique Stays India',
      neighborhood: `${city.landmark} Precinct`,
      category: 'Boutique Resort',
      stars: 4,
      baseNight: 5400 + ((seed + 23) % 16) * 100,
      image: fallbackImages[(seed + 1) % fallbackImages.length],
    },
    {
      name: `Bloom Hotel ${city.name} Square`,
      brand: 'Bloom Hotels',
      neighborhood: `Station & Transit Corridor`,
      category: 'Business Stay',
      stars: 3,
      baseNight: 3250 + ((seed + 29) % 12) * 100,
      image: ASSET_IMAGES.luxurySuite,
    },
  ];

  const mergedSeeds: CuratedHotelSeed[] = [...curated];
  for (const tpl of dynamicTemplates) {
    if (mergedSeeds.length >= 7) break;
    if (!mergedSeeds.some((h) => h.brand === tpl.brand && h.category === tpl.category)) {
      mergedSeeds.push(tpl);
    }
  }

  return mergedSeeds.map((item, idx) => {
    const id = `htl-${city.id}-${idx}`;
    const distKm = (0.4 + ((seed + idx * 17) % 38) / 10).toFixed(1);
    const rooms = buildRoomPlans(id, item.baseNight);
    const amenities =
      item.stars === 5
        ? ['Free Wi-Fi', 'Breakfast Buffet', 'Pool & Spa', 'Airport Transfer', '24h Concierge']
        : item.stars === 4
          ? ['Free Wi-Fi', 'Breakfast Included', 'Fitness Studio', 'Free Parking']
          : ['Free Wi-Fi', 'Express Check-in', 'Cafe & Lounge', 'AC Rooms'];

    return {
      id,
      name: item.name,
      brand: item.brand,
      city,
      neighborhood: item.neighborhood,
      distanceFromLandmark: `${distKm} km from ${city.landmark}`,
      category: item.category,
      stars: item.stars,
      rating: Number((item.stars === 5 ? 4.6 + ((seed + idx) % 4) * 0.1 : 4.2 + ((seed + idx) % 6) * 0.1).toFixed(1)),
      reviewCount: 185 + ((seed + idx * 241) % 3400),
      image: item.image,
      amenities,
      freeCancellation: true,
      breakfastIncluded: item.stars >= 4,
      pricePerNight: item.baseNight,
      originalPrice: Math.round((item.baseNight * 1.15) / 10) * 10,
      rooms,
    };
  });
}

export interface ValidationErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  age?: string;
}

export function validatePassengerForm(details: PassengerDetails): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!details.fullName.trim() || details.fullName.trim().length < 2) {
    errors.fullName = 'Please enter full passenger name (at least 2 characters).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(details.email.trim())) {
    errors.email = 'Please enter a valid email address for e-ticket delivery.';
  }
  const cleanPhone = details.phone.replace(/[\s\-+]/g, '').replace(/^91(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  const ageNum = Number(details.age);
  if (!details.age.trim() || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 110) {
    errors.age = 'Enter a valid age between 1 and 110.';
  }
  return errors;
}

export function generatePNR(mode: TravelMode, seedStr: string): string {
  const prefixMap: Record<TravelMode, string> = {
    flights: 'BIFL',
    trains: 'BITR',
    buses: 'BIBS',
    hotels: 'BIHT',
  };
  const num = 100000 + (hashString(seedStr) % 899999);
  return `${prefixMap[mode]}-${num}`;
}

export function getDefaultDates(): { departDate: string; returnDate: string } {
  // Use deterministic future dates relative to current environment date
  const today = new Date();
  const d1 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5);
  const d2 = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 8);
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { departDate: toIso(d1), returnDate: toIso(d2) };
}
