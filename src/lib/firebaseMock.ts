import { UserProfile, ForestPlant, ShopItem, BossState, QuestTask } from '../types';

// Load initial states from LocalStorage or use defaults
export const DEFAULT_PROFILE: UserProfile = {
  uid: 'growth_pioneer_123',
  name: 'Growth Pioneer',
  memberSince: 'MAY 2026',
  xp: 0,
  seeds: 0,
  streak: 0,
  perfectDays: 0,
  isCloudBackupActive: true,
  bentoLayout: false,
  attackPower: 10,
  battleStamina: 100,
  hp: 100,
  maxHp: 100,
};

export const DEFAULT_PLANTS: ForestPlant[] = [];

export const DEFAULT_SHOP_ITEMS: ShopItem[] = [
  // Plants Clickables
  { id: 'conifer', name: 'Conifer Sapling', cost: 120, description: 'A bold, low-poly pine tree that thrives in heavy autumn fog.', icon: 'tree-pine', bought: false, category: 'plant', inventoryCount: 0 },
  { id: 'shrub', name: 'Amber Deciduous', cost: 80, description: 'Its leaves reflect the warmth of low-poly sunlight.', icon: 'leaf', bought: false, category: 'plant', inventoryCount: 0 },
  { id: 'fern', name: 'Ancient Fern', cost: 45, description: 'Geometric fronds that absorb ambient forest fog.', icon: 'flower2', bought: false, category: 'plant', inventoryCount: 0 },
  { id: 'flower', name: 'Bloom Orchid', cost: 90, description: 'A whimsical glowing orchid that expands daily.', icon: 'flower', bought: false, category: 'plant', inventoryCount: 0 },
  // Companions
  { id: 'raccoon', name: 'Geometric Raccoon', cost: 300, description: 'Guards your clearing and adds mystical forest vibes.', icon: 'shield', bought: false, category: 'companion', inventoryCount: 0 },
  { id: 'fox', name: 'Sleek Fox Companion', cost: 250, description: 'A playful companion that sits near the river bend.', icon: 'sparkles', bought: false, category: 'companion', inventoryCount: 0 },
  { id: 'squirrel', name: 'Pudge Squirrel', cost: 150, description: 'Scurries around trees collecting botanical seeds.', icon: 'sun', bought: false, category: 'companion', inventoryCount: 0 },
  // Upgrades
  { id: 'fertilizer', name: 'Nectar Fertilizer', cost: 50, description: 'Boosts plant growth and results in +15 XP instantly.', icon: 'flask-conical', bought: false, category: 'fertilizer' },
  { id: 'stamina_potion', name: 'Stamina Elixir', cost: 15, description: 'Drink pure dew to restore +50 Battle Stamina instantly!', icon: 'zap', bought: false, category: 'fertilizer' },
];

export const DEFAULT_BOSS: BossState = {
  name: 'Kudzu Vine ("The Forest Choker")',
  hp: 120,
  maxHp: 120,
  description: 'An aggressively wrapping climber that smothers forest floor seedlings and light.',
  imageKey: 'kudzu',
};

export const DEFAULT_TASKS: QuestTask[] = [
  { id: 1, text: 'Read 10 pages', status: 'active', description: 'Deep focus review of physical literature without digital noise.' },
  { id: 2, text: 'Annotate key insights', status: 'locked', description: 'Ready for structural camera validation.' },
  { id: 3, text: 'Write summary report', status: 'locked', description: 'Review progress and submit your natural notes.' },
];

export const mockFirebase = {
  // Authentication
  getProfile: (): UserProfile => {
    const saved = localStorage.getItem('brainwork_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_PROFILE;
      }
    }
    return DEFAULT_PROFILE;
  },

  saveProfile: (profile: UserProfile) => {
    localStorage.setItem('brainwork_user', JSON.stringify(profile));
  },

  // Forest Data
  getPlants: (): ForestPlant[] => {
    const saved = localStorage.getItem('brainwork_forest');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_PLANTS;
      }
    }
    return DEFAULT_PLANTS;
  },

  savePlants: (plants: ForestPlant[]) => {
    localStorage.setItem('brainwork_forest', JSON.stringify(plants));
  },

  // Shop Items
  getShopItems: (): ShopItem[] => {
    const saved = localStorage.getItem('brainwork_shop');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_SHOP_ITEMS;
      }
    }
    return DEFAULT_SHOP_ITEMS;
  },

  saveShopItems: (items: ShopItem[]) => {
    localStorage.setItem('brainwork_shop', JSON.stringify(items));
  },

  // Boss HP State
  getBossState: (): BossState => {
    const saved = localStorage.getItem('brainwork_boss');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_BOSS;
      }
    }
    return DEFAULT_BOSS;
  },

  saveBossState: (boss: BossState) => {
    localStorage.setItem('brainwork_boss', JSON.stringify(boss));
  },

  // Active Quest Tasks
  getTasks: (): QuestTask[] => {
    const saved = localStorage.getItem('brainwork_tasks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_TASKS;
      }
    }
    return DEFAULT_TASKS;
  },

  saveTasks: (tasks: QuestTask[]) => {
    localStorage.setItem('brainwork_tasks', JSON.stringify(tasks));
  },

  // Reset function
  clearAllData: () => {
    localStorage.removeItem('brainwork_user');
    localStorage.removeItem('brainwork_forest');
    localStorage.removeItem('brainwork_shop');
    localStorage.removeItem('brainwork_boss');
    localStorage.removeItem('brainwork_tasks');
  }
};
