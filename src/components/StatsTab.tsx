import React from 'react';
import { UserProfile } from '../types';
import { Award, Sparkles, Sun, Flame, Trees, Droplet, Sprout, Swords, BookOpen } from 'lucide-react';
import { motion } from 'motion/react';

interface StatsTabProps {
  profile: UserProfile;
}

export default function StatsTab({ profile }: StatsTabProps) {
  // Determine current active stage of evolution based on user XP
  const xp = profile.xp;
  let activeStage: 'fawn' | 'young' | 'adult' = 'fawn';
  if (xp > 1000) {
    activeStage = 'adult';
  } else if (xp > 500) {
    activeStage = 'young';
  }

  return (
    <div className="flex flex-col gap-6 pt-2 pb-10">
      <div className="flex flex-col">
        <h2 className="font-display text-2xl font-bold text-slate-900">Statistics</h2>
        <p className="text-slate-500 text-sm font-body">Review your guardian stats and habit summaries.</p>
      </div>

      {/* Avatar Evolution Card */}
      <section className="relative p-5 rounded-2xl border border-slate-100 bg-white overflow-hidden shadow-sm">
        <div className="absolute inset-0 low-poly-bg opacity-15 pointer-events-none" />
        <div className="relative z-10 flex flex-col gap-3">
          <h3 className="font-display text-sm font-semibold text-slate-800 uppercase tracking-wider">
            Avatar Evolution
          </h3>

          <div className="flex overflow-x-auto gap-4 no-scrollbar pb-2 min-w-full">
            {/* Stage 1: Fawn */}
            <div className={`min-w-[130px] flex-1 flex flex-col items-center gap-2.5 p-3 rounded-xl border transition-all ${
              activeStage === 'fawn' 
                ? 'bg-indigo-50/50 border-indigo-250 ring-2 ring-indigo-50' 
                : 'bg-slate-50/50 border-slate-100 opacity-60'
            }`}>
              <div className="w-20 h-20 overflow-hidden rounded-xl border border-slate-100 shadow-inner bg-white flex items-center justify-center">
                <img 
                  alt="Fawn Stage" 
                  className="w-full h-full object-contain p-1" 
                  src="https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779410847/fawn.png"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-center">
                <p className="font-display text-xs font-bold text-slate-800">FAWN</p>
                <p className="font-label text-[10px] text-slate-400 font-medium">0-500 XP</p>
                {activeStage === 'fawn' && (
                  <span className="text-[9px] font-label font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded uppercase block mt-1">
                    ACTIVE
                  </span>
                )}
              </div>
            </div>

            {/* Stage 2: Young Deer */}
            <div className={`min-w-[130px] flex-1 flex flex-col items-center gap-2.5 p-3 rounded-xl border transition-all ${
              activeStage === 'young' 
                ? 'bg-indigo-50/50 border-indigo-250 ring-2 ring-indigo-50' 
                : 'bg-slate-50/50 border-slate-100 opacity-60'
            }`}>
              <div className="w-20 h-20 overflow-hidden rounded-xl border border-slate-100 shadow-inner bg-white flex items-center justify-center">
                <img 
                  alt="Young Deer Stage" 
                  className="w-full h-full object-contain p-1" 
                  src="https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779410992/fawn2.png"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-center">
                <p className="font-display text-xs font-bold text-slate-800">YOUNG DEER</p>
                <p className="font-label text-[10px] text-slate-400 font-medium">501-1000 XP</p>
                {activeStage === 'young' && (
                  <span className="text-[9px] font-label font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded uppercase block mt-1">
                    ACTIVE
                  </span>
                )}
              </div>
            </div>

            {/* Stage 3: Adult Deer */}
            <div className={`min-w-[130px] flex-1 flex flex-col items-center gap-2.5 p-3 rounded-xl border transition-all ${
              activeStage === 'adult' 
                ? 'bg-indigo-50/50 border-indigo-250 ring-2 ring-indigo-50' 
                : 'bg-slate-50/50 border-slate-100 opacity-60'
            }`}>
              <div className="w-20 h-20 overflow-hidden rounded-xl border border-slate-100 shadow-inner bg-white flex items-center justify-center">
                <img 
                  alt="Adult Deer Stage" 
                  className="w-full h-full object-contain p-1" 
                  src="https://res.cloudinary.com/diuwwqmw0/image/upload/q_auto/f_auto/v1779411103/Screenshot_2026-05-22_074919_f2p2pr_e03d3d.png"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="text-center">
                <p className="font-display text-xs font-bold text-slate-800">ADULT DEER</p>
                <p className="font-label text-[10px] text-slate-400 font-medium">1001+ XP</p>
                {activeStage === 'adult' && (
                  <span className="text-[9px] font-label font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded uppercase block mt-1">
                    ACTIVE
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-center gap-2 border-t border-slate-100 pt-3">
            <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
            <span className="font-label text-xs tracking-wider uppercase text-indigo-600 font-semibold">
              Level up to evolve your guardian
            </span>
          </div>
        </div>
      </section>

      {/* Arena Combat Indicators */}
      <section className="p-5 rounded-2xl border border-indigo-100/60 bg-white/40 shadow-sm flex flex-col gap-3">
        <h3 className="font-display text-xs font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
          <Award className="w-4 h-4 text-indigo-600" />
          Arena Combat Readiness
        </h3>
        <div className="grid grid-cols-2 gap-3.5">
          <div className="bg-amber-50/50 border border-amber-100/60 p-3 rounded-xl flex flex-col items-center">
            <span className="text-[10px] text-amber-700 font-bold tracking-wider uppercase">Attack Power</span>
            <span className="font-display text-base font-bold text-amber-900 mt-1">⚔️ {profile.attackPower ?? 10} AP</span>
          </div>
          <div className="bg-indigo-50/50 border border-indigo-100/60 p-3 rounded-xl flex flex-col items-center">
            <span className="text-[10px] text-indigo-700 font-bold tracking-wider uppercase">Battle Stamina</span>
            <span className="font-display text-base font-bold text-indigo-900 mt-1">⚡ {profile.battleStamina ?? 100} BS</span>
          </div>
        </div>
      </section>

      {/* Metrics Bento Grid */}
      <section className="grid grid-cols-2 gap-4">
        {/* Total XP */}
        <div className="p-4 rounded-2xl border border-slate-100 bg-white flex flex-col items-center justify-center text-center gap-1 shadow-sm">
          <Sparkles className="w-6 h-6 text-indigo-500" />
          <span className="font-label text-xs text-slate-400 uppercase tracking-wider font-semibold">Total XP</span>
          <span className="font-display text-xl font-bold text-slate-800">{profile.xp.toLocaleString()}</span>
        </div>

        {/* Seeds Spent */}
        <div className="p-4 rounded-2xl border border-slate-100 bg-white flex flex-col items-center justify-center text-center gap-1 shadow-sm">
          <Award className="w-6 h-6 text-indigo-400" />
          <span className="font-label text-xs text-slate-400 uppercase tracking-wider font-semibold">Seeds Spent</span>
          <span className="font-display text-xl font-bold text-slate-800">342</span>
        </div>

        {/* Perfect Days */}
        <div className="p-4 rounded-2xl border border-slate-100 bg-white flex flex-col items-center justify-center text-center gap-1 shadow-sm">
          <Sun className="w-6 h-6 text-amber-500" />
          <span className="font-label text-xs text-slate-400 uppercase tracking-wider font-semibold">Perfect Days</span>
          <span className="font-display text-xl font-bold text-slate-800">{profile.perfectDays}</span>
        </div>

        {/* Current Streak */}
        <div className="p-4 rounded-2xl border border-slate-100 bg-white flex flex-col items-center justify-center text-center gap-1 shadow-sm">
          <Flame className="w-6 h-6 text-rose-500 animate-pulse" />
          <span className="font-label text-xs text-slate-400 uppercase tracking-wider font-semibold">Current Streak</span>
          <span className="font-display text-xl font-bold text-slate-800">{profile.streak} Days</span>
        </div>
      </section>

      {/* Achievements Badges Section */}
      <section className="flex flex-col gap-3">
        <h3 className="font-display text-sm font-bold text-slate-800 px-1 uppercase tracking-wider">Achievements Badges</h3>
        <div className="flex overflow-x-auto gap-4 pb-4 no-scrollbar">
          {/* Badge 1: Woods Walk (Unlocked at 100+ XP) */}
          {profile.xp >= 100 ? (
            <div className="min-w-[125px] p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex flex-col items-center gap-2 shadow-sm animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center border border-indigo-200">
                <Trees className="w-6 h-6 text-indigo-600" />
              </div>
              <span className="font-display text-[11px] text-indigo-600 font-bold text-center tracking-wide uppercase">
                Woods Walk
              </span>
              <span className="text-[8px] font-semibold text-indigo-505 bg-white border border-indigo-100 px-1.5 py-0.5 rounded">UNLOCKED</span>
            </div>
          ) : (
            <div className="min-w-[125px] p-4 bg-slate-50 border border-slate-100/80 flex flex-col items-center gap-2 opacity-40 grayscale">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <Trees className="w-6 h-6 text-slate-400" />
              </div>
              <span className="font-display text-[11px] text-slate-400 text-center tracking-wide uppercase font-bold">
                Woods Walk
              </span>
              <span className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">LOCKED (100 XP)</span>
            </div>
          )}

          {/* Badge 2: Bloom Phase (Unlocked at 1+ Perfect Day) */}
          {profile.perfectDays >= 1 ? (
            <div className="min-w-[125px] p-4 bg-emerald-50/50 rounded-2xl border border-emerald-105 flex flex-col items-center gap-2 shadow-sm animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200">
                <Sparkles className="w-6 h-6 text-emerald-600" />
              </div>
              <span className="font-display text-[11px] text-emerald-600 font-bold text-center tracking-wide uppercase">
                Bloom Phase
              </span>
              <span className="text-[8px] font-semibold text-emerald-505 bg-white border border-emerald-100 px-1.5 py-0.5 rounded">UNLOCKED</span>
            </div>
          ) : (
            <div className="min-w-[125px] p-4 bg-slate-50 border border-slate-100/80 flex flex-col items-center gap-2 opacity-40 grayscale">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <Sparkles className="w-6 h-6 text-slate-400" />
              </div>
              <span className="font-display text-[11px] text-slate-400 text-center tracking-wide uppercase font-bold">
                Bloom Phase
              </span>
              <span className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">LOCKED (1 DAY)</span>
            </div>
          )}

          {/* Badge 3: Seeding Sprout (Unlocked at 3+ total plants/fauna planted) */}
          {(profile.totalPlantsPlanted ?? 0) >= 3 ? (
            <div className="min-w-[125px] p-4 bg-amber-50/50 rounded-2xl border border-amber-100 flex flex-col items-center gap-2 shadow-sm animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center border border-amber-200">
                <Sprout className="w-6 h-6 text-amber-600" />
              </div>
              <span className="font-display text-[11px] text-amber-600 font-bold text-center tracking-wide uppercase">
                Seeding Sprout
              </span>
              <span className="text-[8px] font-semibold text-amber-505 bg-white border border-amber-100 px-1.5 py-0.5 rounded">UNLOCKED</span>
            </div>
          ) : (
            <div className="min-w-[125px] p-4 bg-slate-50 border border-slate-100/80 flex flex-col items-center gap-2 opacity-40 grayscale">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <Sprout className="w-6 h-6 text-slate-400" />
              </div>
              <span className="font-display text-[11px] text-slate-400 text-center tracking-wide uppercase font-bold">
                Seeding Sprout
              </span>
              <span className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">LOCKED (3 PLANTED)</span>
            </div>
          )}

          {/* Badge 4: Cleansing Blade (Unlocked at 1+ boss weed defeated) */}
          {(profile.defeatedBossCount ?? 0) >= 1 ? (
            <div className="min-w-[125px] p-4 bg-[#FFF0E8] rounded-2xl border border-orange-200 flex flex-col items-center gap-2 shadow-sm animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center border border-orange-200">
                <Swords className="w-5 h-5 text-orange-600" />
              </div>
              <span className="font-display text-[11px] text-orange-700 font-bold text-center tracking-wide uppercase">
                Cleansing Blade
              </span>
              <span className="text-[8px] font-semibold text-orange-600 bg-white border border-orange-100 px-1.5 py-0.5 rounded">UNLOCKED</span>
            </div>
          ) : (
            <div className="min-w-[125px] p-4 bg-slate-50 border border-slate-100/80 flex flex-col items-center gap-2 opacity-40 grayscale">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <Swords className="w-5 h-5 text-slate-400" />
              </div>
              <span className="font-display text-[11px] text-slate-400 text-center tracking-wide uppercase font-bold">
                Cleansing Blade
              </span>
              <span className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">LOCKED (1 WEED)</span>
            </div>
          )}

          {/* Badge 5: Bibliophile Sage (Unlocked at 20+ pages read) */}
          {(profile.totalPagesRead ?? 0) >= 20 ? (
            <div className="min-w-[125px] p-4 bg-sky-50/50 rounded-2xl border border-sky-100 flex flex-col items-center gap-2 shadow-sm animate-fade-in">
              <div className="w-12 h-12 rounded-full bg-sky-100 flex items-center justify-center border border-sky-200">
                <BookOpen className="w-5 h-5 text-sky-600" />
              </div>
              <span className="font-display text-[11px] text-sky-700 font-bold text-center tracking-wide uppercase">
                Bibliophile Sage
              </span>
              <span className="text-[8px] font-semibold text-sky-600 bg-white border border-sky-100 px-1.5 py-0.5 rounded">UNLOCKED</span>
            </div>
          ) : (
            <div className="min-w-[125px] p-4 bg-slate-50 border border-slate-100/80 flex flex-col items-center gap-2 opacity-40 grayscale">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                <BookOpen className="w-5 h-5 text-slate-400" />
              </div>
              <span className="font-display text-[11px] text-slate-400 text-center tracking-wide uppercase font-bold">
                Bibliophile Sage
              </span>
              <span className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">LOCKED (20 PGS)</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
