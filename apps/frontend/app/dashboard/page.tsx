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
  Unlink,
  Trash2,
  Lightbulb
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
import { NewsDrawer } from '@/components/dashboard/NewsDrawer';
import { AddCourseModal } from '@/components/dashboard/AddCourseModal';
import { AddTaskModal } from '@/components/dashboard/AddTaskModal';
import { TaskDetailModal } from '@/components/dashboard/TaskDetailModal';
import { CourseSearch } from '@/components/dashboard/CourseSearch';
import { AddActionMenu } from '@/components/dashboard/AddActionMenu';
import { ConnectProviderModal } from '@/components/dashboard/ConnectProviderModal';
import { FeedbackModal } from '@/components/dashboard/FeedbackModal';
import { smartSearch } from '@/lib/search-utils';
import { Bell, Filter } from 'lucide-react';






// --- Типізація даних ---
export type SortOption = 'priority' | 'overdue' | 'progress-asc' | 'progress-desc' | 'name';

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate: string | null;
  isOverdue: boolean;
  isToday: boolean;
  link: string;
  provider?: string;
  source?: 'AUTOMATED' | 'MANUAL';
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
  source?: 'AUTOMATED' | 'MANUAL';
  enrollmentCode?: string;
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
  submissions?: any[];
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
  const [isNewsOpen, setIsNewsOpen] = useState(false);
  const [newNewsCount, setNewNewsCount] = useState(0);
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [activeCourseForTask, setActiveCourseForTask] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [statsFilter, setStatsFilter] = useState<'all' | 'automated' | 'manual'>('all');
  const [actionQueue, setActionQueue] = useState<{ id: string; type: 'hide-task' | 'unhide-task' | 'hide-course' | 'unhide-course' | 'delete-manual' | 'manual-task-delete'; provider?: string; courseId?: string; data?: any }[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());

  // Завантажуємо приховані ID при старті
  useEffect(() => {
    const saved = localStorage.getItem('dil_deleted_ids');
    if (saved) {
      try {
        const ids = JSON.parse(saved);
        if (Array.isArray(ids)) setDeletedIds(new Set(ids));
      } catch (e) { console.error('Failed to load deleted ids', e); }
    }
  }, []);

  // Зберігаємо при зміні
  useEffect(() => {
    localStorage.setItem('dil_deleted_ids', JSON.stringify(Array.from(deletedIds)));
  }, [deletedIds]);


  // --- Queue Processor ---
  useEffect(() => {
    const processQueue = async () => {
      if (actionQueue.length === 0 || isProcessingQueue) return;
      setIsProcessingQueue(true);

      const action = actionQueue[0];
      try {
        if (action.type === 'hide-task') {
          await fetchWithAuth(`/auth/tasks/${action.id}/hide`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: action.provider })
          });
        } else if (action.type === 'unhide-task') {
          await fetchWithAuth(`/auth/tasks/${action.id}/unhide`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: action.provider })
          });
        } else if (action.type === 'hide-course') {
          await fetchWithAuth(`/auth/courses/${action.id}/hide`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: action.provider })
          });
        } else if (action.type === 'unhide-course') {
          await fetchWithAuth(`/auth/courses/${action.id}/unhide`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ provider: action.provider })
          });
        } else if (action.type === 'delete-manual') {
          await fetchWithAuth(`/manual-courses/${action.id}`, { method: 'DELETE' });
        } else if (action.type === 'manual-task-delete') {
          await fetchWithAuth(`/manual-courses/tasks/${action.id}`, { method: 'DELETE' });
        }

        // Видаляємо виконану дію з черги
        setActionQueue(prev => prev.slice(1));
      } catch (err) {
        console.error('Queue action error:', err);
        // При помилці все одно прибираємо, або можна додати логіку ретраю
        setActionQueue(prev => prev.slice(1));
        fetchStats(true); // Форсуємо рефреш при помилці
      } finally {
        setIsProcessingQueue(false);
      }
    };

    if (actionQueue.length > 0 && !isProcessingQueue) {
       processQueue();
    } else if (actionQueue.length === 0 && !isProcessingQueue) {
       // Коли черга порожня — робимо один фінальний рефреш для синхронізації
       // Але з невеликим затримкою, щоб бек точно все зберіг
       const timer = setTimeout(() => fetchStats(true), 1500);
       return () => clearTimeout(timer);
    }
  }, [actionQueue, isProcessingQueue]);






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
      
      // Відфільтровуємо те, що вже точно видалено локально
      if (data.detailedCourses) {
        data.detailedCourses = data.detailedCourses.filter((c: any) => !deletedIds.has(c.id));
      }
      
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
    setStats(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        detailedCourses: prev.detailedCourses.filter(c => c.id !== id),
        hiddenCourses: [...(prev.hiddenCourses || []), { id: courseToHide.id, name: courseToHide.name, provider: courseToHide.provider }]
      };
    });

    setActionQueue(prev => [...prev, { type: 'hide-course', id, provider }]);
    setDeletedIds(prev => new Set(prev).add(id));
  };


  const handleUnhideCourse = async (id: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    const archivedCourse = stats.hiddenCourses?.find(c => c.id === id);
    if (!archivedCourse) return;
    
    setStats(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        hiddenCourses: (prev.hiddenCourses || []).filter(c => c.id !== id),
        detailedCourses: [...prev.detailedCourses, { 
          ...archivedCourse, 
          teacherName: 'Відновлення...', 
          completed: 0, 
          total: 0, 
          progress: 0, 
          upcomingTasks: [], 
          hiddenTasks: [],
          source: archivedCourse.provider === 'MANUAL' ? 'MANUAL' : 'AUTOMATED' 
        } as any]
      };
    });

    setActionQueue(prev => [...prev, { type: 'unhide-course', id, provider }]);
  };


  const handleHideTask = async (taskId: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    setStats(prev => {
      if (!prev) return prev;
      const newCourses = prev.detailedCourses.map(course => {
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
      return { ...prev, detailedCourses: newCourses };
    });
    setActionQueue(prev => [...prev, { type: 'hide-task', id: taskId, provider }]);
    setDeletedIds(prev => new Set(prev).add(taskId));
  };


  const handleUnhideTask = async (taskId: string, provider: string = 'GOOGLE') => {
    if (!stats) return;

    setStats(prev => {
      if (!prev) return prev;
      const newCourses = prev.detailedCourses.map(course => {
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
      return { ...prev, detailedCourses: newCourses };
    });
    setActionQueue(prev => [...prev, { type: 'unhide-task', id: taskId, provider }]);
  };




  const handleDeleteManualCourse = (id: string) => {
    if (!stats) return;
    const course = stats.detailedCourses.find(c => c.id === id);
    if (!course) return;

    // Якщо є таски — просимо підтвердження
    if (course.upcomingTasks.length > 0 && !courseToDelete) {
      setCourseToDelete(course);
      return;
    }

    // Безпосереднє видалення (якщо тасок нема або вже підтверджено)
    setStats(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        detailedCourses: prev.detailedCourses.filter(c => c.id !== id)
      };
    });

    setActionQueue(prev => [...prev, { type: 'delete-manual', id }]);
    setDeletedIds(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setCourseToDelete(null);
  };


  const handleManualTaskAction = async (taskId: string, action: 'DONE' | 'DELETE' | 'UPDATE', data?: any) => {
    if (!stats) return;

    if (action === 'DELETE') {
      setStats(prev => {
        if (!prev) return prev;
        const newCourses = prev.detailedCourses.map(course => ({
          ...course,
          upcomingTasks: course.upcomingTasks.filter(t => t.id !== taskId)
        }));
        return { ...prev, detailedCourses: newCourses };
      });
      setActionQueue(prev => [...prev, { type: 'manual-task-delete', id: taskId }]);
      return;
    }

    if (action === 'DONE') {
      // Оптимістичне позначення як виконаного
      setStats(prev => {
        if (!prev) return prev;
        const newCourses = prev.detailedCourses.map(course => ({
          ...course,
          upcomingTasks: course.upcomingTasks.filter(t => t.id !== taskId),
          completed: course.upcomingTasks.some(t => t.id === taskId) ? course.completed + 1 : course.completed
        }));
        return { ...prev, detailedCourses: newCourses };
      });
      
      try {
        await fetchWithAuth(`/manual-courses/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isCompleted: true })
        });
        fetchStats(true);
      } catch (err) {
        console.error('Failed to mark task as done:', err);
      }
      return;
    }

    // Решта дій (UPDATE)
    try {
      if (action === 'UPDATE') {
        await fetchWithAuth(`/manual-courses/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      }
      fetchStats(true);
    } catch (err) {
      console.error('Failed to act on manual task:', err);
    }
  };





  useEffect(() => {

    if (token) fetchStats();
  }, [token, fetchStats]);

  const sortedCourses = useMemo(() => {
    if (!stats?.detailedCourses) return [];
    
    // 0. Filter by deletedIds (Чорний список)
    let filtered = stats.detailedCourses.filter(c => !deletedIds.has(c.id));
    
    // 1. Filter by source (All/Automated/Manual)

    if (statsFilter === 'automated') {
      filtered = filtered.filter(c => c.source === 'AUTOMATED');
    } else if (statsFilter === 'manual') {
      filtered = filtered.filter(c => c.source === 'MANUAL');
    }

    // 2. Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(course => 
        smartSearch(searchQuery, [course.name, course.teacherName])
      );
    }

    // 3. Sort
    return filtered.sort((a, b) => {
      // Пріоритет: активні дисципліни з завданнями проти порожніх/завершених
      const aHasTasks = a.upcomingTasks.length > 0;
      const bHasTasks = b.upcomingTasks.length > 0;
      
      // Якщо в одному є таски, а в іншому нема — той що з тасками вище
      if (aHasTasks && !bHasTasks) return -1;
      if (!aHasTasks && bHasTasks) return 1;

      // Якщо обоє без тасок — сортуємо за прогресом (завершені в самий кінець)
      if (!aHasTasks && !bHasTasks) {
        return a.progress - b.progress;
      }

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
  }, [stats?.detailedCourses, sortBy, searchQuery, statsFilter]);

  const displayStats = useMemo(() => {
    if (!stats) return null;
    
    let filteredCourses = stats.detailedCourses.filter(c => !deletedIds.has(c.id));
    let filteredSubmissions = stats.submissions || [];


    if (statsFilter !== 'all') {
      filteredCourses = stats.detailedCourses.filter(c => 
        statsFilter === 'automated' ? c.source === 'AUTOMATED' : c.source === 'MANUAL'
      );
      
      filteredSubmissions = (stats.submissions || []).filter(s => 
        statsFilter === 'automated' ? s.provider !== 'MANUAL' : s.provider === 'MANUAL'
      );
    }

    const total = filteredCourses.reduce((acc, c) => acc + c.total, 0);
    const completed = filteredCourses.reduce((acc, c) => acc + c.completed, 0);
    
    // Побудова подвійної історії для графіка
    const buildHistory = (subs: any[]) => {
      const map: Record<string, number> = {};
      subs.forEach(sub => {
        const d = new Date(sub.submittedAt);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const date = `${year}-${month}-${day}`;
        map[date] = (map[date] || 0) + 1;
      });
      return Object.entries(map)
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([date, count]) => ({ date, count }));
    };

    const autoSubs = (stats.submissions || []).filter(s => s.provider !== 'MANUAL');
    const manualSubs = (stats.submissions || []).filter(s => s.provider === 'MANUAL');

    return {
      ...stats,
      courses: filteredCourses.length,
      efficiency: total > 0 ? Math.round((completed / total) * 100) : 0,
      activityHistory: buildHistory(filteredSubmissions),
      autoHistory: buildHistory(autoSubs),
      manualHistory: buildHistory(manualSubs)
    };
  }, [stats, statsFilter]);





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

        <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto justify-between md:justify-end">
          <button
            onClick={handleConnectTelegram}
            disabled={isTelegramLoading}
            className="group flex flex-1 md:flex-none items-center gap-2 justify-center px-2 md:px-4 h-12 md:h-16 bg-[#0088cc]/10 hover:bg-[#0088cc]/20 rounded-xl md:rounded-[20px] border border-[#0088cc]/20 transition-all active:scale-95 disabled:opacity-50"
          >
            <Send className={`w-4 h-4 md:w-5 md:h-5 text-[#0088cc] ${isTelegramLoading ? 'animate-pulse' : ''}`} />
            <span className="hidden md:inline text-sm md:text-base font-bold text-[#0088cc]">
              {isTelegramLoading ? '...' : 'Bot'}
            </span>
          </button>

          {/* КНОПКА НОВИН (V2.0) */}
          <button
            onClick={() => setIsNewsOpen(true)}
            className="relative group flex flex-1 md:flex-none items-center gap-2 justify-center px-2 md:px-4 h-12 md:h-16 bg-white/5 hover:bg-white/10 rounded-xl md:rounded-[20px] border border-white/10 transition-all active:scale-95 overflow-visible"
          >
            <Bell className="w-5 h-5 text-gray-400 group-hover:text-blue-400 group-hover:rotate-12 transition-all" />
            <span className="hidden md:inline text-sm md:text-base font-bold text-gray-400 group-hover:text-white transition-colors">
              Новини
            </span>
            
            {newNewsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-[#050505] animate-bounce shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                {newNewsCount}
              </span>
            )}
          </button>




          <button
            onClick={fetchStats.bind(null, true)}
            disabled={loading || isRefreshing}
            className="flex shrink-0 items-center justify-center h-12 md:h-16 w-12 md:w-16 bg-white/5 hover:bg-white/10 rounded-xl md:rounded-[20px] border border-white/10 transition-all active:scale-95"
          >
            <RefreshCw className={`w-5 h-5 md:w-6 md:h-6 text-gray-400 ${isRefreshing ? 'animate-spin text-amber-500' : ''}`} />
          </button>

          <AddActionMenu 
            onAddCourse={() => setIsAddCourseOpen(true)}
            onSyncSystem={() => setIsConnectOpen(true)}
            onSuggestIdea={() => setIsFeedbackOpen(true)}
          />

          <button
            onClick={handleLogout}
            className="flex shrink-0 items-center justify-center h-12 md:h-16 w-12 md:w-16 bg-red-500/5 hover:bg-red-500/10 rounded-xl md:rounded-[20px] border border-red-500/10 transition-all active:scale-95"
          >
            <LogOut className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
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
              <StatCard title="Курси" value={displayStats?.courses} icon={BookOpen} color="bg-blue-600" />

              {/* НАША НОВА РОЗУМНА КАРТКА */}
              <NearestDeadlineCard courses={displayStats?.detailedCourses || []} />

              {/* Успішність */}
              <StatCard
                title="Успішність"
                value={displayStats ? `${displayStats.efficiency}%` : '0%'}
                icon={Zap}
                color="bg-amber-500"
                showProgress
                progress={displayStats?.efficiency}
              />
            </section>


            {/* РУЛЕТКА БОРГІВ (на всю ширину під картками) */}
            <ErrorBoundary>
              <RandomTaskSpinner courses={displayStats?.detailedCourses || []} />
            </ErrorBoundary>
          </div>


          {/* АНАЛІТИЧНИЙ ГРАФІК */}
          {displayStats && (
            <ErrorBoundary>
              <ActivityChart 
                data={displayStats.activityHistory} 
                autoData={displayStats.autoHistory}
                manualData={displayStats.manualHistory}
                statsFilter={statsFilter}
              />
            </ErrorBoundary>
          )}



          <section>
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-10 gap-6">
              <div className="flex flex-col md:flex-row md:items-center gap-6 w-full md:w-auto">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-500/10 rounded-2xl flex items-center justify-center border border-blue-500/20 shadow-lg shadow-blue-500/5">
                    <LayoutGrid className="w-5 h-5 text-blue-500" />
                  </div>
                  <h2 className="text-3xl font-black tracking-tight uppercase italic underline decoration-blue-500/30 decoration-4 underline-offset-8">Дисципліни</h2>
                </div>

                {/* Фільтр статистики - ПЕРЕНЕСЕНО СЮДИ */}
                <div className="p-1 bg-white/[0.03] rounded-2xl border border-white/10 flex flex-wrap gap-1 shadow-inner group/filter">
                  {[
                    { id: 'all', label: 'Всі' },
                    { id: 'automated', label: 'Підключені' },
                    { id: 'manual', label: 'Свої' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setStatsFilter(f.id as any)}
                      className={`flex-1 md:flex-none px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all duration-300 ${
                        statsFilter === f.id 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 scale-105 z-10' 
                        : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'

                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                <CourseSearch value={searchQuery} onChange={setSearchQuery} />
                <CustomSelect value={sortBy} onChange={setSortBy} />
              </div>
            </div>

            <div className="relative">
              <AnimatePresence mode="popLayout">
                {sortedCourses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {sortedCourses.map((course) => (
                      <ErrorBoundary key={course.id}>
                        <CourseCard
                          course={course}
                          onHide={(id) => handleHideCourse(id, course.provider || 'GOOGLE')}
                          onHideTask={(tid) => course.source === 'MANUAL' ? handleManualTaskAction(tid, 'DELETE') : handleHideTask(tid, course.provider || 'GOOGLE')}
                          onUnhideTask={handleUnhideTask}
                          onAddTask={(cid) => setActiveCourseForTask(cid)}
                          onDeleteManual={handleDeleteManualCourse}
                          onDeleteTask={(tid) => handleManualTaskAction(tid, 'DELETE')}
                          onTaskClick={(tid) => {
                            const task = course.upcomingTasks.find(t => t.id === tid);
                            if (task) setSelectedTask(task);
                          }}
                          loadingIds={loadingTaskIds}
                        />
                      </ErrorBoundary>
                    ))}
                  </div>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center py-24 px-6 bg-white/[0.02] border border-dashed border-white/10 rounded-[40px]"
                  >
                    <div className="w-20 h-20 bg-blue-500/5 rounded-full flex items-center justify-center mb-6 border border-blue-500/10">
                      <LayoutGrid className="w-10 h-10 text-blue-500/20" />
                    </div>
                    <h3 className="text-xl font-black text-white/40 uppercase italic tracking-widest mb-2">
                       {statsFilter === 'manual' ? "Ви ще не додавали свої курси :(" : "Тут поки порожньо..."}
                    </h3>
                    <p className="text-sm font-bold text-gray-600 text-center max-w-md">
                      {statsFilter === 'manual' 
                        ? "Тисни на кнопку «Додати», щоб створити свій перший навчальний курс та почати трекати прогрес"
                        : "Підключи освітню систему або додай свій курс вручну, щоб побачити аналітику"}
                    </p>
                  </motion.div>
                )}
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

      <AddCourseModal 
        isOpen={isAddCourseOpen}
        onClose={() => setIsAddCourseOpen(false)}
        onSuccess={() => fetchStats(true)}
      />

      <AddTaskModal 
        courseId={activeCourseForTask}
        onClose={() => setActiveCourseForTask(null)}
        onSuccess={() => fetchStats(true)}
      />

      <NewsDrawer 
        isOpen={isNewsOpen} 
        onClose={() => setIsNewsOpen(false)} 
        onNewNewsCount={setNewNewsCount}
      />

      <FeedbackModal 
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
      />

      <AnimatePresence>
        {selectedTask && (
          <TaskDetailModal
            task={selectedTask}
            onClose={() => setSelectedTask(null)}
            onDelete={(tid) => {
              handleManualTaskAction(tid, 'DELETE');
              setSelectedTask(null);
            }}
            onToggleComplete={(tid) => {
              handleManualTaskAction(tid, 'DONE');
              setSelectedTask(null);
            }}
            onUpdate={(tid, data) => {
              handleManualTaskAction(tid, 'UPDATE', data);
            }}
          />
        )}
      </AnimatePresence>

      {/* Модалка підтвердження видалення курсу */}
      <AnimatePresence>
        {courseToDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-[#0D0D0D] border border-red-500/20 rounded-[24px] md:rounded-[32px] overflow-hidden shadow-2xl shadow-red-500/10"
            >
              <div className="p-6 md:p-8 text-center">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 md:mb-6 border border-red-500/20">
                  <Trash2 className="w-6 h-6 md:w-8 md:h-8 text-red-500" />
                </div>
                <h3 className="text-lg md:text-xl font-black text-white uppercase italic tracking-wider mb-3 md:mb-4">Видалити дисципліну?</h3>
                <p className="text-xs md:text-gray-400 font-bold mb-6 md:mb-8 px-2">
                  У вас ще є <span className="text-red-400">{courseToDelete?.upcomingTasks?.length || 0}</span> незавершених завдань. 
                  Ви впевнені, що хочете видалити курс <span className="text-white">"{courseToDelete?.name}"</span> разом із ними?
                </p>
                <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                  <button
                    onClick={() => setCourseToDelete(null)}
                    className="order-2 sm:order-1 flex-1 py-3 md:py-4 bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-widest rounded-xl md:rounded-2xl transition-all text-xs md:text-sm"
                  >
                    Ні, лишити
                  </button>
                  <button
                    onClick={() => handleDeleteManualCourse(courseToDelete.id)}
                    className="order-1 sm:order-2 flex-1 py-3 md:py-4 bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-widest rounded-xl md:rounded-2xl shadow-lg shadow-red-600/20 transition-all active:scale-95 text-xs md:text-sm"
                  >
                    Так, видалити
                  </button>
                </div>
              </div>
            </motion.div>

          </motion.div>
        )}
      </AnimatePresence>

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