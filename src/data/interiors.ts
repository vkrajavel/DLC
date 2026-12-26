import { CityLandmark } from './cityLayout';

export type AccessLevel = 'public' | 'restricted' | 'private';

export type InteriorTemplateId =
  | 'home'
  | 'hospital'
  | 'school'
  | 'store'
  | 'cafe'
  | 'garage'
  | 'cinema'
  | 'mahal'
  | 'temple'
  | 'church'
  | 'mosque'
  | 'station';

export interface InteriorInteractiveObject {
  id: string;
  label: string;
  description: string;
  x: number;
  z: number;
  actionLabel: string;
  feedbackText: string;
  npcRole?: string;
}

export interface BuildingInteriorSpec {
  templateId: InteriorTemplateId;
  access: AccessLevel;
  accessNote: string;
  rooms: string[];
  width: number;
  depth: number;
  height: number;
  wallColor: string;
  floorColor: string;
  npcName: string;
  npcRole: string;
  npcOutfitColor: string;
  npcX: number;
  npcZ: number;
  objects: InteriorInteractiveObject[];
}

export interface BuildingSaveState {
  visitedIds: string[];
  lightsOffIds: string[];
  unlockedIds: string[];
  completedActions: Record<string, string[]>;
  walletCoins: number;
}

const INTERIOR_SAVE_KEY = 'dtl_interiors_state_v1';

export function loadBuildingSaveState(): BuildingSaveState {
  try {
    const raw = localStorage.getItem(INTERIOR_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        visitedIds: Array.isArray(parsed.visitedIds) ? parsed.visitedIds : [],
        lightsOffIds: Array.isArray(parsed.lightsOffIds) ? parsed.lightsOffIds : [],
        unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : ['family_home'],
        completedActions: parsed.completedActions && typeof parsed.completedActions === 'object' ? parsed.completedActions : {},
        walletCoins: typeof parsed.walletCoins === 'number' ? parsed.walletCoins : 2500,
      };
    }
  } catch {
    // ignore
  }
  return {
    visitedIds: [],
    lightsOffIds: [],
    unlockedIds: ['family_home'],
    completedActions: {},
    walletCoins: 2500,
  };
}

export function saveBuildingSaveState(state: BuildingSaveState): void {
  try {
    localStorage.setItem(INTERIOR_SAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getInteriorSpec(lm: CityLandmark): BuildingInteriorSpec {
  switch (lm.kind) {
    case 'family_home':
    case 'house':
    case 'villa':
    case 'apartment':
      return {
        templateId: 'home',
        access: lm.kind === 'family_home' ? 'private' : 'private',
        accessNote:
          lm.kind === 'family_home'
            ? 'Family Key owned — full access'
            : 'Private residence — invite accepted',
        rooms: ['Living Room', 'Kitchen', 'Bedroom', 'Bathroom', 'Balcony'],
        width: 18,
        depth: 16,
        height: 4.2,
        wallColor: '#eadbc6',
        floorColor: '#9c7858',
        npcName: lm.kind === 'family_home' ? 'Appa & Amma' : 'Neighbour',
        npcRole: lm.kind === 'family_home' ? 'Family' : 'Resident',
        npcOutfitColor: lm.kind === 'family_home' ? '#923542' : '#3a6b8c',
        npcX: -4.2,
        npcZ: -2.2,
        objects: [
          {
            id: 'sofa_tv',
            label: 'Living Room Sofa',
            description: 'Sit with family and catch up on evening news.',
            x: -3.2,
            z: -1.4,
            actionLabel: 'Relax on Sofa',
            feedbackText: 'Spent a quiet moment in the living room. Family bond warmed.',
          },
          {
            id: 'kitchen_stove',
            label: 'Kitchen & Filter Coffee',
            description: 'Fresh South Indian filter coffee brewing on the stove.',
            x: 5.2,
            z: -4.4,
            actionLabel: 'Make Filter Coffee',
            feedbackText: 'Brewed hot degree filter coffee in the brass davara.',
          },
          {
            id: 'bed',
            label: 'Master Bedroom Bed',
            description: 'Rest to advance your day and restore energy.',
            x: -5.4,
            z: -5.2,
            actionLabel: 'Rest on Bed',
            feedbackText: 'Energy fully restored after resting at home.',
          },
          {
            id: 'pooja',
            label: 'Pooja Shelf Lamp',
            description: 'Light the traditional brass oil lamp.',
            x: 0.2,
            z: -6.4,
            actionLabel: 'Light Lamp',
            feedbackText: 'Brass vilakku lit — warm glow fills the home.',
          },
        ],
      };

    case 'hospital':
      return {
        templateId: 'hospital',
        access: 'public',
        accessNote: 'Public reception & wards · Emergency open 24/7',
        rooms: ['Reception', 'Emergency Room', 'Maternity Ward', 'Pharmacy'],
        width: 22,
        depth: 18,
        height: 4.5,
        wallColor: '#dde6ec',
        floorColor: '#c3cdd4',
        npcName: 'Dr. Kavitha',
        npcRole: 'Duty Doctor',
        npcOutfitColor: '#f0f4f7',
        npcX: 0,
        npcZ: -3.2,
        objects: [
          {
            id: 'reception',
            label: 'Hospital Reception',
            description: 'Check patient records or request a consultation.',
            x: 0,
            z: 2.2,
            actionLabel: 'Register Visit',
            feedbackText: 'Checked in at Maternity & Govt Hospital reception.',
          },
          {
            id: 'maternity_crib',
            label: 'Maternity Ward Bassinet',
            description: 'Scene 2 birth room where your lifetime started.',
            x: -6.2,
            z: -4.4,
            actionLabel: 'Inspect Birth Record',
            feedbackText: 'Birth record confirmed inside Maternity Ward Room 01.',
          },
          {
            id: 'pharmacy',
            label: 'Pharmacy Counter',
            description: 'Collect prescribed medicines and first-aid kit.',
            x: 6.4,
            z: -3.4,
            actionLabel: 'Pick Up Meds (₹120)',
            feedbackText: 'Picked up a basic family health kit from the pharmacy.',
          },
        ],
      };

    case 'school':
    case 'college':
      return {
        templateId: 'school',
        access: 'restricted',
        accessNote: 'Public lobby · Classrooms & lab require student permission',
        rooms: ['Main Corridor', 'Classroom', 'Library', 'Principal Room', 'Computer Lab'],
        width: 22,
        depth: 17,
        height: 4.4,
        wallColor: '#e8d7bd',
        floorColor: '#b5afa4',
        npcName: lm.kind === 'college' ? 'Prof. Raman' : 'Headmaster Selvam',
        npcRole: lm.kind === 'college' ? 'Professor' : 'Teacher',
        npcOutfitColor: '#3a5570',
        npcX: -1.5,
        npcZ: -4.2,
        objects: [
          {
            id: 'desk',
            label: 'Student Desk & Blackboard',
            description: 'Attend lessons and improve Intelligence & Discipline.',
            x: -4.6,
            z: -1.8,
            actionLabel: 'Study Lesson',
            feedbackText: 'Completed today’s lesson at the blackboard.',
          },
          {
            id: 'library',
            label: 'Library Bookshelf',
            description: 'Browse textbooks and career reference volumes.',
            x: 6.2,
            z: -4.2,
            actionLabel: 'Read Book',
            feedbackText: 'Borrowed a chapter guide from the library shelf.',
          },
          {
            id: 'lab',
            label: 'Computer Lab Desk',
            description: 'Practice coding and prepare for college placements.',
            x: 5.5,
            z: 1.5,
            actionLabel: 'Use Workstation',
            feedbackText: 'Practiced software skills at the lab terminal.',
          },
        ],
      };

    case 'store':
    case 'market':
    case 'mall':
    case 'bank':
      return {
        templateId: 'store',
        access: 'public',
        accessNote: 'Public commercial access',
        rooms: lm.kind === 'bank' ? ['Banking Hall', 'ATM Counter', 'Manager Cabin'] : ['Main Aisle', 'Shelves', 'Checkout Counter'],
        width: 18,
        depth: 15,
        height: 4.2,
        wallColor: '#e6e8eb',
        floorColor: '#c2b9a8',
        npcName: lm.kind === 'bank' ? 'Bank Officer' : 'Shopkeeper',
        npcRole: 'Staff',
        npcOutfitColor: '#2a6f97',
        npcX: 0,
        npcZ: -3.8,
        objects: [
          {
            id: 'checkout',
            label: lm.kind === 'bank' ? 'Teller & ATM Desk' : 'Billing Counter',
            description: lm.kind === 'bank' ? 'Deposit or withdraw ₹500 for daily expenses.' : 'Buy everyday groceries and supplies.',
            x: 0,
            z: -2.6,
            actionLabel: lm.kind === 'bank' ? 'Use ATM (+₹500)' : 'Buy Groceries (-₹250)',
            feedbackText: lm.kind === 'bank' ? 'Withdrew ₹500 from Coastal Bank ATM.' : 'Packed rice, milk, and snacks from the counter.',
          },
          {
            id: 'shelf_a',
            label: lm.kind === 'bank' ? 'Loan Brochure Stand' : 'Display Shelves',
            description: 'Browse goods stocked inside the store.',
            x: -5.2,
            z: -0.6,
            actionLabel: 'Inspect Items',
            feedbackText: 'Checked fresh stock on the store aisles.',
          },
        ],
      };

    case 'tea_stall':
    case 'restaurant':
    case 'bakery':
    case 'hotel':
    case 'beach_stall':
      return {
        templateId: 'cafe',
        access: 'public',
        accessNote: 'Public dining & tea stall',
        rooms: ['Service Counter', 'Dining Hall', 'Kitchen'],
        width: 16,
        depth: 14,
        height: 4.0,
        wallColor: '#edd7b4',
        floorColor: '#9e8c77',
        npcName: lm.kind === 'tea_stall' ? 'Tea Master' : 'Chef / Waiter',
        npcRole: 'Hospitality',
        npcOutfitColor: '#d4741a',
        npcX: 0,
        npcZ: -3.5,
        objects: [
          {
            id: 'tea_counter',
            label: lm.kind === 'tea_stall' ? 'Boiling Tea Counter' : 'Food Order Counter',
            description: 'Order hot masala tea, vadai, dosa, or snacks.',
            x: 0,
            z: -2.2,
            actionLabel: lm.kind === 'tea_stall' ? 'Order Tea & Vada (-₹30)' : 'Order Meal (-₹160)',
            feedbackText: lm.kind === 'tea_stall' ? 'Enjoyed steaming masala tea & crispy vada!' : 'Served a fresh banana-leaf South Indian meal.',
          },
          {
            id: 'dining_table',
            label: 'Dining Table',
            description: 'Sit and chat with townspeople.',
            x: -4.2,
            z: 1.4,
            actionLabel: 'Sit & Listen',
            feedbackText: 'Overheard local news about upcoming town festivals.',
          },
        ],
      };

    case 'petrol_bunk':
    case 'showroom':
    case 'garage':
      return {
        templateId: 'garage',
        access: 'public',
        accessNote: 'Public showroom & service bay',
        rooms: ['Display / Service Bay', 'Billing Office', 'Tool Rack'],
        width: 22,
        depth: 17,
        height: 4.8,
        wallColor: '#cfd5dc',
        floorColor: '#5c626b',
        npcName: lm.kind === 'showroom' ? 'Sales Executive' : 'Mechanic Kumar',
        npcRole: 'Auto Staff',
        npcOutfitColor: '#1f4975',
        npcX: 4.5,
        npcZ: -3.2,
        objects: [
          {
            id: 'display_vehicle',
            label: lm.kind === 'petrol_bunk' ? 'Fuel & Billing Desk' : 'Showroom Display Vehicle',
            description: 'Inspect vehicle specs, refuel, or book a service.',
            x: -3.2,
            z: -2.0,
            actionLabel: lm.kind === 'petrol_bunk' ? 'Refuel Tank (-₹300)' : 'Inspect Vehicle',
            feedbackText: lm.kind === 'petrol_bunk' ? 'Tank filled and tyre pressure checked.' : 'Inspected the featured showroom vehicle and mileage sheet.',
          },
          {
            id: 'tools',
            label: 'Mechanic Tool Wall',
            description: 'Wrenches, jacks, and service manuals.',
            x: 6.8,
            z: -4.5,
            actionLabel: 'Run Service Check',
            feedbackText: 'Oil level and brakes verified ready for the coastal road.',
          },
        ],
      };

    case 'cinema':
      return {
        templateId: 'cinema',
        access: 'public',
        accessNote: 'Public ticketed cinema hall',
        rooms: ['Ticket Lobby', 'Main Screen Hall', 'Balcony Seats'],
        width: 22,
        depth: 20,
        height: 6.2,
        wallColor: '#231e2c',
        floorColor: '#2d2438',
        npcName: 'Ticket Clerk',
        npcRole: 'Cinema Staff',
        npcOutfitColor: '#7a2f5b',
        npcX: 6.8,
        npcZ: 4.2,
        objects: [
          {
            id: 'screen_seat',
            label: 'Cinema Hall Seat',
            description: 'Sit back and enjoy the evening feature film.',
            x: 0,
            z: 1.5,
            actionLabel: 'Watch Show (-₹180)',
            feedbackText: 'Enjoyed a blockbuster matinee on the big screen!',
          },
        ],
      };

    case 'marriage_mahal':
      return {
        templateId: 'mahal',
        access: 'public',
        accessNote: 'Open for community celebrations',
        rooms: ['Wedding Stage', 'Guest Seating', 'Dining Hall'],
        width: 24,
        depth: 20,
        height: 5.8,
        wallColor: '#f2dfd0',
        floorColor: '#bfa486',
        npcName: 'Event Host',
        npcRole: 'Coordinator',
        npcOutfitColor: '#8e233b',
        npcX: 2.5,
        npcZ: -5.2,
        objects: [
          {
            id: 'wedding_stage',
            label: 'Wedding Stage',
            description: 'Grand floral stage for Chapter 7 marriage celebrations.',
            x: 0,
            z: -6.2,
            actionLabel: 'Visit Stage',
            feedbackText: 'Took a family photograph on the decorated wedding stage.',
          },
        ],
      };

    case 'temple':
      return {
        templateId: 'temple',
        access: 'public',
        accessNote: 'Sacred temple · Remove footwear at entrance',
        rooms: ['Pillared Mandapam', 'Sanctum (Garbhagriha)', 'Prakaram'],
        width: 20,
        depth: 20,
        height: 5.6,
        wallColor: '#b89f82',
        floorColor: '#8a7e72',
        npcName: 'Temple Priest',
        npcRole: 'Archakar',
        npcOutfitColor: '#e87e24',
        npcX: 0,
        npcZ: -5.4,
        objects: [
          {
            id: 'sanctum',
            label: 'Inner Sanctum & Bell',
            description: 'Ring the brass bell and offer prayers.',
            x: 0,
            z: -3.5,
            actionLabel: 'Ring Temple Bell',
            feedbackText: 'Bell echoed through the stone mandapam. Peace restored.',
          },
        ],
      };

    case 'church':
      return {
        templateId: 'church',
        access: 'public',
        accessNote: 'Open daily for prayer & peace',
        rooms: ['Nave & Pews', 'Altar', 'Choir'],
        width: 18,
        depth: 20,
        height: 5.8,
        wallColor: '#f0ece4',
        floorColor: '#9c9286',
        npcName: 'Parish Father',
        npcRole: 'Clergy',
        npcOutfitColor: '#2c3d4f',
        npcX: 0,
        npcZ: -5.5,
        objects: [
          {
            id: 'altar',
            label: 'Church Altar & Candles',
            description: 'Light a candle and sit quietly inside the nave.',
            x: 0,
            z: -3.2,
            actionLabel: 'Light Candle',
            feedbackText: 'A calm candle glows beside the altar.',
          },
        ],
      };

    case 'mosque':
      return {
        templateId: 'mosque',
        access: 'public',
        accessNote: 'Open prayer hall',
        rooms: ['Courtyard', 'Prayer Hall', 'Mihrab'],
        width: 20,
        depth: 18,
        height: 5.6,
        wallColor: '#ebe9e1',
        floorColor: '#236e4b',
        npcName: 'Imam',
        npcRole: 'Elder',
        npcOutfitColor: '#e5e9eb',
        npcX: 0,
        npcZ: -4.8,
        objects: [
          {
            id: 'mihrab',
            label: 'Mihrab Prayer Area',
            description: 'Spend a quiet moment of reflection inside the hall.',
            x: 0,
            z: -2.8,
            actionLabel: 'Reflect in Peace',
            feedbackText: 'Found stillness beneath the cool white dome.',
          },
        ],
      };

    default: // bus_stand, railway, police, lighthouse, park, stadium
      return {
        templateId: 'station',
        access: lm.kind === 'police' ? 'restricted' : 'public',
        accessNote:
          lm.kind === 'police'
            ? 'Public reception · Back office restricted'
            : 'Public civic facility',
        rooms:
          lm.kind === 'police'
            ? ['Reception Desk', 'Officer Cabin', 'Records Room']
            : ['Main Lobby', 'Ticket Counter', 'Waiting Area'],
        width: 20,
        depth: 16,
        height: 4.5,
        wallColor: lm.kind === 'police' ? '#dce3eb' : '#e0d5c3',
        floorColor: '#9e9b94',
        npcName: lm.kind === 'police' ? 'Inspector Sundar' : 'Station Clerk',
        npcRole: lm.kind === 'police' ? 'Officer' : 'Staff',
        npcOutfitColor: lm.kind === 'police' ? '#c9a66b' : '#1d5d4a',
        npcX: 0,
        npcZ: -3.5,
        objects: [
          {
            id: 'desk',
            label: lm.kind === 'police' ? 'Duty Officer Desk' : 'Ticket & Info Desk',
            description: 'Check schedules, civic services, or town updates.',
            x: 0,
            z: -2.2,
            actionLabel: lm.kind === 'police' ? 'Speak with Officer' : 'Check Schedule',
            feedbackText: lm.kind === 'police' ? 'Checked town safety updates at reception.' : 'Viewed next town bus & coastal train departures.',
          },
        ],
      };
  }
}
