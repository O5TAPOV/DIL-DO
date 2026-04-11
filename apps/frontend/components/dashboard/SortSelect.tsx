'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { SortOption } from '@/app/dashboard/page'; 

export const CustomSelect = ({ value, onChange }: { value: SortOption; onChange: (v: SortOption) => void }) => {
  const [isOpen, setIsOpen] = useState(false);

  const options: { id: SortOption; label: string; icon: string }[] = [
    { id: 'priority', label: 'Пріоритет (Хвости)', icon: '🔥' },
    { id: 'overdue', label: 'Лише прострочені', icon: '⚠️' },
    { id: 'progress-asc', label: 'Найнижчий прогрес', icon: '📉' },
    { id: 'progress-desc', label: 'Найвищий прогрес', icon: '📈' },
    { id: 'name', label: 'За назвою (А-Я)', icon: '🅰️' },
  ];

  const selectedOption = options.find(o => o.id === value);

  return (
    <div className="relative z-40 w-full md:w-72">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-5 py-3.5 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-[22px] hover:bg-white/[0.06] transition-all active:scale-95 group"
      >
        <span className="text-[11px] font-black uppercase tracking-widest text-white/90 flex items-center gap-3">
          <span className="text-base">{selectedOption?.icon}</span>
          {selectedOption?.label}
        </span>
        <ChevronDown className={`w-4 h-4 text-white/30 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 5, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute top-full left-0 right-0 mt-2 p-2 bg-[#0A0A0A]/95 backdrop-blur-2xl border border-white/10 rounded-[26px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden"
          >
            {options.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  onChange(opt.id);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-[18px] text-[11px] font-bold uppercase tracking-wider transition-all ${
                  value === opt.id 
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/20' 
                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="text-base">{opt.icon}</span>
                {opt.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Клікнув повз — закрив */}
      {isOpen && <div className="fixed inset-0 z-[-1]" onClick={() => setIsOpen(false)} />}
    </div>
  );
};
