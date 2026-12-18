export const DEFAULT_JOINING_BATCH = '2027';

export interface LocationSeed {
  slug: string;
  name: string;
  city: string;
  officeCode: string;
  description: string;
  addressHint: string;
  order: number;
}

export const INITIAL_LOCATIONS: LocationSeed[] = [
  {
    slug: 'hyderabad_sattva',
    name: 'Hyderabad – Sattva',
    city: 'Hyderabad',
    officeCode: 'Office location 01',
    description: 'Sattva Knowledge City campus in HITEC City, Hyderabad.',
    addressHint: 'HITEC City, Madhapur, Hyderabad',
    order: 1,
  },
  {
    slug: 'hyderabad_gowra',
    name: 'Hyderabad – Gowra',
    city: 'Hyderabad',
    officeCode: 'Office location 02',
    description: 'Gowra Palladium workspace in the HITEC / Raidurg corridor.',
    addressHint: 'Raidurg, HITEC City, Hyderabad',
    order: 2,
  },
  {
    slug: 'coimbatore',
    name: 'Coimbatore',
    city: 'Coimbatore',
    officeCode: 'Office location 03',
    description: 'Coimbatore campus connecting Tamil Nadu & Kerala new joiners.',
    addressHint: 'TIDEL / Saravanampatti corridor, Coimbatore',
    order: 3,
  },
  {
    slug: 'chennai',
    name: 'Chennai',
    city: 'Chennai',
    officeCode: 'Office location 04',
    description: 'Chennai campus in the OMR / Taramani technology belt.',
    addressHint: 'Taramani / OMR IT Corridor, Chennai',
    order: 4,
  },
];

export const INITIAL_LOCATION_SLUGS = INITIAL_LOCATIONS.map((loc) => loc.slug);

export const USER_ROLES = ['student', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const OFFER_ROLES = [
  'Junior Software Engineer',
  'Junior Software Test Automation Engineer',
] as const;
export type OfferRole = (typeof OFFER_ROLES)[number];

export const DISCUSSION_CATEGORIES = [
  'general',
  'accommodation',
  'commute',
  'travel_together',
  'onboarding',
] as const;
export type DiscussionCategory = (typeof DISCUSSION_CATEGORIES)[number];

export const ROOM_TYPES = ['single_room', 'shared_room', '1bhk', '2bhk', '3bhk', 'pg_hostel'] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const FOOD_PREFERENCES = ['no_preference', 'vegetarian', 'non_vegetarian', 'eggetarian', 'vegan'] as const;
export type FoodPreference = (typeof FOOD_PREFERENCES)[number];
