import React from 'react';
import { UserProfile, ShopItem, PLANT_IMAGES, ForestPlant } from '../types';
import { 
  Sparkles, 
  Sprout, 
  Plus,
  Compass,
  Check
} from 'lucide-react';

interface ShopTabProps {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  shopItems: ShopItem[];
  setShopItems: (items: ShopItem[]) => void;
  plants: ForestPlant[];
  addToast: (msg: string) => void;
}

// Featured Companion Images Map
const COMPANION_IMAGES: Record<string, string> = {
  fox: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411098/Screenshot_2026-05-22_075031_vfag1h_e03d3d.png',
  squirrel: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411095/Screenshot_2026-05-22_075027_ijx8pu_e03d3d.png',
  raccoon: 'https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411089/Screenshot_2026-05-22_074924_z89p4x_e03d3d.png'
};

export default function ShopTab({ 
  profile, 
  setProfile, 
  shopItems, 
  setShopItems, 
  plants,
  addToast 
}: ShopTabProps) {

  const buyItem = (item: ShopItem) => {
    if (profile.seeds < item.cost) {
      addToast(`🔒 Not enough seeds/energy. Need ${item.cost - profile.seeds} more!`);
      return;
    }

    // Update seeds
    const updatedProfile = {
      ...profile,
      seeds: profile.seeds - item.cost
    };
    
    // Update shop item bought state and increment inventoryCount
    const updatedItems = shopItems.map(i => {
      if (i.id === item.id) {
        const nextCount = (i.inventoryCount ?? 0) + 1;
        return { 
          ...i, 
          bought: true, 
          inventoryCount: nextCount 
        };
      }
      return i;
    });

    setProfile(updatedProfile);
    setShopItems(updatedItems);
    addToast(`🛒 Purchased ${item.name}! You now have ${(item.inventoryCount ?? 0) + 1} ready to plant.`);
  };

  return (
    <div className="flex flex-col gap-5 pt-2 pb-10">
      {/* Title */}
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Guardian Shop</h2>
          <p className="text-slate-500 text-sm font-body">Spend botanical seeds to grow species or buy companions.</p>
        </div>
        {/* Wallet Display */}
        <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-150 py-1.5 px-3.5 rounded-xl shadow-inner flex-shrink-0 animate-pulse">
          <span className="font-display text-indigo-600 font-bold text-base">{profile.seeds}</span>
          <Plus className="w-3.5 h-3.5 text-indigo-500" />
        </div>
      </div>

      {/* Featured Items Categories */}
      <div className="flex flex-col gap-4">
        {/* Plant Saplings */}
        <div>
          <h3 className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">Botanical Species</h3>
          <div className="grid grid-cols-1 gap-3">
            {shopItems.filter(i => i.category === 'plant').map(item => {
              const inventoryCount = item.inventoryCount ?? 0;
              const placedCount = plants.filter(p => p.type === item.id).length;

              return (
                <div 
                  key={item.id} 
                  className="flex items-center justify-between p-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:border-slate-200 transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-50/50 border border-indigo-100/50 flex items-center justify-center flex-shrink-0 overflow-hidden p-1">
                      <img 
                        src={PLANT_IMAGES[item.id] || ''} 
                        alt={item.name} 
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-display text-base font-semibold text-slate-800 leading-tight">{item.name}</h4>
                      <p className="font-body text-xs text-slate-500 leading-relaxed max-w-[200px] mt-1">
                        {item.description}
                      </p>
                      
                      {/* Inventory Count Details */}
                      <div className="flex gap-2.5 mt-2">
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-100/50 px-2 py-0.5 rounded-md">
                          🎒 Backpack: {inventoryCount}
                        </span>
                        <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50/50 border border-indigo-100/50 px-2 py-0.5 rounded-md">
                          🌳 Placed: {placedCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    <button 
                      onClick={() => buyItem(item)}
                      className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-3 rounded-xl text-xs font-display shadow-sm active-press hover:scale-105 active:scale-95 transition-all"
                    >
                      <span>{item.cost}</span>
                      <Plus className="w-3.5 h-3.5 text-indigo-200" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Companions Section */}
        <div>
          <h3 className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">Forest Companions</h3>
          <div className="grid grid-cols-1 gap-3">
            {shopItems.filter(i => i.category === 'companion').map(item => {
              const inventoryCount = item.inventoryCount ?? 0;
              const placedCount = plants.filter(p => p.type === item.id).length;

              return (
                <div 
                  key={item.id} 
                  className="flex items-center justify-between p-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:border-slate-200 transition-all text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100/50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      <img 
                        src={COMPANION_IMAGES[item.id]} 
                        alt={item.name} 
                        className="w-full h-full object-contain p-1"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-display text-base font-semibold text-slate-800 leading-tight">{item.name}</h4>
                      <p className="font-body text-xs text-slate-500 leading-relaxed max-w-[200px] mt-1">
                        {item.description}
                      </p>
                      
                      {/* Inventory Count Details */}
                      <div className="flex gap-2.5 mt-2">
                        <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-100/50 px-2 py-0.5 rounded-md">
                          🎒 Backpack: {inventoryCount}
                        </span>
                        <span className="text-[10px] font-semibold text-sky-700 bg-sky-50 border border-sky-100/50 px-2 py-0.5 rounded-md">
                          🐾 Placed: {placedCount}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0">
                    <button 
                      onClick={() => buyItem(item)}
                      className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-3 rounded-xl text-xs font-display shadow-sm active-press hover:scale-105 active:scale-95 transition-all"
                    >
                      <span>{item.cost}</span>
                      <Plus className="w-3.5 h-3.5 text-indigo-200" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fertilisers Category */}
        <div>
          <h3 className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest mb-2.5">Botanical Upgrades</h3>
          <div className="grid grid-cols-1 gap-3">
            {shopItems.filter(i => i.category === 'fertilizer').map(item => (
              <div 
                key={item.id} 
                className="flex items-center justify-between p-3.5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:border-slate-200 transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50/50 border border-indigo-100/50 flex items-center justify-center flex-shrink-0 text-indigo-500">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-semibold text-slate-800 leading-tight">{item.name}</h4>
                    <p className="font-body text-xs text-slate-500 leading-relaxed max-w-[200px] mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex-shrink-0">
                  <button 
                    onClick={() => {
                      if (profile.seeds < item.cost) {
                        addToast(`🔒 Not enough seeds/energy.`);
                        return;
                      }
                      if (item.id === 'stamina_potion') {
                        const currentStamina = profile.battleStamina ?? 100;
                        const nextStamina = Math.min(150, currentStamina + 50);
                        const updatedProfile = {
                          ...profile,
                          seeds: profile.seeds - item.cost,
                          battleStamina: nextStamina
                        };
                        setProfile(updatedProfile);
                        addToast(`⚡ Consumed Stamina Elixir: +50 Battle Stamina!`);
                      } else {
                        const updatedProfile = {
                          ...profile,
                          seeds: profile.seeds - item.cost,
                          xp: profile.xp + 15
                        };
                        setProfile(updatedProfile);
                        addToast(`🌟 Upgraded Nectar: +15 XP instantly!`);
                      }
                    }}
                    className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-3 rounded-xl text-xs font-display shadow-sm active-press"
                  >
                    <span>{item.cost}</span>
                    <Plus className="w-3.5 h-3.5 text-indigo-200" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
