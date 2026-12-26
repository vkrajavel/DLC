export type DistrictId =
  | 'residential_n'
  | 'education'
  | 'commercial_n'
  | 'beach_n'
  | 'residential_home'
  | 'healthcare'
  | 'entertainment'
  | 'beach_main'
  | 'vehicles'
  | 'commercial_market'
  | 'food'
  | 'beach_s'
  | 'community'
  | 'residential_s'
  | 'transport'
  | 'coastal_harbour';

export type DistrictCategory =
  | 'Residential'
  | 'Education'
  | 'Healthcare'
  | 'Commercial'
  | 'Vehicle'
  | 'Entertainment'
  | 'Food'
  | 'Community'
  | 'Beach';

export interface CityTileDef {
  id: DistrictId;
  row: number; // 0 (North) .. 3 (South)
  col: number; // 0 (West) .. 3 (East Coast)
  name: string;
  tamilName: string;
  category: DistrictCategory;
  color: string;
  // Center coordinates in rendered world meters (-200..200) -> represents -2.0..2.0 km (1:10 scale)
  wx: number;
  wz: number;
  // Real 4 km x 4 km coordinates for display
  kmRange: string;
  description: string;
}

export interface CityLandmark {
  id: string;
  tileId: DistrictId;
  name: string;
  tamilSign: string;
  category: DistrictCategory;
  kind:
    | 'family_home'
    | 'house'
    | 'apartment'
    | 'villa'
    | 'hospital'
    | 'school'
    | 'college'
    | 'temple'
    | 'church'
    | 'mosque'
    | 'marriage_mahal'
    | 'tea_stall'
    | 'restaurant'
    | 'bakery'
    | 'hotel'
    | 'petrol_bunk'
    | 'showroom'
    | 'garage'
    | 'cinema'
    | 'mall'
    | 'stadium'
    | 'park'
    | 'market'
    | 'store'
    | 'bank'
    | 'bus_stand'
    | 'railway'
    | 'police'
    | 'lighthouse'
    | 'beach_stall';
  wx: number;
  wz: number;
  rotY: number;
  signColor: string;
  milestone?: boolean;
  interactionNote: string;
}

// World scale: rendered 400m x 400m (-200..200) maps 1:10 to the 4 km x 4 km (16 km²) city.
export const CITY_HALF_SIZE = 200; // 200m = 2.0 km
export const TILE_SIZE = 100; // 100m = 1.0 km
export const WORLD_TO_KM = 0.01; // 100 rendered meters = 1.0 km
export const ROAD_CENTERS = [-150, -50, 50, 150];
export const OCEAN_START_X = 162; // Bay of Bengal coastline on the eastern edge

export const CITY_TILES: CityTileDef[] = [
  // Row 0 — North
  {
    id: 'residential_n',
    row: 0,
    col: 0,
    name: 'Kaveri Nagar',
    tamilName: 'காவிரி நகர்',
    category: 'Residential',
    color: '#6b7d5c',
    wx: -150,
    wz: -150,
    kmRange: 'NW · 0–1 km',
    description: 'Quiet independent houses, luxury villas, rental flats, and coconut-lined lanes.',
  },
  {
    id: 'education',
    row: 0,
    col: 1,
    name: 'Vidya Campus',
    tamilName: 'கல்வி வளாகம்',
    category: 'Education',
    color: '#a87444',
    wx: -50,
    wz: -150,
    kmRange: 'N · 1–2 km',
    description: 'Government & private schools, arts and engineering colleges, hostel, library, and sports ground.',
  },
  {
    id: 'commercial_n',
    row: 0,
    col: 2,
    name: 'Anna Bazaar',
    tamilName: 'அண்ணா பஜார்',
    category: 'Commercial',
    color: '#3f6e9c',
    wx: 50,
    wz: -150,
    kmRange: 'NE · 2–3 km',
    description: 'Shopping complex, supermarket, silk textiles, jewellery, electronics, mobile shops, bank and ATM.',
  },
  {
    id: 'beach_n',
    row: 0,
    col: 3,
    name: 'North Beach',
    tamilName: 'வடக்கு கடற்கரை',
    category: 'Beach',
    color: '#2e88a3',
    wx: 150,
    wz: -150,
    kmRange: 'E · 3–4 km',
    description: 'Breezy golden sands, fishing catamarans, palm groves, and evening beach food carts.',
  },

  // Row 1 — Central North (Milestone Core!)
  {
    id: 'residential_home',
    row: 1,
    col: 0,
    name: 'Thiruvalluvar Street',
    tamilName: 'திருவள்ளுவர் தெரு',
    category: 'Residential',
    color: '#7f9169',
    wx: -150,
    wz: -50,
    kmRange: 'W · 0–1 km',
    description: 'Your family home neighbourhood, middle-class terraces, and working-class lanes.',
  },
  {
    id: 'healthcare',
    row: 1,
    col: 1,
    name: 'Medical Enclave',
    tamilName: 'மருத்துவமனை பகுதி',
    category: 'Healthcare',
    color: '#b84f48',
    wx: -50,
    wz: -50,
    kmRange: 'Central · 1–2 km',
    description: 'Maternity hospital where your life begins, government & private hospitals, dental clinic, and pharmacy.',
  },
  {
    id: 'entertainment',
    row: 1,
    col: 2,
    name: 'Marina Hub',
    tamilName: 'பொழுதுபோக்கு மையம்',
    category: 'Entertainment',
    color: '#7e5a9b',
    wx: 50,
    wz: -50,
    kmRange: 'Central-E · 2–3 km',
    description: 'Cinema theatre, cricket stadium, public park, playground, gaming centre, and shopping mall.',
  },
  {
    id: 'beach_main',
    row: 1,
    col: 3,
    name: 'East Coast Promenade',
    tamilName: 'கிழக்கு கடற்கரை சாலை',
    category: 'Beach',
    color: '#257c9b',
    wx: 150,
    wz: -50,
    kmRange: 'E · 3–4 km',
    description: 'Main beachfront promenade with sundal carts, lighthouse views, and ocean breeze.',
  },

  // Row 2 — Central South
  {
    id: 'vehicles',
    row: 2,
    col: 0,
    name: 'Auto & Motor Zone',
    tamilName: 'வாகன நகர்',
    category: 'Vehicle',
    color: '#636d7a',
    wx: -150,
    wz: 50,
    kmRange: 'W · 0–1 km',
    description: 'Petrol bunk, service garage, bike, car & cycle showrooms, car wash, and driving school.',
  },
  {
    id: 'commercial_market',
    row: 2,
    col: 1,
    name: 'Town Market',
    tamilName: 'நகர சந்தை',
    category: 'Commercial',
    color: '#3c7a89',
    wx: -50,
    wz: 50,
    kmRange: 'Central · 1–2 km',
    description: 'Vegetable & fish markets, general store, barber shop, beauty salon, and busy daily trade.',
  },
  {
    id: 'food',
    row: 2,
    col: 2,
    name: 'Tiffin & Tea Street',
    tamilName: 'உணவு வீதி',
    category: 'Food',
    color: '#c98821',
    wx: 50,
    wz: 50,
    kmRange: 'Central-E · 2–3 km',
    description: 'Local tea stall, roadside food carts, bakery, veg hotel, non-veg restaurant, juice shop, and luxury hotel.',
  },
  {
    id: 'beach_s',
    row: 2,
    col: 3,
    name: 'Palm Cove Beach',
    tamilName: 'தென்னை கடற்கரை',
    category: 'Beach',
    color: '#2c8a9e',
    wx: 150,
    wz: 50,
    kmRange: 'E · 3–4 km',
    description: 'Calm palm-lined shoreline ideal for morning walks and local seafood stalls.',
  },

  // Row 3 — South
  {
    id: 'community',
    row: 3,
    col: 0,
    name: 'Heritage Square',
    tamilName: 'சமூக சதுக்கம்',
    category: 'Community',
    color: '#9c4e3b',
    wx: -150,
    wz: 150,
    kmRange: 'SW · 0–1 km',
    description: 'Dravidian temple, church, mosque, Marriage Mahal, police station, fire station, and govt office.',
  },
  {
    id: 'residential_s',
    row: 3,
    col: 1,
    name: 'South Colony',
    tamilName: 'தெற்கு குடியிருப்பு',
    category: 'Residential',
    color: '#73855d',
    wx: -50,
    wz: 150,
    kmRange: 'S · 1–2 km',
    description: 'Family apartments, coastal bungalows, and neighbourhood community hall.',
  },
  {
    id: 'transport',
    row: 3,
    col: 2,
    name: 'Transit Terminal',
    tamilName: 'போக்குவரத்து மையம்',
    category: 'Community',
    color: '#52657a',
    wx: 50,
    wz: 150,
    kmRange: 'SE · 2–3 km',
    description: 'Regional bus stand, railway station, auto stands, and multi-vehicle parking plaza.',
  },
  {
    id: 'coastal_harbour',
    row: 3,
    col: 3,
    name: 'Harbour Point',
    tamilName: 'துறைமுக முனை',
    category: 'Beach',
    color: '#24667d',
    wx: 150,
    wz: 150,
    kmRange: 'SE · 3–4 km',
    description: 'Coastal lighthouse beacon, rocky jetty, fishing boats, and wide horizon over the Bay of Bengal.',
  },
];

// Carefully positioned landmarks inside each block (never overlapping the roads at -150, -50, 50, 150)
// Road lanes span roughly ±7m around road center lines, leaving big lush blocks centered around -100, 0, 100.
export const CITY_LANDMARKS: CityLandmark[] = [
  // === MILESTONE 1 CORE: Family Home, Hospital, School, General Store ===
  {
    id: 'family_home',
    tileId: 'residential_home',
    name: 'Family Home',
    tamilSign: 'எங்கள் வீடு',
    category: 'Residential',
    kind: 'family_home',
    wx: -122,
    wz: -68,
    rotY: 0,
    signColor: '#c98821',
    milestone: true,
    interactionNote: 'Where Chapter 1 begins — return here across all 70 years to visit aging parents and celebrate festivals.',
  },
  {
    id: 'govt_hospital',
    tileId: 'healthcare',
    name: 'Maternity & Govt Hospital',
    tamilSign: 'அரசு மருத்துவமனை',
    category: 'Healthcare',
    kind: 'hospital',
    wx: -72,
    wz: -72,
    rotY: 0,
    signColor: '#b8322c',
    milestone: true,
    interactionNote: 'Emergency red light above the delivery ward. Scene 2 takes place here when the doctor announces your birth.',
  },
  {
    id: 'private_hospital',
    tileId: 'healthcare',
    name: 'City Care Clinic & Lab',
    tamilSign: 'மருந்தகம் & கிளினிக்',
    category: 'Healthcare',
    kind: 'store',
    wx: -28,
    wz: -72,
    rotY: 0,
    signColor: '#2d7a8a',
    interactionNote: '24-hour pharmacy, dental clinic, and diagnostic laboratory serving the central avenue.',
  },
  {
    id: 'govt_school',
    tileId: 'education',
    name: 'Government High School',
    tamilSign: 'அரசு மேல்நிலைப்பள்ளி',
    category: 'Education',
    kind: 'school',
    wx: -74,
    wz: -122,
    rotY: 0,
    signColor: '#8c4b2d',
    milestone: true,
    interactionNote: 'Chapters 3 & 4 hub — morning assemblies, playground sports days, and lifelong friendships.',
  },
  {
    id: 'engineering_college',
    tileId: 'education',
    name: 'Coastal Engineering College',
    tamilSign: 'பொறியியல் கல்லூரி',
    category: 'Education',
    kind: 'college',
    wx: -26,
    wz: -122,
    rotY: 0,
    signColor: '#2c4c70',
    interactionNote: 'Chapter 5 campus featuring hostel blocks, library, and career fair placements.',
  },
  {
    id: 'general_store',
    tileId: 'commercial_market',
    name: 'Anand General Store',
    tamilSign: 'ஆனந்த் ஸ்டோர்',
    category: 'Commercial',
    kind: 'store',
    wx: -72,
    wz: 26,
    rotY: Math.PI,
    signColor: '#2a6f97',
    milestone: true,
    interactionNote: 'Everyday groceries, milk packets, notebooks, and neighbourhood gossip right beside the main market road.',
  },

  // === RESIDENTIAL NORTH & SOUTH ===
  {
    id: 'north_apartments',
    tileId: 'residential_n',
    name: 'Kaveri Residency Flats',
    tamilSign: 'காவிரி அடுக்குமாடி',
    category: 'Residential',
    kind: 'apartment',
    wx: -122,
    wz: -122,
    rotY: 0,
    signColor: '#4c6648',
    interactionNote: 'Multi-storey middle-class apartment block with rooftop water tanks and shaded balconies.',
  },
  {
    id: 'luxury_villa',
    tileId: 'residential_n',
    name: 'Palm Breeze Villa',
    tamilSign: 'தென்னை இல்லம்',
    category: 'Residential',
    kind: 'villa',
    wx: -176,
    wz: -122,
    rotY: Math.PI / 2,
    signColor: '#9e6c38',
    interactionNote: 'Late-game luxury villa unlocked in Chapters 7 & 8 after career success.',
  },
  {
    id: 'middle_house_1',
    tileId: 'residential_home',
    name: 'Neighbours Terrace House',
    tamilSign: 'முருகன் இல்லம்',
    category: 'Residential',
    kind: 'house',
    wx: -122,
    wz: -26,
    rotY: Math.PI,
    signColor: '#6d5846',
    interactionNote: 'Friendly neighbours who remember your choices since childhood.',
  },
  {
    id: 'south_colony_apt',
    tileId: 'residential_s',
    name: 'South Colony Heights',
    tamilSign: 'தெற்கு குடியிருப்பு',
    category: 'Residential',
    kind: 'apartment',
    wx: -72,
    wz: 122,
    rotY: 0,
    signColor: '#4e6e58',
    interactionNote: 'Residential colony near the heritage square and bus terminal.',
  },

  // === COMMERCIAL NORTH & MARKET ===
  {
    id: 'shopping_complex',
    tileId: 'commercial_n',
    name: 'Anna Shopping Complex',
    tamilSign: 'அண்ணா வணிக வளாகம்',
    category: 'Commercial',
    kind: 'mall',
    wx: 26,
    wz: -122,
    rotY: 0,
    signColor: '#2c5b8c',
    interactionNote: 'Jewellery showrooms, silk textiles, electronics, and mobile stores under one roof.',
  },
  {
    id: 'town_bank',
    tileId: 'commercial_n',
    name: 'Coastal Bank & ATM',
    tamilSign: 'வங்கி & ஏடிஎம்',
    category: 'Commercial',
    kind: 'bank',
    wx: 76,
    wz: -122,
    rotY: 0,
    signColor: '#1f4d7a',
    interactionNote: 'Open savings accounts, apply for home loans in Chapter 7, and use the 24-hour ATM.',
  },
  {
    id: 'veg_market',
    tileId: 'commercial_market',
    name: 'Daily Vegetable & Fish Market',
    tamilSign: 'காய்கறி & மீன் சந்தை',
    category: 'Commercial',
    kind: 'market',
    wx: -24,
    wz: 26,
    rotY: Math.PI,
    signColor: '#2f7a53',
    interactionNote: 'Lively open-air market stalls overflowing with fresh produce, flowers, and morning catch.',
  },

  // === ENTERTAINMENT ===
  {
    id: 'cinema_theatre',
    tileId: 'entertainment',
    name: 'Surya Cinema Theatre',
    tamilSign: 'சூர்யா திரையரங்கம்',
    category: 'Entertainment',
    kind: 'cinema',
    wx: 24,
    wz: -74,
    rotY: 0,
    signColor: '#7a2f5b',
    interactionNote: 'Evening movie shows, glowing marquee lights, and weekend hangouts during college years.',
  },
  {
    id: 'cricket_stadium',
    tileId: 'entertainment',
    name: 'Town Cricket Ground',
    tamilSign: 'கிரிக்கெட் மைதானம்',
    category: 'Entertainment',
    kind: 'stadium',
    wx: 78,
    wz: -74,
    rotY: 0,
    signColor: '#2c7a4e',
    interactionNote: 'Local tournaments, morning jogging tracks, and weekend matches.',
  },
  {
    id: 'public_park',
    tileId: 'entertainment',
    name: 'Gandhi Public Park',
    tamilSign: 'பொதுப் பூங்கா',
    category: 'Entertainment',
    kind: 'park',
    wx: 24,
    wz: -26,
    rotY: Math.PI,
    signColor: '#3a7a42',
    interactionNote: 'Children’s playground, shaded walking loops, and quiet benches for senior years.',
  },

  // === FOOD DISTRICT ===
  {
    id: 'tea_stall',
    tileId: 'food',
    name: 'Amma Tea Stall',
    tamilSign: 'அம்மா டீ கடை',
    category: 'Food',
    kind: 'tea_stall',
    wx: 24,
    wz: 24,
    rotY: Math.PI,
    signColor: '#d4741a',
    milestone: true,
    interactionNote: 'Steaming masala chai, vada, bajji, and morning newspapers — the heartbeat of the town.',
  },
  {
    id: 'veg_hotel',
    tileId: 'food',
    name: 'Saravana Veg Hotel',
    tamilSign: 'சைவ உணவகம்',
    category: 'Food',
    kind: 'restaurant',
    wx: 74,
    wz: 24,
    rotY: Math.PI,
    signColor: '#2a7b44',
    interactionNote: 'Fresh dosa, idli, filter coffee, and banana-leaf meals served all day.',
  },
  {
    id: 'bakery',
    tileId: 'food',
    name: 'Golden Bakery & Juice',
    tamilSign: 'பேக்கரி & ஜூஸ்',
    category: 'Food',
    kind: 'bakery',
    wx: 24,
    wz: 74,
    rotY: 0,
    signColor: '#b0482e',
    interactionNote: 'Evening puffs, birthday cakes for family milestones, and fresh sugarcane juice.',
  },
  {
    id: 'luxury_hotel',
    tileId: 'food',
    name: 'Bay View Grand Hotel',
    tamilSign: 'பே வியூ ஹோட்டல்',
    category: 'Food',
    kind: 'hotel',
    wx: 78,
    wz: 74,
    rotY: 0,
    signColor: '#b58829',
    interactionNote: 'Upscale coastal hotel for business dinners, celebrations, and family stays.',
  },

  // === VEHICLE DISTRICT ===
  {
    id: 'petrol_bunk',
    tileId: 'vehicles',
    name: 'Highway Petrol Bunk',
    tamilSign: 'பெட்ரோல் பங்க்',
    category: 'Vehicle',
    kind: 'petrol_bunk',
    wx: -122,
    wz: 24,
    rotY: Math.PI,
    signColor: '#d1342a',
    interactionNote: 'Refuel scooters, auto-rickshaws, and family cars before long coastal drives.',
  },
  {
    id: 'car_showroom',
    tileId: 'vehicles',
    name: 'Metro Car & Bike Showroom',
    tamilSign: 'கார் & பைக் ஷோரூம்',
    category: 'Vehicle',
    kind: 'showroom',
    wx: -122,
    wz: 74,
    rotY: 0,
    signColor: '#1f4975',
    interactionNote: 'Buy your first cycle in school, scooter in college, and family sedan in adulthood.',
  },
  {
    id: 'service_garage',
    tileId: 'vehicles',
    name: 'Kumar Service Garage',
    tamilSign: 'வாகன பழுதுபார்ப்பு',
    category: 'Vehicle',
    kind: 'garage',
    wx: -176,
    wz: 50,
    rotY: Math.PI / 2,
    signColor: '#4e5b68',
    interactionNote: 'Repairs, car washing centre, and local driving school track.',
  },

  // === COMMUNITY DISTRICT ===
  {
    id: 'temple',
    tileId: 'community',
    name: 'Sri Murugan Temple',
    tamilSign: 'அருள்மிகு முருகன் கோவில்',
    category: 'Community',
    kind: 'temple',
    wx: -124,
    wz: 122,
    rotY: 0,
    signColor: '#b8421f',
    interactionNote: 'Colorful stepped Dravidian gopuram overlooking the heritage square.',
  },
  {
    id: 'marriage_mahal',
    tileId: 'community',
    name: 'Lakshmi Marriage Mahal',
    tamilSign: 'கல்யாண மண்டபம்',
    category: 'Community',
    kind: 'marriage_mahal',
    wx: -176,
    wz: 122,
    rotY: Math.PI / 2,
    signColor: '#8e233b',
    interactionNote: 'Chapter 7 wedding celebrations with grand pillars, jasmine arches, and silk crowds.',
  },
  {
    id: 'church',
    tileId: 'community',
    name: 'St. Mary Coastal Church',
    tamilSign: 'புனித மேரி தேவாலயம்',
    category: 'Community',
    kind: 'church',
    wx: -124,
    wz: 174,
    rotY: Math.PI,
    signColor: '#426080',
    interactionNote: 'Serene whitewashed coastal church with twin belfry towers and Sunday bells.',
  },
  {
    id: 'mosque',
    tileId: 'community',
    name: 'Juma Masjid',
    tamilSign: 'ஜும்மா மசூதி',
    category: 'Community',
    kind: 'mosque',
    wx: -176,
    wz: 174,
    rotY: Math.PI / 2,
    signColor: '#1f6e49',
    interactionNote: 'Peaceful domed mosque with slender twin minarets and evening courtyard lamps.',
  },
  {
    id: 'police_station',
    tileId: 'community',
    name: 'Town Police & Fire Station',
    tamilSign: 'காவல் நிலையம்',
    category: 'Community',
    kind: 'police',
    wx: -24,
    wz: 122,
    rotY: 0,
    signColor: '#1e3a5f',
    interactionNote: 'Emergency dispatch, civic records, and town law-and-order headquarters.',
  },

  // === TRANSPORT HUB ===
  {
    id: 'bus_stand',
    tileId: 'transport',
    name: 'Central Bus Stand',
    tamilSign: 'பேருந்து நிலையம்',
    category: 'Community',
    kind: 'bus_stand',
    wx: 26,
    wz: 122,
    rotY: 0,
    signColor: '#1d5d4a',
    interactionNote: 'Town buses departing every few minutes across the 16 km² coastal district.',
  },
  {
    id: 'railway_station',
    tileId: 'transport',
    name: 'Coastal Railway Station',
    tamilSign: 'ரயில் நிலையம்',
    category: 'Community',
    kind: 'railway',
    wx: 76,
    wz: 122,
    rotY: 0,
    signColor: '#8c3b28',
    interactionNote: 'Historic red-and-cream station platform linking the town to major cities.',
  },

  // === BEACHES & COASTLINE ===
  {
    id: 'beach_stall_main',
    tileId: 'beach_main',
    name: 'Beach Food Stalls',
    tamilSign: 'கடற்கரை உணவு கடை',
    category: 'Beach',
    kind: 'beach_stall',
    wx: 132,
    wz: -50,
    rotY: -Math.PI / 2,
    signColor: '#c96f21',
    interactionNote: 'Evening sundal, roasted corn, tender coconut, and sea breeze along the East Coast.',
  },
  {
    id: 'lighthouse',
    tileId: 'coastal_harbour',
    name: 'Coastal Lighthouse',
    tamilSign: 'கலங்கரை விளக்கம்',
    category: 'Beach',
    kind: 'lighthouse',
    wx: 140,
    wz: 140,
    rotY: 0,
    signColor: '#b52e2a',
    interactionNote: 'Iconic red-and-white harbour lighthouse sweeping the Bay of Bengal after sunset.',
  },
];

export function getTileAtWorld(wx: number, wz: number): CityTileDef {
  const col = Math.max(0, Math.min(3, Math.floor((wx + CITY_HALF_SIZE) / TILE_SIZE)));
  const row = Math.max(0, Math.min(3, Math.floor((wz + CITY_HALF_SIZE) / TILE_SIZE)));
  return (
    CITY_TILES.find((t) => t.row === row && t.col === col) ??
    CITY_TILES[0]
  );
}

export function worldToKmLabel(wx: number, wz: number): { kmX: string; kmZ: string } {
  const kmX = ((wx + CITY_HALF_SIZE) * WORLD_TO_KM).toFixed(2);
  const kmZ = ((wz + CITY_HALF_SIZE) * WORLD_TO_KM).toFixed(2);
  return { kmX, kmZ };
}
