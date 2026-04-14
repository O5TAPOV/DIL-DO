'use client';
import { useState, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, FileText, AlertCircle, EyeOff, CheckCircle2, ChevronDown, RotateCw } from 'lucide-react';
import type { Course } from '@/app/dashboard/page';
import { TaskListModal } from '@/components/dashboard/TaskListModal';

export const CourseCard = ({ 
  course, 
  onHide,
  onHideTask,
  onUnhideTask,
  loadingIds
}: { 
  course: Course, 
  onHide: (id: string, provider: string) => void,
  onHideTask: (taskId: string, provider: string) => void,
  onUnhideTask: (taskId: string, provider: string) => void,
  loadingIds?: Set<string>
}) => {


  const [showModal, setShowModal] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  
  const hasTasks = course.upcomingTasks.length > 0;
  const hasHiddenNodes = course.hiddenTasks && course.hiddenTasks.length > 0;
  const isEverythingDone = course.total > 0 && course.completed === course.total;

  return (
    <Fragment>
      <motion.div 
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 sm:p-6 bg-white/[0.04] backdrop-blur-2xl rounded-[32px] border border-white/10 hover:border-blue-500/30 transition-all group flex flex-col min-h-[320px] sm:min-h-[340px] shadow-2xl relative overflow-hidden"

      >
        <div className="flex justify-between items-start mb-2 gap-3 relative z-10">
          <h3 className="text-lg sm:text-xl font-bold text-white leading-tight group-hover:text-blue-400 transition-colors line-clamp-2 min-h-[3rem] sm:min-h-[3.5rem] flex-1">
            {course.name}
          </h3>

          <div className="flex flex-col items-end gap-1">
            <span className="text-xl sm:text-2xl font-black text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
              {course.progress}%
            </span>
            <button 
              onClick={() => onHide(course.id, course.provider || 'GOOGLE')} 
              disabled={loadingIds?.has(`course-${course.id}`)}
              title="Сховати курс" 
              className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5 active:scale-95 disabled:opacity-50"
            >
              {loadingIds?.has(`course-${course.id}`) ? (
                <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/40 animate-spin" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/40 hover:text-white" />
              )}
            </button>



          </div>
        </div>

        <div className="flex items-center gap-2 mb-6 px-3 py-1.5 bg-white/5 rounded-xl w-fit border border-white/5 relative z-10">
          <User className="w-3.5 h-3.5 text-blue-400" />
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
            {course.teacherName || "Не вказано"}
          </p>
        </div>

        <div className="h-2 w-full bg-white/10 rounded-full mb-6 overflow-hidden border border-white/5 relative z-10">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${course.progress}%` }}
            transition={{ duration: 1.2, ease: "circOut" }}
            className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-300 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
          />
        </div>

        <div className="space-y-3 flex-1 relative z-10">
          {hasTasks ? (
            course.upcomingTasks.slice(0, 3).map((task) => (
              <div 
                key={task.id} 
                className="flex items-start gap-3 p-3 bg-white/[0.05] rounded-2xl border border-white/10 hover:bg-white/[0.1] transition-all group/task-item"
              >
                <a href={task.link} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 flex gap-3">
                    {task.isOverdue ? (
                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    ) : (
                    <FileText className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-100 truncate group-hover/task-item:text-blue-300 transition-colors">
                        {task.title}
                    </p>
                    <p className={`text-[10px] font-black uppercase tracking-tight ${
                        task.isOverdue ? 'text-red-400' : 'text-gray-400'
                    }`}>
                        {task.isOverdue 
                        ? '⚠️ ПРОСТРОЧЕНО' 
                        : task.dueDate 
                            ? `📅 ДО ${task.dueDate}` 
                            : '📑 БЕЗ ДЕДЛАЙНУ'}
                    </p>
                    </div>
                </a>
                <button 
                  onClick={() => onHideTask(task.id, course.provider || 'GOOGLE')}
                  disabled={loadingIds?.has(task.id)}
                  title="Приховати (неможливо здати)"
                  className="mt-0.5 opacity-0 group-hover/task-item:opacity-100 p-1 bg-red-500/10 hover:bg-red-500/20 rounded-md border border-red-500/10 transition-all disabled:opacity-50"
                >
                  {loadingIds?.has(task.id) ? (
                    <RotateCw className="w-3.5 h-3.5 text-red-500 animate-spin" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-red-500" />
                  )}
                </button>


              </div>
            ))
          ) : (
            <div className="flex flex-col items-center gap-2 py-6 justify-center bg-black/20 rounded-2xl border border-dashed border-white/10">
              <CheckCircle2 className={`w-6 h-6 ${isEverythingDone ? 'text-green-500' : 'text-gray-700'}`} />
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500 text-center px-4">
                {isEverythingDone ? 'КУРС ЗАВЕРШЕНО! 🎉' : 'ЗАВДАНЬ НЕ ЗНАЙДЕНО'}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 mt-4 relative z-10">
            {course.upcomingTasks.length > 3 && (
            <button 
                onClick={() => setShowModal(true)}
                className="w-full py-2.5 bg-blue-500/10 hover:bg-blue-500/20 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-blue-400 hover:text-blue-300 transition-all border border-blue-500/20 active:scale-95"
            >
                + Дивитись ще {course.upcomingTasks.length - 3}
            </button>
            )}

            {hasHiddenNodes && (
               <div className="space-y-2">
                  <button 
                    onClick={() => setShowHidden(!showHidden)}
                    className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[9px] font-black uppercase tracking-widest text-gray-500 flex items-center justify-center gap-2 transition-all"
                  >
                    {showHidden ? 'Сховати приховані' : `Приховані завдання (${course.hiddenTasks.length})`}
                    <ChevronDown className={`w-3 h-3 transition-transform ${showHidden ? 'rotate-180' : ''}`} />
                  </button>
                  
                  <AnimatePresence>
                    {showHidden && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="space-y-2 overflow-hidden"
                        >
                            {course.hiddenTasks.map(t => (
                                <div key={t.id} className="flex items-center justify-between p-2 bg-black/30 rounded-xl border border-white/5">
                                   <span className="text-[10px] text-gray-600 truncate flex-1 px-2">{t.title}</span>
                                   <button 
                                      onClick={() => onUnhideTask(t.id, course.provider || 'GOOGLE')}
                                      disabled={loadingIds?.has(t.id)}
                                      className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg text-blue-400 disabled:opacity-50"
                                      title="Відновити"
                                   >
                                      {loadingIds?.has(t.id) ? (
                                        <RotateCw className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <RotateCw className="w-3 h-3" />
                                      )}
                                   </button>


                                </div>
                            ))}
                        </motion.div>
                    )}
                  </AnimatePresence>
               </div>
            )}
        </div>
      </motion.div>

      {showModal && (
        <TaskListModal 
          course={course} 
          onClose={() => setShowModal(false)} 
          onHideTask={onHideTask}
        />
      )}
    </Fragment>
  );
};
