import React, { useState } from 'react';
import { UserProfile } from '../types';
import { LogIn, Sprout } from 'lucide-react';
import { motion } from 'motion/react';
import { auth, googleProvider } from '../lib/firebase';
import { signInWithPopup } from 'firebase/auth';
import { fetchUserProfile, saveUserProfile, savePlantsBatch, saveShopItemsBatch, saveBossState, saveTasksBatch } from '../lib/db';
import { DEFAULT_PROFILE, DEFAULT_PLANTS, DEFAULT_SHOP_ITEMS, DEFAULT_BOSS, DEFAULT_TASKS } from '../lib/firebaseMock';

interface AuthScreenProps {
  onSignIn: (profile: UserProfile) => void;
}

export default function AuthScreen({ onSignIn }: AuthScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // 1. Fetch user data from DB or init fresh defaults
      let userProfile = await fetchUserProfile(user.uid);
      if (!userProfile) {
        // First-time registration setup
        const now = new Date();
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const memberMonthYear = `${months[now.getMonth()]} ${now.getFullYear()}`;

        userProfile = {
          uid: user.uid,
          name: user.displayName || 'Growth Pioneer',
          memberSince: memberMonthYear,
          xp: 0, // starting XP from zero
          seeds: 0, // starting seeds from zero
          streak: 0,
          perfectDays: 0,
          isCloudBackupActive: true,
          bentoLayout: false,
        };

        // Initialize user data collections synchronously
        await saveUserProfile(user.uid, userProfile);
        await savePlantsBatch(user.uid, DEFAULT_PLANTS);
        await saveShopItemsBatch(user.uid, DEFAULT_SHOP_ITEMS);
        await saveBossState(user.uid, DEFAULT_BOSS);
        await saveTasksBatch(user.uid, DEFAULT_TASKS);
      }

      onSignIn(userProfile);
    } catch (error: any) {
      console.error('Sign-in Error:', error);
      // Fallback safely to sandbox offline simulated account
      onSignIn({
        uid: 'offline_user',
        name: 'Offline Explorer',
        memberSince: 'MAY 2026',
        xp: 0,  // set to zero
        seeds: 0, // set to zero
        streak: 0,
        perfectDays: 0,
        isCloudBackupActive: false,
        bentoLayout: false,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-6 text-center">
      {/* Background Graphic Pattern */}
      <div className="absolute inset-0 low-poly-bg opacity-15 pointer-events-none -z-10" />

      {/* Hero Badge */}
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-24 h-24 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shadow-sm mb-6 animate-pulse"
      >
        <Sprout className="w-12 h-12 text-indigo-600" />
      </motion.div>

      {/* Brand */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h1 className="font-display text-4xl font-bold text-slate-900 tracking-tight mb-2">Brainwork</h1>
        <p className="font-label text-xs uppercase tracking-widest text-indigo-600 font-semibold mb-6">
          Lvl 12 Botanical Guardian
        </p>
      </motion.div>

      {/* Description Card */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="bg-white border border-slate-150 rounded-2xl p-6 shadow-sm max-w-sm mb-8"
      >
        <p className="text-slate-500 text-sm leading-relaxed font-body">
          Inspired by low-poly botanical geometry, Brainwork turns daily habits into a flourishing digital garden. Built for those who value mathematical precision and organic growth.
        </p>
      </motion.div>

      {/* Authentication controls */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="w-full max-w-xs"
      >
        <button
          onClick={handleSignIn}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white font-display text-base font-semibold py-3.5 px-6 rounded-xl shadow-md active-press relative overflow-hidden"
          id="google-signin-btn"
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>CONNECTING SECURELY...</span>
            </div>
          ) : (
            <>
              <LogIn className="w-5 h-5 text-indigo-200" />
              <span>SIGN IN WITH GOOGLE</span>
            </>
          )}
        </button>

        <p className="text-[10px] text-slate-400 mt-4 font-label uppercase tracking-widest font-semibold">
          Secure Sandboxed OAuth Authentication
        </p>
      </motion.div>
    </div>
  );
}
