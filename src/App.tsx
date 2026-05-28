import React, { useState, useEffect } from 'react';
import { UserProfile, ForestPlant, ShopItem, BossState, QuestTask } from './types';
import { mockFirebase, DEFAULT_PLANTS, DEFAULT_SHOP_ITEMS, DEFAULT_BOSS, DEFAULT_TASKS } from './lib/firebaseMock';
import AuthScreen from './components/AuthScreen';
import ArenaTab from './components/ArenaTab';
import StatsTab from './components/StatsTab';
import ForestTab from './components/ForestTab';
import ShopTab from './components/ShopTab';
import SettingsTab from './components/SettingsTab';
import { auth } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { 
  fetchUserProfile, 
  saveUserProfile, 
  fetchPlantsAll, 
  savePlantsBatch, 
  fetchShopItemsAll, 
  saveShopItemsBatch, 
  fetchBossState, 
  saveBossState, 
  fetchTasksAll, 
  saveTasksBatch 
} from './lib/db';
import { 
  Pentagon, 
  Swords, 
  BarChart3, 
  Trees, 
  ShoppingBag, 
  Settings as SettingsIcon,
  X,
  Heart,
  Sparkles,
  Zap,
  Coins
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [plants, setPlants] = useState<ForestPlant[]>([]);
  const [shopItems, setShopItems] = useState<ShopItem[]>([]);
  const [boss, setBoss] = useState<BossState | null>(null);
  const [tasks, setTasks] = useState<QuestTask[]>([]);
  
  // Tabs: 'arena' | 'stats' | 'forest' | 'shop' | 'settings'
  const [activeTab, setActiveTab] = useState<'arena' | 'stats' | 'forest' | 'shop' | 'settings'>('arena');
  const [darkMode, setDarkMode] = useState(false);
  const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

  // Trigger temporary success notification alerts
  const addToast = (message: string) => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts(prev => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Synchronize loading on start and reactively handle Auth transitions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const loadedProfile = await fetchUserProfile(user.uid);
          if (loadedProfile) {
            setProfile(loadedProfile);
            
            const loadedPlants = await fetchPlantsAll(user.uid);
            setPlants(loadedPlants);

            const loadedShop = await fetchShopItemsAll(user.uid);
            setShopItems(loadedShop);

            const loadedBoss = await fetchBossState(user.uid);
            if (loadedBoss) setBoss(loadedBoss);

            const loadedTasks = await fetchTasksAll(user.uid);
            if (loadedTasks && loadedTasks.length > 0) setTasks(loadedTasks);

            addToast('✨ Live Cloud Garden Synced!');
          } else {
            // Setup fresh fallback metrics (also handled via login screen)
            const now = new Date();
            const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
            const memberMonthYear = `${months[now.getMonth()]} ${now.getFullYear()}`;
            
            const freshProfile: UserProfile = {
              uid: user.uid,
              name: user.displayName || 'Growth Pioneer',
              memberSince: memberMonthYear,
              xp: 200,
              seeds: 100,
              streak: 0,
              perfectDays: 0,
              isCloudBackupActive: true,
              bentoLayout: false,
              hp: 100,
              maxHp: 100,
              attackPower: 10,
              battleStamina: 100
            };
            setProfile(freshProfile);
            setPlants(DEFAULT_PLANTS);
            setShopItems(DEFAULT_SHOP_ITEMS);
            setBoss(DEFAULT_BOSS);
            setTasks(DEFAULT_TASKS);
          }
        } catch (err) {
          console.error('Firebase Auth Data Fetch Failure:', err);
          // Fallback to local simulation
          const activeProfile = mockFirebase.getProfile();
          setProfile(activeProfile);
          setPlants(mockFirebase.getPlants());
          setShopItems(mockFirebase.getShopItems());
          setBoss(mockFirebase.getBossState());
          setTasks(mockFirebase.getTasks());
        }
      } else {
        // Safe disconnection fallback inside sandbox environment load
        const activeProfile = mockFirebase.getProfile();
        // Fallback to offline user profile to keep garden sandbox running cleanly
        setProfile(activeProfile);
        setPlants(mockFirebase.getPlants());
        setShopItems(mockFirebase.getShopItems());
        setBoss(mockFirebase.getBossState());
        setTasks(mockFirebase.getTasks());
      }
    });

    return () => unsubscribe();
  }, []);

  // Sync to mock/real persistence databases on state updates
  useEffect(() => {
    if (profile) {
      mockFirebase.saveProfile(profile);
      if (profile.uid !== 'offline_user' && profile.uid !== 'growth_pioneer_123') {
        saveUserProfile(profile.uid, profile).catch(err => console.error(err));
      }
    }
  }, [profile]);

  useEffect(() => {
    if (profile) {
      mockFirebase.savePlants(plants);
      if (profile.uid !== 'offline_user' && profile.uid !== 'growth_pioneer_123') {
        savePlantsBatch(profile.uid, plants).catch(err => console.error(err));
      }
    }
  }, [plants, profile]);

  useEffect(() => {
    if (shopItems.length > 0 && profile) {
      mockFirebase.saveShopItems(shopItems);
      if (profile.uid !== 'offline_user' && profile.uid !== 'growth_pioneer_123') {
        saveShopItemsBatch(profile.uid, shopItems).catch(err => console.error(err));
      }
    }
  }, [shopItems, profile]);

  useEffect(() => {
    if (boss && profile) {
      mockFirebase.saveBossState(boss);
      if (profile.uid !== 'offline_user' && profile.uid !== 'growth_pioneer_123') {
        saveBossState(profile.uid, boss).catch(err => console.error(err));
      }
    }
  }, [boss, profile]);

  useEffect(() => {
    if (tasks.length > 0 && profile) {
      mockFirebase.saveTasks(tasks);
      if (profile.uid !== 'offline_user' && profile.uid !== 'growth_pioneer_123') {
        saveTasksBatch(profile.uid, tasks).catch(err => console.error(err));
      }
    }
  }, [tasks, profile]);

  const handleClearAllData = () => {
    mockFirebase.clearAllData();
    signOut(auth).catch(err => console.error(err));
    addToast('🗑️ Sandbox database completely purged. Loading fresh profiles...');
    setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  const handleSignOut = () => {
    signOut(auth).catch(err => console.error(err));
    setProfile(null);
    addToast('👋 Sandbox account disconnected.');
  };

  // Determine user level based on XP (every 1000 XP is a level)
  const currentLevel = profile ? Math.floor(profile.xp / 1000) : 1;

  // Level-based backgrounds definitions
  const bgClass = darkMode
    ? "bg-slate-950 text-slate-100"
    : currentLevel >= 10 
      ? "bg-[#0B0616] text-[#FFECE3]" 
      : currentLevel >= 5 
        ? "bg-[#140D0B] text-[#FFE8D6]" 
        : "bg-[#FAF6EE] text-slate-800";

  const themeName = currentLevel >= 10 
    ? "Cosmic Citadel" 
    : currentLevel >= 5 
      ? "Iron Fortress" 
      : "Novice Forest";

  // Atmospheric items rendering helper
  const renderAtmos = () => {
    if (currentLevel >= 10) {
      return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 max-w-md mx-auto">
          <div className="absolute top-24 left-10 w-2 h-2 bg-purple-400 rounded-full animate-pulse opacity-40" />
          <div className="absolute top-80 right-14 w-1.5 h-1.5 bg-indigo-300 rounded-full animate-ping opacity-25" />
          <div className="absolute bottom-40 left-16 w-3 h-3 bg-pink-400 rounded-full animate-float-slow" />
          <div className="absolute top-2/3 right-10 w-2 h-2 bg-yellow-200 rounded-full animate-pulse opacity-60" />
        </div>
      );
    } else if (currentLevel >= 5) {
      return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 max-w-md mx-auto">
          <div className="absolute top-28 right-12 w-2 h-3 bg-orange-500 rounded-full animate-float-slow opacity-30" />
          <div className="absolute top-1/2 left-10 w-2.5 h-2.5 bg-yellow-600 rounded-full animate-ping opacity-40" />
          <div className="absolute bottom-36 right-16 w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse opacity-50" />
        </div>
      );
    } else {
      return (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 max-w-md mx-auto animate-fade-in">
          <div className="absolute top-28 left-8 text-emerald-600/10 animate-drift-leaf">
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M17,8C8,10 5.9,16.17 3.82,21.34L5.71,22L9,15C13,16 16.5,12.5 17,8M12.5,4C8.5,4.5 5,8.5 4,12.5C6,11 9.5,8 12.5,4Z" />
            </svg>
          </div>
          <div className="absolute top-1/3 right-10 text-emerald-700/15 animate-drift-leaf-slow">
            <svg className="w-4 h-4 fill-current rotate-45" viewBox="0 0 24 24">
              <path d="M17,8C8,10 5.9,16.17 3.82,21.34L5.71,22L9,15C13,16 16.5,12.5 17,8M12.5,4C8.5,4.5 5,8.5 4,12.5C6,11 9.5,8 12.5,4Z" />
            </svg>
          </div>
          <div className="absolute bottom-40 left-12 text-[#9EC992]/20 animate-drift-leaf">
            <svg className="w-6 h-6 fill-current -rotate-12" viewBox="0 0 24 24">
              <path d="M17,8C8,10 5.9,16.17 3.82,21.34L5.71,22L9,15C13,16 16.5,12.5 17,8M12.5,4C8.5,4.5 5,8.5 4,12.5C6,11 9.5,8 12.5,4Z" />
            </svg>
          </div>
        </div>
      );
    }
  };

  if (!profile) {
    return (
      <div className={`min-h-screen transition-colors duration-200 bg-[#FAF6EE] text-slate-800`}>
        <AuthScreen onSignIn={(p) => {
          setProfile(p);
          addToast(`👋 Welcome back, ${p.name}! Garden synchronized successfully.`);
        }} />
        
        {/* Toast rendering inside login */}
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-sm px-4">
          <AnimatePresence>
            {toasts.map(toast => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-slate-900 text-slate-100 border border-slate-800 px-4 py-3 rounded-xl flex items-center justify-between shadow-xl text-sm font-body"
              >
                <span>{toast.message}</span>
                <button onClick={() => setToasts(p => p.filter(t => t.id !== toast.id))} className="text-indigo-400 ml-2">
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-body transition-all duration-300 relative overflow-x-hidden ${bgClass}`}>
      {renderAtmos()}
      
      {/* Top HUD Panel (Pinned to top as specified in checklist A) */}
      <header className={`fixed top-0 inset-x-0 h-28 border-b transition-colors duration-250 ${
        darkMode 
          ? "border-slate-800 bg-slate-900/95 text-slate-100" 
          : "border-indigo-100 bg-[#FFFDF9]/95 text-slate-900"
      } backdrop-blur-md z-40 px-5 py-3 select-none max-w-md mx-auto shadow-xs flex flex-col justify-between`}>
        {/* Top HUD Row */}
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              darkMode ? "bg-indigo-950/40 border border-indigo-800" : "bg-indigo-50 border border-indigo-100"
            }`}>
              <Pentagon className={`w-4 h-4 ${darkMode ? "text-indigo-400 fill-indigo-400/10" : "text-indigo-600 fill-indigo-600/10"}`} />
            </div>
            <div>
              <h1 className={`font-display text-sm font-black tracking-tight leading-none uppercase ${
                darkMode ? "text-white" : "text-slate-900"
              }`}>
                Brainwork
              </h1>
              <span className="text-[9px] text-[#A28771] font-bold uppercase tracking-wider">
                {themeName}
              </span>
            </div>
          </div>

          {/* Level and XP indicator */}
          <div className={`flex items-center gap-3 border rounded-xl px-2.5 py-1 ${
            darkMode ? "bg-indigo-950/40 border-indigo-800/40" : "bg-indigo-50/60 border-indigo-100/40"
          }`}>
            <div className="flex flex-col items-end">
              <span className={`font-display text-[10px] font-black leading-none ${
                darkMode ? "text-indigo-300" : "text-indigo-900"
              }`}>LEVEL {currentLevel}</span>
              <span className="text-[8px] text-[#A28771] font-bold mt-0.5">{(profile.xp % 1000)} / 1000 XP</span>
            </div>
            {/* Sparkles Round Badge */}
            <div className="w-6 h-6 rounded-full bg-[#4A3C31] flex items-center justify-center font-display font-medium text-[#FAF6EE] text-[11px] shadow-sm">
              {currentLevel}
            </div>
          </div>
        </div>

        {/* Bottom HUD Analytics Row */}
        <div className={`grid grid-cols-12 gap-2 items-center w-full pt-1.5 border-t ${
          darkMode ? "border-slate-800" : "border-slate-100/50"
        }`}>
          {/* XP progress bar */}
          <div className="col-span-5 flex flex-col gap-0.5">
            <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-0.5 leading-none">
              <Sparkles className="w-2.5 h-2.5 text-[#E6915B]" /> Progress
            </span>
            <div className={`w-full h-1.5 rounded-full overflow-hidden border ${
              darkMode ? "bg-slate-800 border-slate-700" : "bg-slate-100 border border-slate-200"
            }`}>
              <div 
                className="h-full bg-gradient-to-r from-[#E6915B] to-emerald-500 rounded-full transition-all duration-300" 
                style={{ width: `${((profile.xp % 1000) / 1000) * 100}%` }}
              />
            </div>
          </div>

          {/* HP indicators */}
          <div className={`col-span-4 flex flex-col gap-0.5 border-l pl-2 ${
            darkMode ? "border-slate-800" : "border-slate-100"
          }`}>
            <span className="text-[8px] text-rose-700 font-bold uppercase tracking-wider flex items-center gap-0.5 leading-none">
              <Heart className="w-2.5 h-2.5 text-rose-500 fill-rose-500/20 animate-pulse" /> HP {profile.hp ?? 100}/{profile.maxHp ?? 100}
            </span>
            <div className={`w-full h-1.5 rounded-full overflow-hidden border ${
              darkMode ? "bg-slate-800 border-slate-700" : "bg-slate-100 border border-slate-200"
            }`}>
              <div 
                className="h-full bg-rose-500 rounded-full transition-all duration-300" 
                style={{ width: `${((profile.hp ?? 100) / (profile.maxHp ?? 100)) * 100}%` }}
              />
            </div>
          </div>

          {/* Golden tokens count */}
          <div className={`col-span-3 flex items-center gap-1 border rounded-lg justify-center py-1 font-display text-[10px] font-black ${
            darkMode 
              ? "bg-slate-850 border-amber-900/30 text-amber-300" 
              : "bg-[#FFFDF9] border border-amber-100 text-amber-800"
          }`}>
            <Coins className="w-3 h-3 text-amber-600 fill-amber-500/10" />
            <span>{profile.seeds} G</span>
          </div>
        </div>
      </header>

      {/* Center Layout Section (Scrolls Independently, constrained max-w-md / 480px, horizontally centered) */}
      <main className="max-w-md mx-auto px-5 pt-32 pb-28 min-h-screen relative flex flex-col z-10">
        {activeTab === 'arena' && boss && (
          <ArenaTab 
            profile={profile}
            setProfile={setProfile}
            boss={boss}
            setBoss={setBoss}
            tasks={tasks}
            setTasks={setTasks}
            addToast={addToast}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab profile={profile} />
        )}

        {activeTab === 'forest' && (
          <ForestTab 
            profile={profile}
            setProfile={setProfile}
            plants={plants}
            setPlants={setPlants}
            shopItems={shopItems}
            setShopItems={setShopItems}
            addToast={addToast}
            boss={boss}
            tasks={tasks}
            setTasks={setTasks}
          />
        )}

        {activeTab === 'shop' && (
          <ShopTab 
            profile={profile}
            setProfile={setProfile}
            shopItems={shopItems}
            setShopItems={setShopItems}
            plants={plants}
            addToast={addToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab 
            profile={profile}
            setProfile={setProfile}
            onClearData={handleClearAllData}
            onSignOut={handleSignOut}
            addToast={addToast}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
          />
        )}
      </main>

      {/* Floater Toast alerts renderer */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-full max-w-sm px-4">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-slate-900 text-slate-100 border border-slate-800 px-4 py-3 rounded-xl flex items-center justify-between shadow-xl text-sm font-body"
            >
              <span>{toast.message}</span>
              <button onClick={() => setToasts(p => p.filter(t => t.id !== toast.id))} className="text-indigo-400 ml-2">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Bottom Application Navigation Menu (Fixed perfectly at viewport bottom with safe area padding gap) */}
      <nav className={`fixed bottom-0 inset-x-0 ${
        darkMode ? "bg-slate-900/90 border-slate-800 text-slate-100" : "bg-[#FFFDF9]/90 border-t border-indigo-100 text-slate-800"
      } backdrop-blur-md z-40 px-6 py-3 pb-6 flex justify-around items-center rounded-t-3xl shadow-[0_-8px_30px_rgb(0,0,0,0.03)] max-w-md mx-auto`}>
        {/* Arena tab button */}
        <button
          onClick={() => setActiveTab('arena')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all active-press min-w-[56px] min-h-[48px] ${
            activeTab === 'arena' 
              ? (darkMode ? 'bg-slate-800 text-indigo-400 border border-slate-700 font-semibold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100/50 font-semibold') 
              : 'text-slate-400 hover:text-slate-600'
          }`}
          id="tab-arena"
        >
          <Swords className="w-5 h-5" />
          <span className="font-label text-[10px] mt-1 tracking-wider uppercase">Arena</span>
        </button>

        {/* Stats tab button */}
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all active-press min-w-[56px] min-h-[48px] ${
            activeTab === 'stats' 
              ? (darkMode ? 'bg-slate-800 text-indigo-400 border border-slate-700 font-semibold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100/50 font-semibold') 
              : 'text-slate-400 hover:text-slate-600'
          }`}
          id="tab-stats"
        >
          <BarChart3 className="w-5 h-5" />
          <span className="font-label text-[10px] mt-1 tracking-wider uppercase">Stats</span>
        </button>

        {/* Forest tab button */}
        <button
          onClick={() => setActiveTab('forest')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all active-press min-w-[56px] min-h-[48px] ${
            activeTab === 'forest' 
              ? (darkMode ? 'bg-slate-800 text-indigo-400 border border-slate-700 font-semibold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100/50 font-semibold') 
              : 'text-slate-400 hover:text-slate-600'
          }`}
          id="tab-forest"
        >
          <Trees className="w-5 h-5" />
          <span className="font-label text-[10px] mt-1 tracking-wider uppercase">Forest</span>
        </button>

        {/* Shop tab button */}
        <button
          onClick={() => setActiveTab('shop')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all active-press min-w-[56px] min-h-[48px] ${
            activeTab === 'shop' 
              ? (darkMode ? 'bg-slate-800 text-indigo-400 border border-slate-700 font-semibold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100/50 font-semibold') 
              : 'text-slate-400 hover:text-slate-600'
          }`}
          id="tab-shop"
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="font-label text-[10px] mt-1 tracking-wider uppercase">Shop</span>
        </button>

        {/* Settings tab button */}
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all active-press min-w-[56px] min-h-[48px] ${
            activeTab === 'settings' 
              ? (darkMode ? 'bg-slate-800 text-indigo-400 border border-slate-700 font-semibold' : 'bg-indigo-50 text-indigo-600 border border-indigo-100/50 font-semibold') 
              : 'text-slate-400 hover:text-slate-600'
          }`}
          id="tab-settings"
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="font-label text-[10px] mt-1 tracking-wider uppercase">Settings</span>
        </button>
      </nav>
    </div>
  );
}
