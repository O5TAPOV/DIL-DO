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
  RefreshCw,
  Plus,
  Unlink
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
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { CourseCard } from '@/components/dashboard/CourseCard';
import { CustomSelect } from '@/components/dashboard/SortSelect';
import { ConnectProviderModal } from '@/components/dashboard/ConnectProviderModal';
import { CourseSearch } from '@/components/dashboard/CourseSearch';
import { smartSearch } from '@/lib/search-utils';


// --- Типізація даних ---
export type SortOption = 'priority' | 'overdue' | 'progress-asc' | 'progress-desc' | 'name';

export interface Task {
  id: string;
  title: string;
  dueDate: string | null;
  isOverdue: boolean;
  isToday: boolean;
  link: string;
  provider?: string;
}


export interface Course {
  id: string;
  name: string;
  teacherName: string;
  completed: number;
  total: number;
  progress: number;
  upcomingTasks: Task[];
  hiddenTasks: Task[];
  provider?: string;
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
  hiddenCourses?: { id: string; name: string; provider?: string }[];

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
  connectedAccounts?: {
    provider: string;
    providerId: string;
    daysLeft: number | null;
    isExpired: boolean;
  }[];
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

// --- Компонент Дашборду ---
function DashboardContent() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingTaskIds, setLoadingTaskIds] = useState<Set<string>>(new Set());
  const [isTelegramLoading, setIsTelegramLoading] = useState(false);
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('priority');
  const [searchQuery, setSearchQuery] = useState('');


  useEffect(() => {
    const urlToken = searchParams.get('token');
    const savedToken = localStorage.getItem('dil_app_token');

    if (urlToken) {
      localStorage.setItem('dil_app_token', urlToken);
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
        if (!localStorage.getItem('dil_app_token')) window.location.href = '/';
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const handleLogout = () => {
    localStorage.removeItem('dil_app_token');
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

  const handleDisconnect = async (provider: string, providerId: string) => {
    if (!confirm(`Ви впевнені, що хочете відключити ${provider}? Усі дані про завдання будуть приховані.`)) return;
    
    try {
      await fetchWithAuth('/auth/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, providerId })
      });
      fetchStats(true);
    } catch (err) {
      alert('Не вдалося відключити акаунт');
    }
  };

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

  const handleHideCourse = async (id: string, provider: string = 'GOOGLE') => {
    if (!stats) return;
    const courseToHide = stats.detailedCourses.find(c => c.id === id);
    if (!courseToHide) return;

    // Оптимістичне оновлення UI
    const oldStats = { ...stats };
    setStats({
      ...stats,
      detailedCourses: stats.detailedCourses.filter(c => c.id !== id),
      hiddenCourses: [...(stats.hiddenCourses || []), { id: courseToHide.id, name: courseToHide.name, provider: courseToHide.provider }]
    });

    try {
      setLoadingTaskIds(prev => new Set(prev).add(`course-${id}`));
      await fetchWithAuth(`/auth/courses/${id}/hide`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
    } catch {
      setStats(oldStats);
      fetchStats(true);
    } finally {
      setLoadingTaskIds(prev => {
        const next = new Set(prev);
        next.delete(`course-${id}`);
        return next;
      });
    }
  };

  const handleUnhideCourse = async (id: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    // В UI показуємо, що переміщуємо, і запускаємо фетч
    const oldStats = { ...stats };
    setStats({
      ...stats,
      hiddenCourses: (stats.hiddenCourses || []).filter(c => c.id !== id)
    });

    try {
      setLoadingTaskIds(prev => new Set(prev).add(`course-${id}`));
      await fetchWithAuth(`/auth/courses/${id}/unhide`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      fetchStats(true);
    } catch {
      setStats(oldStats);
      fetchStats(true);
    } finally {
      setLoadingTaskIds(prev => {
        const next = new Set(prev);
        next.delete(`course-${id}`);
        return next;
      });
    }
  };


  const handleHideTask = async (taskId: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    // --- Оптимістичне оновлення ---
    const newCourses = stats.detailedCourses.map(course => {
      const task = course.upcomingTasks.find(t => t.id === taskId);
      if (task && (course.provider === provider || (!course.provider && provider === 'GOOGLE'))) {
        return {
          ...course,
          upcomingTasks: course.upcomingTasks.filter(t => t.id !== taskId),
          hiddenTasks: [...(course.hiddenTasks || []), task]
        };
      }
      return course;
    });

    const oldStats = { ...stats };
    setStats({ ...stats, detailedCourses: newCourses });

    try {
      setLoadingTaskIds(prev => new Set(prev).add(taskId));
      await fetchWithAuth(`/auth/tasks/${taskId}/hide`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      // Після успіху все одно робимо рефреш для синхронізації прогресу/статистики
      fetchStats(true);
    } catch {
      setStats(oldStats);
      fetchStats();
    } finally {
      setLoadingTaskIds(prev => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };

  const handleUnhideTask = async (taskId: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    // --- Оптимістичне оновлення ---
    const newCourses = stats.detailedCourses.map(course => {
      const task = course.hiddenTasks?.find(t => t.id === taskId);
      if (task && (course.provider === provider || (!course.provider && provider === 'GOOGLE'))) {
        return {
          ...course,
          hiddenTasks: course.hiddenTasks.filter(t => t.id !== taskId),
          upcomingTasks: [...(course.upcomingTasks || []), task]
        };
      }
      return course;
    });

    const oldStats = { ...stats };
    setStats({ ...stats, detailedCourses: newCourses });

    try {
      setLoadingTaskIds(prev => new Set(prev).add(taskId));
      await fetchWithAuth(`/auth/tasks/${taskId}/unhide`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider })
      });
      fetchStats(true);
    } catch {
      setStats(oldStats);
      fetchStats();
    } finally {
      setLoadingTaskIds(prev => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };





  useEffect(() => {
    if (token) fetchStats();
  }, [token, fetchStats]);

  const sortedCourses = useMemo(() => {
    if (!stats?.detailedCourses) return [];
    
    // First, filter by search query
    let filtered = [...stats.detailedCourses];
    if (searchQuery) {
      filtered = filtered.filter(course => 
        smartSearch(searchQuery, [course.name, course.teacherName])
      );
    }

    return filtered.sort((a, b) => {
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
  }, [stats?.detailedCourses, sortBy, searchQuery]);


  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 md:p-12">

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
            className="group flex flex-1 md:flex-none items-center gap-2 justify-center px-3 sm:px-4 h-14 md:h-16 bg-[#0088cc]/10 hover:bg-[#0088cc]/20 rounded-[20px] border border-[#0088cc]/20 transition-all active:scale-95 disabled:opacity-50"
          >
            <Send className={`w-4 h-4 sm:w-5 sm:h-5 text-[#0088cc] ${isTelegramLoading ? 'animate-pulse' : ''}`} />
            <span className="hidden sm:inline text-sm md:text-base font-bold text-[#0088cc]">
              {isTelegramLoading ? '...' : 'Bot'}
            </span>
          </button>



          <button
            onClick={() => setIsConnectOpen(true)}
            className="group flex flex-1 md:flex-none items-center gap-2 justify-center px-3 sm:px-4 h-14 md:h-16 bg-blue-500/10 hover:bg-blue-500/20 rounded-[20px] border border-blue-500/20 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
            <span className="hidden sm:inline text-sm md:text-base font-bold text-blue-400">
               Підключити систему
            </span>
          </button>





          <button
            onClick={fetchStats.bind(null, true)}
            disabled={loading || isRefreshing}
            className="flex shrink-0 items-center justify-center h-14 md:h-16 w-14 md:w-16 bg-white/5 hover:bg-white/10 rounded-[20px] border border-white/10 transition-all active:scale-95"
          >
            <RefreshCw className={`w-5 h-5 sm:w-6 sm:h-6 text-gray-400 ${isRefreshing ? 'animate-spin text-amber-500' : ''}`} />
          </button>

          <button
            onClick={handleLogout}
            className="flex shrink-0 items-center justify-center h-14 md:h-16 w-14 md:w-16 bg-red-500/10 hover:bg-red-500/20 rounded-[20px] border border-red-500/20 transition-all active:scale-95"
          >
            <LogOut className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
          </button>

        </div>
      </header>

      {/* Account Status / Token Health Section */}
      {stats?.connectedAccounts && stats.connectedAccounts.length > 0 && (
         <motion.section 
           initial={{ opacity: 0, y: -10 }}
           animate={{ opacity: 1, y: 0 }}
           className="mb-12 flex flex-wrap gap-4"
         >
            {(stats.connectedAccounts || []).map((acc, idx: number) => {


               const isCanvas = acc.provider === 'CANVAS';
               const days = acc.daysLeft;
               
               // Color logic: White -> Orange -> Red
               let textColor = 'text-gray-400';
               let glowClass = '';

               if (days !== null) {
                  if (days < 7) {
                    textColor = 'text-red-500';
                    glowClass = 'shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse';
                  } else if (days < 30) {
                    textColor = 'text-orange-400';
                  } else {
                    textColor = 'text-blue-400';
                  }
               }

               return (
                 <div 
                   key={idx}
                   className={`px-4 py-2 bg-white/[0.03] border border-white/10 rounded-2xl flex items-center justify-between gap-6 transition-all group/acc-item ${glowClass}`}
                 >
                    <div className="flex items-center gap-3">
                         <div className={`w-2 h-2 rounded-full ${acc.isExpired ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.8)]'}`} />
                         <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 leading-none mb-1">
                            {acc.provider === 'GOOGLE' ? 'Classroom' : acc.provider}
                        </span>
                        <span className={`text-[11px] font-bold ${textColor}`}>
                            {acc.isExpired ? 'Токен недійсний' : (
                                days !== null ? `${days} днів до оновлення` : 'Активно'
                            )}
                        </span>
                        </div>
                    </div>

                    <button
                      onClick={() => handleDisconnect(acc.provider, acc.providerId)}
                      className="opacity-0 group-hover/acc-item:opacity-100 p-1.5 hover:bg-red-500/10 rounded-lg transition-all text-red-500/40 hover:text-red-500"
                      title="Відключити систему"
                    >
                       <Unlink className="w-3.5 h-3.5" />
                    </button>
                 </div>
               );
            })}
         </motion.section>
      )}

      {loading ? <StatsSkeleton /> : (
        <div className="space-y-16">
          {/* СЕКЦІЯ RPG HUD */}
          {stats && <ErrorBoundary><DashboardHUD data={stats.gamification} /></ErrorBoundary>}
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
            <ErrorBoundary>
              <RandomTaskSpinner courses={stats?.detailedCourses || []} />
            </ErrorBoundary>
          </div>

          {/* АНАЛІТИЧНИЙ ГРАФІК (BI-NANCE STYLE) */}
          {stats && <ErrorBoundary><ActivityChart data={stats.activityHistory} /></ErrorBoundary>}

          <section>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20">
                  <LayoutGrid className="w-5 h-5 text-blue-500" />
                </div>
                <h2 className="text-3xl font-black tracking-tight uppercase">Дисципліни</h2>
              </div>
              <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
                <CourseSearch value={searchQuery} onChange={setSearchQuery} />
                <CustomSelect value={sortBy} onChange={setSortBy} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence mode="popLayout">
                {sortedCourses.map((course) => (
                  <ErrorBoundary key={course.id}>
                    <CourseCard
                      course={course}
                      onHide={(id) => handleHideCourse(id, course.provider)}
                      onHideTask={handleHideTask}
                      onUnhideTask={handleUnhideTask}
                      loadingIds={loadingTaskIds}
                    />
                  </ErrorBoundary>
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
                    <button 
                      onClick={() => handleUnhideCourse(c.id, c.provider)} 
                      disabled={loadingTaskIds.has(`course-${c.id}`)}
                      className="p-1.5 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50" 
                      title="Повернути з архіву"
                    >
                      {loadingTaskIds.has(`course-${c.id}`) ? (
                        <RotateCw className="w-4 h-4 text-white/30 animate-spin" />
                      ) : (
                        <RotateCw className="w-4 h-4 text-white/30 group-hover/archived:text-white" />
                      )}
                    </button>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}


          {/* ЗАЛ СЛАВИ (ГІК-АЧІВКИ) */}
          {stats && <ErrorBoundary><AchievementsGallery achievements={stats.achievements} /></ErrorBoundary>}
        </div>
      )}
      
      <ConnectProviderModal 
        isOpen={isConnectOpen} 
        onClose={() => setIsConnectOpen(false)}
        onSuccess={() => fetchStats(true)}
      />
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
        <ErrorBoundary>
          <DashboardContent />
        </ErrorBoundary>
      </Suspense>
    </div>
  );
}