export type TravelMode = 'flights' | 'trains' | 'buses' | 'hotels';

export type TripType = 'oneway' | 'roundtrip';

export type SpecialFareType = 'regular' | 'student' | 'senior' | 'armed_forces';

export type FlightCabin = 'Economy' | 'Premium Economy' | 'Business';

export type TrainClassCode = '1A' | '2A' | '3A' | 'SL' | 'CC';

export interface IndiaCity {
  id: string;
  name: string;
  state: string;
  region: 'North' | 'South' | 'East' | 'West' | 'Central' | 'Northeast' | 'Islands';
  airportCode: string;
  airportName: string;
  stationCode: string;
  stationName: string;
  busHub: string;
  lat: number;
  lng: number;
  tagline: string;
  landmark: string;
  image?: string;
}

export interface SearchQuery {
  mode: TravelMode;
  tripType: TripType;
  fromCityId: string;
  toCityId: string;
  hotelCityId: string;
  departDate: string;
  returnDate: string;
  travellers: number;
  rooms: number;
  flightCabin: FlightCabin;
  specialFare: SpecialFareType;
  trainClass: TrainClassCode | 'ALL';
  trainQuota: 'General' | 'Tatkal' | 'Ladies' | 'Senior Citizen';
  busType: 'ALL' | 'Volvo Multi-Axle AC' | 'AC Sleeper' | 'AC Seater' | 'Electric AC';
  hotelCategory: 'ALL' | '5-Star Luxury' | 'Heritage & Palace' | 'Boutique Resort' | 'Business Stay';
}

export interface FlightOption {
  id: string;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  aircraft: string;
  fromCity: IndiaCity;
  toCity: IndiaCity;
  departTime: string;
  arriveTime: string;
  durationMinutes: number;
  durationLabel: string;
  stops: 0 | 1;
  stopoverCity?: string;
  cabin: FlightCabin;
  basePrice: number;
  finalPrice: number;
  discountApplied: number;
  baggageCheckIn: string;
  baggageCabin: string;
  refundable: boolean;
  mealIncluded: boolean;
  seatsLeft: number;
  tag?: string;
}

export interface TrainClassAvailability {
  code: TrainClassCode;
  name: string;
  price: number;
  status: string; // e.g. "AVL 34", "RAC 6", "WL 4"
  available: boolean;
}

export interface TrainOption {
  id: string;
  trainNumber: string;
  trainName: string;
  category: 'Vande Bharat' | 'Rajdhani' | 'Shatabdi' | 'Duronto' | 'Tejas' | 'Humsafar' | 'Superfast';
  fromCity: IndiaCity;
  toCity: IndiaCity;
  departTime: string;
  arriveTime: string;
  durationMinutes: number;
  durationLabel: string;
  runningDays: string[];
  pantryAvailable: boolean;
  classes: TrainClassAvailability[];
  distanceKm: number;
}

export interface BusSeat {
  id: string;
  deck: 'lower' | 'upper';
  row: number;
  col: number;
  type: 'sleeper' | 'seater';
  booked: boolean;
  ladiesOnly?: boolean;
  price: number;
}

export interface BusOption {
  id: string;
  operator: string;
  busName: string;
  busType: 'Volvo Multi-Axle AC' | 'AC Sleeper' | 'AC Seater' | 'Electric AC';
  fromCity: IndiaCity;
  toCity: IndiaCity;
  departTime: string;
  arriveTime: string;
  durationMinutes: number;
  durationLabel: string;
  rating: number;
  reviewCount: number;
  price: number;
  seatsAvailable: number;
  amenities: string[];
  boardingPoint: string;
  droppingPoint: string;
  liveTracking: boolean;
  seatMap: BusSeat[];
}

export interface HotelRoomPlan {
  id: string;
  roomName: string;
  bedConfig: string;
  sizeSqFt: number;
  maxGuests: number;
  freeCancellation: boolean;
  breakfastIncluded: boolean;
  pricePerNight: number;
  originalPrice: number;
  perks: string[];
}

export interface HotelOption {
  id: string;
  name: string;
  brand: string;
  city: IndiaCity;
  neighborhood: string;
  distanceFromLandmark: string;
  category: '5-Star Luxury' | 'Heritage & Palace' | 'Boutique Resort' | 'Business Stay';
  stars: 3 | 4 | 5;
  rating: number;
  reviewCount: number;
  image: string;
  amenities: string[];
  freeCancellation: boolean;
  breakfastIncluded: boolean;
  pricePerNight: number;
  originalPrice: number;
  rooms: HotelRoomPlan[];
}

export interface PassengerDetails {
  fullName: string;
  email: string;
  phone: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other';
  specialRequest: string;
}

export interface ConfirmedBooking {
  id: string;
  pnr: string;
  mode: TravelMode;
  createdAt: string;
  status: 'Confirmed' | 'Cancelled';
  title: string;
  subtitle: string;
  fromCode?: string;
  fromLabel: string;
  toCode?: string;
  toLabel?: string;
  dateLabel: string;
  timeLabel: string;
  selectionLabel: string; // e.g., "Seat 12A · Economy" or "Deluxe King · 2 Nights"
  travellersCount: number;
  passenger: PassengerDetails;
  baseFare: number;
  taxes: number;
  discount: number;
  totalAmount: number;
}
