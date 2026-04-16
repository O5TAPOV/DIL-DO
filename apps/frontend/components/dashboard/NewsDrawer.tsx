'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Info, BarChart3, ChevronRight, Calendar, Bookmark, Vote } from 'lucide-react';
import { TelegramFormatter } from './TelegramFormatter';
import { fetchWithAuth } from '@/lib/api';


interface PollResults {
  total: number;
  yes: number;
  no: number;
  custom: number;
}

interface Broadcast {
  id: string;
  title?: string;
  version?: string;
  content: string;
  createdAt: string;
  type: 'POLL' | 'UPDATE';
  results?: PollResults;
}

interface NewsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNewNewsCount: (count: number) => void;
}

export const NewsDrawer = ({ isOpen, onClose, onNewNewsCount }: NewsDrawerProps) => {
  const [news, setNews] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const res = await fetchWithAuth('/broadcasts/sent');
        if (res && res.ok) {
          const data = await res.json();
          setNews(data);
          
          // Проверка на новые новости
          const lastReadId = localStorage.getItem('dil_last_read_news');
          if (data.length > 0 && data[0].id !== lastReadId) {
            // Считаем сколько новых
            const lastIndex = data.findIndex((b: Broadcast) => b.id === lastReadId);
            const newCount = lastIndex === -1 ? data.length : lastIndex;
            onNewNewsCount(newCount);
          } else {
            onNewNewsCount(0);
          }
        }
      } catch (err) {
        console.error('Failed to fetch news:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [onNewNewsCount]);

  useEffect(() => {
    if (isOpen && news.length > 0) {
      localStorage.setItem('dil_last_read_news', news[0].id);
      onNewNewsCount(0);
    }
  }, [isOpen, news, onNewNewsCount]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[#0a0a0a] border-l border-white/10 z-[101] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600/20 rounded-2xl flex items-center justify-center border border-blue-600/30">
                  <Bell className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white">Стрічка новин</h2>
                  <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black">Історія оновлень DIL-DO</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all active:scale-90"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
              {loading ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-500">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-bold uppercase tracking-widest">Завантаження...</p>
                </div>
              ) : news.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-30">
                  <Info className="w-16 h-16" />
                  <p className="font-bold uppercase tracking-[0.2em]">Новин поки немає</p>
                </div>
              ) : (
                news.map((item) => (
                  <motion.div 
                    key={item.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-5 bg-white/[0.03] border border-white/10 rounded-[24px] relative group hover:bg-white/[0.05] transition-all"
                  >
                    {/* Badge */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex flex-wrap gap-2">
                        {item.version && (
                          <span className="px-3 py-1 bg-blue-600/20 text-blue-400 border border-blue-600/20 rounded-full text-[10px] font-black uppercase tracking-wider">
                            {item.version}
                          </span>
                        )}
                        <span className={`px-3 py-1 ${item.type === 'POLL' ? 'bg-amber-600/20 text-amber-500 border-amber-600/20' : 'bg-emerald-600/20 text-emerald-500 border-emerald-600/20'} border rounded-full text-[10px] font-black uppercase tracking-wider`}>
                          {item.type === 'POLL' ? 'Опитування' : 'Оновлення'}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-gray-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(item.createdAt).toLocaleDateString('uk-UA')}
                      </span>
                    </div>

                    {item.title && <h3 className="text-lg font-black text-white mb-2 leading-tight">{item.title}</h3>}
                    
                    <div className="text-gray-400 font-medium mb-4">
                      <TelegramFormatter text={item.content} />
                    </div>


                    {item.type === 'POLL' && item.results && (
                      <div className="bg-black/40 rounded-2xl p-4 border border-white/5 space-y-3">
                        <div className="flex items-center gap-2 mb-2">
                          <BarChart3 className="w-4 h-4 text-amber-500" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-amber-500">Результати громади</span>
                        </div>
                        
                        <PollBar label="Так" value={item.results.yes} total={item.results.total} color="bg-blue-500" />
                        <PollBar label="Ні" value={item.results.no} total={item.results.total} color="bg-red-500" />
                        <PollBar label="Свій варіант" value={item.results.custom} total={item.results.total} color="bg-amber-500" />
                        
                        <div className="pt-2 text-right">
                          <span className="text-[10px] font-bold text-gray-600">Всього голосів: {item.results.total}</span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-6 bg-white/[0.02] border-t border-white/5 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600">
                Разом ми робимо DIL-DO кращим
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

const PollBar = ({ label, value, total, color }: { label: string; value: number; total: number; color: string }) => {
  const percent = total > 0 ? Math.round((value / total) * 100) : 0;
  
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[11px] font-bold uppercase">
        <span className="text-gray-400">{label}</span>
        <span className="text-white">{percent}% ({value})</span>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          className={`h-full ${color} shadow-[0_0_8px_rgba(59,130,246,0.3)]`}
        />
      </div>
    </div>
  );
};
