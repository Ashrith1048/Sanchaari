// SAMPLE DATA for the first milestone. Replaced by Supabase tables once the schema is applied.

export type Traveller = {
  id: string;
  firstName: string;
  age: number;
  city: string;
  occupation: string;
  color: string;
  verified: { phone: boolean; id: boolean; rider: boolean };
  level: 'Explorer' | 'Wanderer' | 'Nomad' | 'Legend';
  handle?: string;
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
  avatarUrl?: string; // real members: signed URL of their uploaded photo
  real?: boolean; // true for members loaded from the database, absent for sample people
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
  vibes?: string[]; // search chips: Misty hills, Coast, Heritage, Rides, Waterfalls, Slow
  summary?: string;
  stay?: string;
  transport?: string;
  // Database trips (absent on sample trips)
  source?: 'sample' | 'db';
  status?: 'draft' | 'open' | 'full' | 'cancelled' | 'completed';
  coverUrl?: string;
  hostName?: string;
  hostAvatarUrl?: string;
  category?: string;
};

export type Review = { hostId: string; by: string; trip: string; rating: number; text: string; when: string };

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
  {
    id: 'sana', firstName: 'Sana', age: 29, city: 'Frazer Town, Bengaluru', occupation: 'Data analyst', color: '#3F6E8C',
    verified: { phone: true, id: true, rider: false }, level: 'Nomad', tripsDone: 9,
    styles: ['Treks', 'Nature', 'Photography'], pace: 'Balanced', budget: [4000, 7000],
    languages: ['English', 'Hindi', 'Kannada'], interests: ['Treks', 'Waterfalls', 'Photography', 'Stargazing'],
    pastPlaces: ['Coorg', 'Chikmagalur', 'Wayanad', 'Kodaikanal'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'A ridge walk before anyone else is awake.' },
      { q: 'I always pack…', a: 'Headlamp, ORS sachets, a spare charger.' },
      { q: 'Travel buddy green flag', a: 'Checks in on the slowest person in the group.' },
    ],
    photoCount: 48, badges: ['Mullayanagiri', 'Coorg', 'Wayanad'], isPublic: false,
  },
  {
    id: 'karthik', firstName: 'Karthik', age: 33, city: 'Malleshwaram, Bengaluru', occupation: 'Chef', color: '#7A5B3A',
    verified: { phone: true, id: true, rider: true }, level: 'Legend', tripsDone: 21,
    styles: ['Food trails', 'Road trips', 'Culture'], pace: 'Balanced', budget: [5000, 9000],
    languages: ['English', 'Tamil', 'Kannada'], interests: ['Food trails', 'Temples & history', 'Bike rides', 'Homestays'],
    pastPlaces: ['Pondicherry', 'Hampi', 'Kodaikanal', 'Munnar', 'Coorg', 'Goa'],
    prompts: [
      { q: 'The trip I still talk about is…', a: 'A 14-stop dosa crawl from Mysuru to Udupi.' },
      { q: 'On a ride, I am the one who…', a: 'Has the spare tube and the puncture kit.' },
      { q: 'Travel buddy green flag', a: 'Tries the thing they cannot pronounce.' },
    ],
    bike: { name: 'Rasam', model: 'Royal Enfield Classic 350 (2022)', style: 'Easy highways', mods: ['Touring seat', 'Windshield'], likes: 96 },
    photoCount: 112, badges: ['Pondicherry', 'Hampi', '10,000 km'], isPublic: true,
  },
  {
    id: 'nisha', firstName: 'Nisha', age: 25, city: 'Bellandur, Bengaluru', occupation: 'UX researcher', color: '#6B4F8A',
    verified: { phone: true, id: true, rider: false }, level: 'Explorer', tripsDone: 2,
    styles: ['Beaches', 'Slow mornings', 'Live music'], pace: 'Relaxed', budget: [4000, 7000],
    languages: ['English', 'Hindi', 'Telugu'], interests: ['Beaches', 'Homestays', 'Reading', 'Live music'],
    pastPlaces: ['Gokarna', 'Pondicherry'],
    prompts: [
      { q: 'My perfect trip day starts with…', a: 'Late breakfast, then nowhere to be.' },
      { q: 'My go-to road trip song', a: 'Anything by Prateek Kuhad, on repeat.' },
      { q: 'Travel buddy green flag', a: 'Fine with silence on a long drive.' },
    ],
    photoCount: 14, badges: ['Gokarna', 'First trip'], isPublic: false,
  },
  {
    id: 'aditya', firstName: 'Aditya', age: 30, city: 'JP Nagar, Bengaluru', occupation: 'Civil engineer', color: '#4F6B4A',
    verified: { phone: true, id: true, rider: true }, level: 'Nomad', tripsDone: 11,
    styles: ['Bike rides', 'Treks', 'Road trips'], pace: 'Packed', budget: [3500, 6000],
    languages: ['English', 'Kannada', 'Hindi'], interests: ['Bike rides', 'Treks', 'Stargazing', 'Coffee estates'],
    pastPlaces: ['Chikmagalur', 'Coorg', 'Ooty', 'Wayanad'],
    prompts: [
      { q: 'On a ride, I am the one who…', a: 'Rides sweep and never minds it.' },
      { q: 'I always pack…', a: 'Bungee cords. Always more bungee cords.' },
      { q: 'Don\'t travel with me if…', a: 'You want to skip the sunrise.' },
    ],
    bike: { name: 'Ghat Goat', model: 'Honda CB350 (2023)', style: 'Ghats and B-roads', mods: ['Crash guard', 'Fog lamps', 'Tank pad'], likes: 207 },
    photoCount: 57, badges: ['Mullayanagiri', 'Coorg', '5,000 km'], isPublic: false,
  },
  {
    id: 'farah', firstName: 'Farah', age: 27, city: 'Cooke Town, Bengaluru', occupation: 'Illustrator', color: '#8A4F5B',
    verified: { phone: true, id: true, rider: false }, level: 'Wanderer', tripsDone: 4,
    styles: ['Culture', 'Photography', 'Food trails'], pace: 'Relaxed', budget: [4000, 8000],
    languages: ['English', 'Hindi', 'Malayalam'], interests: ['Temples & history', 'Food trails', 'Photography', 'Reading'],
    pastPlaces: ['Hampi', 'Pondicherry', 'Munnar'],
    prompts: [
      { q: 'I always pack…', a: 'A pocket watercolour set and a good pen.' },
      { q: 'The trip I still talk about is…', a: 'Sketching the Vittala chariot at 6 AM, alone.' },
      { q: 'Travel buddy green flag', a: 'Lets me stop for ten minutes to draw.' },
    ],
    photoCount: 29, badges: ['Hampi', 'Pondicherry'], isPublic: false,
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
  {
    id: 'pondicherry-jan02', dest: 'Pondicherry', title: 'White Town walks, cafés and a sunrise at the Promenade', startDate: '2027-01-01', endDate: '2027-01-03',
    pricePerPerson: 6800, includes: ['2 nights heritage guesthouse', 'Breakfasts', 'Heritage walk with a local guide', 'Cycle rental'], excludes: ['Bus to Pondicherry', 'Lunch and dinner', 'Auroville entry'],
    itinerary: [
      { day: 'Fri 1 Jan', plan: '10 PM sleeper bus from Silk Board' },
      { day: 'Sat 2 Jan', plan: '6 AM Promenade sunrise · Heritage walk · Café lunch · Auroville by cycle' },
      { day: 'Sun 3 Jan', plan: 'Serenity Beach · Tamil quarter food crawl · 9 PM bus back' },
    ],
    meetingPoint: 'Silk Board junction, KSRTC pickup bay, 9:30 PM', hostId: 'karthik', hostType: 'Verified organiser', hostRating: 4.9, hostReviews: 64, hostTripsRun: 22,
    groupSize: 8, spotsLeft: 3, ageRange: [23, 38], ratio: { men: 2, women: 3, targetLabel: 'Host aims for 50:50' }, memberIds: ['karthik', 'farah', 'nisha', 'kavya', 'meera'],
    refundRules: ['Full refund 10+ days before', '50% refund 4–9 days before', 'No refund within 3 days', 'If the organiser cancels, you get a full refund from the organiser'],
    km: 310, drive: '6h', style: 'Culture', vibes: ['Heritage', 'Coast', 'Food'],
    summary: 'A slow long weekend in the French quarter: early sunrises, long breakfasts, and a food crawl led by a chef.',
    stay: 'Heritage guesthouse, twin share', transport: 'Overnight sleeper bus',
  },
  {
    id: 'kodaikanal-jan09', dest: 'Kodaikanal', title: 'Pine forests, Kodai lake and a night under clear skies', startDate: '2027-01-08', endDate: '2027-01-10',
    pricePerPerson: 7900, includes: ['2 nights cottage stay', 'All meals', 'Guided Dolphin\'s Nose trek', 'Stargazing session'], excludes: ['Train to Dindigul', 'Boating', 'Personal expenses'],
    itinerary: [
      { day: 'Fri 8 Jan', plan: '9 PM train from KSR Bengaluru' },
      { day: 'Sat 9 Jan', plan: 'Cab up the ghat · Pine forest walk · Kodai lake cycle · Stargazing at 9 PM' },
      { day: 'Sun 10 Jan', plan: 'Dolphin\'s Nose trek · Lunch · Train back at 8 PM' },
    ],
    meetingPoint: 'KSR Bengaluru, Platform 4, 8:30 PM', hostId: 'sana', hostType: 'Traveller host', hostRating: 4.9, hostReviews: 18, hostTripsRun: 5,
    groupSize: 6, spotsLeft: 1, ageRange: [24, 36], ratio: { men: 0, women: 5, targetLabel: 'Women-only group' }, memberIds: ['sana', 'meera', 'kavya', 'nisha', 'farah'],
    refundRules: ['Full refund 7+ days before', 'No refund within 4 days', 'If the host cancels, you get a full refund from the host'],
    km: 465, drive: '9h', style: 'Nature', vibes: ['Misty hills', 'Slow', 'Women-only'],
    summary: 'A women-only weekend in the Palani hills, hosted by Sana. Cottages, pine forests and a stargazing night.',
    stay: 'Hill cottage, twin share', transport: 'Overnight train + shared cab',
  },
  {
    id: 'coorg-jan16', dest: 'Coorg', title: 'Riders\' loop: Bhagamandala, Talacauvery and estate roads', startDate: '2027-01-16', endDate: '2027-01-17',
    pricePerPerson: 3600, includes: ['1 night estate bungalow', 'Dinner and breakfast', 'Ride lead and sweep rider', 'Backup vehicle'], excludes: ['Fuel', 'Lunch', 'Bike rental'],
    itinerary: [
      { day: 'Sat 16 Jan', plan: '5 AM ride out from Nice Road · Breakfast at Kamat · 1 PM estate check-in · Bonfire' },
      { day: 'Sun 17 Jan', plan: 'Talacauvery at sunrise · Bhagamandala · Ride back by 7 PM' },
    ],
    meetingPoint: 'Nice Road toll, Mysore Road exit, 4:45 AM', hostId: 'aditya', hostType: 'Traveller host', hostRating: 4.8, hostReviews: 23, hostTripsRun: 6,
    groupSize: 10, spotsLeft: 6, ageRange: [22, 40], ratio: { men: 3, women: 1, targetLabel: 'Open to all' }, memberIds: ['aditya', 'rohan', 'sana', 'arjun'],
    refundRules: ['Full refund 5+ days before', 'No refund within 72 hours', 'If the host cancels, you get a full refund from the host'],
    km: 255, drive: '5h ride', style: 'Adventure', vibes: ['Rides', 'Misty hills'],
    summary: 'A 520 km weekend loop on estate roads. Ride lead, sweep rider and a backup vehicle for luggage.',
    stay: 'Coffee estate bungalow', transport: 'Your own bike',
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
  { id: 'Chikmagalur', landmark: 'Baba Budangiri', colors: ['#5B4A33', '#F1D9B8'] },
  { id: 'Kodaikanal', landmark: 'Kodai Lake', colors: ['#4A4F72', '#D9DAE6'] },
  { id: 'Munnar', landmark: 'Tea slopes', colors: ['#3E7240', '#D8E6CF'] },
  { id: 'Ooty', landmark: 'Doddabetta', colors: ['#3C5E6B', '#DDE4E8'] },
];

export const fmtDates = (a: string, b: string) => {
  const d1 = new Date(a + 'T00:00:00'), d2 = new Date(b + 'T00:00:00');
  const day = (d: Date) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
  return `${day(d1)} – ${day(d2)} ${d2.toLocaleDateString('en-IN', { month: 'short' })}`;
};
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
// Placeholder for someone we can't load (deleted account, or a real member not visible to you).
const UNKNOWN: Traveller = {
  id: 'unknown', firstName: 'Sanchari member', age: 0, city: '', occupation: '', color: '#999', verified: { phone: false, id: false, rider: false },
  level: 'Explorer', tripsDone: 0, styles: [], pace: 'Balanced', budget: [0, 0], languages: [], interests: [], pastPlaces: [], prompts: [], photoCount: 0, badges: [], isPublic: false,
};
export const travellerById = (id: string): Traveller => TRAVELLERS.find((t) => t.id === id) ?? { ...UNKNOWN, id };
export const isSampleTraveller = (id: string) => TRAVELLERS.some((t) => t.id === id);
export const tripById = (id: string) => TRIPS.find((t) => t.id === id);

// ---- v2 enrichments ----------------------------------------------------------------------------
const EXTRA: Record<string, Partial<Trip>> = {
  'coorg-dec12': { vibes: ['Misty hills', 'Waterfalls', 'Slow'], summary: 'A slow homestay weekend: Abbey Falls, a guided coffee estate walk and sunrise at Raja\'s Seat.', stay: 'Family homestay, twin share', transport: 'Shared tempo traveller' },
  'chikmagalur-dec12': { vibes: ['Rides', 'Misty hills'], summary: 'Ride out before dawn, camp under the Baba Budangiri range and summit Karnataka\'s highest peak at sunrise.', stay: 'Campsite tents, twin share', transport: 'Your own bike' },
  'wayanad-dec19': { vibes: ['Waterfalls', 'Slow', 'Women-only'], summary: 'A calm, women-only weekend in a Wayanad homestay with a jeep ride to Soochipara Falls.', stay: 'Homestay, twin share', transport: 'Overnight KSRTC bus' },
  'gokarna-dec19': { vibes: ['Coast'], summary: 'Five beaches on foot, a sunset at Half Moon and a boat back from Paradise.', stay: 'Beach huts, twin share', transport: 'Overnight sleeper bus' },
  'hampi-dec26': { vibes: ['Heritage', 'Rides'], summary: 'Cycle between ruins, boulder at sunrise and watch the sun go down from Hemakuta Hill.', stay: 'Guesthouse, twin share', transport: 'Hampi Express (sleeper)' },
};
const EXTRA_MEMBERS: Record<string, string[]> = {
  'coorg-dec12': ['kavya', 'meera', 'divya', 'nisha'],
  'chikmagalur-dec12': ['rohan', 'arjun', 'aditya', 'sana'],
  'gokarna-dec19': ['arjun', 'kavya', 'nisha', 'karthik', 'rohan'],
  'hampi-dec26': ['divya', 'farah'],
};
TRIPS.forEach((t) => { t.source = 'sample'; Object.assign(t, EXTRA[t.id] ?? {}); if (EXTRA_MEMBERS[t.id]) t.memberIds = EXTRA_MEMBERS[t.id]; });
TRAVELLERS.forEach((t) => { t.handle = t.handle ?? `${t.firstName.toLowerCase()}.${t.city.split(',')[0].toLowerCase().replace(/[^a-z]/g, '').slice(0, 6)}`; });

export const REVIEWS: Review[] = [
  { hostId: 'kavya', by: 'meera', trip: 'Coorg, Oct', rating: 5, text: 'Kavya planned around the rain without fuss. The homestay food alone was worth it.', when: '3 weeks ago' },
  { hostId: 'kavya', by: 'divya', trip: 'Coorg, Oct', rating: 5, text: 'First group trip for me and I never felt like the new person.', when: '3 weeks ago' },
  { hostId: 'rohan', by: 'aditya', trip: 'Kudremukh ride, Nov', rating: 5, text: 'Tight briefing, sensible pace on the ghats, every stop on time.', when: '1 week ago' },
  { hostId: 'rohan', by: 'sana', trip: 'Mullayanagiri, Sep', rating: 4, text: 'Brutal 4:30 AM start, completely worth it for that sunrise.', when: '2 months ago' },
  { hostId: 'meera', by: 'kavya', trip: 'Munnar, Aug', rating: 5, text: 'Calm, kind and very organised. Felt safe the whole weekend.', when: '3 months ago' },
  { hostId: 'arjun', by: 'nisha', trip: 'Gokarna, Nov', rating: 5, text: 'Arjun knows every beach shack owner. Easy, fun group.', when: '2 weeks ago' },
  { hostId: 'arjun', by: 'karthik', trip: 'Gokarna, Oct', rating: 4, text: 'Good pace on the trek, boat back was a great call.', when: '1 month ago' },
  { hostId: 'divya', by: 'farah', trip: 'Hampi, Nov', rating: 5, text: 'Divya knows the ruins like an architect. Because she is one.', when: '1 week ago' },
  { hostId: 'karthik', by: 'farah', trip: 'Pondicherry, Nov', rating: 5, text: 'The food crawl was the best I have done anywhere in India.', when: '2 weeks ago' },
  { hostId: 'karthik', by: 'kavya', trip: 'Kodaikanal, Oct', rating: 5, text: 'Thoughtful host. Checked on everyone before and after.', when: '1 month ago' },
  { hostId: 'sana', by: 'meera', trip: 'Wayanad, Nov', rating: 5, text: 'Sana is the reason I now trust group trips.', when: '1 week ago' },
  { hostId: 'aditya', by: 'rohan', trip: 'Coorg loop, Oct', rating: 5, text: 'Great sweep rider, patient with first-timers on the ghats.', when: '1 month ago' },
];
export const reviewsFor = (hostId: string) => REVIEWS.filter((r) => r.hostId === hostId);

export const VIBES = ['Misty hills', 'Coast', 'Heritage', 'Rides', 'Waterfalls', 'Slow', 'Women-only'];
export const handleOf = (name: string) => '@' + (name || 'you').toLowerCase().replace(/[^a-z]/g, '');
