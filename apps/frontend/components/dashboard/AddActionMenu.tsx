'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, BookOpen, Share2, ChevronDown, Lightbulb } from 'lucide-react';

interface AddActionMenuProps {
  onAddCourse: () => void;
  onSyncSystem: () => void;
  onSuggestIdea: () => void;
}

export const AddActionMenu = ({ onAddCourse, onSyncSystem, onSuggestIdea }: AddActionMenuProps) => {

  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`group flex items-center justify-center gap-2 md:gap-3 w-12 md:w-auto px-0 md:px-6 h-12 md:h-16 rounded-xl md:rounded-[24px] transition-all active:scale-95 shadow-lg ${
          isOpen 
            ? 'bg-white text-black' 
            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
        }`}
        title="Додати"
      >
        <div className={`p-1 rounded-lg md:rounded-full transition-transform duration-500 ${isOpen ? 'rotate-135 bg-black text-white' : 'bg-white/20'}`}>
          <Plus className="w-5 h-5" />
        </div>
        <span className="hidden md:inline text-sm md:text-base font-black uppercase tracking-wider">Додати</span>
        <ChevronDown className={`hidden md:inline w-4 h-4 transition-transform duration-500 ${isOpen ? 'rotate-180' : ''}`} />
      </button>


      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40 bg-transparent" 
              onClick={() => setIsOpen(false)} 
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-[-52px] md:right-0 mt-2 md:mt-4 w-[280px] md:w-64 bg-[#1a1a1a] backdrop-blur-2xl border border-white/10 rounded-[28px] p-3 z-50 shadow-3xl shadow-black/50 overflow-hidden"
            >
              <button
                onClick={() => {
                  onAddCourse();
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-4 p-4 hover:bg-white/5 rounded-[22px] transition-all group"
              >
                <div className="w-11 h-11 bg-purple-500/20 rounded-xl flex items-center justify-center border border-purple-500/20 group-hover:scale-110 transition-transform">
                  <BookOpen className="w-5 h-5 text-purple-400" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-white">Додати курс</p>
                  <p className="text-[10px] text-gray-500 font-medium tracking-tight">Свій план навчання</p>
                </div>
              </button>

              <button
                onClick={() => {
                  onSyncSystem();
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-4 p-4 hover:bg-white/5 rounded-[22px] transition-all group mt-1"
              >
                <div className="w-11 h-11 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/20 group-hover:scale-110 transition-transform">
                  <Share2 className="w-5 h-5 text-blue-400" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-white">Синхронізація</p>
                  <p className="text-[10px] text-gray-500 font-medium tracking-tight">CanvasLMS / Своя платформа</p>
                </div>
              </button>

              <div className="h-px bg-white/5 mx-6 my-2" />

              <button
                onClick={() => {
                  onSuggestIdea();
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-4 p-4 hover:bg-white/5 rounded-[22px] transition-all group"
              >
                <div className="w-11 h-11 bg-amber-500/20 rounded-xl flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform">
                  <Lightbulb className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-white">Запропонувати ідею</p>
                  <p className="text-[10px] text-gray-500 font-medium tracking-tight">Покращити DIL-DO</p>
                </div>
              </button>

              <div className="px-6 py-2 mt-1 border-t border-white/5 text-center">
                <p className="text-[9px] font-bold text-gray-700 tracking-widest uppercase italic opacity-50">
                  v2.5.0-1604.19h02m
                </p>
              </div>
            </motion.div>

          </>
        )}
      </AnimatePresence>
    </div>
  );
};
