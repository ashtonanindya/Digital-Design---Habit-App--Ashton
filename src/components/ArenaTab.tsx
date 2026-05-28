import React, { useState, useEffect } from 'react';
import { UserProfile, BossState, QuestTask, INVASIVE_PLANTS_IMAGES, INVASIVE_BOSS_TEMPLATES } from '../types';
import { 
  Skull, 
  Sparkles, 
  Camera, 
  Lock, 
  CheckCircle2, 
  ShieldAlert, 
  BookOpen, 
  Edit3,
  Flame,
  Zap,
  Swords,
  RefreshCw,
  Award,
  Search,
  UploadCloud,
  X,
  AlertCircle,
  TrendingUp,
  ChevronRight,
  Coins
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ArenaTabProps {
  profile: UserProfile;
  setProfile: (profile: UserProfile) => void;
  boss: BossState;
  setBoss: (boss: BossState) => void;
  tasks: QuestTask[];
  setTasks: (tasks: QuestTask[]) => void;
  addToast: (msg: string) => void;
}

export default function ArenaTab({
  profile,
  setProfile,
  boss,
  setBoss,
  tasks,
  setTasks,
  addToast,
}: ArenaTabProps) {
  // Arena State
  const [showArenaCheckModal, setShowArenaCheckModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState<any[]>([]);
  const [selectedBook, setSelectedBook] = useState<any | null>(null);
  const [loadingBooks, setLoadingBooks] = useState(false);

  // Camera Flow State
  const [activeCameraTarget, setActiveCameraTarget] = useState<'start' | 'end' | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Form Fields
  const [startingPage, setStartingPage] = useState<number | ''>('');
  const [endingPage, setEndingPage] = useState<number | ''>('');
  const [summaryText, setSummaryText] = useState('');
  const [startImage, setStartImage] = useState<string>('');
  const [endImage, setEndImage] = useState<string>('');

  // Combat State
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);
  const [inAuraStance, setInAuraStance] = useState(false);
  const [showDmgFloat, setShowDmgFloat] = useState(false);
  const [dmgAmount, setDmgAmount] = useState(15);
  const [bossDefeated, setBossDefeated] = useState(false);

  // 12-hour Cooldown ticking clock countdown state
  const [timeLeft, setTimeLeft] = useState<string>('');

  useEffect(() => {
    if (!boss.cooldownUntil) {
      setTimeLeft('');
      return;
    }
    const updateCountdown = () => {
      const remaining = boss.cooldownUntil! - Date.now();
      if (remaining <= 0) {
        setTimeLeft('');
        // If cooldown has finished, we can clear bossDefeated
        if (bossDefeated) {
          setBossDefeated(false);
        }
        return;
      }
      const h = Math.floor(remaining / (1000 * 60 * 60));
      const m = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((remaining % (1000 * 60)) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [boss.cooldownUntil, bossDefeated]);

  // Camera side-effects
  useEffect(() => {
    const videoElement = document.getElementById('camera-viewfinder') as HTMLVideoElement | null;
    if (videoElement && cameraStream) {
      videoElement.srcObject = cameraStream;
      videoElement.play().catch(err => console.error("Error starting camera feed:", err));
    }
  }, [cameraStream, activeCameraTarget]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const startCamera = async (target: 'start' | 'end') => {
    setActiveCameraTarget(target);
    setCameraError(null);
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      setCameraStream(stream);
      addToast(`📹 Active Camera scan triggered for your ${target === 'start' ? 'Starting' : 'Ending'} page.`);
    } catch (err: any) {
      console.error("Camera setup failed:", err);
      setCameraError("Camera access rejected or blocked. Please provide browser permission or use standard upload.");
      addToast("⚠️ Screen/Camera blocked by permissions.");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }
    setCameraStream(null);
    setActiveCameraTarget(null);
    setCameraError(null);
  };

  const capturePhoto = () => {
    const videoElement = document.getElementById('camera-viewfinder') as HTMLVideoElement | null;
    if (!videoElement) return;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoElement.videoWidth || 640;
      canvas.height = videoElement.videoHeight || 480;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/png');

        if (activeCameraTarget === 'start') {
          setStartImage(dataUrl);
        } else {
          setEndImage(dataUrl);
        }
        addToast(`📸 Captured live photo for ${activeCameraTarget === 'start' ? 'Starting' : 'Ending'} page successfully!`);
      }
    } catch (e) {
      console.error("Capture capturePhoto error:", e);
      addToast("❌ Failed to grab rendering canvas frame.");
    }
    stopCamera();
  };

  // Count sentences helper
  const getSentenceCount = (text: string) => {
    return text.trim().split(/[.!?]+/).filter((s) => s.trim().length > 4).length;
  };

  // Sync boss defeated status on reload
  useEffect(() => {
    if (boss.hp <= 0) {
      setBossDefeated(true);
    }
  }, [boss.hp]);

  // Public Book API Integration (Open Library)
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setBooks([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoadingBooks(true);
      try {
        const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=5`);
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        
        const formatted = (data.docs || []).map((doc: any) => ({
          id: doc.key,
          title: doc.title,
          author: doc.author_name ? doc.author_name.join(', ') : 'Unknown Author',
          pages: doc.number_of_pages_median || doc.numberOfPages || 300,
          cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null
        }));
        setBooks(formatted);
      } catch (e) {
        console.error('Book API Error:', e);
      } finally {
        setLoadingBooks(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Image upload base64 conversion handler
  const handleImageLoad = (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      addToast('⚠️ File is too large. Choose an image under 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        if (type === 'start') setStartImage(reader.result);
        else setEndImage(reader.result);
        addToast(`📸 Linked photo of ${type === 'start' ? 'Starting' : 'Ending'} page successfully!`);
      }
    };
    reader.readAsDataURL(file);
  };

  // Main Submit Verification handler
  const handleScanAndVerify = async () => {
    if (!selectedBook) {
      addToast('⚠️ Please select a book from the autocomplete list.');
      return;
    }

    const startNum = Number(startingPage);
    const endNum = Number(endingPage);

    if (isNaN(startNum) || startNum < 1) {
      addToast('⚠️ Starting Page must be a valid positive number.');
      return;
    }
    if (isNaN(endNum) || endNum <= startNum) {
      addToast('⚠️ Ending Page must be strictly greater than your Starting Page.');
      return;
    }

    // Client-side validation: exceed book pages check
    if (endNum > selectedBook.pages) {
      addToast(`⚠️ Validation Check: ${selectedBook.title} is only ${selectedBook.pages} pages. Ending Page cannot exceed this.`);
      return;
    }

    // Sentence count verification
    const sentenceCount = getSentenceCount(summaryText);
    if (sentenceCount < 2) {
      addToast('⚠️ Your summary report must consist of at least 2 sentences.');
      return;
    }

    setVerifying(true);
    setVerificationResult(null);
    addToast('📚 Connecting to Forest Archive... Processing pages and summary check.');

    try {
      const response = await fetch('/api/verify-arena-reading', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookTitle: selectedBook.title,
          startPage: startNum,
          endPage: endNum,
          summary: summaryText,
          startPageImage: startImage,
          endPageImage: endImage
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'AI verification failed');
      }

      if (data.approved) {
        // Calculate proportional rewards
        const pagesRead = endNum - startNum;
        const attackBoost = pagesRead * 2;
        const staminaBoost = pagesRead * 10;
        const goldBonus = pagesRead * 5;
        const xpBoost = pagesRead * 10 + 50;

        // Apply profile rewards
        const currentPower = profile.attackPower ?? 10;
        const currentStamina = profile.battleStamina ?? 100;

        const updatedProfile = {
          ...profile,
          xp: profile.xp + xpBoost,
          seeds: profile.seeds + goldBonus,
          attackPower: currentPower + attackBoost,
          battleStamina: currentStamina + staminaBoost,
          streak: profile.streak + 1,
          perfectDays: profile.perfectDays + 1
        };
        setProfile(updatedProfile);

        setVerificationResult({
          success: true,
          feedback: data.feedback,
          pagesMatched: data.pagesMatched,
          bookMatchesTitle: data.bookMatchesTitle,
          summaryIsVerified: data.summaryIsVerified,
          rewardDetails: {
            attack: attackBoost,
            stamina: staminaBoost,
            seeds: goldBonus,
            xp: xpBoost,
            pages: pagesRead
          }
        });

        setInAuraStance(true);
        addToast('✨ AI VERIFIED: Summary Approved! Your Battle Aura is glowing.');

        // Mark quest status
        const updatedTasks = tasks.map(t => {
          if (t.id === 1) return { ...t, status: 'completed' as const };
          if (t.id === 2) return { ...t, status: 'completed' as const };
          if (t.id === 3) return { ...t, status: 'completed' as const };
          return t;
        });
        setTasks(updatedTasks);

      } else {
        // Immersive failure state
        setVerificationResult({
          success: false,
          feedback: "The Guardian Stag couldn't verify your reading progress. Please ensure the page numbers are clear in your photos and your summary accurately reflects the pages read!",
          pagesMatched: data.pagesMatched,
          bookMatchesTitle: data.bookMatchesTitle,
          summaryIsVerified: data.summaryIsVerified
        });
        addToast('⚠️ The Guardian Stag requires a fuller, more authentic summary!');
      }

    } catch (err: any) {
      console.error(err);
      addToast(`❌ Verification error: ${err.message}`);
    } finally {
      setVerifying(false);
    }
  };

  // Perform strike action expending acquired power/stamina in combat mode
  const handleStrikeBoss = () => {
    const stamina = profile.battleStamina ?? 100;
    const basePower = profile.attackPower ?? 10;
    // Supercharge damage by 2x when in Battle Aura!
    const power = inAuraStance ? basePower * 2 : basePower;

    if (stamina < 15) {
      addToast('⚠️ Your Battle Stamina is too low! Connect a book summary to recharge, buy Stamina Elixirs in the Shop, or Pray to the Stag.');
      return;
    }

    // Deduct stamina and strike boss
    const nextStamina = Math.max(0, stamina - 15);
    const updatedProfile = {
      ...profile,
      battleStamina: nextStamina
    };
    setProfile(updatedProfile);

    // Inflict HP hit
    setDmgAmount(power);
    const nextHp = Math.max(0, boss.hp - power);

    setShowDmgFloat(true);
    setTimeout(() => setShowDmgFloat(false), 2000);

    if (inAuraStance) {
      // Notification removed by user request
    } else {
      // Notification removed by user request
    }

    if (nextHp <= 0) {
      setBossDefeated(true);
      setInAuraStance(false);
      const cooldownTime = Date.now() + 12 * 60 * 60 * 1000;
      setBoss({
        ...boss,
        hp: 0,
        cooldownUntil: cooldownTime
      });
      addToast(`🌿 Magnificent! The ${boss.name} has been completely routed! A 12-hour recovery cooldown has begun.`);
    } else {
      setBoss({ ...boss, hp: nextHp });
    }
  };

  const handleSummonNewBoss = () => {
    if (boss.cooldownUntil && boss.cooldownUntil > Date.now()) {
      const remainingMs = boss.cooldownUntil - Date.now();
      const hours = Math.floor(remainingMs / (1000 * 60 * 60));
      const minutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
      addToast(`⏳ Dynamic cooldown in effect! A new invasive plant may sprout in ${hours}h ${minutes}m.`);
      return;
    }
    const randomIndex = Math.floor(Math.random() * INVASIVE_BOSS_TEMPLATES.length);
    const template = INVASIVE_BOSS_TEMPLATES[randomIndex];
    setBoss({
      name: template.name,
      hp: template.maxHp,
      maxHp: template.maxHp,
      description: template.description,
      imageKey: template.imageKey
    });
    setBossDefeated(false);
    setVerificationResult(null);
    setInAuraStance(false);
    addToast(`👹 A fresh invasive plant (${template.name}) has sprouted! Cleanse the clearing!`);
  };

  const clearModalForm = () => {
    setShowArenaCheckModal(false);
    setSearchQuery('');
    setBooks([]);
    setSelectedBook(null);
    setStartingPage('');
    setEndingPage('');
    setSummaryText('');
    setStartImage('');
    setEndImage('');
    setVerificationResult(null);
  };

  return (
    <div className="flex flex-col gap-5 pt-2 pb-10">
      
      {/* Target Progress Bar Header */}
      <div className="flex flex-col gap-1.5 bg-[#FFFDF9] border border-indigo-100 p-4 rounded-2xl shadow-sm">
        <div className="flex justify-between items-center text-xs font-semibold uppercase tracking-wider text-[#4f46e5]">
          <span>Guardian Level Progress</span>
          <span>{profile.xp % 1000} / 1000 XP</span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-indigo-50 border border-indigo-100/40 overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(((profile.xp % 1000) / 1000) * 100, 100)}%` }}
            className="h-full bg-indigo-600 rounded-full"
          />
        </div>
        {/* Compact stats overview badge */}
        <div className="flex justify-between mt-3 font-display border-t border-slate-100 pt-2 text-xs">
          <span className="text-amber-700 font-bold flex items-center gap-1">
            ⚔️ Power: {profile.attackPower ?? 10} AP
          </span>
          <span className="text-indigo-600 font-bold flex items-center gap-1">
            ⚡ Stamina: {profile.battleStamina ?? 100} BS
          </span>
          <span className="text-emerald-700 font-bold flex items-center gap-1">
            🌱 Gold / Seeds: {profile.seeds}
          </span>
        </div>
      </div>

      {/* Invasive Weed Boss Container */}
      <div className="relative p-5 rounded-2xl border border-slate-100 bg-white overflow-hidden shadow-sm text-center flex flex-col items-center">
        <div className="absolute inset-0 low-poly-bg opacity-25 pointer-events-none" />
        
        {/* Floating animated damage text overlay */}
        <AnimatePresence>
          {showDmgFloat && (
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.8 }}
              animate={{ y: -40, opacity: 1, scale: 1.25 }}
              exit={{ opacity: 0 }}
              className="absolute z-30 font-display text-2xl text-rose-600 drop-shadow-sm font-extrabold bg-white border border-rose-100 py-1.5 px-4 rounded-xl shadow-lg"
            >
              -{dmgAmount} DMG!💥
            </motion.div>
          )}
        </AnimatePresence>

        {bossDefeated ? (
          <div className="py-6 flex flex-col items-center gap-4 z-10 w-full animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center border border-amber-200 animate-bounce">
              <Award className="w-9 h-9 text-amber-600" />
            </div>
            <div>
              <h3 className="font-display text-xl text-slate-900 font-bold">BOSS DEFEATED!</h3>
              <p className="font-body text-sm text-slate-500 leading-relaxed max-w-xs mx-auto mt-1">
                You successfully protected your botanical clearing from the {boss.name}. Re-summon a fresh fight after charging your stats!
              </p>
              {timeLeft && (
                <div className="mt-4 inline-flex flex-col items-center gap-1.5 px-4 py-2.5 bg-amber-55 border border-amber-200 rounded-xl max-w-xs mx-auto">
                  <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider">⏳ Cleansing Cooldown Active</span>
                  <span className="font-display text-lg font-black text-amber-900 leading-none">{timeLeft}</span>
                  <span className="text-[9px] text-amber-700/80 font-medium">Landscaping color restored during cooldown</span>
                </div>
              )}
            </div>
            <button 
              onClick={handleSummonNewBoss}
              disabled={!!timeLeft}
              className={`flex items-center gap-2 py-2.5 px-5 rounded-xl font-display text-xs font-bold shadow-md transition-all active-press ${
                timeLeft 
                  ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none' 
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-lg'
              }`}
              id="summon-boss-btn"
            >
              <RefreshCw className="w-4 h-4" />
              SUMMON FRESH CHALLENGE
            </button>
          </div>
        ) : (
          <div className="relative z-10 w-full flex flex-col items-center">
            {/* Boss Stats Header */}
            <div className="w-full flex justify-between items-center mb-3">
              <div className="flex items-center gap-1.5 text-rose-700 bg-rose-50 border border-rose-100 px-2.5 py-1 rounded-lg">
                <Skull className="w-4 h-4 font-bold" />
                <span className="font-display text-xs uppercase tracking-wide font-bold">{boss.name}</span>
              </div>
              <span className="font-label text-xs text-rose-600 font-bold bg-rose-50 border border-rose-100 inline-block py-0.5 px-2 rounded-md">
                HP {boss.hp} / {boss.maxHp}
              </span>
            </div>

            {/* Double Layer Custom Boss Health Slider */}
            <div className="w-full h-3 rounded-full bg-slate-100 border border-slate-200 overflow-hidden mb-5">
              <motion.div 
                animate={{ width: `${(boss.hp / boss.maxHp) * 100}%` }}
                className="h-full bg-rose-500 rounded-full transition-all duration-300"
              />
            </div>

            {/* Dynamic Interactive Invasive Plant Artwork */}
            <div className="relative w-36 h-36 bg-gradient-to-b from-indigo-50/70 to-indigo-100/30 rounded-2xl border border-indigo-100 flex items-center justify-center shadow-inner mb-4 hover:scale-105 transition-all overflow-hidden group">
              {boss.imageKey && INVASIVE_PLANTS_IMAGES[boss.imageKey] ? (
                <img 
                  src={INVASIVE_PLANTS_IMAGES[boss.imageKey]} 
                  alt={boss.name} 
                  className="w-full h-full object-cover rounded-2xl transition-transform duration-300 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <svg viewBox="0 0 64 64" className="w-16 h-16 text-indigo-600 stroke-2 fill-none stroke-current">
                  <path d="M12,48 L52,48 L44,28 L20,28 Z" fill="#ebbe90" stroke="#4f46e5" strokeWidth="3" />
                  <path d="M16,56 L48,56 L44,48 L20,48 Z" fill="#62431f" stroke="#4f46e5" strokeWidth="3" />
                  <path d="M32,28 C30,16 34,10 40,6" fill="none" stroke="#4f46e5" strokeWidth="3.5" />
                  <path d="M32,28 C38,20 28,14 26,4" fill="none" stroke="#4f46e5" strokeWidth="3.5" />
                  <path d="M26,16 L18,12" stroke="#4f46e5" strokeWidth="2.5" />
                  <path d="M38,18 L46,14" stroke="#4f46e5" strokeWidth="2.5" />
                  <polygon points="35,12 37,14 34,15" fill="#4f46e5" />
                  <polygon points="27,20 25,22 28,23" fill="#4f46e5" />
                </svg>
              )}
              {boss.description && (
                <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 backdrop-blur-xs py-1 px-2 text-[9px] text-[#FFECE3] font-medium leading-[1.1] transform translate-y-full group-hover:translate-y-0 transition-transform duration-200">
                  {boss.description}
                </div>
              )}
            </div>

            {/* Dual Stances and Action Controls */}
            <div className="w-full flex flex-col gap-3.5 mt-2">
              {/* Attack is ALWAYS available! */}
              <div className="w-full bg-slate-50 border border-slate-200/60 p-4 rounded-xl flex flex-col items-center gap-2.5 shadow-sm text-center">
                <div className="flex items-center gap-2 text-indigo-800">
                  <Swords className="w-5 h-5 text-indigo-600 animate-pulse" />
                  <span className="font-display text-xs font-bold uppercase tracking-wider">Guardian Combat: Ready</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-normal max-w-xs font-body">
                  Attack is always active! Strikes expend 15 Battle Stamina. Verification sets off a **2x Battle Aura critical boost**.
                </p>

                {inAuraStance && (
                  <motion.div 
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="w-full bg-[#FFFCE8] border border-amber-200 py-1.5 px-3 rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <Flame className="w-4 h-4 text-amber-500 animate-bounce" />
                    <span className="font-display text-[10px] font-extrabold text-amber-800 uppercase tracking-widest">
                      🔥 2x Battle Aura Active! (+{(profile.attackPower ?? 10) * 2} DMG)
                    </span>
                  </motion.div>
                )}

                <div className="flex gap-4 text-xs font-bold font-display text-slate-700 bg-white px-3 py-1 rounded-md border border-slate-100">
                  <span>Strike: {inAuraStance ? (profile.attackPower ?? 10) * 2 : (profile.attackPower ?? 10)} DMG</span>
                  <span>Energy: {profile.battleStamina ?? 100} BS</span>
                </div>

                <button
                  onClick={handleStrikeBoss}
                  disabled={bossDefeated}
                  className="w-full py-2.5 bg-[#4f46e5] hover:bg-[#4338ca] font-display font-black text-xs text-white rounded-lg active-press flex items-center justify-center gap-2 shadow-sm uppercase tracking-wider"
                  id="combat-strike-btn"
                >
                  <Swords className="w-4 h-4" />
                  UNLEASH GUARDIAN STRIKE (-15 Stamina)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Primary Action Button to Entry check */}
      <div className="w-full">
        <button
          onClick={() => setShowArenaCheckModal(true)}
          className="w-full py-4 px-6 bg-[#FAF0D7] hover:bg-[#F2E3C0] text-slate-800 border-2 border-[#D7C49E] rounded-2xl flex items-center justify-between font-display font-extrabold text-[#7D5A2B] group hover:scale-[1.01] transition-transform shadow-sm"
          id="open-entry-sheet-btn"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-[#B09A6A] flex items-center justify-center text-xl">
              📚
            </div>
            <div className="text-left">
              <span className="block text-xs uppercase tracking-wider font-bold opacity-75">Reading Portal</span>
              <span className="block font-bold text-sm">LOG READING & ENTER ARENA</span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 opacity-70 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Quest tracker and guides layout feedback */}
      <section className="flex flex-col gap-3">
        <h3 className="font-display text-sm font-bold text-slate-800 px-0.5 uppercase tracking-wider">
          Scholarly Pursuit Goals
        </h3>
        <div className="flex flex-col gap-2.5">
          {tasks.map(task => {
            const isCompleted = task.status === 'completed' || task.status === 'claimed';
            const QUEST_REWARDS: Record<number, number> = {
              1: 75,
              2: 100,
              3: 120,
            };
            return (
              <div 
                key={task.id}
                className={`flex gap-3.5 p-3.5 rounded-xl border items-center justify-between ${
                  isCompleted 
                    ? 'bg-slate-50 border-slate-100 text-slate-400' 
                    : 'bg-indigo-50/30 border-indigo-100 text-slate-700'
                }`}
              >
                <div className="flex gap-3.5 items-start">
                  <div className="mt-0.5">
                    {task.status === 'claimed' ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-slate-400" />
                    ) : task.status === 'completed' ? (
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 animate-pulse" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-indigo-500 flex items-center justify-center text-[8px] font-bold text-indigo-600">
                        {task.id}
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className={`text-xs font-bold leading-tight ${task.status === 'claimed' ? 'line-through opacity-60' : ''}`}>
                      {task.text}
                    </h4>
                    <p className="text-[10px] text-slate-400 font-body leading-relaxed mt-1">
                      {task.description}
                    </p>
                  </div>
                </div>

                {task.status === 'completed' && (
                  <button
                    onClick={() => {
                      const reward = QUEST_REWARDS[task.id] || 50;
                      setProfile({
                        ...profile,
                        seeds: profile.seeds + reward
                      });
                      const updatedTasks = tasks.map(t => t.id === task.id ? { ...t, status: 'claimed' as const } : t);
                      setTasks(updatedTasks);
                      addToast(`🎁 Scholarly Quest Claimed! Awarded +${reward} extra Gold Seeds!`);
                    }}
                    className="flex-shrink-0 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 active:scale-95 text-white text-[9px] font-black tracking-wider uppercase py-1.5 px-3 rounded-lg shadow-sm border border-emerald-400 active-press transition-all cursor-pointer"
                  >
                    CLAIM (+{QUEST_REWARDS[task.id]} G)
                  </button>
                )}

                {task.status === 'claimed' && (
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    🟢 CLAIMED
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Immersive Arena entry slider side sheet */}
      <AnimatePresence>
        {showArenaCheckModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#FFFDF9] border border-[#E9E4DB] max-w-lg w-full rounded-2xl shadow-2xl p-5 md:p-6 max-h-[90vh] overflow-y-auto flex flex-col gap-5 text-slate-800 relative select-none font-body border-2 border-indigo-100/40"
            >
              <div className="flex items-center justify-between pb-3.5 border-b border-[#E9E4DB]">
                <div className="flex items-center gap-2.5 text-indigo-700">
                  <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-100">
                    <BookOpen className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-black uppercase tracking-wide">Arena Entry Reading Check</h3>
                    <p className="text-[10.5px] text-slate-400 font-body font-medium">Verify your progress to charge your guardian stats</p>
                  </div>
                </div>
                <button 
                  onClick={clearModalForm}
                  className="p-1.5 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200 transition-colors"
                >
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>

              {/* Book Autocomplete Search panel */}
              <div className="flex flex-col gap-2">
                <label className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                  🔍 What book are you reading today?
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (selectedBook) setSelectedBook(null); // release metadata selection if editing
                    }}
                    placeholder="Search by title, author, or publisher..."
                    className="w-full p-3 pl-10 font-body text-sm bg-white border border-[#D7D2C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-100 text-slate-800 transition-shadow shadow-inner"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                </div>

                {/* Dropdown Suggestions */}
                {loadingBooks && (
                  <div className="text-xs text-indigo-500 font-bold px-1.5 py-2 flex items-center gap-2 animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Querying the national archives...
                  </div>
                )}

                {books.length > 0 && !selectedBook && (
                  <motion.div 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-[#D7D2C7] rounded-xl bg-white max-h-48 overflow-y-auto shadow-lg divide-y divide-[#E9E4DB]"
                  >
                    {books.map((book) => (
                      <div
                        key={book.id}
                        onClick={() => {
                          setSelectedBook(book);
                          setSearchQuery(book.title);
                          setBooks([]);
                        }}
                        className="p-3 hover:bg-indigo-50/50 cursor-pointer flex items-center gap-3Transition"
                      >
                        {book.cover ? (
                          <img 
                            alt={book.title} 
                            src={book.cover} 
                            className="w-8 h-10 object-cover rounded shadow-sm border border-slate-100" 
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-8 h-10 bg-slate-50 border border-slate-200 text-slate-400 text-[10px] rounded flex items-center justify-center font-bold">
                            N/A
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="font-display text-xs font-bold text-slate-800 leading-tight">{book.title}</p>
                          <p className="text-[10px] text-slate-400 font-body">{book.author}</p>
                        </div>
                        <span className="font-label text-[9px] font-bold text-slate-500 bg-slate-100 py-0.5 px-2 rounded-full">
                          {book.pages} pages
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}

                {/* Selected Book Metadata indicator */}
                {selectedBook && (
                  <motion.div 
                    initial={{ scale: 0.98, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="p-3.5 rounded-xl bg-slate-100/60 border border-slate-200 flex items-center gap-3"
                  >
                    {selectedBook.cover ? (
                      <img 
                        alt={selectedBook.title} 
                        src={selectedBook.cover} 
                        className="w-10 h-13 object-cover rounded-md shadow-sm border border-slate-100 bg-white" 
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-10 h-13 bg-slate-100 border border-slate-200 text-slate-400 rounded-md flex items-center justify-center font-bold text-xs uppercase shadow-inner">
                        Cover
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-xs font-black text-indigo-700 truncate">{selectedBook.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">{selectedBook.author}</p>
                      <span className="inline-block font-label text-[9.5px] font-extrabold text-[#7D5A2B] bg-[#FFF2E0] border border-[#E9D9BF] mt-1 px-2 py-0.5 rounded-md">
                        📚 Maximum Reading Capacity: {selectedBook.pages} pg
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Page inputs grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                    Starting Page
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={startingPage}
                    onChange={(e) => setStartingPage(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-2.5 font-mono text-xs bg-white border border-[#D7D2C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    placeholder="e.g. 15"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                    Ending Page {selectedBook && `(Max: ${selectedBook.pages})`}
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={endingPage}
                    onChange={(e) => setEndingPage(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full p-2.5 font-mono text-xs bg-white border border-[#D7D2C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    placeholder="e.g. 25"
                  />
                </div>
              </div>

              {/* Written Summary textarea component */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                    Write a short summary of what you read (minimum 2 sentences):
                  </label>
                  <span className={`font-label text-[10px] font-extrabold px-2 py-0.5 rounded ${
                    getSentenceCount(summaryText) >= 2 ? 'text-emerald-700 bg-emerald-50' : 'text-slate-400 bg-slate-50'
                  }`}>
                    {getSentenceCount(summaryText)} / 2 sentences
                  </span>
                </div>
                <textarea
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  placeholder="I finished reading chapters 4 to 5. The characters traveled deep within the magical ruins and uncovered the Guardian stag core..."
                  rows={3}
                  className="w-full p-3 font-body text-xs bg-white border border-[#D7D2C7] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 text-slate-800 leading-relaxed shadow-inner"
                  required
                />
              </div>

              {/* Snapshot upload elements */}
              <div className="flex flex-col gap-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
                  📸 Physical Book Verification Captures
                </span>

                {/* Live Camera Viewfinder Panel inside modal layout */}
                {activeCameraTarget && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/40 flex flex-col gap-3 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xs font-bold text-indigo-800 uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                        <Camera className="w-4 h-4 text-indigo-600" />
                        Live Scan Viewport: {activeCameraTarget === 'start' ? 'Starting Page' : 'Ending Page'}
                      </span>
                      <button 
                        type="button"
                        onClick={stopCamera}
                        className="p-1 rounded-lg hover:bg-slate-200 transition-colors bg-white border border-slate-200"
                      >
                        <X className="w-4 h-4 text-slate-500" />
                      </button>
                    </div>

                    {cameraError ? (
                      <div className="text-xs text-[#b45309] bg-amber-50 border border-amber-100 p-3 rounded-lg flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{cameraError}</span>
                      </div>
                    ) : (
                      <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-slate-700 shadow-inner flex items-center justify-center">
                        <video 
                          id="camera-viewfinder"
                          autoPlay 
                          playsInline 
                          muted 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-3 flex justify-center">
                          <button
                            type="button"
                            onClick={capturePhoto}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-display text-xs font-extrabold rounded-lg shadow-lg active-press flex items-center gap-1.5 uppercase border border-indigo-400"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            Take Snapshot Proof
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {/* Photo of Starting page */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-0.5">Starting Page Photo</span>
                    <label className="relative p-3 rounded-xl border-2 border-dashed border-[#D7D2C7] hover:border-indigo-500 bg-white/50 hover:bg-white flex flex-col items-center justify-center text-center cursor-pointer min-h-[90px] transition-all">
                      {startImage ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                          <img 
                            alt="Starting page check" 
                            src={startImage} 
                            className="w-16 h-12 object-cover rounded-md shadow border border-slate-200 bg-white" 
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setStartImage('');
                            }}
                            className="absolute -top-1 right-2 p-1 rounded-full bg-rose-50 border border-rose-100 shadow hover:bg-rose-100 transition-colors"
                          >
                            <X className="w-3 h-3 text-rose-500" />
                          </button>
                          <span className="text-[8px] font-bold text-emerald-600 mt-1 uppercase tracking-wider">Proof Configured</span>
                        </div>
                      ) : (
                        <>
                          <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                          <span className="text-[10px] font-bold text-slate-700">Starting Page</span>
                          <span className="text-[7.5px] text-slate-400 uppercase tracking-widest mt-0.5">JPG, PNG under 8MB</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageLoad(e, 'start')}
                        className="hidden"
                      />
                    </label>
                    {!startImage && (
                      <button
                        type="button"
                        onClick={() => startCamera('start')}
                        className="py-1.5 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 hover:border-indigo-200 text-indigo-700 font-display text-[9.5px] font-extrabold rounded-lg flex items-center justify-center gap-1 uppercase transition-all"
                      >
                        <Camera className="w-3 h-3 text-indigo-600" />
                        Snap with Camera
                      </button>
                    )}
                  </div>

                  {/* Photo of Ending page */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-0.5">Ending Page Photo</span>
                    <label className="relative p-3 rounded-xl border-2 border-dashed border-[#D7D2C7] hover:border-indigo-500 bg-white/50 hover:bg-white flex flex-col items-center justify-center text-center cursor-pointer min-h-[90px] transition-all">
                      {endImage ? (
                        <div className="relative w-full h-full flex flex-col items-center justify-center">
                          <img 
                            alt="Ending page check" 
                            src={endImage} 
                            className="w-16 h-12 object-cover rounded-md shadow border border-slate-200 bg-white" 
                            referrerPolicy="no-referrer"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setEndImage('');
                            }}
                            className="absolute -top-1 right-2 p-1 rounded-full bg-rose-50 border border-rose-100 shadow hover:bg-rose-100 transition-colors"
                          >
                            <X className="w-3 h-3 text-rose-500" />
                          </button>
                          <span className="text-[8px] font-bold text-emerald-600 mt-1 uppercase tracking-wider">Proof Configured</span>
                        </div>
                      ) : (
                        <>
                          <UploadCloud className="w-5 h-5 text-slate-400 mb-1" />
                          <span className="text-[10px] font-bold text-slate-700">Ending Page</span>
                          <span className="text-[7.5px] text-slate-400 uppercase tracking-widest mt-0.5">JPG, PNG under 8MB</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageLoad(e, 'end')}
                        className="hidden"
                      />
                    </label>
                    {!endImage && (
                      <button
                        type="button"
                        onClick={() => startCamera('end')}
                        className="py-1.5 bg-indigo-50/50 hover:bg-indigo-50 border border-indigo-100 hover:border-indigo-200 text-indigo-700 font-display text-[9.5px] font-extrabold rounded-lg flex items-center justify-center gap-1 uppercase transition-all"
                      >
                        <Camera className="w-3 h-3 text-indigo-600" />
                        Snap with Camera
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Immersive verification result widget display */}
              {verificationResult && (
                <motion.div 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-xl border ${
                    verificationResult.success 
                      ? 'bg-emerald-50/50 border-emerald-100 text-emerald-800' 
                      : 'bg-rose-50/60 border-rose-100 text-rose-800'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    {verificationResult.success ? (
                      <div className="flex items-center gap-1.5 py-0.5 px-2 rounded-md bg-emerald-600 text-white font-display text-[9px] font-bold uppercase tracking-widest bg-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        AI VERIFIED: Summary Approved
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 py-0.5 px-2 rounded-md bg-rose-600 text-white font-display text-[9px] font-bold uppercase tracking-widest">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Verification Failed
                      </div>
                    )}
                  </div>
                  
                  {/* Detailed criteria checklist feedback */}
                  <div className="flex flex-col gap-1.5 border-b border-dashed border-slate-200 pb-2.5 mb-2.5 text-xs font-semibold">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span>Page Number Check: {verificationResult.pagesMatched ? '✅ Verified Corner Numbers' : '⚠️ Match failure'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span>Book Authenticity: {verificationResult.bookMatchesTitle ? '✅ Aligns with Selected Book' : '⚠️ Content mismatch'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-slate-300" />
                      <span>Summary Content: {verificationResult.summaryIsVerified ? '✅ Approved Accuracy' : '⚠️ Short text warnings'}</span>
                    </div>
                  </div>

                  <p className="font-body text-xs leading-relaxed italic pr-0.5 text-slate-600">
                    "{verificationResult.feedback}"
                  </p>

                  {/* Render rewards list on approval success */}
                  {verificationResult.success && verificationResult.rewardDetails && (
                    <div className="mt-3.5 pt-3.5 border-t border-dashed border-[#D2EAD0] grid grid-cols-2 gap-3 text-center">
                      <div className="bg-white/80 p-2.5 rounded-lg border border-[#D2EAD0]">
                        <span className="block text-[8px] text-emerald-600 font-bold uppercase tracking-widest">Combat Power Gained</span>
                        <span className="font-display text-sm font-extrabold text-[#7D5A2B] mt-0.5 block">
                          ⚔️ +{verificationResult.rewardDetails.attack} AP
                        </span>
                      </div>
                      <div className="bg-white/80 p-2.5 rounded-lg border border-[#D2EAD0]">
                        <span className="block text-[8px] text-emerald-600 font-bold uppercase tracking-widest">Stamina Recovered</span>
                        <span className="font-display text-sm font-extrabold text-indigo-700 mt-0.5 block">
                          ⚡ +{verificationResult.rewardDetails.stamina} BS
                        </span>
                      </div>
                      <div className="bg-white/80 p-2.5 rounded-lg border border-[#D2EAD0] col-span-2 flex items-center justify-around">
                        <span className="font-label text-xs font-bold text-amber-600">
                          🎓 Level XP Boost: +{verificationResult.rewardDetails.xp} XP
                        </span>
                        <span className="font-label text-xs font-bold text-emerald-700">
                          🪙 Gold Coins Bonus: +{verificationResult.rewardDetails.seeds} Gold
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Action verification buttons */}
              <div className="flex gap-3 justify-end mt-4 border-t border-[#E9E4DB] pt-4">
                <button
                  type="button"
                  onClick={clearModalForm}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-display text-xs font-bold transition-all uppercase"
                >
                  Close Panel
                </button>
                <button
                  onClick={handleScanAndVerify}
                  disabled={verifying}
                  className={`px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-display text-xs font-extrabold rounded-xl shadow-md active-press flex items-center gap-2 uppercase tracking-wide transition-all ${
                    verifying ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  id="submit-arena-check-btn"
                >
                  {verifying ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Scanning Base64 Photos...
                    </>
                  ) : (
                    <>
                      <Swords className="w-4 h-4" />
                      Scan, Verify & Enter Arena
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic tactile Level Up Bypass button at the bottom of the home / combat dashboard */}
      <div className="mt-8 pt-4 border-t border-indigo-100/60 flex flex-col items-center justify-center gap-2">
        <div className="text-center">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">🛠️ Development Sandbox Bypass</p>
          <p className="text-[9px] text-slate-500 max-w-xs mt-0.5">Skip reading verifications, immediately leap level milestones, and unlock advanced companions and garden floors!</p>
        </div>
        
        <button
          onClick={() => {
            const currentLvl = Math.floor(profile.xp / 1000);
            const nextLvl = currentLvl + 1;
            const neededXp = nextLvl * 1000;
            
            setProfile({
              ...profile,
              xp: neededXp
            });
            addToast(`⭐ LEVEL UP BYPASS ACTIVATED! Advanced from Lvl ${currentLvl} ➡️ Lvl ${nextLvl}! (${neededXp} XP)`);
          }}
          className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-white font-display text-xs font-black py-3 px-6 rounded-2xl shadow-md hover:shadow-lg active-press transition-all w-full justify-center"
          id="level-up-bypass-btn"
        >
          <Sparkles className="w-4 h-4 text-white fill-white/20 animate-spin" />
          <span>INSTANT LEVEL UP (BYPASS XP REQUIREMENTS)</span>
        </button>

        <div className="grid grid-cols-2 gap-2.5 w-full mt-1">
          <button
            onClick={() => {
              setProfile({
                ...profile,
                seeds: (profile.seeds ?? 0) + 200
              });
              // Notification removed by user request
            }}
            className="flex items-center justify-center gap-1.5 bg-[#FAF6EE] hover:bg-amber-50/50 text-slate-800 border border-amber-200/50 font-display text-[10px] font-bold py-2 px-3 rounded-xl shadow-xs active-press transition-all cursor-pointer"
          >
            <Coins className="w-3.5 h-3.5 text-amber-600 fill-amber-500/10" />
            <span>GIVE 200 SEEDS</span>
          </button>
          
          <button
            onClick={() => {
              setProfile({
                ...profile,
                battleStamina: (profile.battleStamina ?? 0) + 200
              });
              // Notification removed by user request
            }}
            className="flex items-center justify-center gap-1.5 bg-[#FAF6EE] hover:bg-orange-50/50 text-slate-800 border border-orange-200/50 font-display text-[10px] font-bold py-2 px-3 rounded-xl shadow-xs active-press transition-all cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#E6915B] fill-[#E6915B]/10" />
            <span>GIVE 200 STAMINA</span>
          </button>
        </div>
      </div>

    </div>
  );
}
