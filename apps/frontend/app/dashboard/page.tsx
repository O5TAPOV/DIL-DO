'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect, useCallback, Fragment, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Zap, 
  RotateCw, 
  AlertCircle, 
  Clock, 
  CheckCircle2,
  LayoutGrid,
  X,
  FileText,
  User,
  ExternalLink,
  ChevronDown,
  Send,
  EyeOff,
  Eye,
  LogOut,
  RefreshCw
} from 'lucide-react'; 
import { StatsSkeleton } from '@/components/dashboard/StatsSkeleton';
import { StatCard } from '@/components/dashboard/StatCard'; 
import { fetchWithAuth } from '@/lib/api'; 
import { NearestDeadlineCard } from '@/components/dashboard/NearestDeadlineCard';
import { RandomTaskSpinner } from '@/components/dashboard/RandomTaskSpinner';

// --- НАШІ НОВІ КОМПОНЕНТИ ---
import { DashboardHUD } from '@/components/dashboard/DashboardHUD';
import { ActivityChart } from '@/components/dashboard/ActivityChart';
import { AchievementsGallery } from '@/components/dashboard/AchievementsGallery';

// --- Типізація даних ---
export type SortOption = 'priority' | 'overdue' | 'progress-asc' | 'progress-desc' | 'name';

interface Task {
  id: string;
  title: string;
  dueDate: string | null;
  isOverdue: boolean;
  isToday: boolean;
  link: string;
}

interface Course {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  progress: number;
  upcomingTasks: Task[];
  hiddenTasks: Task[];
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  reference?: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

interface Stats {
  courses: number;
  deadlines: number;
  efficiency: number;
  detailedCourses: Course[];
  hiddenCourses?: { id: string; name: string }[];
  gamification: {
    level: number;
    xp: number;
    streak: number;
    rank: string;
    nextLevelExperience: number;
    totalCompleted: number;
  };
  activityHistory: { date: string; count: number }[];
  achievements: Achievement[];
}

// --- Модальне вікно для повного списку завдань ---
const CourseTasksModal = ({ 
  course, 
  onClose,
  onHideTask 
}: { 
  course: Course; 
  onClose: () => void;
  onHideTask: (taskId: string) => void;
}) => (
  <AnimatePresence>
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-zinc-900 w-full max-w-2xl max-h-[85vh] rounded-[32px] border border-white/10 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-6 border-b border-white/5 flex justify-between items-center">
          <div className="min-w-0">
            <h2 className="text-xl font-black text-white truncate">{course.name}</h2>
            <p className="text-xs text-gray-500 uppercase tracking-widest font-bold mt-1">Невиконані завдання</p>
          </div>
          <button onClick={onClose} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all active:scale-90">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar max-h-[60vh]">
          {course.upcomingTasks.map((task) => (
            <div 
              key={task.id} 
              className="flex items-center gap-4 p-4 bg-white/[0.02] rounded-2xl border border-white/5 hover:bg-white/[0.05] transition-all group/modal-item"
            >
              <a 
                href={task.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center gap-4 min-w-0"
              >
                {task.isOverdue ? <AlertCircle className="w-5 h-5 text-red-500 shrink-0" /> : <Clock className="w-5 h-5 text-amber-500 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-100 truncate group-hover/modal-item:text-blue-400 transition-colors">{task.title}</p>
                  <p className={`text-[10px] font-black uppercase tracking-tight ${task.isOverdue ? 'text-red-400' : 'text-gray-400'}`}>
                      {task.isOverdue 
                        ? '⚠️ ПРОСТРОЧЕНО' 
                        : task.dueDate 
                          ? `📅 ДО ${task.dueDate}` 
                          : '📑 БЕЗ ДЕДЛАЙНУ'} 
                  </p>
                </div>
                <ExternalLink className="w-4 h-4 text-white/20 group-hover/modal-item:text-white/60 transition-colors" />
              </a>
              
              <button 
                onClick={() => onHideTask(task.id)}
                className="p-3 bg-red-500/10 hover:bg-red-500/20 rounded-xl border border-red-500/10 transition-all opacity-0 group-hover/modal-item:opacity-100"
                title="Приховати (неможливо здати)"
              >
                <EyeOff className="w-4 h-4 text-red-500" />
              </button>
            </div>
          ))}
        </div>

        <div className="p-6 bg-white/[0.02] border-t border-white/5 flex justify-between items-center">
          <span className="text-sm font-bold text-gray-400">Всього: {course.upcomingTasks.length}</span>
          <span className="text-2xl font-black text-amber-500">{course.progress}%</span>
        </div>
      </motion.div>
    </motion.div>
  </AnimatePresence>
);

// --- Картка курсу ---
const CourseCard = ({ 
  course, 
  onHide,
  onHideTask,
  onUnhideTask 
}: { 
  course: Course, 
  onHide: (id: string) => void,
  onHideTask: (taskId: string) => void,
  onUnhideTask: (taskId: string) => void 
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
        className="p-6 bg-white/[0.04] backdrop-blur-2xl rounded-[32px] border border-white/10 hover:border-blue-500/30 transition-all group flex flex-col min-h-[340px] shadow-2xl"
      >
        <div className="flex justify-between items-start mb-2 gap-3">
          <h3 className="text-xl font-bold text-white leading-tight group-hover:text-blue-400 transition-colors line-clamp-2 min-h-[3.5rem] flex-1">
            {course.name}
          </h3>
          <div className="flex flex-col items-end gap-1">
            <span className="text-2xl font-black text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
              {course.progress}%
            </span>
            <button onClick={() => onHide(course.id)} title="Сховати курс" className="p-1.5 bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5 active:scale-95">
              <EyeOff className="w-4 h-4 text-white/40 hover:text-white" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-6 px-3 py-1.5 bg-white/5 rounded-xl w-fit border border-white/5">
          <User className="w-3.5 h-3.5 text-blue-400" />
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/90">
            {course.teacherName || "Не вказано"}
          </p>
        </div>

        <div className="h-2 w-full bg-white/10 rounded-full mb-6 overflow-hidden border border-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${course.progress}%` }}
            transition={{ duration: 1.2, ease: "circOut" }}
            className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-cyan-300 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
          />
        </div>

        <div className="space-y-3 flex-1">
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
                  onClick={() => onHideTask(task.id)}
                  title="Приховати (неможливо здати)"
                  className="mt-0.5 opacity-0 group-hover/task-item:opacity-100 p-1 bg-red-500/10 hover:bg-red-500/20 rounded-md border border-red-500/10 transition-all"
                >
                  <EyeOff className="w-3.5 h-3.5 text-red-500" />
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

        <div className="flex flex-col gap-2 mt-4">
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
                                      onClick={() => onUnhideTask(t.id)}
                                      className="p-1.5 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg text-blue-400"
                                      title="Відновити"
                                   >
                                      <RotateCw className="w-3 h-3" />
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
        <CourseTasksModal 
          course={course} 
          onClose={() => setShowModal(false)} 
          onHideTask={onHideTask}
        />
      )}
    </Fragment>
  );
};

const CustomSelect = ({ value, onChange }: { value: SortOption; onChange: (v: SortOption) => void }) => {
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

// --- Компонент Дашборду ---
function DashboardContent() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isTelegramLoading, setIsTelegramLoading] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('priority');

  useEffect(() => {
    const urlToken = searchParams.get('token');
    const savedToken = localStorage.getItem('google_access_token');

    if (urlToken) {
      localStorage.setItem('google_access_token', urlToken);
      setToken(urlToken);
      // Прибираємо параметри з URL чистіше
      const url = new URL(window.location.href);
      url.searchParams.delete('token');
      url.searchParams.delete('name');
      window.history.replaceState({}, '', url.pathname);
    } else if (savedToken) {
      setToken(savedToken);
    } else {
      // Якщо ми тут опинились випадково при переході - не редиректимо миттєво
      const timer = setTimeout(() => {
        if (!localStorage.getItem('google_access_token')) window.location.href = '/';
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const handleLogout = () => {
    localStorage.removeItem('google_access_token');
    window.location.href = '/';
  };

  const fetchStats = useCallback(async (force = false) => {
    if (!token) return;
    if (force) setIsRefreshing(true);
    
    try {
      const endpoint = `/auth/stats${force ? '?force=true' : ''}`;
      // ВИКОРИСТОВУЄМО РОЗУМНИЙ ФЕТЧ
      const response = await fetchWithAuth(endpoint);

      if (!response) {
        // Якщо повернувся null, значить fetchWithAuth вже викинув юзера на логін
        return; 
      }

      if (!response.ok) {
        if (response.status === 401) handleLogout();
        return;
      }

      const data = await response.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  const handleConnectTelegram = async () => {
    if (!token || isTelegramLoading) return;
    setIsTelegramLoading(true);
    
    try {
      const response = await fetchWithAuth('/auth/telegram-link');
      
      // Якщо бекенд повернув помилку (юзер не знайдений)
      if (!response || !response.ok) {
        console.error('Помилка авторизації або юзер не знайдений');
        // Якщо 401 — fetchWithAuth має сам редиректнути, 
        // але про всяк випадок додамо ручний вихід, якщо токен "лівий"
        handleLogout(); 
        return;
      }
      
      const data = await response.json();
      
      if (data.link) {
        window.open(data.link, '_blank', 'noopener,noreferrer');
      } else {
        console.warn('Лінк не прийшов:', data);
      }
    } catch (err) { 
      console.error('Помилка запиту:', err);
    } finally { 
      setIsTelegramLoading(false); 
    }
  };

  const handleHideCourse = async (id: string) => {
    if (!stats) return;
    const courseToHide = stats.detailedCourses.find(c => c.id === id);
    if (!courseToHide) return;
    
    // Оптимістичне оновлення UI
    setStats({
      ...stats,
      detailedCourses: stats.detailedCourses.filter(c => c.id !== id),
      hiddenCourses: [...(stats.hiddenCourses || []), { id: courseToHide.id, name: courseToHide.name }]
    });

    try {
      await fetchWithAuth(`/auth/courses/${id}/hide`, { method: 'POST' });
    } catch {
       fetchStats(true);
    }
  };

  const handleUnhideCourse = async (id: string) => {
    if (!stats) return;

    // В UI показуємо, що переміщуємо, і запускаємо фетч
    setStats({
      ...stats,
      hiddenCourses: (stats.hiddenCourses || []).filter(c => c.id !== id)
    });

    try {
      await fetchWithAuth(`/auth/courses/${id}/unhide`, { method: 'POST' });
      fetchStats(true); // Робимо рефреш, оскільки тепер треба витягнути таски з гугла
    } catch {
       fetchStats(true);
    }
  };

  const handleHideTask = async (taskId: string) => {
    if (!stats) return;
    
    // Оптимістичне оновлення UI (важко розрахувати статистику на льоту, тому робимо рефреш після успіху)
    try {
      await fetchWithAuth(`/auth/tasks/${taskId}/hide`, { method: 'POST' });
      fetchStats(true);
    } catch {
      fetchStats();
    }
  };

  const handleUnhideTask = async (taskId: string) => {
    if (!stats) return;

    try {
      await fetchWithAuth(`/auth/tasks/${taskId}/unhide`, { method: 'POST' });
      fetchStats(true);
    } catch {
      fetchStats();
    }
  };

  useEffect(() => { 
    if (token) fetchStats(); 
  }, [token, fetchStats]);

  const sortedCourses = useMemo(() => {
    if (!stats?.detailedCourses) return [];
    return [...stats.detailedCourses].sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          const overdueA = a.upcomingTasks.filter(t => t.isOverdue).length;
          const overdueB = b.upcomingTasks.filter(t => t.isOverdue).length;
          if (overdueB !== overdueA) return overdueB - overdueA;
          return a.progress - b.progress;
        case 'overdue':
          return b.upcomingTasks.filter(t => t.isOverdue).length - a.upcomingTasks.filter(t => t.isOverdue).length;
        case 'progress-asc': return a.progress - b.progress;
        case 'progress-desc': return b.progress - a.progress;
        case 'name': return a.name.localeCompare(b.name);
        default: return 0;
      }
    });
  }, [stats?.detailedCourses, sortBy]);

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-12">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-16 gap-6">
        <div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tighter bg-gradient-to-b from-white to-gray-500 bg-clip-text text-transparent">
            Твій прогрес
          </h1>
          <p className="text-gray-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">
            Система управління навчанням DIL-DO
          </p>
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <button 
            onClick={handleConnectTelegram} 
            disabled={isTelegramLoading}
            className="group flex flex-1 md:flex-none items-center gap-2 justify-center px-4 h-14 md:h-16 bg-[#0088cc]/10 hover:bg-[#0088cc]/20 rounded-[20px] border border-[#0088cc]/20 transition-all active:scale-95 disabled:opacity-50"
          >
            <Send className={`w-5 h-5 text-[#0088cc] ${isTelegramLoading ? 'animate-pulse' : ''}`} />
            <span className="text-sm md:text-base font-bold text-[#0088cc]">
              {isTelegramLoading ? '...' : 'Telegram Bot'}
            </span>
          </button>

          <button 
            onClick={() => fetchStats(true)} 
            disabled={loading || isRefreshing}
            className="flex shrink-0 items-center justify-center h-14 md:h-16 w-14 md:w-16 bg-white/5 hover:bg-white/10 rounded-[20px] border border-white/10 transition-all active:scale-95"
          >
            <RefreshCw className={`w-6 h-6 text-gray-400 ${isRefreshing ? 'animate-spin text-amber-500' : ''}`} />
          </button>
          
          <button 
            onClick={handleLogout}
            className="flex shrink-0 items-center justify-center h-14 md:h-16 w-14 md:w-16 bg-red-500/10 hover:bg-red-500/20 rounded-[20px] border border-red-500/20 transition-all active:scale-95"
          >
            <LogOut className="w-6 h-6 text-red-500" />
          </button>
        </div>
      </header>

      {loading ? <StatsSkeleton /> : (
        <div className="space-y-16">
          {/* СЕКЦІЯ RPG HUD */}
          {stats && <DashboardHUD data={stats.gamification} />}
          <div className="space-y-8">
            <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Кількість курсів */}
              <StatCard title="Курси" value={stats?.courses} icon={BookOpen} color="bg-blue-600" />
              
              {/* НАША НОВА РОЗУМНА КАРТКА (Замість звичайної StatCard для дедлайнів) */}
              <NearestDeadlineCard courses={stats?.detailedCourses || []} />
              
              {/* Успішність */}
              <StatCard 
                title="Успішність" 
                value={stats ? `${stats.efficiency}%` : '0%'} 
                icon={Zap} 
                color="bg-amber-500" 
                showProgress 
                progress={stats?.efficiency} 
              />
            </section>

            {/* РУЛЕТКА БОРГІВ (на всю ширину під картками) */}
            <RandomTaskSpinner courses={stats?.detailedCourses || []} />
          </div>

          {/* АНАЛІТИЧНИЙ ГРАФІК (BI-NANCE STYLE) */}
          {stats && <ActivityChart data={stats.activityHistory} />}

          <section>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20">
                  <LayoutGrid className="w-5 h-5 text-blue-500" />
                </div>
                <h2 className="text-3xl font-black tracking-tight uppercase">Дисципліни</h2>
              </div>
              <CustomSelect value={sortBy} onChange={setSortBy} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence mode="popLayout">
                {sortedCourses.map((course) => (
                  <CourseCard 
                    key={course.id} 
                    course={course} 
                    onHide={handleHideCourse}
                    onHideTask={handleHideTask}
                    onUnhideTask={handleUnhideTask}
                  />
                ))}
              </AnimatePresence>
            </div>
          </section>

          {stats?.hiddenCourses && stats.hiddenCourses.length > 0 && (
            <motion.section 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               className="mt-16 pt-8 border-t border-white/10"
            >
               <div className="flex items-center gap-3 mb-6">
                  <h2 className="text-xl font-bold text-gray-500">Архів курсів ({stats.hiddenCourses.length})</h2>
               </div>
               <div className="flex flex-wrap gap-3">
                  {stats.hiddenCourses.map(c => (
                    <motion.div layout key={c.id} className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-semibold text-gray-400 group/archived">
                       <span className="truncate max-w-[200px]">{c.name}</span>
                       <button onClick={() => handleUnhideCourse(c.id)} className="p-1.5 hover:bg-white/10 rounded-md transition-colors" title="Повернути з архіву">
                          <Eye className="w-4 h-4 text-white/30 group-hover/archived:text-white" />
                       </button>
                    </motion.div>
                  ))}
               </div>
            </motion.section>
          )}

          {/* ЗАЛ СЛАВИ (ГІК-АЧІВКИ) */}
          {stats && <AchievementsGallery achievements={stats.achievements} />}
        </div>
      )}
    </div>
  );
}

// --- ГОЛОВНИЙ ЕКСПОРТ (Обгортка) ---
export default function DashboardPage() { 
  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30">
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
          <RotateCw className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      }>
        <DashboardContent />
      </Suspense>
    </div>
  );
}