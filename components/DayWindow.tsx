import React from 'react';
import { motion } from 'framer-motion';
import { DayData, ThemeConfig } from '../types';
import { Lock, Check, Clock, Gift, Play, DollarSign } from 'lucide-react';

interface DayWindowProps {
  day: DayData;
  theme: ThemeConfig;
  isCreatorMode: boolean;
  onOpen: (day: DayData) => void;
  onEdit?: (day: DayData) => void;
  isLocked?: boolean;
  unlockDate?: Date;
}

const DayWindow: React.FC<DayWindowProps> = ({
  day,
  theme,
  isCreatorMode,
  onOpen,
  onEdit,
  isLocked = false,
  unlockDate
}) => {

  const handleClick = () => {
    if (isLocked && !isCreatorMode) {
      // Don't allow clicking locked days in fan mode
      return;
    }
    if (isCreatorMode && onEdit) {
      onEdit(day);
    } else {
      onOpen(day);
    }
  };

  // Format unlock date for display
  const formatUnlockDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getIcon = () => {
    // Time-locked icon
    if (isLocked && !isCreatorMode) {
      return <Clock className="w-5 h-5 opacity-70" />;
    }

    // Content type icons for fan view
    if (!isCreatorMode) {
      switch (day.contentType) {
        case 'paid':
          return (
            <div className="flex items-center gap-0.5">
              <DollarSign className="w-4 h-4 opacity-70" />
            </div>
          );
        case 'rewarded':
          return <Play className="w-5 h-5 opacity-70" />;
        case 'free':
        default:
          return <Gift className="w-5 h-5 opacity-70" />;
      }
    }

    return <Lock className="w-5 h-5 opacity-70" />;
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: isLocked && !isCreatorMode ? 1 : 1.05 }}
      whileTap={{ scale: isLocked && !isCreatorMode ? 1 : 0.95 }}
      onClick={handleClick}
      className={`relative aspect-square select-none ${isLocked && !isCreatorMode ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      style={{
        fontFamily: theme.fontFamily === 'serif' ? '"Playfair Display", serif' : '"Outfit", sans-serif',
        opacity: isLocked && !isCreatorMode ? 0.5 : 1,
      }}
    >
      <div className="absolute inset-0 rounded-xl overflow-hidden shadow-lg border border-white/20 backdrop-blur-sm transition-all duration-300">
        
        {/* The Back (Revealed Content State - visually behind) */}
        <div 
           className="absolute inset-0 flex items-center justify-center p-2 text-center"
           style={{ backgroundColor: 'rgba(255,255,255,0.9)' }}
        >
          {day.isOpen ? (
             <div className="flex flex-col items-center gap-1">
                <Check className="text-green-600 w-8 h-8" />
                <span className="text-xs font-bold text-gray-800 line-clamp-2">{day.title || "Opened"}</span>
             </div>
          ) : (
             <div className="w-full h-full bg-black/10" /> 
          )}
        </div>

        {/* The Front (Door) */}
        <motion.div
          className="absolute inset-0 flex flex-col items-center justify-center rounded-xl z-10"
          initial={false}
          animate={{ 
            rotateY: day.isOpen ? -110 : 0,
            transformOrigin: "left"
          }}
          transition={{ type: "spring", stiffness: 100, damping: 15 }}
          style={{ 
            backgroundColor: theme.secondaryColor,
            color: theme.textColor,
            // Simple texture overlay
            backgroundImage: `linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.05) 100%)`
          }}
        >
          <span className="text-3xl font-bold drop-shadow-md">{day.id}</span>
          
          {/* Creator Badge or Type Icon */}
          <div className="absolute bottom-2 right-2">
            {isCreatorMode ? (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${day.link ? 'bg-green-500/80 text-white' : 'bg-red-500/80 text-white'}`}>
                {day.link ? 'Linked' : 'Empty'}
              </span>
            ) : (
               getIcon()
            )}
          </div>

          {/* Unlock date for locked days */}
          {isLocked && !isCreatorMode && unlockDate && (
            <div className="absolute bottom-1 left-1 right-1 text-center">
              <span className="text-[8px] bg-black/40 text-white px-1.5 py-0.5 rounded-full">
                {formatUnlockDate(unlockDate)}
              </span>
            </div>
          )}
          
          {/* Type Badge for Creator Visual */}
          {isCreatorMode && (
             <div className="absolute top-2 left-2 text-[10px] uppercase opacity-60 font-bold">
               {day.contentType}
             </div>
          )}

        </motion.div>
      </div>
    </motion.div>
  );
};

export default DayWindow;