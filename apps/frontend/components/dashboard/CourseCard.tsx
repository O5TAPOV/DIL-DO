'use client';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

interface Task {
  title: string;
  dueDate: string;
  isOverdue: boolean;
  isToday: boolean;
}

interface CourseCardProps {
  name: string;
  progress: number;
  tasks: Task[];
}

export const CourseCard = ({ name, progress, tasks }: CourseCardProps) => (
  <div className="p-6 bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 hover:border-white/20 transition-all">
    <div className="flex justify-between items-start mb-4">
      <h3 className="text-lg font-bold text-white max-w-[70%] leading-tight">{name}</h3>
      <span className="text-2xl font-black text-amber-500">{progress}%</span>
    </div>

    {/* Прогрес-бар курсу */}
    <div className="h-1.5 w-full bg-white/10 rounded-full mb-6 overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
      />
    </div>

    {/* Список завдань */}
    <div className="space-y-3">
      {tasks.length > 0 ? (
        tasks.slice(0, 2).map((task, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-white/5 rounded-2xl border border-white/5">
            {task.isOverdue ? (
              <AlertCircle className="w-4 h-4 text-red-500 mt-1 shrink-0" />
            ) : task.isToday ? (
              <Clock className="w-4 h-4 text-amber-500 mt-1 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-gray-500 mt-1 shrink-0" />
            )}
            <div>
              <p className="text-sm font-medium text-gray-200 line-clamp-1">{task.title}</p>
              <p className={`text-[10px] font-bold uppercase ${task.isOverdue ? 'text-red-400' : 'text-gray-500'}`}>
                {task.isOverdue ? 'Дедлайн прострочено 💀' : task.isToday ? 'Сьогодні до 23:59 🔥' : `Дедлайн: ${task.dueDate}`}
              </p>
            </div>
          </div>
        ))
      ) : (
        <p className="text-xs text-gray-500 italic">Всі хвости підтягнуті ✅</p>
      )}
      
      {tasks.length > 2 && (
        <p className="text-[10px] text-center text-gray-500 font-bold uppercase tracking-widest pt-2">
          + Ще {tasks.length - 2} завдання
        </p>
      )}
    </div>
  </div>
);