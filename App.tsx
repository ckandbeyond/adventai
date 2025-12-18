import React, { useState, useEffect, useMemo } from 'react';
import { Settings, User, Share2, Loader, Eye, EyeOff, Gift } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { DayData, ThemeConfig, CalendarConfig } from './types';
import { INITIAL_THEME, generateInitialDays } from './constants';
import DayWindow from './components/DayWindow';
import CreatorTools from './components/CreatorTools';
import ContentModal from './components/ContentModal';
import apiService from './services/apiService';

const App: React.FC = () => {
  // State
  const [mode, setMode] = useState<'creator' | 'fan'>('fan');
  const [theme, setTheme] = useState<ThemeConfig>(INITIAL_THEME);
  const [days, setDays] = useState<DayData[]>(generateInitialDays());
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [isCreatorToolsOpen, setIsCreatorToolsOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  // Share code state
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [isSharedCalendar, setIsSharedCalendar] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSharing, setIsSharing] = useState(false);
  const [availableDayIds, setAvailableDayIds] = useState<number[]>([]);
  const [calendarConfig, setCalendarConfig] = useState<CalendarConfig | null>(null);

  // Local config for creator (before sharing)
  const [localConfig, setLocalConfig] = useState<Partial<CalendarConfig>>({
    timeGatingMode: 'all_available',
    startDate: new Date().toISOString(),
  });

  // Preview mode for creators
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  // Calculate configured days count
  const configuredDaysCount = useMemo(() => {
    return days.filter(d => d.link && d.link.trim() !== '').length;
  }, [days]);

  // Calculate unlocked days count (for fan progress)
  const unlockedDaysCount = useMemo(() => {
    return days.filter(d => d.isOpen).length;
  }, [days]);

  // Load from URL path (/c/[code]) or LocalStorage on mount
  useEffect(() => {
    const loadCalendar = async () => {
      setIsLoading(true);

      // Check for /c/[shareCode] URL pattern
      const pathMatch = window.location.pathname.match(/^\/c\/([a-zA-Z0-9_-]+)$/);

      if (pathMatch) {
        const code = pathMatch[1];
        try {
          const calendar = await apiService.getCalendar(code);
          if (calendar) {
            setTheme(calendar.theme);
            setDays(calendar.days.map(d => ({ ...d, isOpen: false })));
            setShareCode(code);
            setIsSharedCalendar(true);
            setAvailableDayIds(calendar.meta.availableDayIds);
            setCalendarConfig(calendar.config);
          } else {
            console.error('Calendar not found');
            // Fall back to localStorage
            loadFromLocalStorage();
          }
        } catch (e) {
          console.error('Failed to load shared calendar:', e);
          loadFromLocalStorage();
        }
      } else {
        // Also support legacy ?data= format for backwards compatibility
        const params = new URLSearchParams(window.location.search);
        const sharedData = params.get('data');

        if (sharedData) {
          try {
            const decoded = JSON.parse(atob(sharedData));
            if (decoded.theme) setTheme(decoded.theme);
            if (decoded.days) {
              setDays(decoded.days.map((d: DayData) => ({ ...d, isOpen: false })));
            }
            window.history.replaceState({}, '', window.location.pathname);
          } catch (e) {
            console.error('Failed to parse shared data:', e);
            loadFromLocalStorage();
          }
        } else {
          loadFromLocalStorage();
        }
      }

      setIsLoading(false);
      setTimeout(() => setShowToast(true), 1000);
    };

    const loadFromLocalStorage = () => {
      const savedTheme = localStorage.getItem('advent_theme');
      const savedDays = localStorage.getItem('advent_days');
      const savedShareCode = localStorage.getItem('advent_share_code');
      if (savedTheme) setTheme(JSON.parse(savedTheme));
      if (savedDays) setDays(JSON.parse(savedDays));
      if (savedShareCode) setShareCode(savedShareCode);
    };

    loadCalendar();
  }, []);

  // Save to LocalStorage on change (only for creator's own calendar)
  useEffect(() => {
    if (!isSharedCalendar) {
      localStorage.setItem('advent_theme', JSON.stringify(theme));
    }
  }, [theme, isSharedCalendar]);

  useEffect(() => {
    if (!isSharedCalendar) {
      localStorage.setItem('advent_days', JSON.stringify(days));
    }
  }, [days, isSharedCalendar]);

  // Hide toast after a few seconds
  useEffect(() => {
    if (showToast && mode === 'fan') {
      const timer = setTimeout(() => setShowToast(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showToast, mode]);

  // Handlers
  const handleDayClick = (day: DayData) => {
    setSelectedDay(day);
  };

  const handleUpdateDay = (updatedDay: DayData) => {
    setDays(days.map(d => d.id === updatedDay.id ? updatedDay : d));
  };

  const handleUnlockDay = (dayId: number) => {
    const updatedDays = days.map(d => d.id === dayId ? { ...d, isOpen: true } : d);
    setDays(updatedDays);

    if (selectedDay && selectedDay.id === dayId) {
      setSelectedDay({ ...selectedDay, isOpen: true });
    }
  };

  const toggleMode = () => {
    setMode(prev => prev === 'creator' ? 'fan' : 'creator');
    setIsCreatorToolsOpen(false);
    if (mode === 'creator') setShowToast(true);
  };

  const handleUpdateConfig = (updates: Partial<CalendarConfig>) => {
    setLocalConfig(prev => ({ ...prev, ...updates }));
  };

  // Helper to calculate if a day is locked and when it unlocks
  const getDayLockInfo = (dayId: number) => {
    // Use calendarConfig for shared calendars, localConfig for creator's calendar
    const config = isSharedCalendar ? calendarConfig : localConfig;

    if (!config || config.timeGatingMode !== 'true_advent') {
      return { isLocked: false, unlockDate: undefined };
    }

    const startDate = new Date(config.startDate || new Date().toISOString());
    startDate.setHours(0, 0, 0, 0);

    const unlockDate = new Date(startDate);
    unlockDate.setDate(startDate.getDate() + (dayId - 1));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isLocked = unlockDate > today;

    return { isLocked, unlockDate };
  };

  const handleShare = async () => {
    setIsSharing(true);

    try {
      if (shareCode) {
        // Try to update existing calendar
        try {
          await apiService.updateCalendar(shareCode, { theme, days, config: localConfig });
          const shareUrl = `${window.location.origin}/c/${shareCode}`;
          await navigator.clipboard.writeText(shareUrl);
          setShareToast('Link updated and copied!');
        } catch (updateError) {
          // If update fails (calendar not found), create a new one
          console.log('Calendar not found, creating new one...');
          const result = await apiService.createCalendar(theme, days, localConfig);
          setShareCode(result.shareCode);
          localStorage.setItem('advent_share_code', result.shareCode);
          await navigator.clipboard.writeText(result.shareUrl);
          setShareToast('New link created and copied!');
        }
      } else {
        // Create new calendar
        const result = await apiService.createCalendar(theme, days, localConfig);
        setShareCode(result.shareCode);
        localStorage.setItem('advent_share_code', result.shareCode);
        await navigator.clipboard.writeText(result.shareUrl);
        setShareToast('Link created and copied!');
      }
    } catch (e) {
      console.error('Failed to share calendar:', e);
      setShareToast('Failed to create share link');
    } finally {
      setIsSharing(false);
      setTimeout(() => setShareToast(null), 3000);
    }
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gray-900">
        <div className="text-center text-white">
          <Loader className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p>Loading calendar...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 overflow-hidden transition-colors duration-500"
      style={{
        fontFamily: theme.fontFamily === 'serif' ? '"Playfair Display", serif' : '"Outfit", sans-serif',
        backgroundColor: '#1a1a1a',
        color: theme.textColor
      }}
    >
      {/* Dynamic Background */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat transition-all duration-1000"
        style={{
           backgroundImage: `url(${theme.backgroundImageUrl})`,
        }}
      />
      <div
        className="fixed inset-0 z-0 transition-opacity duration-500"
        style={{ backgroundColor: `rgba(0,0,0,${theme.backgroundOverlayOpacity})` }}
      />

      {/* Floating Snow Effect if festive */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-20 bg-[url('https://cdn.pixabay.com/photo/2016/12/18/13/45/snowflake-1915729_1280.png')] animate-snow bg-repeat bg-[length:400px_400px]" />

      {/* Sticky Header - Fixed at Top */}
      <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-4 py-4 bg-black/20 backdrop-blur-xl border-b border-white/10 shadow-sm transition-all duration-300">
          <div className="bg-black/30 backdrop-blur-md p-2 rounded-xl">
             <h1 className="text-xl font-bold tracking-wider text-white drop-shadow-lg">
               {theme.title || 'Advent Calendar'}
             </h1>
          </div>

          <div className="flex gap-2 items-center">
            {/* Fan Progress Badge */}
            {(mode === 'fan' || isSharedCalendar || isPreviewMode) && unlockedDaysCount > 0 && (
              <div className="flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3 py-2 rounded-xl text-white">
                <Gift size={16} className="text-yellow-300" />
                <span className="text-sm font-bold">{unlockedDaysCount}/24</span>
              </div>
            )}

            {!isSharedCalendar && (
              <button
                onClick={toggleMode}
                className={`p-3 rounded-full shadow-lg backdrop-blur-md transition-all ${mode === 'creator' ? 'bg-white text-black' : 'bg-black/40 text-white'}`}
              >
                 {mode === 'creator' ? <User size={20} /> : <Settings size={20} />}
              </button>
            )}
          </div>
      </header>

      {/* Main Content Container - Independent Scroll */}
      <div className="absolute inset-0 z-10 overflow-y-auto no-scrollbar pt-24 pb-8">
        <div className="container mx-auto max-w-lg px-4">

          {/* Introduction for Creators */}
          {mode === 'creator' && !isSharedCalendar && !isPreviewMode && (
            <div className="mb-8 bg-gradient-to-r from-purple-900/80 to-indigo-900/80 backdrop-blur-md p-6 rounded-2xl border border-purple-500/30 text-white shadow-xl">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-bold">Creator Dashboard</h2>
                  <p className="text-sm opacity-80 mt-1">Tap a window to add links. Use the wand to style with AI.</p>
                </div>
                {/* Progress Badge */}
                <div className="bg-white/20 backdrop-blur-sm px-3 py-2 rounded-xl text-center">
                  <div className="text-2xl font-bold">{configuredDaysCount}/24</div>
                  <div className="text-[10px] uppercase tracking-wider opacity-80">Days Set</div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all duration-500"
                    style={{ width: `${(configuredDaysCount / 24) * 100}%` }}
                  />
                </div>
                <p className="text-xs opacity-60 mt-1">
                  {configuredDaysCount === 24 ? 'All days configured!' :
                   configuredDaysCount === 0 ? 'Get started by tapping a day window' :
                   `${24 - configuredDaysCount} more days to go`}
                </p>
              </div>

              {shareCode && (
                <p className="text-xs opacity-60 mb-4">Share code: {shareCode}</p>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => setIsCreatorToolsOpen(true)}
                  className="flex-1 py-3 bg-white text-purple-900 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors text-sm"
                >
                  <Settings size={16} /> Theme
                </button>
                <button
                  onClick={() => setIsPreviewMode(true)}
                  className="py-3 px-4 bg-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-600 transition-colors text-sm"
                >
                  <Eye size={16} /> Preview
                </button>
                <button
                  onClick={handleShare}
                  disabled={isSharing}
                  className="py-3 px-4 bg-green-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-600 transition-colors disabled:opacity-50 text-sm"
                >
                  {isSharing ? (
                    <Loader size={16} className="animate-spin" />
                  ) : (
                    <Share2 size={16} />
                  )}
                  {shareCode ? 'Update' : 'Share'}
                </button>
              </div>
            </div>
          )}

          {/* Preview Mode Banner */}
          {mode === 'creator' && !isSharedCalendar && isPreviewMode && (
            <div className="mb-4 bg-indigo-600 text-white px-4 py-3 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye size={18} />
                <span className="font-semibold text-sm">Preview Mode</span>
                <span className="text-xs opacity-80">Viewing as a fan would see it</span>
              </div>
              <button
                onClick={() => setIsPreviewMode(false)}
                className="flex items-center gap-1 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              >
                <EyeOff size={14} /> Exit
              </button>
            </div>
          )}

          {/* Grid */}
          <motion.div
            className="grid grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ staggerChildren: 0.1 }}
          >
            {days.map((day) => {
              const lockInfo = getDayLockInfo(day.id);
              const effectiveCreatorMode = mode === 'creator' && !isSharedCalendar && !isPreviewMode;
              return (
                <DayWindow
                  key={day.id}
                  day={day}
                  theme={theme}
                  isCreatorMode={effectiveCreatorMode}
                  onOpen={handleDayClick}
                  onEdit={handleDayClick}
                  isLocked={lockInfo.isLocked}
                  unlockDate={lockInfo.unlockDate}
                />
              );
            })}
          </motion.div>

          {/* Spacer for bottom scrolling */}
          <div className="h-24" />
        </div>
      </div>

      {/* Fan Tutorial Toast */}
      <AnimatePresence>
        {mode === 'fan' && showToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed bottom-8 left-0 right-0 z-[60] flex justify-center pointer-events-none px-4"
          >
            <div className="bg-white/90 backdrop-blur-lg text-gray-900 px-6 py-4 rounded-2xl shadow-2xl border border-white/20 text-center max-w-sm">
               <p className="font-semibold text-sm">Welcome! ✨</p>
               <p className="text-xs text-gray-600 mt-1">Tap a window to reveal your daily surprise.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Share Toast */}
      <AnimatePresence>
        {shareToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed bottom-8 left-0 right-0 z-[60] flex justify-center pointer-events-none px-4"
          >
            <div className={`px-6 py-3 rounded-xl shadow-2xl flex items-center gap-2 ${shareToast.includes('Failed') ? 'bg-red-500' : 'bg-green-500'} text-white`}>
               <Share2 size={16} />
               <p className="font-semibold text-sm">{shareToast}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ContentModal
        day={selectedDay}
        isOpen={!!selectedDay}
        onClose={() => setSelectedDay(null)}
        isCreatorMode={mode === 'creator' && !isSharedCalendar && !isPreviewMode}
        onSave={handleUpdateDay}
        theme={theme}
        onUnlock={handleUnlockDay}
        isLocked={selectedDay ? getDayLockInfo(selectedDay.id).isLocked : false}
        unlockDate={selectedDay ? getDayLockInfo(selectedDay.id).unlockDate : undefined}
      />

      <AnimatePresence>
        {isCreatorToolsOpen && mode === 'creator' && !isSharedCalendar && (
          <CreatorTools
            currentTheme={theme}
            onUpdateTheme={setTheme}
            onClose={() => setIsCreatorToolsOpen(false)}
            calendarConfig={localConfig}
            onUpdateConfig={handleUpdateConfig}
          />
        )}
      </AnimatePresence>

    </div>
  );
};

export default App;
