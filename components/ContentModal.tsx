import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Play, Lock, Save, Check, Copy, Wand2, Image as ImageIcon, Loader, CreditCard, Shield } from 'lucide-react';
import { DayData, ThemeConfig, ContentType } from '../types';
import { analyzeLinkContent, generateBannerImage } from '../services/geminiService';
import confetti from 'canvas-confetti';

interface ContentModalProps {
  day: DayData | null;
  isOpen: boolean;
  onClose: () => void;
  isCreatorMode: boolean;
  onSave?: (updatedDay: DayData) => void;
  theme: ThemeConfig;
  onUnlock?: (dayId: number) => void;
  isLocked?: boolean;
  unlockDate?: Date;
}

const ContentModal: React.FC<ContentModalProps> = ({
  day, isOpen, onClose, isCreatorMode, onSave, theme, onUnlock, isLocked = false, unlockDate
}) => {
  // Local state for editing
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLink, setEditLink] = useState('');
  const [editType, setEditType] = useState<ContentType>('free');
  const [editBannerUrl, setEditBannerUrl] = useState('');
  
  // Loading states
  const [isAnalyzingLink, setIsAnalyzingLink] = useState(false);
  const [isGeneratingBanner, setIsGeneratingBanner] = useState(false);

  // Local state for fan interaction
  const [isWatchingAd, setIsWatchingAd] = useState(false);
  const [adProgress, setAdProgress] = useState(0);

  // Fake payment flow state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  useEffect(() => {
    if (day) {
      setEditTitle(day.title);
      setEditDesc(day.description);
      setEditLink(day.link);
      setEditType(day.contentType);
      setEditBannerUrl(day.bannerUrl || '');
    }
  }, [day]);

  // Celebration helper
  const triggerConfetti = () => {
    const end = Date.now() + 1000;
    const colors = [theme.primaryColor, theme.secondaryColor, '#ffffff'];

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: colors
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  useEffect(() => {
    let interval: any;
    if (isWatchingAd) {
      interval = setInterval(() => {
        setAdProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setIsWatchingAd(false);
            triggerConfetti();
            if(day && onUnlock) onUnlock(day.id);
            return 100;
          }
          return prev + 2; // ~3 seconds
        });
      }, 60);
    }
    return () => clearInterval(interval);
  }, [isWatchingAd, day, onUnlock]);

  const handleSave = () => {
    if (day && onSave) {
      onSave({
        ...day,
        title: editTitle,
        description: editDesc,
        link: editLink,
        contentType: editType,
        bannerUrl: editBannerUrl
      });
      onClose();
    }
  };

  const handleAutoFill = async () => {
    if (!editLink) return;
    setIsAnalyzingLink(true);
    try {
      const result = await analyzeLinkContent(editLink);
      if (result.title) setEditTitle(result.title);
      if (result.description) setEditDesc(result.description);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzingLink(false);
    }
  };

  const handleGenerateBanner = async () => {
    const prompt = editTitle + " " + editDesc;
    if (!prompt.trim()) return;
    
    setIsGeneratingBanner(true);
    try {
      const url = await generateBannerImage(prompt);
      setEditBannerUrl(url);
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingBanner(false);
    }
  };

  const handleFanAction = () => {
    if (!day || !day.link) return;

    if (day.isOpen) {
      window.open(day.link, '_blank');
      return;
    }

    if (day.contentType === 'free') {
       triggerConfetti();
       if(onUnlock) onUnlock(day.id);
    } else if (day.contentType === 'paid') {
       setShowPaymentModal(true);
    } else if (day.contentType === 'rewarded') {
       setIsWatchingAd(true);
       setAdProgress(0);
    }
  };

  const handleFakePayment = () => {
    setIsProcessingPayment(true);
    // Simulate payment processing
    setTimeout(() => {
      setIsProcessingPayment(false);
      setShowPaymentModal(false);
      triggerConfetti();
      if (day && onUnlock) onUnlock(day.id);
    }, 2000);
  };

  const btnStyle = { backgroundColor: theme.primaryColor, color: '#fff' };
  
  // Decide what image to show in header: edit preview, saved day url, or theme fallback
  const headerImage = isCreatorMode ? editBannerUrl : day?.bannerUrl;

  if (!isOpen || !day) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />
        
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
          style={{ fontFamily: theme.fontFamily === 'serif' ? 'serif' : 'sans-serif' }}
        >
          {/* Header Image or Color Block */}
          <div 
            className="h-32 w-full relative bg-cover bg-center transition-all duration-500" 
            style={{ 
              backgroundColor: theme.secondaryColor,
              backgroundImage: headerImage ? `url(${headerImage})` : undefined
            }}
          >
            <div className={`absolute inset-0 flex items-center justify-center flex-col text-white ${headerImage ? 'bg-black/30 backdrop-blur-[1px]' : ''}`}>
               <span className="text-4xl font-bold drop-shadow-md">Day {day.id}</span>
               {day.isOpen && !isCreatorMode && (
                 <motion.div 
                   initial={{ scale: 0, opacity: 0 }}
                   animate={{ scale: 1, opacity: 1 }}
                   className="mt-2 flex items-center gap-1 bg-green-500/90 text-white text-xs px-2 py-1 rounded-full font-bold shadow-sm opacity-100"
                 >
                   <Check size={12} /> UNLOCKED
                 </motion.div>
               )}
            </div>
            <button onClick={onClose} className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 text-white p-2 rounded-full transition-colors z-10">
              <X size={20} />
            </button>
          </div>

          <div className="p-6">
            {isCreatorMode ? (
              // --- CREATOR EDIT MODE ---
              <div className="space-y-5">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-bold text-gray-800">Edit Content</h3>
                  <div className="flex gap-2">
                    {(['free', 'paid', 'rewarded'] as ContentType[]).map(t => (
                      <button
                        key={t}
                        onClick={() => setEditType(t)}
                        className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${editType === t ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-400 border-gray-200'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Link Section with AI Auto-fill */}
                <div className="space-y-1">
                   <label className="text-xs font-bold text-gray-400 uppercase tracking-wide flex justify-between items-center">
                      Content Link
                      {editLink && (
                        <button 
                          onClick={handleAutoFill}
                          disabled={isAnalyzingLink}
                          className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 text-[10px] bg-indigo-50 px-2 py-1 rounded-full transition-colors"
                        >
                          {isAnalyzingLink ? <Loader size={10} className="animate-spin" /> : <Wand2 size={10} />}
                          Magic Auto-Fill
                        </button>
                      )}
                   </label>
                   <input
                     className="w-full border border-gray-200 rounded-lg p-2.5 text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-gray-900"
                     placeholder="https://..."
                     value={editLink}
                     onChange={e => setEditLink(e.target.value)}
                   />
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                     <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide">Title</label>
                     <input
                       className="w-full mt-1 border-b border-gray-300 focus:border-black outline-none py-1 bg-white font-medium text-gray-900 placeholder-gray-300"
                       placeholder="e.g. Secret Recipe"
                       value={editTitle}
                       onChange={e => setEditTitle(e.target.value)}
                     />
                  </div>
                  <div>
                     <label className="block text-xs font-bold text-gray-400 uppercase tracking-wide">Description</label>
                     <textarea
                       className="w-full mt-1 border border-gray-200 rounded-lg p-2 text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-black outline-none resize-none transition-all text-gray-900"
                       placeholder="What's behind this window?"
                       rows={2}
                       value={editDesc}
                       onChange={e => setEditDesc(e.target.value)}
                     />
                  </div>
                </div>

                {/* Banner Image Section */}
                <div className="space-y-1 pt-2 border-t border-gray-100">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wide flex justify-between items-center">
                      Banner Image
                      <button 
                        onClick={handleGenerateBanner}
                        disabled={isGeneratingBanner || (!editTitle && !editDesc)}
                        className="text-pink-600 hover:text-pink-800 flex items-center gap-1 text-[10px] bg-pink-50 px-2 py-1 rounded-full transition-colors disabled:opacity-50"
                      >
                         {isGeneratingBanner ? <Loader size={10} className="animate-spin" /> : <ImageIcon size={10} />}
                         Generate AI Banner
                      </button>
                    </label>
                    <div className="flex gap-2">
                      <input
                        className="flex-1 border border-gray-200 rounded-lg p-2.5 text-sm bg-gray-50 focus:bg-white focus:ring-2 focus:ring-pink-500 outline-none transition-all text-gray-900"
                        placeholder="Image URL..."
                        value={editBannerUrl}
                        onChange={e => setEditBannerUrl(e.target.value)}
                      />
                      {editBannerUrl && (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden border border-gray-200">
                           <img src={editBannerUrl} alt="preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                </div>

                <div className="pt-4 flex justify-end">
                   <button 
                     onClick={handleSave}
                     className="flex items-center gap-2 px-8 py-3 rounded-xl bg-black text-white font-bold hover:scale-105 transition-transform shadow-lg"
                   >
                     <Save size={18} /> Save Changes
                   </button>
                </div>
              </div>
            ) : (
              // --- FAN VIEW MODE ---
              <div className="text-center">
                 {isLocked && unlockDate ? (
                   // LOCKED STATE - Day not yet available
                   <div className="py-8 space-y-4">
                      <div className="flex justify-center">
                        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                          <Lock size={32} className="text-gray-400" />
                        </div>
                      </div>
                      <h2 className="text-xl font-bold text-gray-800">Not Yet Available</h2>
                      <p className="text-gray-500">
                        This day unlocks on{' '}
                        <span className="font-semibold text-gray-700">
                          {unlockDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                        </span>
                      </p>
                      <p className="text-xs text-gray-400 mt-4">
                        Come back then to reveal your surprise!
                      </p>
                   </div>
                 ) : isWatchingAd ? (
                   <div className="py-8">
                      <p className="text-sm text-gray-500 mb-4">Watching Advertisement...</p>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 transition-all duration-100" style={{ width: `${adProgress}%` }} />
                      </div>
                      <div className="mt-8 flex justify-center">
                        <Play size={48} className="text-gray-300 animate-pulse" />
                      </div>
                   </div>
                 ) : (
                   <div className="space-y-6">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">{day.title || `Day ${day.id} Surprise`}</h2>
                      <p className="text-gray-600 leading-relaxed">
                        {day.description || "The creator hasn't added a description yet, but it's sure to be good!"}
                      </p>
                    </div>

                    {day.isOpen ? (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-4"
                      >
                         <div className="bg-green-50 p-4 rounded-xl border border-green-100 text-left">
                            <div className="flex justify-between items-start mb-2">
                               <label className="text-xs font-bold text-green-700 uppercase tracking-wider flex items-center gap-1">
                                 <Check size={14} /> Link Unlocked
                               </label>
                            </div>
                            <div className="flex items-center gap-2">
                                <code className="flex-1 text-sm bg-white p-2.5 rounded-lg border border-gray-200 text-blue-600 truncate font-mono select-all">
                                    {day.link || "No link provided"}
                                </code>
                                <button 
                                    onClick={() => {
                                      if(day.link) navigator.clipboard.writeText(day.link);
                                    }}
                                    className="p-2.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg text-gray-500 transition-colors"
                                    title="Copy Link"
                                >
                                    <Copy size={16} />
                                </button>
                            </div>
                         </div>
                         
                         <button 
                            onClick={() => window.open(day.link, '_blank')}
                            disabled={!day.link}
                            className="w-full py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all text-white flex items-center justify-center gap-2"
                            style={btnStyle}
                         >
                            <ExternalLink size={20} />
                            Open Content
                         </button>
                      </motion.div>
                    ) : (
                      <div className="flex justify-center pt-2">
                        <button 
                          onClick={handleFanAction}
                          disabled={!day.link} 
                          className="flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          style={btnStyle}
                        >
                           {day.contentType === 'paid' && <Lock size={20} />}
                           {day.contentType === 'rewarded' && <Play size={20} />}
                           {day.contentType === 'free' && <ExternalLink size={20} />}
                           
                           {day.contentType === 'paid' ? 'Unlock for $0.99' : 
                            day.contentType === 'rewarded' ? 'Watch to Unlock' : 'Reveal Surprise'}
                        </button>
                      </div>
                    )}
                    
                    {!day.isOpen && day.contentType === 'rewarded' && (
                      <p className="text-xs text-gray-400">Support the creator by watching a short message.</p>
                    )}
                   </div>
                 )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Fake Payment Modal */}
        <AnimatePresence>
          {showPaymentModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-20 p-4"
              onClick={() => !isProcessingPayment && setShowPaymentModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl"
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <CreditCard className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Unlock Content</h3>
                  <p className="text-gray-500 text-sm mt-1">{day?.title || `Day ${day?.id} Surprise`}</p>
                </div>

                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-gray-600 text-sm">Content unlock</span>
                    <span className="font-bold text-gray-900">$0.99</span>
                  </div>
                  <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
                    <span className="font-semibold text-gray-900">Total</span>
                    <span className="text-xl font-bold text-gray-900">$0.99</span>
                  </div>
                </div>

                {/* Demo Card Display */}
                <div className="bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl p-4 mb-6 text-white">
                  <div className="flex justify-between items-start mb-6">
                    <span className="text-xs opacity-60">DEMO CARD</span>
                    <CreditCard className="w-6 h-6 opacity-60" />
                  </div>
                  <div className="font-mono text-lg tracking-wider mb-4">•••• •••• •••• 4242</div>
                  <div className="flex justify-between text-xs opacity-60">
                    <span>DEMO USER</span>
                    <span>12/25</span>
                  </div>
                </div>

                <button
                  onClick={handleFakePayment}
                  disabled={isProcessingPayment}
                  className="w-full py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all disabled:opacity-70 flex items-center justify-center gap-2"
                >
                  {isProcessingPayment ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5" />
                      Pay $0.99
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 mt-4 text-xs text-gray-400">
                  <Shield className="w-3 h-3" />
                  <span>Demo mode - no real charges</span>
                </div>

                {!isProcessingPayment && (
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="w-full mt-3 py-2 text-gray-500 text-sm hover:text-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AnimatePresence>
  );
};

export default ContentModal;