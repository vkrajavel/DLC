export type Gender = 'male' | 'female';

export type FaceShape = 'oval' | 'square' | 'heart' | 'round' | 'diamond';

export type EyeShape = 'almond' | 'round' | 'hooded' | 'sharp' | 'wide';

export type EyebrowStyle = 'natural' | 'straight' | 'arched' | 'thick' | 'slender';

export type ScarType = 'none' | 'cheek' | 'brow' | 'chin';

export type FacialHairStyle =
  | 'none'
  | 'stubble'
  | 'short_beard'
  | 'full_beard'
  | 'goatee'
  | 'handlebar'
  | 'classic_moustache'
  | 'van_dyke'
  | 'anchor'
  | 'mutton_chops';

export type OutfitCategory =
  | 'casual'
  | 'formal'
  | 'traditional_indian'
  | 'school_uniform'
  | 'college'
  | 'office'
  | 'sportswear'
  | 'festival';

export type AccessoryType =
  | 'none'
  | 'glasses'
  | 'sunglasses'
  | 'watch'
  | 'gold_chain'
  | 'bindi_tilak'
  | 'earrings'
  | 'cap'
  | 'scarf'
  | 'walking_cane';

export type PersonalityTrait =
  | 'intelligent'
  | 'brave'
  | 'friendly'
  | 'introverted'
  | 'creative'
  | 'ambitious'
  | 'disciplined'
  | 'kind';

export type CharacterAnimation =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sit'
  | 'stand'
  | 'talk'
  | 'laugh'
  | 'cry'
  | 'jump'
  | 'crouch'
  | 'attack';

export type CameraPreset = 'front' | 'side' | 'back' | 'face' | 'hero';

export type AgeStageId =
  | 'newborn'
  | 'toddler'
  | 'child'
  | 'teenager'
  | 'young_adult'
  | 'adult'
  | 'middle_aged'
  | 'senior';

export type TransportChoice = 'ambulance' | 'personal_car';

export type AppView = 'opening' | 'creator' | 'world' | 'saved' | 'roadmap';

export type VehicleMode = 'foot' | 'auto' | 'car';

export type OpeningStep =
  | 'home_talk'
  | 'home_labour'
  | 'transit'
  | 'hospital_wait'
  | 'hospital_birth'
  | 'select_baby';

export interface OpeningDecisions {
  transport: TransportChoice | null;
  responseTimeLabel: string;
  birthChapterMemory: string;
  decidedAt: string;
}

export interface CharacterFace {
  shape: FaceShape;
  foreheadHeight: number; // 0 to 1
  jawWidth: number; // 0 to 1
  noseSize: number; // 0 to 1
  noseBridge: number; // 0 to 1
  lipFullness: number; // 0 to 1
  earSize: number; // 0 to 1
  eyebrowStyle: EyebrowStyle;
  eyebrowThickness: number; // 0 to 1
  eyeShape: EyeShape;
  eyeColor: string;
}

export interface CharacterSkin {
  tone: string;
  smoothness: number; // 0 to 1
  freckles: number; // 0 to 1
  scar: ScarType;
  autoAging: boolean;
  manualWrinkles: number; // 0 to 1 (used when autoAging is false)
}

export interface CharacterHair {
  styleId: string; // one of 32 hairstyles
  color: string;
  facialHair: FacialHairStyle;
  autoGreying: boolean;
  manualGrey: number; // 0 to 1
}

export interface CharacterBody {
  height: number; // 0 to 1 normalized relative to age stage
  weight: number; // 0 to 1
  muscularity: number; // 0 to 1
  proportions: number; // 0 to 1 (shoulder/hip frame)
}

export interface CharacterOutfit {
  category: OutfitCategory;
  primaryColor: string;
  secondaryColor: string;
  accessory: AccessoryType;
}

export interface CharacterProfile {
  id: string;
  name: string;
  gender: Gender;
  age: number; // 0 to 70
  personality: PersonalityTrait;
  face: CharacterFace;
  skin: CharacterSkin;
  hair: CharacterHair;
  body: CharacterBody;
  outfit: CharacterOutfit;
  openingDecisions: OpeningDecisions;
  createdAt: string;
  updatedAt: string;
}

export interface AgeStageInfo {
  id: AgeStageId;
  label: string;
  minAge: number;
  maxAge: number;
  voiceProfile: string;
  walkSpeed: number;
  runSpeed: number;
  chapterHint: string;
  description: string;
}

export interface HairStyleDef {
  id: string;
  label: string;
  group: 'short' | 'medium' | 'long' | 'curly';
  recommendedGender: 'all' | Gender;
}

export interface ChapterInfo {
  number: number;
  title: string;
  ageRange: string;
  minAge: number;
  maxAge: number;
  summary: string;
  keyActivities: string[];
  consequenceHook: string;
}
