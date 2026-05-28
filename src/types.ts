import kudzuImg from './assets/images/kudzu_vine_1779928566294.png';
import knotweedImg from './assets/images/japanese_knotweed_1779928586908.png';
import hogweedImg from './assets/images/giant_hogweed_1779928608079.png';
import loosestrifeImg from './assets/images/purple_loosestrife_1779928631294.png';

export interface UserProfile {
  uid: string;
  name: string;
  memberSince: string;
  xp: number;
  seeds: number;
  streak: number;
  perfectDays: number;
  isCloudBackupActive: boolean;
  bentoLayout: boolean;
  attackPower?: number;
  battleStamina?: number;
  hp?: number;
  maxHp?: number;
  defeatedBossCount?: number;
  totalPagesRead?: number;
  totalPlantsPlanted?: number;
}

export interface BossState {
  name: string;
  hp: number;
  maxHp: number;
  description?: string;
  imageKey?: 'kudzu' | 'knotweed' | 'hogweed' | 'loosestrife' | 'bramble';
  cooldownUntil?: number;
}

export type QuestStatus = 'locked' | 'active' | 'completed' | 'claimed';

export interface QuestTask {
  id: number;
  text: string;
  status: QuestStatus;
  description: string;
}

export interface ShopItem {
  id: string;
  name: string;
  cost: number;
  description: string;
  icon: string;
  bought: boolean;
  category: 'plant' | 'fertilizer' | 'garden_item' | 'companion';
  inventoryCount?: number;
}

export interface ForestPlant {
  id: string;
  type: 'conifer' | 'shrub' | 'fern' | 'flower' | 'fox' | 'squirrel' | 'raccoon' | 'deer';
  name: string;
  x: number; // percentage width (0-100)
  y: number; // percentage height (0-100)
  purity: number; // stage of growth
  gridRow?: number; // Isometric grid row
  gridCol?: number; // Isometric grid column
  flipX?: boolean; // Mirror visual direction
}

export const PLANT_IMAGES: Record<string, string> = {
  conifer: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779669193/Screenshot_2026-05-25_073134_x7kxqv_70740f.png',
  shrub: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779669199/Screenshot_2026-05-25_073117_hddaxp_70740f.png',
  fern: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779669183/Screenshot_2026-05-25_073127_ytmqwr_70740f.png',
  flower: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779669188/Screenshot_2026-05-25_072916_zljwyf_70740f.png',
  fox: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411098/Screenshot_2026-05-22_075031_vfag1h_e03d3d.png',
  squirrel: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411095/Screenshot_2026-05-22_075027_ijx8pu_e03d3d.png',
  raccoon: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411089/Screenshot_2026-05-22_074924_z89p4x_e03d3d.png',
};

export const INVASIVE_PLANTS_IMAGES: Record<string, string> = {
  kudzu: kudzuImg,
  knotweed: knotweedImg,
  hogweed: hogweedImg,
  loosestrife: loosestrifeImg,
};

export interface InvasiveBossTemplate {
  name: string;
  imageKey: 'kudzu' | 'knotweed' | 'hogweed' | 'loosestrife';
  description: string;
  maxHp: number;
}

export const INVASIVE_BOSS_TEMPLATES: InvasiveBossTemplate[] = [
  {
    name: 'Kudzu Vine ("The Forest Choker")',
    imageKey: 'kudzu',
    description: 'An aggressively wrapping climber that smothers forest floor seedlings and light.',
    maxHp: 120,
  },
  {
    name: 'Japanese Knotweed ("The Ground Breaker")',
    imageKey: 'knotweed',
    description: 'A tough, rhizome-bursting stalks weed that ruins foundations and chokes out banks.',
    maxHp: 160,
  },
  {
    name: 'Giant Hogweed ("The Acidic Umbel")',
    imageKey: 'hogweed',
    description: 'A toxic giant with lacey white umbrellas filled with phototoxic sap.',
    maxHp: 200,
  },
  {
    name: 'Purple Loosestrife ("The Wetland Invader")',
    imageKey: 'loosestrife',
    description: 'Beautiful purple spears that choke out dynamic wetland ecosystems.',
    maxHp: 140,
  },
];

