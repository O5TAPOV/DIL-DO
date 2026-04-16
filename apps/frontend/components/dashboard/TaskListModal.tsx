'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle, Clock, ExternalLink, EyeOff, User, RotateCw } from 'lucide-react';

import type { Course } from '@/app/dashboard/page';

export const TaskListModal = ({ 
  course, 
  onClose,
  onHideTask,
  loadingIds
}: { 
  course: Course; 
  onClose: () => void; // course.provider | 'GOOGLE'
  onHideTask: (taskId: string, provider: string) => void;
  loadingIds?: Set<string>;
}) => {


  const tasks = course.upcomingTasks;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center p-4 md:p-8"
      >
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#0c0c0c] w-full max-w-2xl max-h-[85vh] rounded-[32px] border border-white/10 shadow-2xl overflow-hidden flex flex-col relative"
        >
          {/* Header */}
          <div className="p-6 md:p-8 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
            <div className="min-w-0">
              <h2 className="text-xl md:text-2xl font-black text-white truncate italic uppercase tracking-tighter">
                {course.name}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <User className="w-3.5 h-3.5 text-blue-400" />
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">
                   {course.teacherName || "Викладач не вказаний"}
                </p>
              </div>
            </div>
            <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all active:scale-90 border border-white/5">
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* List Area */}
          <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-4 custom-scrollbar bg-black/20">
            {tasks.length === 0 ? (
               <div className="text-center py-20 opacity-30">
                  <p className="font-black uppercase tracking-[0.3em] text-sm">Немає активних завдань</p>
               </div>
            ) : (
                tasks.map((task) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      key={task.id}
                      className="flex items-center gap-4 p-4 bg-white/[0.03] rounded-2xl border border-white/5 hover:bg-white/[0.06] transition-all group/item"
                    >
                      <a 
                        href={task.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 flex items-center gap-4 min-w-0"
                      >
                         <div className={`p-3 rounded-xl ${task.isOverdue ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-400'}`}>
                            {task.isOverdue ? <AlertCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                         </div>
                         <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-white truncate group-hover/item:text-blue-400 transition-colors">
                                {task.title}
                            </h3>
                            <p className={`text-[10px] font-black uppercase tracking-tight mt-1 ${task.isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
                                {task.isOverdue 
                                    ? '⚠️ ПРОСТРОЧЕНО' 
                                    : task.dueDate 
                                        ? `📅 ДЕДЛАЙН: ${task.dueDate}` 
                                        : '📑 БЕЗ ДЕДЛАЙНУ'}
                            </p>
                         </div>
                         <ExternalLink className="w-4 h-4 text-white/10 group-hover/item:text-white/40 transition-colors shrink-0" />
                      </a>
    
                      <button 
                        onClick={() => onHideTask(task.id, course.provider || 'GOOGLE')}
                        disabled={loadingIds?.has(task.id)}
                        className="p-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl border border-red-500/10 transition-all md:opacity-0 md:group-hover/item:opacity-100 disabled:opacity-50"
                        title="Приховати (неможливо здати)"
                      >

                        {loadingIds?.has(task.id) ? (
                          <RotateCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>


                    </motion.div>
                  ))
            )}
          </div>

          {/* Footer */}
          <div className="p-6 bg-white/[0.02] border-t border-white/5 flex justify-between items-center">
             <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                Всього завдань: {tasks.length}
             </span>
             <div className="px-4 py-1.5 bg-blue-500/10 rounded-full border border-blue-500/20">
                <span className="text-xs font-black text-blue-400 tracking-wider">
                  {course.progress}% ГОТОВО
                </span>
             </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
