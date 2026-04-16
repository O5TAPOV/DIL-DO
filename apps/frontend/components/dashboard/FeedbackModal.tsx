import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Send, Lightbulb, CheckCircle2, AlertCircle } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  placeholder?: string;
  prefix?: string;
}

export const FeedbackModal = ({ 
  isOpen, 
  onClose, 
  title = "Запропонувати ідею", 
  placeholder = "Опишіть вашу ідею або знайдену помилку...",
  prefix = ""
}: FeedbackModalProps) => {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Перевірка кулдауну при відкритті
  useEffect(() => {
    if (isOpen) {
      const lastSent = localStorage.getItem('dil_last_feedback_at');
      if (lastSent) {
        const diff = Math.floor((Date.now() - parseInt(lastSent, 10)) / 1000);
        if (diff < 60) setCooldown(60 - diff);
      }
    }
  }, [isOpen]);

  // Таймер кулдауну
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setInterval(() => setCooldown(c => c - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [cooldown]);

  const handleSubmit = async () => {
    if (cooldown > 0) return;
    if (!text.trim() || text.length < 5) {
      setError('Будь ласка, напишіть трохи більше деталей (мін. 5 символів)');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await fetchWithAuth('/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: prefix + text.trim() })
      });
      
      localStorage.setItem('dil_last_feedback_at', Date.now().toString());
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setText('');
        onClose();
      }, 2000);
    } catch (err: any) {
      if (err.status === 429) {
        setError('Забагато запитів! Вичерпано ліміт (5 на годину). Спокійно! 🧘');
      } else {
        setError(err.message || 'Не вдалося відправити. Спробуйте пізніше.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-6 bg-black/80 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="w-full max-w-lg bg-[#0D0D0D] border border-white/10 rounded-[32px] md:rounded-[40px] overflow-hidden shadow-2xl relative"
          >
            <button 
              onClick={onClose}
              className="absolute top-4 md:top-6 right-4 md:right-6 p-2 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 md:p-10">
              {!sent ? (
                <>
                  <div className="w-12 h-12 md:w-16 md:h-16 bg-blue-500/10 rounded-2xl md:rounded-3xl flex items-center justify-center mb-6 md:mb-8 border border-blue-500/20">
                    <Lightbulb className="w-6 h-6 md:w-8 md:h-8 text-blue-500" />
                  </div>

                  <h3 className="text-xl md:text-3xl font-black text-white uppercase italic tracking-tighter mb-4">{title}</h3>
                  <p className="text-gray-500 font-bold text-xs md:text-sm mb-6 md:mb-8 leading-relaxed">
                    Твоя думка робить DIL-DO кращим. Пиши все: розробник все прочитає! 🧠
                  </p>

                  <div className="space-y-4 md:space-y-6">
                    <div className="relative">
                      <textarea
                        value={text}
                        onChange={(e) => {
                          setText(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder={placeholder}
                        className="w-full h-32 md:h-40 bg-white/[0.02] border border-white/10 rounded-2xl md:rounded-3xl p-4 md:p-6 text-sm md:text-base text-white placeholder:text-gray-700 focus:outline-none focus:border-blue-500/50 transition-all resize-none font-bold"
                      />
                      {error && (
                        <div className="flex items-start gap-2 mt-2 text-red-500">
                           <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                           <p className="text-[10px] font-black uppercase tracking-widest">{error}</p>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleSubmit}
                      disabled={loading || cooldown > 0}
                      className="w-full h-14 md:h-16 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-black uppercase tracking-widest rounded-2xl md:rounded-3xl shadow-xl shadow-blue-600/20 transition-all flex items-center justify-center gap-3 active:scale-95"
                    >
                      {loading ? (
                        <div className="w-6 h-6 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                      ) : cooldown > 0 ? (
                        `Зачекайте ${cooldown}с`
                      ) : (
                        <>
                          Відправити
                          <Send className="w-5 h-5" />
                        </>
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-6 md:py-10 text-center"
                >
                  <div className="w-16 h-16 md:w-20 md:h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6 md:mb-8 border border-green-500/20">
                    <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 text-green-500" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white uppercase italic mb-4 tracking-tight">Побачено розробником!</h3>
                  <p className="text-gray-500 font-bold text-sm">Дякуємо за твій внесок. Разом ми сила! 💪</p>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

