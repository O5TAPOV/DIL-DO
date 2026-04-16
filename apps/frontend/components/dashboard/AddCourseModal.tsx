'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, User, Plus, Loader2 } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';

interface AddCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddCourseModal = ({ isOpen, onClose, onSuccess }: AddCourseModalProps) => {
  const [name, setName] = useState('');
  const [teacher, setTeacher] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetchWithAuth('/manual-courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, teacherName: teacher }),
      });

      if (res && res.ok) {
        setName('');
        setTeacher('');
        onSuccess();
        onClose();
      } else {
        setError('Не вдалося створити курс. Спробуйте пізніше.');
      }
    } catch (err) {
      setError('Сталася помилка при зʼєднанні з сервером.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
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
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-purple-600/20 rounded-xl md:rounded-2xl flex items-center justify-center border border-purple-600/30">
                    <BookOpen className="w-4 h-4 md:w-5 md:h-5 text-purple-500" />
                  </div>
                  <div>
                    <h2 className="text-lg md:text-xl font-black text-white">Новий курс</h2>
                    <p className="text-[9px] md:text-[10px] text-gray-500 uppercase tracking-widest font-bold">Створіть свій власний предмет</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-xl transition-colors">
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-5 md:p-8 space-y-4 md:space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-1">Назва дисципліни</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <BookOpen className="w-4 h-4 text-gray-600 group-focus-within:text-purple-500 transition-colors" />
                    </div>
                    <input
                      autoFocus
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Наприклад: Вища Математика"
                      className="w-full h-12 md:h-14 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl pl-12 pr-4 text-sm md:text-base text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 focus:bg-white/[0.08] transition-all font-bold"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-1">Викладач (необовʼязково)</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <User className="w-4 h-4 text-gray-600 group-focus-within:text-purple-500 transition-colors" />
                    </div>
                    <input
                      type="text"
                      value={teacher}
                      onChange={(e) => setTeacher(e.target.value)}
                      placeholder="Прізвище І.О."
                      className="w-full h-12 md:h-14 bg-white/5 border border-white/10 rounded-xl md:rounded-2xl pl-12 pr-4 text-sm md:text-base text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50 focus:bg-white/[0.08] transition-all font-bold"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-bold text-red-500 text-center animate-shake">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !name.trim()}
                  className="w-full h-14 md:h-16 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl md:rounded-[20px] font-black uppercase tracking-widest text-xs md:text-sm shadow-xl shadow-purple-600/20 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                  Створити курс
                </button>
              </form>

            </div>
          </motion.div>
        </Fragment>
      )}
    </AnimatePresence>
  );
};

import { Fragment } from 'react';
