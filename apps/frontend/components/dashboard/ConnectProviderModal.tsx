'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Link2, 
  ShieldCheck, 
  Globe, 
  Key, 
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Sparkles,
  MessageSquarePlus,
  ArrowLeft
} from 'lucide-react';





const CanvasIcon = (props: any) => (
  <svg viewBox="0 0 200 200" fill="currentColor" {...props}>
    <path fill="currentColor" d="M29.2 100c0-14.9-11.2-26.9-25.5-28.4C1.5 80.6 0 89.6 0 100s1.5 19.4 3.7 28.4C18 126.9 29.2 114.2 29.2 100L29.2 100zM46.4 90.3c5 0 9 4 9 9s-4 9-9 9 -9-4-9-9S41.5 90.3 46.4 90.3zM170.8 100c0 14.9 11.2 26.9 25.5 28.4 2.2-9 3.7-18.7 3.7-28.4s-1.5-19.4-3.7-28.4C182 73.1 170.8 85.1 170.8 100L170.8 100zM151.3 90.3c5 0 9 4 9 9s-4 9-9 9c-5 0-9-4-9-9S146.3 90.3 151.3 90.3zM99.6 170.9c-15 0-27 11.2-28.5 25.4 9 2.2 18.7 3.7 28.5 3.7s19.5-1.5 28.5-3.7C126.6 182.1 114.6 170.9 99.6 170.9L99.6 170.9zM98.9 142.5c5 0 9 4 9 9 0 4.9-4 9-9 9 -5 0-9-4-9-9C89.9 146.5 93.9 142.5 98.9 142.5zM99.6 29.1c15 0 27-11.2 28.5-25.4 -9-2.2-18.7-3.7-28.5-3.7S80.1 1.5 71.2 3.7C72.7 17.9 84.6 29.1 99.6 29.1L99.6 29.1zM98.9 38.1c5 0 9 4 9 9s-4 9-9 9c-5 0-9-4-9-9S93.9 38.1 98.9 38.1zM149.8 150c-10.5 10.4-11.2 26.9-2.2 38.1 16.5-9.7 30.7-23.9 40.4-40.3C176.8 138.8 160.3 139.6 149.8 150L149.8 150zM136.3 127.6c5 0 9 4 9 9 0 4.9-4 9-9 9 -5 0-9-4-9-9C127.3 131.6 131.4 127.6 136.3 127.6zM49.4 50c10.5-10.4 11.2-26.9 2.2-38.1C35.2 21.6 21 35.8 11.2 52.2 22.5 61.2 39 60.4 49.4 50L49.4 50zM61.4 53c5 0 9 4 9 9s-4 9-9 9 -9-4-9-9S56.5 53 61.4 53zM149.8 50c10.5 10.4 27 11.2 38.2 2.2 -9.7-16.4-24-30.6-40.4-40.3C138.6 23.1 139.3 39.6 149.8 50L149.8 50zM136.3 53c5 0 9 4 9 9s-4 9-9 9c-5 0-9-4-9-9S131.4 53 136.3 53zM49.4 150c-10.5-10.4-27-11.2-38.2-2.2 9.7 16.4 24 30.6 40.4 40.3C60.7 176.1 59.9 160.4 49.4 150L49.4 150zM61.4 127.6c5 0 9 4 9 9 0 4.9-4 9-9 9s-9-4-9-9C52.4 131.6 56.5 127.6 61.4 127.6z"/>
  </svg>
);
interface ConnectProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PROVIDERS = [
  { 
    id: 'CANVAS', 
    name: 'Canvas LMS', 
    icon: CanvasIcon, 
    color: 'bg-orange-600', 
    description: 'Для університетів, що використовують Canvas' 
  },
];


export const ConnectProviderModal = ({ isOpen, onClose, onSuccess }: ConnectProviderModalProps) => {
  const [step, setStep] = useState<'select' | 'form' | 'suggestion'>('select');
  const [selectedProvider, setSelectedProvider] = useState<typeof PROVIDERS[0] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestionText, setSuggestionText] = useState('');
  const [suggestionSent, setSuggestionSent] = useState(false);


  const [formData, setFormData] = useState({
    instanceUrl: '',
    accessToken: '',
    login: '',
    password: '',
  });

  const handleConnect = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('dil_app_token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/auth/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          provider: selectedProvider?.id,
          ...formData
        })
      });

      if (!response.ok) throw new Error('Не вдалося підключити провайдера');

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Щось пішло не так');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[100]"
          />
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={`fixed left-1/2 top-[10%] -translate-x-1/2 w-full ${step !== 'select' ? 'max-w-2xl' : 'max-w-lg'} z-[101] p-1 mb-20 transition-all duration-500`}
          >

            <div className="bg-zinc-900 border border-white/10 rounded-[32px] overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="p-4 md:p-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3 md:gap-4">
                  {step !== 'select' && (
                    <button 
                      onClick={() => setStep('select')}
                      className="p-1.5 md:p-2 hover:bg-white/5 rounded-full transition-colors text-gray-400 hover:text-white"
                      title="Назад до вибору"
                    >
                      <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  )}
                  <div>
                    <h2 className="text-lg md:text-xl font-black text-white italic uppercase tracking-tight flex items-center gap-2">
                      <Link2 className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                      {step === 'select' 
                        ? 'Підключити' 
                        : step === 'suggestion' 
                          ? 'Пропозиція' 
                          : `${selectedProvider?.name}`}
                    </h2>
                    <p className="text-[9px] md:text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-0.5 md:mt-1">
                      Multi-Provider Sync
                    </p>
                  </div>
                </div>

                <button 
                  onClick={onClose}
                  className="p-2 hover:bg-white/5 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="p-5 md:p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">

                {step === 'select' ? (
                  <div className="space-y-3 md:space-y-4">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          setSelectedProvider(p);
                          setStep('form');
                        }}
                        className="w-full group p-4 md:p-6 bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 rounded-2xl flex items-center justify-between transition-all active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-3 md:gap-4 text-left">
                          <div className={`p-2 md:p-3 ${p.color} bg-opacity-20 rounded-xl group-hover:scale-110 transition-transform`}>
                            <p.icon className={`w-5 h-5 md:w-6 md:h-6 ${p.color.replace('bg-', 'text-')}`} />
                          </div>
                          <div>
                            <p className="text-xs md:text-sm font-black text-white">{p.name}</p>
                            <p className="text-[10px] md:text-xs font-medium text-gray-500">{p.description}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-600 group-hover:text-white transition-colors" />
                      </button>
                    ))}

                    <button
                      onClick={() => setStep('suggestion')}
                      className="w-full group p-4 md:p-6 bg-blue-500/5 hover:bg-blue-500/10 border border-blue-500/10 rounded-2xl flex items-center justify-between transition-all active:scale-[0.98]"
                    >
                      <div className="flex items-center gap-3 md:gap-4 text-left">
                        <div className="p-2 md:p-3 bg-blue-500/20 rounded-xl group-hover:scale-110 transition-transform">
                          <MessageSquarePlus className="w-5 h-5 md:w-6 md:h-6 text-blue-400" />
                        </div>
                        <div>
                          <p className="text-xs md:text-sm font-black text-white italic">Запропонувати свою платформу</p>
                          <p className="text-[10px] font-medium text-blue-400/60 font-bold uppercase tracking-wider">Вашої системи немає в списку?</p>
                        </div>
                      </div>
                      <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-blue-400 group-hover:animate-pulse" />
                    </button>
                    
                    <div className="flex items-center gap-2 p-3 md:p-4 bg-blue-500/5 rounded-2xl border border-blue-500/10 mt-4 md:mt-6">
                      <ShieldCheck className="w-4 h-4 md:w-5 md:h-5 text-blue-400 shrink-0" />
                      <p className="text-[9px] md:text-[10px] font-bold text-blue-400/80 leading-relaxed uppercase tracking-wider">
                        AES-256 Encryption Secured.
                      </p>
                    </div>
                  </div>
                ) : step === 'suggestion' ? (
                  <div className="space-y-6">
                    {suggestionSent ? (
                      <div className="py-12 flex flex-col items-center text-center space-y-4">
                        <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                          <CheckCircle2 className="w-10 h-10 text-green-500" />
                        </div>
                        <h3 className="text-xl font-black text-white italic uppercase">Прийнято!</h3>
                        <p className="text-xs text-gray-400 font-bold max-w-[280px]">
                          Дякуємо за ідею! Ми розглянемо можливість інтеграції вашої платформи найближчим часом.
                        </p>
                        <button
                          onClick={onClose}
                          className="mt-6 px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
                        >
                          Закрити
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl space-y-3">
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Чого вам не вистачає?</p>
                            <p className="text-[10px] text-gray-400 font-bold leading-relaxed">
                              Напишіть назву системи (напр. Moodle, MyVNTU, тощо) та посилання на неї. Ми постараємося додати її до DIL-DO!
                            </p>
                        </div>
                        
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Опишіть вашу платформу</label>
                          <textarea 
                            rows={3}
                            placeholder="Назва системи, посилання..."
                            className="w-full bg-white/5 border border-white/10 rounded-xl md:rounded-2xl py-3 md:py-4 px-4 text-xs md:text-sm text-white focus:border-blue-500/50 outline-none transition-all resize-none"
                            value={suggestionText}
                            onChange={e => setSuggestionText(e.target.value)}
                          />
                        </div>

                        {error && (
                          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            <p className="text-xs font-bold text-red-400">{error}</p>
                          </div>
                        )}

                        <div className="flex gap-4 pt-4">
                          <button
                            onClick={() => setStep('select')}
                            className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white transition-all"
                          >
                            Назад
                          </button>
                          <button
                            onClick={async () => {
                              setLoading(true);
                              setError(null);
                              try {
                                const token = localStorage.getItem('dil_app_token');
                                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/feedback`, {
                                  method: 'POST',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                  },
                                  body: JSON.stringify({ text: suggestionText })
                                });
                                if (!response.ok) throw new Error('Помилка при відправці');
                                setSuggestionSent(true);
                              } catch (err: any) {
                                setError(err.message);
                              } finally {
                                setLoading(false);
                              }
                            }}
                            disabled={loading || !suggestionText.trim()}
                            className="flex-[2] bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-900/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-30"
                          >
                            {loading ? 'Надсилаємо...' : 'Надіслати пропозицію'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ) : (

                  <div className="space-y-6">
                    {selectedProvider?.id === 'CANVAS' ? (
                      <>
                        {/* Instruction Card */}
                        <div className="p-5 bg-blue-500/5 border border-blue-500/10 rounded-2xl mb-6 space-y-3">
                          <div className="flex items-center gap-2">
                             <CheckCircle2 className="w-4 h-4 text-blue-400" />
                             <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Як отримати API токен?</p>
                          </div>
                          <div className="space-y-2">
                            <div className="flex gap-3">
                              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-blue-500/20 text-[8px] font-black text-blue-400 flex items-center justify-center border border-blue-500/20">1</span>
                              <p className="text-[10px] text-gray-400 font-bold leading-relaxed">
                                Зайдіть у меню <span className="text-gray-200">Account (Профіль)</span> в лівій панелі Canvas.
                              </p>
                            </div>
                            <div className="flex gap-3">
                              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-blue-500/20 text-[8px] font-black text-blue-400 flex items-center justify-center border border-blue-500/20">2</span>
                              <p className="text-[10px] text-gray-400 font-bold leading-relaxed">
                                Виберіть <span className="text-gray-200">Settings (Налаштування)</span>.
                              </p>
                            </div>
                            <div className="flex gap-3">
                              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-blue-500/20 text-[8px] font-black text-blue-400 flex items-center justify-center border border-blue-500/20">3</span>
                              <p className="text-[10px] text-gray-400 font-bold leading-relaxed">
                                Прокрутіть до розділу <span className="text-gray-200">Approved Integrations</span> та натисніть <span className="text-blue-400">+ New Access Token</span>.
                              </p>
                            </div>
                            <div className="flex gap-3 bg-red-500/5 p-2 rounded-lg border border-red-500/10">
                              <span className="flex-shrink-0 w-4 h-4 rounded-full bg-red-500/20 text-[8px] font-black text-red-400 flex items-center justify-center border border-red-500/20">!</span>
                              <p className="text-[10px] text-red-400 font-bold leading-relaxed">
                                <span className="text-white">ВАЖЛИВО:</span> В полі <span className="text-white">Expires</span> встановіть дату через <span className="text-white">120 днів</span> (максимум), щоб не підключати знову завтра.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">URL Системи</label>
                          <div className="relative">
                            <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input 
                              type="text"
                              placeholder="напр. https://vspu.instructure.com"
                              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:border-blue-500/50 outline-none transition-all"
                              value={formData.instanceUrl}
                              onChange={e => setFormData({ ...formData, instanceUrl: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">API Токен</label>
                          <div className="relative">
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input 
                              type="password"
                              placeholder="Вставте свій токен з налаштувань"
                              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:border-blue-500/50 outline-none transition-all"
                              value={formData.accessToken}
                              onChange={e => setFormData({ ...formData, accessToken: e.target.value })}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-4 mt-4">
                            <p className="text-[10px] text-gray-600 italic font-medium">
                              Токен можна згенерувати в Налаштуваннях профілю розділ "Approved Integrations"
                            </p>
                            <button
                              onClick={() => {
                                let url = formData.instanceUrl;
                                if (!url.startsWith('http')) url = `https://${url}`;
                                window.open(`${url}/profile/settings`, '_blank');
                              }}
                              disabled={!formData.instanceUrl}
                              className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[9px] font-black uppercase rounded-lg border border-blue-500/10 transition-all disabled:opacity-30"
                            >
                              Відкрити налаштування
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="p-4 bg-cyan-500/5 border border-cyan-500/10 rounded-2xl mb-4">
                           <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest mb-1">Інтеграція з ВНТУ</p>
                           <p className="text-[10px] text-cyan-400/60 font-medium leading-relaxed">Введіть ваші стандартні дані від JetIQ для синхронізації розкладу та завдань.</p>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Логін JetIQ</label>
                          <input 
                            type="text"
                            placeholder="Ваш логін"
                            className="w-full h-11 md:h-12 bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-xs md:text-sm text-white focus:border-blue-500/50 outline-none transition-all"
                            value={formData.login}
                            onChange={e => setFormData({ ...formData, login: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Пароль</label>
                          <input 
                            type="password"
                            placeholder="••••••••"
                            className="w-full h-11 md:h-12 bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-xs md:text-sm text-white focus:border-blue-500/50 outline-none transition-all"
                            value={formData.password}
                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                          />
                        </div>
                      </>
                    )}

                    {error && (
                      <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500" />
                        <p className="text-xs font-bold text-red-400">{error}</p>
                      </div>
                    )}

                    <div className="flex gap-4 pt-4">
                      <button
                        onClick={() => setStep('select')}
                        className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white transition-all"
                      >
                        Назад
                      </button>
                      <button
                        onClick={handleConnect}
                        disabled={loading}
                        className="flex-[2] bg-blue-600 hover:bg-blue-500 text-white py-4 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-900/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                        {loading ? 'Підключаємо...' : (
                          <>
                            Підключити <CheckCircle2 className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
