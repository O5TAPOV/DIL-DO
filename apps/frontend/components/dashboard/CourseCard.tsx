'use client';
import { useState, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, FileText, AlertCircle, EyeOff, CheckCircle2, ChevronDown, RotateCw, PlusCircle, Trash2, Copy, Check, Pencil, X } from 'lucide-react';
import type { Course } from '@/app/dashboard/page';
import { TaskListModal } from '@/components/dashboard/TaskListModal';
import { fetchWithAuth } from '@/lib/api';

export const CourseCard = ({ 
  course, 
  onHide,
  onHideTask,
  onUnhideTask,
  onAddTask,
  onDeleteManual,
  onDeleteTask,
  onTaskClick,
  loadingIds
}: { 
  course: Course, 
  onHide: (id: string, provider: string) => void,
  onHideTask: (taskId: string, provider: string) => void,
  onUnhideTask: (taskId: string, provider: string) => void,
  onAddTask?: (courseId: string) => void,
  onDeleteManual?: (courseId: string) => void,
  onDeleteTask?: (taskId: string) => void,
  onTaskClick?: (taskId: string) => void,
  loadingIds?: Set<string>
}) => {


  const [showModal, setShowModal] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [tempCode, setTempCode] = useState(course.enrollmentCode || '');
  const [isSaving, setIsSaving] = useState(false);

  const extractCodeFromInput = (input: string): string => {
    const trimmed = input.trim();
    try {
      const url = new URL(trimmed);
      // Формат 1: ?cjc=XXXXX
      const cjc = url.searchParams.get('cjc');
      if (cjc) return cjc;
      // Формат 2: /join/XXXXX
      const joinMatch = url.pathname.match(/\/join\/([^/]+)/);
      if (joinMatch) return joinMatch[1];
    } catch {
      // Не URL — повертаємо як є
    }
    return trimmed;
  };

  const handleSaveCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = extractCodeFromInput(tempCode);
    setIsSaving(true);
    try {
      await fetchWithAuth(`/auth/courses/${course.id}/metadata`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          enrollmentCode: cleanCode,
          provider: course.provider || 'GOOGLE'
        }),
      });
      course.enrollmentCode = cleanCode;
      setTempCode(cleanCode);
      setIsEditingCode(false);
    } catch (error) {
      console.error('Failed to save code:', error);
    } finally {
      setIsSaving(false);
    }
  };
  
  const hasTasks = course.upcomingTasks.length > 0;
  const hasHiddenNodes = course.hiddenTasks && course.hiddenTasks.length > 0;
  const isEverythingDone = course.total > 0 && course.completed === course.total;
  const isManual = course.source === 'MANUAL';

  return (
    <Fragment>
      <motion.div 
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-4 sm:p-6 bg-white/[0.04] backdrop-blur-2xl rounded-[32px] border ${isManual ? 'border-purple-500/20 hover:border-purple-500/40 shadow-purple-500/5' : 'border-white/10 hover:border-blue-500/30'} transition-all group flex flex-col min-h-[320px] sm:min-h-[340px] shadow-2xl relative overflow-hidden`}

      >
        {/* Background Glow for Manual */}
        {isManual && (
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 blur-[80px] -z-10" />
        )}

        <div className="flex justify-between items-start mb-2 gap-3 relative z-10">
          <h3 className={`text-lg sm:text-xl font-bold ${isManual ? 'text-purple-100 group-hover:text-purple-400' : 'text-white group-hover:text-blue-400'} leading-tight transition-colors line-clamp-2 min-h-[3rem] sm:min-h-[3.5rem] flex-1`}>
            {course.name}
          </h3>

          <div className="flex flex-col items-end gap-1">
            <span className={`text-xl sm:text-2xl font-black ${isManual ? 'text-purple-500' : 'text-amber-500'} drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]`}>
              {course.progress}%
            </span>
            
            <div className="flex gap-2">
              <button 
                onClick={() => isManual ? onDeleteManual?.(course.id) : onHide(course.id, course.provider || 'GOOGLE')} 
                disabled={loadingIds?.has(`course-${course.id}`)}
                title={isManual ? "Видалити курс" : "Сховати курс"} 
                className={`p-1.5 lg:opacity-0 group-hover:opacity-100 rounded-lg transition-all border active:scale-95 disabled:opacity-50 ${isManual ? 'bg-red-500/10 hover:bg-red-500/20 border-red-500/10' : 'bg-white/5 hover:bg-white/10 border-white/10'}`}
              >
                {loadingIds?.has(`course-${course.id}`) ? (
                  <RotateCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 animate-spin" />
                ) : (
                  isManual ? <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" /> : <EyeOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6 relative z-10">
          <div className={`flex items-center gap-2 px-3 py-1.5 ${isManual ? 'bg-purple-500/10 border-purple-500/10' : 'bg-white/5 border-white/5'} rounded-xl w-fit border`}>
            <User className={`w-3.5 h-3.5 ${isManual ? 'text-purple-400' : 'text-blue-400'}`} />
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
              {course.teacherName || (isManual ? "Мій курс" : "Викладач")}
            </p>
          </div>

          {!isManual && (
            <div className="flex items-center gap-1">
              {isEditingCode ? (
                <form onSubmit={handleSaveCode} className="flex items-center gap-1">
                  <input 
                    autoFocus
                    value={tempCode}
                    onChange={(e) => setTempCode(e.target.value)}
                    className="bg-black/40 border border-blue-500/50 rounded-lg px-2 py-1 text-[11px] text-white font-mono w-36 outline-none focus:ring-1 ring-blue-500"
                    placeholder="Код або посилання..."
                  />
                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="p-1 bg-green-500/20 hover:bg-green-500/30 rounded-lg text-green-500 transition-all"
                    title="Зберегти"
                  >
                    {isSaving ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  </button>
                  <button 
                    type="button"
                    onClick={() => { setIsEditingCode(false); setTempCode(course.enrollmentCode || ''); }}
                    className="p-1 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-all"
                    title="Скасувати"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : course.enrollmentCode ? (
                <div className="flex items-center gap-1 group/code-wrap">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(course.enrollmentCode!);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-xl hover:bg-blue-500/20 transition-all group/code"
                    title="Копіювати код"
                  >
                    <span className="text-[9px] font-black uppercase tracking-widest text-blue-400/60 group-hover/code:text-blue-400">Код:</span>
                    <span className="text-[11px] font-black text-blue-300 font-mono tracking-wider max-w-[80px] truncate block" title={course.enrollmentCode}>{course.enrollmentCode}</span>
                    {copied ? (
                      <Check className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3 text-blue-500/40 group-hover/code:text-blue-400" />
                    )}
                  </button>
                  <button
                    onClick={() => { setTempCode(course.enrollmentCode || ''); setIsEditingCode(true); }}
                    className="p-1.5 lg:opacity-0 group-hover/code-wrap:opacity-100 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-all"
                    title="Редагувати"
                  >
                    <Pencil className="w-3 h-3 text-gray-400" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setIsEditingCode(true)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-dashed border-white/10 rounded-xl hover:bg-white/10 transition-all group/add-code"
                >
                  <Pencil className="w-3 h-3 text-gray-500 group-hover/add-code:text-blue-400" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-500 group-hover/add-code:text-blue-400">Додати код</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="h-2 w-full bg-white/10 rounded-full mb-6 overflow-hidden border border-white/5 relative z-10">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${course.progress}%` }}
            transition={{ duration: 1.2, ease: "circOut" }}
            className={`h-full bg-gradient-to-r ${isManual ? 'from-purple-600 via-purple-400 to-fuchsia-400 shadow-[0_0_15px_rgba(147,51,234,0.5)]' : 'from-blue-600 via-blue-400 to-cyan-300 shadow-[0_0_15px_rgba(59,130,246,0.5)]'}`}
          />
        </div>

        <div className="space-y-3 flex-1 relative z-10">
          {hasTasks ? (
            course.upcomingTasks.slice(0, 3).map((task) => (
              <div 
                key={task.id} 
                className="flex items-start gap-3 p-3 bg-white/[0.05] rounded-2xl border border-white/10 hover:bg-white/[0.1] transition-all group/task-item"
              >
                <div 
                  onClick={() => isManual ? onTaskClick?.(task.id) : window.open(task.link, '_blank')}
                  className="flex-1 min-w-0 flex gap-3 cursor-pointer"
                >
                    {task.isOverdue ? (
                    <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    ) : (
                    <FileText className={`w-4 h-4 mt-0.5 shrink-0 ${isManual ? 'text-purple-400' : 'text-blue-400'}`} />
                    )}
                    <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold text-gray-100 truncate group-hover/task-item:${isManual ? 'text-purple-300' : 'text-blue-300'} transition-colors`}>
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
                </div>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    if (isManual && onDeleteTask) {
                      onDeleteTask(task.id);
                    } else {
                      onHideTask(task.id, course.provider || 'GOOGLE');
                    }
                  }}
                  disabled={loadingIds?.has(task.id)}
                  title={isManual ? "Видалити" : "Приховати"}
                  className="mt-0.5 p-1 lg:opacity-0 group-hover/task-item:opacity-100 bg-red-500/10 hover:bg-red-500/20 rounded-md border border-red-500/10 transition-all disabled:opacity-50"
                >
                  {loadingIds?.has(task.id) ? (
                    <RotateCw className="w-3.5 h-3.5 text-red-500 animate-spin" />
                  ) : (
                    isManual ? <Trash2 className="w-3.5 h-3.5 text-red-500" /> : <EyeOff className="w-3.5 h-3.5 text-red-500" />
                  )}
                </button>
              </div>
            ))
          ) : (
            <div className={`flex flex-col items-center gap-2 py-6 justify-center bg-black/20 rounded-2xl border border-dashed ${isManual ? 'border-purple-500/20' : 'border-white/10'}`}>
              <CheckCircle2 className={`w-6 h-6 ${isEverythingDone ? 'text-green-500' : 'text-gray-700'}`} />
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-gray-500 text-center px-4">
                {isEverythingDone ? 'КУРС ЗАВЕРШЕНО! 🎉' : 'ЗАВДАНЬ НЕ ЗНАЙДЕНО'}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 mt-4 relative z-10">
            {isManual && onAddTask && (
              <button 
                onClick={() => onAddTask(course.id)}
                className="w-full py-2.5 bg-purple-500/20 hover:bg-purple-500/30 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-purple-400 hover:text-purple-200 transition-all border border-purple-500/20 flex items-center justify-center gap-2 shadow-lg shadow-purple-500/5 active:scale-95"
              >
                <PlusCircle className="w-4 h-4" />
                Додати завдання
              </button>
            )}

            {course.upcomingTasks.length > 3 && (
            <button 
                onClick={() => setShowModal(true)}
                className={`w-full py-2.5 ${isManual ? 'bg-purple-500/10 hover:bg-purple-500/20 text-purple-400' : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-400'} rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] transition-all border border-blue-500/20 active:scale-95`}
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

