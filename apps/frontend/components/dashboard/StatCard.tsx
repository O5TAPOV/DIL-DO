'use client';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number | undefined;
  icon: LucideIcon;
  color: string;
  showProgress?: boolean;
  progress?: number;
}

export const StatCard = ({ title, value, icon: Icon, color, showProgress, progress }: StatCardProps) => (
  <div className="p-6 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 hover:border-white/20 transition-all duration-500 shadow-2xl">
    {/* Підпис зверху (малим капсом як в Apple/Stripe) */}
    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[2px] mb-4">{title}</p>
    
    <div className="flex items-center gap-4 mb-2">
      {/* Іконка з твоїм кольором */}
      <div className={`p-3 rounded-2xl ${color} shadow-lg shadow-inherit/20`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      
      {/* Велике число */}
      <p className="text-4xl font-black text-white tracking-tight">
        {value ?? 0}
      </p>
    </div>

    {/* Прогрес-бар (тільки для успішності) */}
    {showProgress && (
      <div className="mt-6">
        <div className="flex justify-between text-[10px] text-gray-400 mb-2 font-bold uppercase">
          <span>Прогрес</span>
          <span>{progress ?? 0}%</span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress ?? 0}%` }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className={`h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300`}
          />
        </div>
      </div>
    )}
  </div>
);