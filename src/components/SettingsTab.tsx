import React, { useState } from 'react';
import { UserProfile } from '../types';
import { 
  Moon, 
  Grid, 
  RefreshCw, 
  Trash2, 
  ChevronRight,
  LogOut
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SettingsTabProps {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  onClearData: () => void;
  onSignOut: () => void;
  addToast: (msg: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
}

export default function SettingsTab({ 
  profile, 
  setProfile, 
  onClearData, 
  onSignOut,
  addToast,
  darkMode,
  setDarkMode
}: SettingsTabProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const toggleDarkMode = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    addToast(newVal ? "Dark Mode Activated" : "Light Mode Activated");
  };

  const toggleBentoLayout = () => {
    const updated = { ...profile, bentoLayout: !profile.bentoLayout };
    setProfile(updated);
    addToast(updated.bentoLayout ? "Bento Layout Configured" : "Classic Layout Configured");
  };

  const handleClear = () => {
    onClearData();
    setShowConfirm(false);
  };

  return (
    <div className="flex flex-col gap-5 pt-2 pb-10">
      <div className="flex flex-col">
        <h2 className="font-display text-2xl font-bold text-slate-900">Settings</h2>
        <p className="text-slate-500 text-sm font-body">Configure your botanical productivity environment.</p>
      </div>

      {/* Profile Card */}
      <div className="relative p-5 rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
        <div className="absolute inset-0 low-poly-bg opacity-15 pointer-events-none" />
        <div className="relative z-10 flex gap-4 items-center">
          {/* Avatar frame */}
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shadow-sm flex-shrink-0">
            <img 
              alt="Growth Pioneer Profile" 
              className="w-full h-full object-cover scale-[1.1]" 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuArE_8W3xedYC10eguvObZRPgsbCt_9uGm8u5OPuQ8222Ktcc_yXzicxCHncyFMnIWBXd9p5TvDx0bEUnmLGSl7ypX8ncraxHtcfSjdKTx9ndO9dQv5g3wgf1hihF0TvxwnryDx00qo3lFRZrPHKQyZfX_oIopQbM-HMi8u7WBGZ0e2ZhlatBaNWop8RCtpC6gxN08vkKfb9zETxh26pvhCgbouu1_pc_E1amxRZy-38hUntUjg3pao51RMx98sONUbRDE4J8du8k95"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="flex flex-col">
            <h3 className="font-display text-lg font-bold text-slate-900 tracking-wide leading-tight">
              {profile.name}
            </h3>
            <p className="font-label text-xs text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
              MEMBER SINCE {profile.memberSince}
            </p>
          </div>
        </div>

        {/* Streak progress in Card */}
        <div className="mt-5 relative z-10">
          <div className="flex justify-between items-center text-xs font-semibold text-indigo-600 mb-2 uppercase tracking-wider">
            <span>Daily Streak</span>
            <span>{profile.streak} Days</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${Math.min((profile.streak / 30) * 100, 100)}%` }}
              className="h-full bg-indigo-600 rounded-full"
            />
          </div>
        </div>
      </div>

      {/* Appearance Section */}
      <div className="flex flex-col gap-2">
        <h4 className="font-label text-xs font-bold uppercase tracking-widest text-slate-400 px-1.5 mb-1">Appearance</h4>
        
        {/* Dark Mode toggle item */}
        <div className="flex items-center justify-between p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50/50 flex items-center justify-center border border-indigo-100/50 text-indigo-500">
              <Moon className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold text-slate-800">Dark Mode</span>
            </div>
          </div>
          <button 
            onClick={toggleDarkMode}
            className={`w-14 h-8 rounded-full transition-all duration-200 relative flex items-center p-1 ${
              darkMode ? 'bg-indigo-600' : 'bg-slate-200'
            }`}
            id="dark-mode-switch"
          >
            <motion.div 
              layout 
              className="w-6 h-6 rounded-full bg-white shadow-sm"
              animate={{ x: darkMode ? 24 : 0 }}
            />
          </button>
        </div>

        {/* Bento Layout toggle item */}
        <button 
          onClick={toggleBentoLayout}
          className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl text-left active-press shadow-sm transition-all"
          id="bento-layout-btn"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50/50 flex items-center justify-center border border-indigo-100/50 text-indigo-500">
              <Grid className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold text-slate-800">Bento Layout</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-label text-[10px] font-bold uppercase text-indigo-600 bg-indigo-50 py-1 px-2.5 rounded-lg border border-indigo-100/80">
              {profile.bentoLayout ? 'BENTO' : 'CLASSIC'}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </div>
        </button>
      </div>

      {/* Account & Data Section */}
      <div className="flex flex-col gap-2">
        <h4 className="font-label text-xs font-bold uppercase tracking-widest text-slate-400 px-1.5 mb-1">Account & Data</h4>
        
        {/* Cloud Backup Item */}
        <div className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50/50 flex items-center justify-center border border-indigo-100/50 text-indigo-500">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold text-slate-800">Cloud Backup</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-label text-[10px] font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 py-1 px-3.5 rounded-lg border border-emerald-100">
              ACTIVE
            </span>
          </div>
        </div>

        {/* Clear All Data */}
        <button 
          onClick={() => setShowConfirm(true)}
          className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 hover:border-rose-200 rounded-xl text-left active-press shadow-sm transition-all group animate-fade-in"
          id="clear-data-btn"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-rose-50 flex items-center justify-center border border-rose-100/55 group-hover:bg-rose-100 transition-colors">
              <Trash2 className="w-5 h-5 text-rose-500" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold text-slate-700 hover:text-rose-600">Clear All Data</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>

        {/* Sign Out option */}
        <button 
          onClick={onSignOut}
          className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 rounded-xl text-left active-press shadow-sm transition-all group animate-fade-in"
          id="sign-out-btn"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center border border-slate-200 group-hover:bg-slate-100 transition-colors">
              <LogOut className="w-5 h-5 text-slate-500" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-semibold text-slate-600">Disconnect Sandbox</span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </button>
      </div>

      {/* About Box Info */}
      <div className="p-5 rounded-2xl border border-slate-100 bg-white shadow-sm flex flex-col gap-3">
        <h3 className="font-display text-base font-bold text-slate-800">About Brainwork</h3>
        <p className="text-slate-550 text-sm leading-relaxed font-body">
          Inspired by low-poly botanical geometry, Brainwork turns daily habits into a flourishing digital garden. Built for those who value mathematical precision and organic growth.
        </p>
        
        <div className="flex gap-2.5 mt-1">
          <span className="font-label text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 py-1 px-2.5 rounded-lg border border-indigo-100/50">
            V2.4.0
          </span>
          <span className="font-label text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 py-1 px-2.5 rounded-lg border border-indigo-100/50">
            OPEN SOURCE
          </span>
        </div>

        <div className="border-t border-slate-100 pt-3 mt-2 flex justify-between text-xs font-semibold text-slate-450 tracking-wider uppercase">
          <a href="#tos" className="hover:text-indigo-600 transition-colors underline decoration-slate-100">Terms of Service</a>
          <a href="#privacy" className="hover:text-indigo-600 transition-colors underline decoration-slate-100">Privacy Policy</a>
        </div>
      </div>

      {/* Clear Data Confirmation Dialog */}
      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl flex flex-col gap-4 animate-fade-in"
            >
              <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-full border border-rose-100 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="text-center">
                <h3 className="font-display text-base font-bold text-slate-900 uppercase tracking-wider mb-2">RESET ENTIRE GARDEN?</h3>
                <p className="font-body text-xs text-slate-500 leading-relaxed">
                  This action clears all local metrics, tracking categorizations, active level XP progress, and planted species. This cannot be undone.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3.5 mt-2.5">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="px-4 py-2.5 bg-slate-100 text-slate-700 font-display font-semibold text-sm rounded-xl active-press hover:bg-slate-200"
                >
                  ABORT
                </button>
                <button 
                  onClick={handleClear}
                  className="px-4 py-2.5 bg-rose-500 text-white font-display font-semibold text-sm rounded-xl active-press hover:bg-rose-600 shadow-sm"
                >
                  PURGE DATA
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
