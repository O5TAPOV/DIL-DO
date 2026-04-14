'use client';
import { motion } from 'framer-motion';
import { Lock, Info, Sparkles } from 'lucide-react';

interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  reference?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

const RARITY_STYLES = {
  common: 'border-white/10 bg-white/5 text-gray-400',
  rare: 'border-blue-500/30 bg-blue-500/5 text-blue-400',
  epic: 'border-purple-500/30 bg-purple-500/5 text-purple-400',
  legendary: 'border-amber-500/40 bg-amber-500/10 text-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.1)]',
};

export const AchievementsGallery = ({ achievements }: { achievements: Achievement[] }) => {
  return (
    <div className="mt-12">
      <div className="flex items-center gap-3 mb-8">
        <Sparkles className="w-6 h-6 text-amber-500" />
        <h2 className="text-2xl font-black text-white uppercase italic tracking-wider">Hall of Fame</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {achievements.map((ach, i) => (
          <motion.div
            key={ach.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className={`relative p-4 sm:p-5 rounded-3xl border ${
              ach.unlocked ? RARITY_STYLES[ach.rarity] : 'border-white/5 bg-black/40 grayscale opacity-40'
            } transition-all duration-500 group overflow-hidden h-full flex flex-col`}
          >

            {/* Locked Overlay */}
            {!ach.unlocked && (
              <div className="absolute inset-0 flex items-center justify-center z-10">
                <Lock className="w-8 h-8 text-white/10" />
              </div>
            )}

            <div className="flex items-start justify-between mb-4">
              <span className={`text-3xl ${ach.unlocked ? 'drop-shadow-[0_0_10px_rgba(255,255,255,0.4)]' : ''}`}>
                {ach.icon}
              </span>
              {ach.unlocked && (
                <div className="p-1 px-2 rounded-lg bg-white/10 text-[8px] font-black uppercase tracking-tighter">
                  {ach.rarity}
                </div>
              )}
            </div>

            <h4 className={`text-sm font-black uppercase tracking-tight mb-2 ${ach.unlocked ? 'text-white' : 'text-gray-600'}`}>
              {ach.title}
            </h4>
            
            <p className="text-[10px] font-bold leading-relaxed text-gray-500">
              {ach.description}
            </p>

            {ach.unlocked && ach.reference && (
              <div className="mt-auto pt-4 flex items-center gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                <Info className="w-3 h-3" />
                <span className="text-[8px] font-black uppercase italic truncate">{ach.reference}</span>
              </div>
            )}

            {/* Shine effect for high rarity */}
            {ach.unlocked && (ach.rarity === 'epic' || ach.rarity === 'legendary') && (
              <motion.div 
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent skew-x-12 -z-0"
              />
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
