'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, Clock, ExternalLink, EyeOff, ChevronRight, ChevronLeft } from 'lucide-react';
import type { Course } from '@/app/dashboard/page';

export const TaskCarouselModal = ({ 
  course, 
  onClose,
  onHideTask 
}: { 
  course: Course; 
  onClose: () => void;
  onHideTask: (taskId: string) => void;
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const tasks = course.upcomingTasks;
  const total = tasks.length;

  const nextSlide = () => setCurrentIndex((prev) => (prev === total - 1 ? 0 : prev + 1));
  const prevSlide = () => setCurrentIndex((prev) => (prev === 0 ? total - 1 : prev - 1));

  if (total === 0) return null;

  const currentTask = tasks[currentIndex];

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/95 backdrop-blur-xl z-50 flex items-center justify-center p-4 md:p-8"
      >
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-black/40 w-full max-w-lg rounded-[40px] border border-white/10 shadow-2xl flex flex-col relative overflow-hidden ring-1 ring-white/5"
        >
          {/* Декор блюр */}
          <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-blue-500/10 to-transparent pointer-events-none" />

          {/* Хедер */}
          <div className="p-6 md:p-8 flex justify-between items-start relative z-10">
            <div className="min-w-0 pr-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-500 mb-1 block">
                {currentIndex + 1} з {total}
              </span>
              <h2 className="text-xl md:text-2xl font-black text-white leading-tight">
                {course.name}
              </h2>
            </div>
            <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all active:scale-90 border border-white/5">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Тіло каруселі */}
          <div className="flex-1 relative pb-10 pt-4 z-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTask.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="px-6 md:px-12 flex flex-col items-center text-center"
              >
                <div className={`w-20 h-20 rounded-[24px] flex items-center justify-center mb-6 shadow-2xl ${currentTask.isOverdue ? 'bg-red-500/10 shadow-red-500/20 text-red-500 border border-red-500/20' : 'bg-amber-500/10 shadow-amber-500/20 text-amber-500 border border-amber-500/20'}`}>
                  {currentTask.isOverdue ? <AlertCircle className="w-10 h-10" /> : <Clock className="w-10 h-10" />}
                </div>

                <h3 className="text-xl md:text-2xl font-bold text-white mb-3 line-clamp-3 leading-snug">
                  {currentTask.title}
                </h3>
                
                <p className={`text-[12px] md:text-sm font-black uppercase tracking-widest mb-8 ${currentTask.isOverdue ? 'text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'text-gray-400'}`}>
                  {currentTask.isOverdue 
                    ? '⚠️ ГАРЯЧИЙ ДЕДЛАЙН' 
                    : currentTask.dueDate 
                      ? `📅 ДО ${currentTask.dueDate}` 
                      : '📑 БЕЗ ДЕДЛАЙНУ'}
                </p>

                <div className="flex gap-4 w-full">
                  <a 
                    href={currentTask.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white text-black rounded-[20px] font-bold transition-all hover:bg-gray-200 active:scale-95"
                  >
                    Відкрити 
                    <ExternalLink className="w-5 h-5" />
                  </a>
                  <button 
                    onClick={() => {
                        onHideTask(currentTask.id);
                        if (total === 1) onClose();
                        else nextSlide();
                    }}
                    className="p-4 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-[20px] transition-all border border-red-500/20 active:scale-95 group relative"
                    title="Приховати назавжди"
                  >
                    <EyeOff className="w-6 h-6 group-hover:scale-110 transition-transform" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Навігація */}
            {total > 1 && (
              <>
                <button 
                  onClick={prevSlide}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-3 text-white/30 hover:text-white transition-colors bg-white/5 rounded-2xl backdrop-blur-md"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button 
                  onClick={nextSlide}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-white/30 hover:text-white transition-colors bg-white/5 rounded-2xl backdrop-blur-md"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </div>

          {/* Індикатори */}
          {total > 1 && (
             <div className="p-6 pt-0 flex justify-center gap-2">
                {tasks.map((_, idx) => (
                   <div 
                     key={idx} 
                     className={`h-1.5 rounded-full transition-all duration-300 ${idx === currentIndex ? 'w-8 bg-blue-500' : 'w-2 bg-white/20'}`}
                   />
                ))}
             </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
