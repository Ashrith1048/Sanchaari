// SAMPLE DATA for the first milestone. Replaced by Supabase tables once the schema is applied.

export type Traveller = {
  id: string;
  firstName: string;
  age: number;
  city: string;
  occupation: string;
  color: string;
  verified: { phone: boolean; id: boolean; rider: boolean };
  level: 'Explorer' | 'Wanderer' | 'Nomad';
  tripsDone: number;
  styles: string[]; // travel style tags
  pace: 'Relaxed' | 'Balanced' | 'Packed';
  budget: [number, number];
  languages: string[];
  interests: string[];
  pastPlaces: string[];
  prompts: { q: string; a: string }[];
  bike?: { name: string; model: string; style: string; mods: string[]; likes: number };
  photoCount: number;
  badges: string[]; // shown badges, up to 3
  isPublic: boolean;
};

export type Trip = {
  id: string;
  dest: string;
  title: string;
  startDate: string; // ISO
  endDate: string;
  pricePerPerson: number;
  includes: string[];
  excludes: string[];
  itinerary: { day: string; plan: string }[];
  meetingPoint: string;
  hostId: string;
  hostType: 'Traveller host' | 'Verified organiser';
  hostRating: number;
  hostReviews: number;
  hostTripsRun: number;
  groupSize: number;
  spotsLeft: number;
  ageRange: [number, number];
  ratio: { men: number; women: number; targetLabel: string };
  memberIds: string[];
  refundRules: string[];
  km: number;
  drive: string;
  style: string;
};

export const TRAVELLERS: Traveller[] = [
  {
    id: 'kavya', firstName: 'Kavya', age: 26, city: 'Indiranagar, Bengaluru', occupation: 'Product designer', color: '#C2577A',
    verified: { phone: true, id: true, rider: false }, level: 'Wanderer', tripsDone: 4,
    styles: ['Nature', 'Slow mornings', 'Photography'], pace: 'Relaxed', budget: [4000, 7000],
    languages: ['English', 'Kannada', 'Hindi'], interests: ['Waterfalls', 'Coffee estates', 'Photography', 'Homestays'],
    pastPlaces: ['Coorg', 'Gokarna', 'Pondicherry'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'Filter coffee on a homestay porch while the mist lifts.' },
      { q: 'I always pack…', a: 'A film camera and too many snacks.' },
      { q: 'Travel buddy green flag', a: 'Happy to change plans when it rains.' },
    ],
    photoCount: 24, badges: ['Coorg', 'Gokarna', 'First trip'], isPublic: false,
  },
  {
    id: 'rohan', firstName: 'Rohan', age: 31, city: 'Whitefield, Bengaluru', occupation: 'Backend engineer', color: '#5B8C3A',
    verified: { phone: true, id: true, rider: true }, level: 'Nomad', tripsDone: 12,
    styles: ['Treks', 'Bike rides', 'Stargazing'], pace: 'Packed', budget: [3500, 6000],
    languages: ['English', 'Hindi', 'Kannada'], interests: ['Treks', 'Bike rides', 'Stargazing', 'Photography'],
    pastPlaces: ['Chikmagalur', 'Kodaikanal', 'Hampi', 'Coorg', 'Wayanad'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'A 4:30 AM alarm and a sunrise summit.' },
      { q: 'On a ride, I am the one who…', a: 'Knows every chai stop on NH 75.' },
      { q: 'Travel buddy green flag', a: 'Shows up on time with a full tank.' },
    ],
    bike: { name: 'Thunder', model: 'Royal Enfield Himalayan 450 (2024)', style: 'Touring, ghats', mods: ['Crash guard', 'Saddle bags', 'Aux lights'], likes: 318 },
    photoCount: 61, badges: ['Mullayanagiri', '5,000 km', 'Verified Rider'], isPublic: true,
  },
  {
    id: 'meera', firstName: 'Meera', age: 28, city: 'Koramangala, Bengaluru', occupation: 'Teacher', color: '#8A5BB8',
    verified: { phone: true, id: true, rider: false }, level: 'Wanderer', tripsDone: 5,
    styles: ['Nature', 'Food trails', 'Slow mornings'], pace: 'Relaxed', budget: [5000, 8000],
    languages: ['English', 'Malayalam', 'Tamil'], interests: ['Waterfalls', 'Food trails', 'Homestays', 'Reading'],
    pastPlaces: ['Wayanad', 'Munnar', 'Kodaikanal'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'Appam and stew, then a slow walk to a waterfall.' },
      { q: 'I always pack…', a: 'A paperback and a rain jacket.' },
      { q: 'Travel buddy green flag', a: 'Splits the bill in the app the same day.' },
    ],
    photoCount: 17, badges: ['Wayanad', 'Munnar'], isPublic: false,
  },
  {
    id: 'arjun', firstName: 'Arjun', age: 27, city: 'HSR Layout, Bengaluru', occupation: 'Startup founder', color: '#D0742C',
    verified: { phone: true, id: false, rider: true }, level: 'Wanderer', tripsDone: 6,
    styles: ['Beaches', 'Treks', 'Live music'], pace: 'Packed', budget: [5000, 9000],
    languages: ['English', 'Kannada', 'Telugu'], interests: ['Beaches', 'Treks', 'Bike rides', 'Live music'],
    pastPlaces: ['Gokarna', 'Goa', 'Hampi'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'Beach trek from Kudle to Paradise before it gets hot.' },
      { q: 'On a ride, I am the one who…', a: 'Carries the speaker.' },
      { q: 'Travel buddy green flag', a: 'Says yes to the last-minute detour.' },
    ],
    bike: { name: 'Blue', model: 'KTM 390 Adventure (2023)', style: 'Coastal highways', mods: ['Tank bag', 'Phone mount'], likes: 142 },
    photoCount: 33, badges: ['Gokarna', '1,000 km'], isPublic: true,
  },
  {
    id: 'divya', firstName: 'Divya', age: 23, city: 'Jayanagar, Bengaluru', occupation: 'Architecture student', color: '#B5473A',
    verified: { phone: true, id: true, rider: false }, level: 'Explorer', tripsDone: 1,
    styles: ['Culture', 'Photography', 'Budget'], pace: 'Balanced', budget: [3000, 5000],
    languages: ['English', 'Kannada'], interests: ['Temples & history', 'Bouldering', 'Photography'],
    pastPlaces: ['Hampi'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'Sunrise at Matanga Hill, sketchbook out.' },
      { q: 'I always pack…', a: 'Chalk bag and sunscreen.' },
      { q: 'Travel buddy green flag', a: 'Doesn\'t rush the ruins.' },
    ],
    photoCount: 9, badges: ['Hampi'], isPublic: false,
  },
];

export const TRIPS: Trip[] = [
  {
    id: 'coorg-dec12', dest: 'Coorg', title: 'Homestay weekend: Abbey Falls and a coffee estate walk', startDate: '2026-12-12', endDate: '2026-12-13',
    pricePerPerson: 5200, includes: ['1 night homestay (twin share)', 'All meals at homestay', 'Coffee estate walk with guide'], excludes: ['Travel to Coorg', 'Entry tickets', 'Personal expenses'],
    itinerary: [
      { day: 'Sat 12 Dec', plan: '5:30 AM leave Bengaluru · 11 AM Abbey Falls · 2 PM homestay check-in · Evening estate walk' },
      { day: 'Sun 13 Dec', plan: 'Sunrise at Raja\'s Seat · Breakfast · Dubare elephant camp · Leave 3 PM' },
    ],
    meetingPoint: 'Mysore Road metro station, Gate 2, 5:15 AM', hostId: 'kavya', hostType: 'Traveller host', hostRating: 4.8, hostReviews: 11, hostTripsRun: 3,
    groupSize: 6, spotsLeft: 3, ageRange: [22, 32], ratio: { men: 1, women: 2, targetLabel: 'Host aims for 50:50' }, memberIds: ['kavya', 'meera', 'divya'],
    refundRules: ['Full refund from the host if cancelled 7+ days before', '50% refund 3–6 days before', 'No refund within 48 hours', 'If the host cancels, you get a full refund from the host'],
    km: 265, drive: '5h 30m', style: 'Nature',
  },
  {
    id: 'chikmagalur-dec12', dest: 'Chikmagalur', title: 'Mullayanagiri sunrise ride and trek', startDate: '2026-12-12', endDate: '2026-12-13',
    pricePerPerson: 4300, includes: ['1 night campsite stay', 'Dinner and breakfast', 'Ride lead and sweep rider'], excludes: ['Fuel', 'Bike rental', 'Lunch'],
    itinerary: [
      { day: 'Sat 12 Dec', plan: '5 AM ride out from Hebbal · Chai stop at Kunigal · 1 PM camp check-in · Bonfire' },
      { day: 'Sun 13 Dec', plan: '4:30 AM Mullayanagiri summit trek · Breakfast · Ride back by 6 PM' },
    ],
    meetingPoint: 'Hebbal flyover, Shell petrol bunk, 4:45 AM', hostId: 'rohan', hostType: 'Traveller host', hostRating: 4.9, hostReviews: 27, hostTripsRun: 8,
    groupSize: 8, spotsLeft: 4, ageRange: [21, 35], ratio: { men: 3, women: 1, targetLabel: 'Open to all' }, memberIds: ['rohan', 'arjun'],
    refundRules: ['Full refund 5+ days before', 'No refund within 72 hours', 'If the host cancels, you get a full refund from the host'],
    km: 245, drive: '5h', style: 'Adventure',
  },
  {
    id: 'wayanad-dec19', dest: 'Wayanad', title: 'Calm homestay weekend and Soochipara Falls', startDate: '2026-12-18', endDate: '2026-12-20',
    pricePerPerson: 7400, includes: ['2 nights homestay', 'All meals', 'Jeep to Soochipara'], excludes: ['Bus to Kalpetta', 'Entry tickets'],
    itinerary: [
      { day: 'Fri 18 Dec', plan: '10 PM overnight bus from Majestic' },
      { day: 'Sat 19 Dec', plan: 'Homestay breakfast · Soochipara Falls · Evening tea estate walk' },
      { day: 'Sun 20 Dec', plan: 'Edakkal Caves · Lunch · 9 PM bus back' },
    ],
    meetingPoint: 'Majestic KSRTC bus stand, Platform 13, 9:30 PM', hostId: 'meera', hostType: 'Traveller host', hostRating: 4.7, hostReviews: 9, hostTripsRun: 2,
    groupSize: 5, spotsLeft: 2, ageRange: [24, 34], ratio: { men: 0, women: 3, targetLabel: 'Women-only group' }, memberIds: ['meera'],
    refundRules: ['Full refund 7+ days before', 'No refund within 4 days', 'If the host cancels, you get a full refund from the host'],
    km: 280, drive: '6h', style: 'Relaxation',
  },
  {
    id: 'gokarna-dec19', dest: 'Gokarna', title: 'Kudle to Paradise beach trek', startDate: '2026-12-18', endDate: '2026-12-20',
    pricePerPerson: 6100, includes: ['2 nights beach hut', 'Breakfasts', 'Boat back from Paradise'], excludes: ['Night bus', 'Lunch and dinner'],
    itinerary: [
      { day: 'Fri 18 Dec', plan: '9 PM sleeper bus from Majestic' },
      { day: 'Sat 19 Dec', plan: 'Kudle Beach · Om Beach · Sunset at Half Moon' },
      { day: 'Sun 20 Dec', plan: 'Paradise Beach trek · Boat back · Bus home' },
    ],
    meetingPoint: 'Majestic, Anand Rao Circle bus stop, 8:30 PM', hostId: 'arjun', hostType: 'Verified organiser', hostRating: 4.6, hostReviews: 41, hostTripsRun: 15,
    groupSize: 10, spotsLeft: 5, ageRange: [21, 33], ratio: { men: 3, women: 2, targetLabel: 'Host aims for 50:50' }, memberIds: ['arjun', 'kavya'],
    refundRules: ['Full refund 10+ days before', '50% refund 4–9 days before', 'No refund within 3 days', 'If the organiser cancels, you get a full refund from the organiser'],
    km: 480, drive: '8h 30m', style: 'Beaches',
  },
  {
    id: 'hampi-dec26', dest: 'Hampi', title: 'Ruins, sunsets and bouldering', startDate: '2026-12-25', endDate: '2026-12-27',
    pricePerPerson: 3900, includes: ['2 nights guesthouse', 'Bouldering session', 'Cycle rental'], excludes: ['Train to Hosapete', 'Food'],
    itinerary: [
      { day: 'Fri 25 Dec', plan: '10 PM Hampi Express from KSR Bengaluru' },
      { day: 'Sat 26 Dec', plan: 'Virupaksha Temple · Vittala Temple by cycle · Sunset at Hemakuta Hill' },
      { day: 'Sun 27 Dec', plan: 'Sunrise at Matanga Hill · Bouldering · Train back' },
    ],
    meetingPoint: 'KSR Bengaluru, Platform 6, 9:30 PM', hostId: 'divya', hostType: 'Traveller host', hostRating: 5.0, hostReviews: 2, hostTripsRun: 1,
    groupSize: 6, spotsLeft: 4, ageRange: [20, 30], ratio: { men: 1, women: 1, targetLabel: 'Open to all' }, memberIds: ['divya'],
    refundRules: ['Full refund 7+ days before', 'No refund within 3 days', 'If the host cancels, you get a full refund from the host'],
    km: 340, drive: '6h 30m', style: 'Culture',
  },
];

export const STYLE_TAGS = ['Nature', 'Treks', 'Beaches', 'Bike rides', 'Culture', 'Food trails', 'Photography', 'Slow mornings', 'Budget', 'Stargazing', 'Road trips', 'Live music'];
export const LANGUAGES = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu', 'Malayalam'];
export const PROMPTS = [
  'My perfect trip day starts with…',
  'I always pack…',
  'Travel buddy green flag',
  'On a ride, I am the one who…',
  'The trip I still talk about is…',
  'Don\'t travel with me if…',
  'My go-to road trip song',
];

// Levels (spec section 8). Numbers are first guesses, to be tuned.
export const LEVELS = [
  { name: 'Explorer', trips: 0, reviews: 0, perk: 'Basic profile' },
  { name: 'Wanderer', trips: 2, reviews: 3, perk: 'Wanderer frame on your photo' },
  { name: 'Nomad', trips: 5, reviews: 10, perk: 'Apply to host without the 2-trip wait' },
  { name: 'Legend', trips: 10, reviews: 25, perk: 'Featured on the community page' },
];

export const LOCATION_BADGES = [
  { id: 'Coorg', landmark: "Raja's Seat", colors: ['#1F5B44', '#F2B33D'] },
  { id: 'Mullayanagiri', landmark: 'Highest peak in Karnataka', colors: ['#4E6B2E', '#E6E1C5'] },
  { id: 'Wayanad', landmark: 'Edakkal Caves', colors: ['#1E5A5C', '#9AD1C4'] },
  { id: 'Gokarna', landmark: 'Om Beach', colors: ['#2F6F96', '#F2B33D'] },
  { id: 'Hampi', landmark: 'Stone Chariot, Vittala', colors: ['#8F3F22', '#F0C27B'] },
  { id: 'Pondicherry', landmark: 'Promenade', colors: ['#C75B3A', '#F6E6C2'] },
];

export const fmtDates = (a: string, b: string) => {
  const d1 = new Date(a + 'T00:00:00'), d2 = new Date(b + 'T00:00:00');
  const day = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  return `${day(d1)} – ${day(d2)} ${d2.toLocaleDateString('en-IN', { month: 'short' })}`;
};
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
export const travellerById = (id: string) => TRAVELLERS.find((t) => t.id === id)!;
export const tripById = (id: string) => TRIPS.find((t) => t.id === id);
