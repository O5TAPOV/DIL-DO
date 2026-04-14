'use client';
import { motion } from 'framer-motion';
import { Flame, Trophy, Star, Zap } from 'lucide-react';



interface Gamification {
  level: number;
  xp: number;
  streak: number;
  rank: string;
  nextLevelExperience: number;
  totalCompleted: number;
}

export const DashboardHUD = ({ data }: { data: Gamification }) => {
  const prevLevelXP = Math.pow(data.level - 1, 2) * 100;
  const currentLevelProgress = data.xp - prevLevelXP;
  const levelTargetXP = data.nextLevelExperience - prevLevelXP;
  const progressPercent = Math.min(Math.round((currentLevelProgress / levelTargetXP) * 100), 100);

  return (

    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6 mb-8"

    >
      {/* Level & Rank Card */}
      <div className="lg:col-span-2 p-4 sm:p-6 bg-white/[0.03] backdrop-blur-xl rounded-[32px] border border-white/10 relative overflow-hidden group shadow-2xl">
        <div className="absolute top-0 right-0 p-4 sm:p-8 opacity-10 group-hover:opacity-20 transition-opacity">

          <Trophy className="w-24 h-24 text-blue-500" />
        </div>
        
        <div className="relative z-10">


          <div className="flex items-center gap-4 mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-cyan-400 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 box-glow">
              <span className="text-2xl font-black text-white">{data.level}</span>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[3px] text-blue-400">Поточний ранг</p>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">{data.rank}</h2>

            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11px] font-black uppercase tracking-wider">
              <span className="text-gray-400">Progress to Level {data.level + 1}</span>
              <span className="text-blue-400">{data.xp} / {data.nextLevelExperience} XP</span>
            </div>
            <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5 p-[2px]">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 1.5, ease: "circOut" }}
                className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-300 rounded-full shadow-[0_0_15px_rgba(59,130,246,0.5)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Streak Card */}
      <div className="p-6 bg-white/[0.03] backdrop-blur-xl rounded-[32px] border border-white/10 flex flex-col justify-center items-center relative group overflow-hidden">
        <div className={`absolute inset-0 bg-gradient-to-br ${data.streak > 0 ? 'from-orange-500/10 to-transparent' : 'from-gray-500/5 to-transparent'}`} />
        <div className="relative z-10 text-center">
            <div className={`p-4 rounded-3xl mb-3 transition-transform group-hover:scale-110 duration-500 ${data.streak > 0 ? 'bg-orange-500/20 shadow-lg shadow-orange-500/20' : 'bg-white/5'}`}>
                <Flame className={`w-8 h-8 ${data.streak > 0 ? 'text-orange-500 animate-pulse' : 'text-gray-600'}`} />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[2px] text-gray-500 mb-1">Поточний стрік</p>
            <h3 className="text-3xl sm:text-4xl font-black text-white">{data.streak} <span className="text-[10px] sm:text-sm text-gray-400 font-bold uppercase">Днів</span></h3>

        </div>
      </div>

      {/* Total Completion Card */}
      <div className="p-6 bg-white/[0.03] backdrop-blur-xl rounded-[32px] border border-white/10 flex flex-col justify-center items-center relative group overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent" />
        <div className="relative z-10 text-center">
            <div className="p-4 bg-emerald-500/20 rounded-3xl mb-3 shadow-lg shadow-emerald-500/20 group-hover:rotate-12 transition-transform duration-500">
                <Zap className="w-8 h-8 text-emerald-500" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[2px] text-gray-500 mb-1">Всього здано</p>
            <h3 className="text-3xl sm:text-4xl font-black text-white">{data.totalCompleted} <span className="text-[10px] sm:text-sm text-gray-400 font-bold uppercase">Робіт</span></h3>

        </div>
      </div>
    </motion.div>
  );
};
