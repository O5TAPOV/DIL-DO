'use client';
import { Calendar, ExternalLink, CheckCircle2 } from 'lucide-react';

interface Task {
  id: string;
  title: string;
  dueDate: string | null;
  isOverdue: boolean;
  link: string;
}

interface Course {
  name: string;
  upcomingTasks: Task[];
}

export const NearestDeadlineCard = ({ courses }: { courses: Course[] }) => {
  const getMostUrgentTask = () => {
    const allTasks: { courseName: string; task: Task }[] = [];
    courses.forEach(course => {
      course.upcomingTasks.forEach(task => {
        allTasks.push({ courseName: course.name, task });
      });
    });

    if (allTasks.length === 0) return null;

    return allTasks.sort((a, b) => {
      // 1. Пріоритет №1: Прострочені (isOverdue)
      if (a.task.isOverdue && !b.task.isOverdue) return -1;
      if (!a.task.isOverdue && b.task.isOverdue) return 1;

      // 2. Пріоритет №2: Найближчі за датою (якщо обидва не прострочені або обидва прострочені)
      if (a.task.dueDate && b.task.dueDate) {
        const dateA = parseDate(a.task.dueDate);
        const dateB = parseDate(b.task.dueDate);
        return dateA.getTime() - dateB.getTime();
      }

      // 3. Пріоритет №3: Завдання з датою важливіші за завдання "Без дедлайну"
      if (a.task.dueDate && !b.task.dueDate) return -1;
      if (!a.task.dueDate && b.task.dueDate) return 1;

      return 0;
    })[0];
  };

  // Допоміжна функція для парсингу дати формату  "DD.MM"
  const parseDate = (dateStr: string) => {
    const [day, month] = dateStr.split('.').map(Number);
    const now = new Date();
    // Створюємо об'єкт дати для поточного року
    return new Date(now.getFullYear(), month - 1, day, 23, 59);
  };

  const urgentItem = getMostUrgentTask();

  return (
    <div className="p-6 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 hover:border-white/20 transition-all duration-500 shadow-2xl flex flex-col justify-between h-full">
      <div>
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[2px] mb-4">Найближчий дедлайн</p>
        
        {urgentItem ? (
          <div className="flex items-start gap-4 mb-2">
            <div className="p-3 rounded-2xl bg-red-600 shadow-lg shadow-red-600/20 shrink-0">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black text-red-400 uppercase tracking-tight truncate mb-0.5">
                {urgentItem.courseName}
              </p>
              <h4 className="text-lg font-bold text-white leading-tight line-clamp-2">
                {urgentItem.task.title}
              </h4>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-green-600 shadow-lg shadow-green-600/20">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <p className="text-xl font-black text-white">Чисто!</p>
          </div>
        )}
      </div>

      {urgentItem && (
        <a 
          href={urgentItem.task.link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5 transition-all group"
        >
          <span className="text-[10px] font-black uppercase text-gray-400 group-hover:text-white transition-colors">
            {urgentItem.task.isOverdue  ? '⚠️ ПРОСТРОЧЕНО' : urgentItem.task.dueDate 
            ? `📅 ДО ${urgentItem.task.dueDate}` : '📑 БЕЗ ДЕДЛАЙНУ'}
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
        </a>
      )}
    </div>
  );
};