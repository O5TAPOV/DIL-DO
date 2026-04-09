'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dices, ExternalLink, X } from 'lucide-react';

interface Task {
  title: string;
  link: string;
}

interface Course {
  name: string;
  upcomingTasks: Task[];
}

export const RandomTaskSpinner = ({ courses }: { courses: Course[] }) => {
  const [isSpinning, setIsSpinning] = useState(false);
  const [result, setResult] = useState<{ courseName: string; task: Task } | null>(null);
  const [displayText, setDisplayText] = useState("КРУТИТИ РУЛЕТКУ БОРГІВ");

  // Збираємо всі таски в один масив
  const allTasks = courses.flatMap(course => 
    course.upcomingTasks.map(task => ({ courseName: course.name, task }))
  );

  const spinRoulette = () => {
    if (allTasks.length === 0) {
      setDisplayText("У ТЕБЕ НЕМАЄ БОРГІВ 🎉");
      return;
    }

    setIsSpinning(true);
    setResult(null);
    let iterations = 0;
    const maxIterations = 20; // Скільки разів "блимне" текст
    const intervalTime = 80; // Швидкість блимання

    const interval = setInterval(() => {
      const randomTask = allTasks[Math.floor(Math.random() * allTasks.length)];
      setDisplayText(randomTask.task.title); // Показуємо рандомний текст
      iterations++;

      if (iterations >= maxIterations) {
        clearInterval(interval);
        // Фінальний вибір
        const finalTask = allTasks[Math.floor(Math.random() * allTasks.length)];
        setResult(finalTask);
        setIsSpinning(false);
        setDisplayText("КРУТИТИ ЩЕ РАЗ 🎲");
      }
    }, intervalTime);
  };

  return (
    <div className="mt-8 bg-gradient-to-r from-purple-600/10 to-blue-600/10 p-1 rounded-[32px] border border-white/5 relative overflow-hidden group">
      
      {/* Кнопка запуску */}
      {!result ? (
        <button 
          onClick={spinRoulette}
          disabled={isSpinning}
          className="w-full py-6 flex flex-col items-center justify-center gap-3 bg-white/[0.03] hover:bg-white/[0.08] rounded-[28px] transition-all active:scale-[0.98]"
        >
          <motion.div 
            animate={{ rotate: isSpinning ? 360 : 0 }}
            transition={{ duration: 0.5, repeat: isSpinning ? Infinity : 0, ease: "linear" }}
          >
            <Dices className={`w-8 h-8 ${isSpinning ? 'text-amber-400' : 'text-purple-400'}`} />
          </motion.div>
          <span className="text-sm md:text-base font-black tracking-[0.2em] uppercase text-white/80 h-6 overflow-hidden">
             {displayText}
          </span>
        </button>
      ) : (
        /* Результат рулетки */
        <AnimatePresence>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full p-6 bg-[#0A0A0A] rounded-[28px] flex justify-between items-center gap-4 relative"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black text-purple-400 uppercase tracking-widest mb-1">
                Випав джекпот: {result.courseName}
              </p>
              <h4 className="text-lg font-bold text-white truncate">{result.task.title}</h4>
            </div>
            
            <div className="flex gap-2">
              <a 
                href={result.task.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center w-12 h-12 bg-purple-500/20 hover:bg-purple-500/40 rounded-2xl border border-purple-500/30 transition-all"
              >
                <ExternalLink className="w-5 h-5 text-purple-300" />
              </a>
              <button 
                onClick={() => setResult(null)}
                className="flex items-center justify-center w-12 h-12 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};