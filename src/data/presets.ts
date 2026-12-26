import {
  AccessoryType,
  AgeStageInfo,
  ChapterInfo,
  CharacterProfile,
  EyebrowStyle,
  EyeShape,
  FaceShape,
  FacialHairStyle,
  Gender,
  HairStyleDef,
  OutfitCategory,
  PersonalityTrait,
  ScarType,
} from '../types/character';

export const STORAGE_KEY = 'dtl_saved_characters_v1';
export const ACTIVE_CHARACTER_KEY = 'dtl_active_character_v1';

export const AGE_STAGES: AgeStageInfo[] = [
  {
    id: 'newborn',
    label: 'Newborn',
    minAge: 0,
    maxAge: 1,
    voiceProfile: 'Soft cry & cooing',
    walkSpeed: 0,
    runSpeed: 0,
    chapterHint: 'Chapter 1: Birth & Hospital',
    description: 'Swaddled infant beginning life in the maternity ward.',
  },
  {
    id: 'toddler',
    label: 'Toddler',
    minAge: 2,
    maxAge: 5,
    voiceProfile: 'Bright, curious child',
    walkSpeed: 0.65,
    runSpeed: 1.0,
    chapterHint: 'Chapter 2: Childhood',
    description: 'First steps, wonder at home, and early family bonds.',
  },
  {
    id: 'child',
    label: 'Child',
    minAge: 6,
    maxAge: 12,
    voiceProfile: 'Clear youthful voice',
    walkSpeed: 0.9,
    runSpeed: 1.25,
    chapterHint: 'Chapter 3: School Life',
    description: 'Classrooms, playgrounds, and formative friendships.',
  },
  {
    id: 'teenager',
    label: 'Teenager',
    minAge: 13,
    maxAge: 17,
    voiceProfile: 'Shifting adolescent tone',
    walkSpeed: 1.05,
    runSpeed: 1.45,
    chapterHint: 'Chapter 4: Teenage Life',
    description: 'Identity, ambition, loyalty, and first turning points.',
  },
  {
    id: 'young_adult',
    label: 'Young Adult',
    minAge: 18,
    maxAge: 25,
    voiceProfile: 'Energetic adult voice',
    walkSpeed: 1.1,
    runSpeed: 1.55,
    chapterHint: 'Chapter 5–6: College & Early Career',
    description: 'Independence, campus years, ambition, and romance.',
  },
  {
    id: 'adult',
    label: 'Adult',
    minAge: 26,
    maxAge: 40,
    voiceProfile: 'Grounded, confident voice',
    walkSpeed: 1.0,
    runSpeed: 1.35,
    chapterHint: 'Chapter 6–7: Career & Family',
    description: 'Building a home, career milestones, and lasting ties.',
  },
  {
    id: 'middle_aged',
    label: 'Middle-Aged',
    minAge: 41,
    maxAge: 55,
    voiceProfile: 'Warm, resonant voice',
    walkSpeed: 0.9,
    runSpeed: 1.15,
    chapterHint: 'Chapter 8: Success & Responsibilities',
    description: 'Wisdom, silver strands, leadership, and caring for parents.',
  },
  {
    id: 'senior',
    label: 'Senior',
    minAge: 56,
    maxAge: 70,
    voiceProfile: 'Measured, seasoned voice',
    walkSpeed: 0.65,
    runSpeed: 0.85,
    chapterHint: 'Chapter 9: Retirement & Legacy',
    description: 'Reflection, grandchildren, silver hair, and a complete life.',
  },
];

export function getAgeStage(age: number): AgeStageInfo {
  const clamped = Math.max(0, Math.min(70, Math.round(age)));
  return (
    AGE_STAGES.find((s) => clamped >= s.minAge && clamped <= s.maxAge) ??
    AGE_STAGES[AGE_STAGES.length - 1]
  );
}

export const SKIN_TONES = [
  { label: 'Porcelain', hex: '#f1d2be' },
  { label: 'Warm Fair', hex: '#e5bc9c' },
  { label: 'Golden Sand', hex: '#d7a57b' },
  { label: 'Wheatish', hex: '#c68d60' },
  { label: 'Warm Amber', hex: '#b17648' },
  { label: 'Bronze', hex: '#945d36' },
  { label: 'Rich Espresso', hex: '#6f4224' },
  { label: 'Deep Umber', hex: '#4c2b18' },
];

export const EYE_COLORS = [
  { label: 'Dark Brown', hex: '#2e1b11' },
  { label: 'Warm Brown', hex: '#5b361a' },
  { label: 'Amber', hex: '#966220' },
  { label: 'Hazel', hex: '#71673a' },
  { label: 'Forest Green', hex: '#3d6346' },
  { label: 'Steel Blue', hex: '#3b6485' },
  { label: 'Storm Grey', hex: '#5f6870' },
];

export const HAIR_COLORS = [
  { label: 'Jet Black', hex: '#141416' },
  { label: 'Natural Dark', hex: '#261e19' },
  { label: 'Chestnut', hex: '#4a2e1d' },
  { label: 'Warm Auburn', hex: '#6f341b' },
  { label: 'Dark Blonde', hex: '#947447' },
  { label: 'Golden Blonde', hex: '#c6a468' },
  { label: 'Silver Fox', hex: '#9fa4aa' },
  { label: 'Snow White', hex: '#d7dadf' },
];

export const OUTFIT_COLORS = [
  { label: 'Charcoal', hex: '#262b34' },
  { label: 'Ivory', hex: '#e5dfd3' },
  { label: 'Midnight Navy', hex: '#1e304c' },
  { label: 'Burgundy', hex: '#722631' },
  { label: 'Saffron Gold', hex: '#c98821' },
  { label: 'Emerald', hex: '#1f5a44' },
  { label: 'Terracotta', hex: '#9e472d' },
  { label: 'Slate Blue', hex: '#3a5772' },
  { label: 'Plum', hex: '#502e4b' },
  { label: 'Olive', hex: '#4a5534' },
];

export const HAIR_STYLES: HairStyleDef[] = [
  // Short (10)
  { id: 'buzz', label: 'Buzz Cut', group: 'short', recommendedGender: 'all' },
  { id: 'fade', label: 'Skin Fade', group: 'short', recommendedGender: 'male' },
  { id: 'crew', label: 'Crew Cut', group: 'short', recommendedGender: 'male' },
  { id: 'caesar', label: 'Caesar Crop', group: 'short', recommendedGender: 'male' },
  { id: 'side_part', label: 'Classic Part', group: 'short', recommendedGender: 'all' },
  { id: 'slick_back', label: 'Slick Back', group: 'short', recommendedGender: 'all' },
  { id: 'spiky', label: 'Textured Spikes', group: 'short', recommendedGender: 'male' },
  { id: 'pixie', label: 'Modern Pixie', group: 'short', recommendedGender: 'female' },
  { id: 'receding', label: 'Receding Crown', group: 'short', recommendedGender: 'male' },
  { id: 'bald', label: 'Clean Shaven', group: 'short', recommendedGender: 'all' },
  // Medium (8)
  { id: 'undercut', label: 'Swept Undercut', group: 'medium', recommendedGender: 'male' },
  { id: 'pompadour', label: 'Pompadour', group: 'medium', recommendedGender: 'male' },
  { id: 'quiff', label: 'Volumed Quiff', group: 'medium', recommendedGender: 'male' },
  { id: 'curtain', label: 'Curtain Bangs', group: 'medium', recommendedGender: 'all' },
  { id: 'bob', label: 'Sleek Bob', group: 'medium', recommendedGender: 'female' },
  { id: 'layered_bob', label: 'Layered Bob', group: 'medium', recommendedGender: 'female' },
  { id: 'mullet', label: 'Modern Mullet', group: 'medium', recommendedGender: 'all' },
  { id: 'top_knot', label: 'Top Knot', group: 'medium', recommendedGender: 'all' },
  // Long (8)
  { id: 'long_straight', label: 'Long Straight', group: 'long', recommendedGender: 'female' },
  { id: 'shoulder_layers', label: 'Shoulder Layers', group: 'long', recommendedGender: 'all' },
  { id: 'ponytail', label: 'High Ponytail', group: 'long', recommendedGender: 'female' },
  { id: 'low_bun', label: 'Classic Bun', group: 'long', recommendedGender: 'female' },
  { id: 'high_bun', label: 'Top Bun', group: 'long', recommendedGender: 'female' },
  { id: 'twin_braids', label: 'Twin Braids', group: 'long', recommendedGender: 'female' },
  { id: 'single_braid', label: 'Long Braid', group: 'long', recommendedGender: 'female' },
  { id: 'long_waves', label: 'Flowing Waves', group: 'long', recommendedGender: 'female' },
  // Curly / Braided (6)
  { id: 'short_curls', label: 'Short Curls', group: 'curly', recommendedGender: 'all' },
  { id: 'curly_top', label: 'Curly Taper', group: 'curly', recommendedGender: 'male' },
  { id: 'afro', label: 'Full Afro', group: 'curly', recommendedGender: 'all' },
  { id: 'dreads', label: 'Locs / Dreads', group: 'curly', recommendedGender: 'all' },
  { id: 'cornrows', label: 'Cornrows', group: 'curly', recommendedGender: 'all' },
  { id: 'long_curls', label: 'Long Ringlets', group: 'curly', recommendedGender: 'female' },
];

export const FACIAL_HAIR_STYLES: { id: FacialHairStyle; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'short_beard', label: 'Short Beard' },
  { id: 'full_beard', label: 'Full Beard' },
  { id: 'goatee', label: 'Goatee' },
  { id: 'classic_moustache', label: 'Moustache' },
  { id: 'handlebar', label: 'Handlebar' },
  { id: 'van_dyke', label: 'Van Dyke' },
  { id: 'anchor', label: 'Anchor' },
  { id: 'mutton_chops', label: 'Sideburns' },
];

export const OUTFIT_CATEGORIES: { id: OutfitCategory; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'formal', label: 'Formal' },
  { id: 'traditional_indian', label: 'Traditional Indian' },
  { id: 'school_uniform', label: 'School Uniform' },
  { id: 'college', label: 'College' },
  { id: 'office', label: 'Office' },
  { id: 'sportswear', label: 'Sportswear' },
  { id: 'festival', label: 'Festival' },
];

export const ACCESSORIES: { id: AccessoryType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'sunglasses', label: 'Sunglasses' },
  { id: 'watch', label: 'Watch' },
  { id: 'gold_chain', label: 'Gold Chain' },
  { id: 'bindi_tilak', label: 'Bindi / Tilak' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'cap', label: 'Cap' },
  { id: 'scarf', label: 'Scarf' },
  { id: 'walking_cane', label: 'Walking Cane' },
];

export const PERSONALITIES: {
  id: PersonalityTrait;
  label: string;
  effect: string;
}[] = [
  {
    id: 'intelligent',
    label: 'Intelligent',
    effect: 'Unlocks analytical dialogue options and scholarship paths in college.',
  },
  {
    id: 'brave',
    label: 'Brave',
    effect: 'Takes bold risks during family crises and unlocks rescue missions.',
  },
  {
    id: 'friendly',
    label: 'Friendly',
    effect: 'Builds lasting town friendships faster and strengthens community trust.',
  },
  {
    id: 'introverted',
    label: 'Introverted',
    effect: 'Fosters deep one-on-one bonds and excels in focused craft careers.',
  },
  {
    id: 'creative',
    label: 'Creative',
    effect: 'Opens arts, design, and entrepreneurial storylines in adulthood.',
  },
  {
    id: 'ambitious',
    label: 'Ambitious',
    effect: 'Accelerates career promotions and unlocks startup partnerships.',
  },
  {
    id: 'disciplined',
    label: 'Disciplined',
    effect: 'Improves academic results, health routines, and long-term savings.',
  },
  {
    id: 'kind',
    label: 'Kind',
    effect: 'Strengthens family harmony and inspires loyal allies across chapters.',
  },
];

export const FACE_SHAPES: { id: FaceShape; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'square', label: 'Square' },
  { id: 'heart', label: 'Heart' },
  { id: 'round', label: 'Round' },
  { id: 'diamond', label: 'Diamond' },
];

export const EYE_SHAPES: { id: EyeShape; label: string }[] = [
  { id: 'almond', label: 'Almond' },
  { id: 'round', label: 'Round' },
  { id: 'hooded', label: 'Hooded' },
  { id: 'sharp', label: 'Sharp' },
  { id: 'wide', label: 'Wide' },
];

export const EYEBROW_STYLES: { id: EyebrowStyle; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'straight', label: 'Straight' },
  { id: 'arched', label: 'Arched' },
  { id: 'thick', label: 'Thick' },
  { id: 'slender', label: 'Slender' },
];

export const SCAR_TYPES: { id: ScarType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'cheek', label: 'Cheek' },
  { id: 'brow', label: 'Brow' },
  { id: 'chin', label: 'Chin' },
];

export const CHAPTERS: ChapterInfo[] = [
  {
    number: 1,
    title: 'Birth and Hospital',
    ageRange: 'Age 0',
    minAge: 0,
    maxAge: 0,
    summary: 'Labour pain at home, the rush via ambulance or car, and the doctor announcing a new life.',
    keyActivities: ['Choose Ambulance or Personal Car', 'Reach Maternity Ward', 'Select Boy or Girl & Identity'],
    consequenceHook: 'Your parents recount how you entered the world at every milestone birthday.',
  },
  {
    number: 2,
    title: 'Childhood',
    ageRange: 'Ages 1–5',
    minAge: 1,
    maxAge: 5,
    summary: 'First steps inside the family home, learning language, playing in the courtyard, and family rituals.',
    keyActivities: ['First steps & toys', 'Family festival mornings', 'Curiosity events around home'],
    consequenceHook: 'Early curiosity or kindness shapes your starting temperament at school.',
  },
  {
    number: 3,
    title: 'School Life',
    ageRange: 'Ages 6–12',
    minAge: 6,
    maxAge: 12,
    summary: 'Uniforms, morning assemblies, bicycle rides, neighborhood friends, and first big exams.',
    keyActivities: ['Classroom choices', 'Sports day & rivalries', 'Befriending town kids'],
    consequenceHook: 'A classmate you help in Chapter 3 may return as a trusted ally decades later.',
  },
  {
    number: 4,
    title: 'Teenage Life',
    ageRange: 'Ages 13–17',
    minAge: 13,
    maxAge: 17,
    summary: 'Growing independence, passions, peer pressure, family expectations, and board exam stakes.',
    keyActivities: ['Choosing a study stream', 'Standing up for a friend', 'Part-time passion projects'],
    consequenceHook: 'Helping a friend at age 15 opens a business partnership path at age 30.',
  },
  {
    number: 5,
    title: 'College',
    ageRange: 'Ages 18–22',
    minAge: 18,
    maxAge: 22,
    summary: 'Hostel nights, campus friendships, mentors, internships, and discovering your direction.',
    keyActivities: ['Major & campus clubs', 'First independence choices', 'Career fair preparation'],
    consequenceHook: 'Your college network determines your opening career opportunities.',
  },
  {
    number: 6,
    title: 'Career and Love',
    ageRange: 'Ages 23–30',
    minAge: 23,
    maxAge: 30,
    summary: 'First paycheck, moving out, building reputation, meeting a partner, and hard trade-offs.',
    keyActivities: ['Job offers & startups', 'Romance & trust milestones', 'Supporting aging parents'],
    consequenceHook: 'Balancing ambition against relationships shapes your household for 40 years.',
  },
  {
    number: 7,
    title: 'Marriage and Family',
    ageRange: 'Ages 31–45',
    minAge: 31,
    maxAge: 45,
    summary: 'Wedding celebrations, home ownership, raising children, and reliving the hospital corridor as a parent.',
    keyActivities: ['Buying a family home', 'Raising the next generation', 'Career peak decisions'],
    consequenceHook: 'The way you arrived at the hospital echoes when your own child is born.',
  },
  {
    number: 8,
    title: 'Success and Responsibilities',
    ageRange: 'Ages 46–60',
    minAge: 46,
    maxAge: 60,
    summary: 'Silver hair arrives, parents grow frail, mentoring younger staff, and honoring lifelong promises.',
    keyActivities: ['Caring for elders', 'Community leadership', 'Health & legacy planning'],
    consequenceHook: 'Old loyalties and neglected friendships resurface before retirement.',
  },
  {
    number: 9,
    title: 'Retirement and Legacy',
    ageRange: 'Ages 61–70',
    minAge: 61,
    maxAge: 70,
    summary: 'Quiet mornings, telling stories to grandchildren, revisiting familiar streets, and reaching your unique ending.',
    keyActivities: ['Revisiting town landmarks', 'Passing on family traditions', 'Unlocking your lifetime ending'],
    consequenceHook: 'Every major choice from age 0 to 70 combines into a genuinely distinct final chapter.',
  },
];

export function generateIdentityId(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  return `DTL-${a}${b}-${num}`;
}

export function createDefaultCharacter(
  gender: Gender = 'male',
  age = 24,
  decisions?: Partial<CharacterProfile['openingDecisions']>,
): CharacterProfile {
  const now = new Date().toISOString();
  return {
    id: generateIdentityId(),
    name: gender === 'male' ? 'Aarav Nair' : 'Ananya Rao',
    gender,
    age,
    personality: gender === 'male' ? 'ambitious' : 'kind',
    face: {
      shape: gender === 'male' ? 'square' : 'oval',
      foreheadHeight: 0.5,
      jawWidth: gender === 'male' ? 0.62 : 0.44,
      noseSize: 0.5,
      noseBridge: 0.55,
      lipFullness: gender === 'male' ? 0.48 : 0.6,
      earSize: 0.5,
      eyebrowStyle: gender === 'male' ? 'thick' : 'arched',
      eyebrowThickness: gender === 'male' ? 0.6 : 0.42,
      eyeShape: 'almond',
      eyeColor: '#2e1b11',
    },
    skin: {
      tone: '#c68d60',
      smoothness: 0.68,
      freckles: 0.1,
      scar: 'none',
      autoAging: true,
      manualWrinkles: 0,
    },
    hair: {
      styleId: gender === 'male' ? 'undercut' : 'long_waves',
      color: '#141416',
      facialHair: gender === 'male' ? 'short_beard' : 'none',
      autoGreying: true,
      manualGrey: 0,
    },
    body: {
      height: gender === 'male' ? 0.58 : 0.46,
      weight: 0.48,
      muscularity: gender === 'male' ? 0.55 : 0.36,
      proportions: gender === 'male' ? 0.58 : 0.42,
    },
    outfit: {
      category: 'casual',
      primaryColor: gender === 'male' ? '#1e304c' : '#722631',
      secondaryColor: '#e5dfd3',
      accessory: gender === 'male' ? 'watch' : 'earrings',
    },
    openingDecisions: {
      transport: decisions?.transport ?? 'ambulance',
      responseTimeLabel:
        decisions?.responseTimeLabel ?? 'Fast emergency response',
      birthChapterMemory:
        decisions?.birthChapterMemory ??
        'Arrived under red emergency lights with sirens clearing the evening road.',
      decidedAt: decisions?.decidedAt ?? now,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const MALE_NAMES = ['Rohan Verma', 'Karthik Raj', 'Vikram Dev', 'Arjun Menon', 'Dev Patel', 'Nikhil Iyer'];
const FEMALE_NAMES = ['Meera Krishnan', 'Priya Sharma', 'Diya Kapoor', 'Kavya Nair', 'Ishita Bose', 'Neha Reddy'];

export function randomizeCharacter(
  current: CharacterProfile,
  keepIdentity = false,
): CharacterProfile {
  const gender: Gender = keepIdentity ? current.gender : pick(['male', 'female']);
  const eligibleHair = HAIR_STYLES.filter(
    (h) => h.recommendedGender === 'all' || h.recommendedGender === gender,
  );
  const facialHairPool: FacialHairStyle[] =
    gender === 'male' && current.age >= 18
      ? FACIAL_HAIR_STYLES.map((f) => f.id)
      : ['none'];

  return {
    ...current,
    id: keepIdentity ? current.id : generateIdentityId(),
    name: keepIdentity
      ? current.name
      : gender === 'male'
        ? pick(MALE_NAMES)
        : pick(FEMALE_NAMES),
    gender,
    personality: pick(PERSONALITIES).id,
    face: {
      shape: pick(FACE_SHAPES).id,
      foreheadHeight: +(0.3 + Math.random() * 0.45).toFixed(2),
      jawWidth: +(0.3 + Math.random() * 0.5).toFixed(2),
      noseSize: +(0.32 + Math.random() * 0.45).toFixed(2),
      noseBridge: +(0.3 + Math.random() * 0.5).toFixed(2),
      lipFullness: +(0.35 + Math.random() * 0.45).toFixed(2),
      earSize: +(0.35 + Math.random() * 0.35).toFixed(2),
      eyebrowStyle: pick(EYEBROW_STYLES).id,
      eyebrowThickness: +(0.3 + Math.random() * 0.5).toFixed(2),
      eyeShape: pick(EYE_SHAPES).id,
      eyeColor: pick(EYE_COLORS).hex,
    },
    skin: {
      ...current.skin,
      tone: pick(SKIN_TONES).hex,
      smoothness: +(0.4 + Math.random() * 0.5).toFixed(2),
      freckles: Math.random() > 0.65 ? +(0.25 + Math.random() * 0.55).toFixed(2) : 0,
      scar: Math.random() > 0.78 ? pick(['cheek', 'brow', 'chin'] as ScarType[]) : 'none',
    },
    hair: {
      ...current.hair,
      styleId: pick(eligibleHair).id,
      color: pick(HAIR_COLORS.slice(0, 6)).hex,
      facialHair: pick(facialHairPool),
    },
    body: {
      height: +(0.35 + Math.random() * 0.45).toFixed(2),
      weight: +(0.3 + Math.random() * 0.48).toFixed(2),
      muscularity: +(0.25 + Math.random() * 0.55).toFixed(2),
      proportions: +(0.3 + Math.random() * 0.5).toFixed(2),
    },
    outfit: {
      category: pick(OUTFIT_CATEGORIES).id,
      primaryColor: pick(OUTFIT_COLORS).hex,
      secondaryColor: pick(OUTFIT_COLORS).hex,
      accessory: pick(ACCESSORIES).id,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function loadSavedCharacters(): CharacterProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCharacterToStorage(profile: CharacterProfile): CharacterProfile[] {
  const updated: CharacterProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  const existing = loadSavedCharacters();
  const idx = existing.findIndex((c) => c.id === updated.id);
  const next =
    idx >= 0
      ? existing.map((c, i) => (i === idx ? updated : c))
      : [updated, ...existing];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(ACTIVE_CHARACTER_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCharacterFromStorage(id: string): CharacterProfile[] {
  const next = loadSavedCharacters().filter((c) => c.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function exportCharacterAsJson(profile: CharacterProfile): void {
  const stage = getAgeStage(profile.age);
  const payload = {
    schema: 'dtl_character_v1',
    unityImportReady: true,
    stage: stage.id,
    voiceProfile: stage.voiceProfile,
    character: profile,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${profile.id}_${profile.name.toLowerCase().replace(/\s+/g, '_')}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
