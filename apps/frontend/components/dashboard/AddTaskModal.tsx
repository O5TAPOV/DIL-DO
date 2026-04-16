'use client';

import { useState, Fragment } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, FileText, Calendar, Plus, Loader2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';

interface AddTaskModalProps {
  courseId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddTaskModal = ({ courseId, onClose, onSuccess }: AddTaskModalProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [link, setLink] = useState('');
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !courseId) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetchWithAuth(`/manual-courses/${courseId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title, 
          description: description.trim() || null,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          link: link.trim() || null
        }),
      });


      if (res && res.ok) {
        setTitle('');
        setDescription('');
        setDueDate('');
        setLink('');
        onSuccess();

        onClose();
      } else {
        setError('Не вдалося додати завдання. Спробуйте пізніше.');
      }
    } catch (err) {
      setError('Сталася помилка при зʼєднанні з сервером.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {courseId && (
        <Fragment>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[150]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 flex items-center justify-center p-4 z-[151] pointer-events-none"
          >
            <div className="bg-[#0f0f0f] w-full max-w-md rounded-[32px] border border-white/10 shadow-2xl overflow-hidden pointer-events-auto">
              <div className="p-4 md:p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-blue-600/20 rounded-xl md:rounded-2xl flex items-center justify-center border border-blue-600/30">
                    <FileText className="w-4 h-4 md:w-5 md:h-5 text-blue-500" />
                  </div>
                  <div>
                    <h2 className="text-lg md:text-xl font-black text-white">Нове завдання</h2>
                    <p className="text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest font-bold">Додайте роботу до плану</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 md:p-8 space-y-4 md:space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-1">Назва завдання</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <FileText className="w-4 h-4 text-gray-600 group-focus-within:text-blue-500 transition-colors" />
                    </div>
                    <input
                      autoFocus
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Наприклад: Лабораторна №1"
                      className="w-full h-12 md:h-14 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl pl-12 pr-4 text-sm md:text-base text-white placeholder:text-white/20 focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08] transition-all font-bold"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-1">Опис (необовʼязково)</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Деталі завдання, посилання тощо..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl md:rounded-2xl p-4 text-white placeholder:text-white/20 focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08] transition-all font-medium text-xs md:text-sm resize-none"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-1">Дедлайн (необовʼязково)</label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Calendar className="w-4 h-4 text-gray-600 group-focus-within:text-blue-500 transition-colors" />
                      </div>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full h-12 md:h-14 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl pl-12 pr-4 text-sm md:text-base text-white [color-scheme:dark] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08] transition-all font-bold"
                      />
                    </div>
                  </div>
                </div>


                {error && (
                  <p className="text-xs font-bold text-red-500 text-center animate-shake">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !title.trim()}
                  className="w-full h-14 md:h-16 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl md:rounded-[20px] font-black uppercase tracking-widest text-xs md:text-sm shadow-xl shadow-blue-600/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                  Додати завдання
                </button>
              </form>

            </div>
          </motion.div>
        </Fragment>
      )}
    </AnimatePresence>
  );
};
