import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Wand2, X, Palette, Calendar, Clock } from 'lucide-react';
import { ThemeConfig, CalendarConfig } from '../types';
import { generateThemeConfig, generateThemeImage } from '../services/geminiService';

interface CreatorToolsProps {
  currentTheme: ThemeConfig;
  onUpdateTheme: (theme: ThemeConfig) => void;
  onClose: () => void;
  calendarConfig?: Partial<CalendarConfig>;
  onUpdateConfig?: (config: Partial<CalendarConfig>) => void;
}

const CreatorTools: React.FC<CreatorToolsProps> = ({
  currentTheme,
  onUpdateTheme,
  onClose,
  calendarConfig,
  onUpdateConfig
}) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    try {
      // 1. Generate Colors & Fonts
      const { config, imagePrompt } = await generateThemeConfig(prompt);

      // Apply intermediate update (preserve existing title)
      const intermediateTheme = { ...currentTheme, ...config };
      onUpdateTheme(intermediateTheme);

      // 2. Generate Image
      const imageUrl = await generateThemeImage(imagePrompt);
      onUpdateTheme({ ...intermediateTheme, backgroundImageUrl: imageUrl });

    } catch (err) {
      setError("Oops! Gemini stumbled. Try a different prompt.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Get today's date in YYYY-MM-DD format for the date picker
  const today = new Date().toISOString().split('T')[0];
  const currentStartDate = calendarConfig?.startDate
    ? new Date(calendarConfig.startDate).toISOString().split('T')[0]
    : today;

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      className="fixed bottom-0 left-0 right-0 bg-white text-gray-900 rounded-t-2xl shadow-2xl z-50 max-h-[85vh] overflow-y-auto"
    >
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold font-sans flex items-center gap-2">
            <Palette className="w-5 h-5 text-purple-600" />
            Theme Studio
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Describe your vibe (AI Powered)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. 'Cozy cyberpunk christmas' or 'Neon beach party'"
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none text-gray-900 bg-white"
              onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
            />
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt}
              className="px-4 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg disabled:opacity-50 flex items-center gap-2"
            >
              {isGenerating ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Wand2 className="w-5 h-5" />
              )}
            </button>
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>

        {/* Time-Gating Settings */}
        {onUpdateConfig && (
          <div className="border-t border-gray-200 pt-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              Unlock Schedule
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-500 font-bold uppercase">Unlock Mode</label>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => onUpdateConfig({ timeGatingMode: 'all_available' })}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                      calendarConfig?.timeGatingMode !== 'true_advent'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    All Days Open
                  </button>
                  <button
                    onClick={() => onUpdateConfig({ timeGatingMode: 'true_advent' })}
                    className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                      calendarConfig?.timeGatingMode === 'true_advent'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    True Advent
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {calendarConfig?.timeGatingMode === 'true_advent'
                    ? 'Day 1 unlocks on start date, Day 2 the next day, etc.'
                    : 'All 24 days are available immediately.'}
                </p>
              </div>

              {calendarConfig?.timeGatingMode === 'true_advent' && (
                <div>
                  <label className="text-xs text-gray-500 font-bold uppercase flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Start Date (Day 1)
                  </label>
                  <input
                    type="date"
                    value={currentStartDate}
                    onChange={(e) => onUpdateConfig({ startDate: new Date(e.target.value).toISOString() })}
                    className="w-full mt-1 border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none text-gray-900 bg-white"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Day 24 will unlock on {new Date(new Date(currentStartDate).getTime() + 23 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="border-t border-gray-200 pt-6">
          <h3 className="font-semibold mb-3">Manual Tweaks</h3>
          <div className="grid grid-cols-2 gap-4">
             <div className="col-span-2">
                <label className="text-xs text-gray-500 font-bold uppercase">App Title</label>
                <input
                  type="text"
                  value={currentTheme.title || ''}
                  onChange={(e) => onUpdateTheme({...currentTheme, title: e.target.value})}
                  className="w-full mt-1 border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none text-gray-900 bg-white"
                  placeholder="Advent Calendar"
                />
             </div>
             <div>
                <label className="text-xs text-gray-500">Primary Color</label>
                <div className="flex items-center gap-2 mt-1">
                   <input type="color" value={currentTheme.primaryColor} onChange={(e) => onUpdateTheme({...currentTheme, primaryColor: e.target.value})} className="h-8 w-8 rounded overflow-hidden" />
                   <span className="text-xs font-mono">{currentTheme.primaryColor}</span>
                </div>
             </div>
             <div>
                <label className="text-xs text-gray-500">Window Color</label>
                <div className="flex items-center gap-2 mt-1">
                   <input type="color" value={currentTheme.secondaryColor} onChange={(e) => onUpdateTheme({...currentTheme, secondaryColor: e.target.value})} className="h-8 w-8 rounded overflow-hidden" />
                   <span className="text-xs font-mono">{currentTheme.secondaryColor}</span>
                </div>
             </div>
             <div>
                <label className="text-xs text-gray-500">Text Color</label>
                <div className="flex items-center gap-2 mt-1">
                   <input type="color" value={currentTheme.textColor} onChange={(e) => onUpdateTheme({...currentTheme, textColor: e.target.value})} className="h-8 w-8 rounded overflow-hidden" />
                   <span className="text-xs font-mono">{currentTheme.textColor}</span>
                </div>
             </div>
              <div>
                <label className="text-xs text-gray-500">Font</label>
                <div className="flex items-center gap-2 mt-1">
                   <select
                     value={currentTheme.fontFamily}
                     onChange={(e) => onUpdateTheme({...currentTheme, fontFamily: e.target.value as 'sans'|'serif'})}
                     className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-1"
                   >
                     <option value="sans">Modern (Sans)</option>
                     <option value="serif">Classic (Serif)</option>
                   </select>
                </div>
             </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default CreatorTools;
