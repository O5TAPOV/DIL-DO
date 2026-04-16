'use client';

import React, { ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface DildoErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  isReporting: boolean;
  cooldown: number;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, DildoErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, isReporting: false, cooldown: 0 };
  }

  static getDerivedStateFromError(error: Error): DildoErrorBoundaryState {
    return { hasError: true, error, isReporting: false, cooldown: 0 };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  startCooldown() {
    this.setState({ cooldown: 60 });
    const timer = setInterval(() => {
      this.setState(s => {
        if (s.cooldown <= 1) {
          clearInterval(timer);
          return { cooldown: 0 };
        }
        return { cooldown: s.cooldown - 1 };
      });
    }, 1000);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-4 md:p-8 bg-white/5 border border-red-500/20 rounded-[24px] md:rounded-[32px] text-center min-h-[300px]">
          <div className="w-12 h-12 md:w-16 md:h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
            <AlertTriangle className="w-6 h-6 md:w-8 md:h-8 text-red-500" />
          </div>
          <h2 className="text-lg md:text-xl font-bold text-white mb-2">Ой, щось пішло не так!</h2>
          <p className="text-xs md:text-sm text-gray-400 max-w-md mb-6 leading-relaxed px-2">
            Модуль стикнувся з непередбачуваною помилкою. Не панікуй, просто спробуй перезавантажити цей блок.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto px-4 sm:px-0">
            <button
              onClick={() => this.setState({ hasError: false, isReporting: false })}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl md:rounded-2xl text-sm font-bold text-white transition-all active:scale-95 border border-white/10"
            >
              <RefreshCw className="w-4 h-4 text-blue-400" />
              Спробувати знову
            </button>
            <button
              onClick={() => this.setState({ isReporting: true })}
              disabled={this.state.cooldown > 0}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 disabled:bg-gray-900 disabled:text-gray-700 rounded-xl md:rounded-2xl text-sm font-bold text-red-500 transition-all active:scale-95 border border-red-500/20"
            >
              {this.state.cooldown > 0 ? `Кулдаун ${this.state.cooldown}с` : 'ПРОБЛЕМА!!!'}
            </button>
          </div>

          <AnimatePresence>
            {this.state.isReporting && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-6 w-full max-w-md px-4"
              >
                <textarea
                  placeholder="Опишіть детально, що ви робили перед виникненням помилки..."
                  className="w-full h-32 bg-black/40 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-red-500/30 transition-all resize-none mb-3"
                  onChange={(e) => (this as any).reportText = e.target.value}
                />
                <button
                  onClick={async () => {
                    const text = (this as any).reportText;
                    if (!text || text.length < 5) return alert('Напишіть трохи більше деталей');
                    
                    try {
                      const token = localStorage.getItem('dil_app_token');
                      await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/feedback`, {
                        method: 'POST',
                        headers: { 
                          'Content-Type': 'application/json',
                          'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ text: `[BUG REPORT] ${text}\nError: ${this.state.error?.message}` })
                      });
                      alert('Дякуємо! Звіт надіслано розробнику.');
                      this.setState({ isReporting: false });
                      this.startCooldown();
                    } catch (e) {
                      alert('Не вдалося надіслати звіт. Вибачте!');
                    }
                  }}
                  className="w-full py-4 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-widest rounded-xl transition-all text-xs shadow-lg shadow-red-600/20"
                >
                  Надіслати звіт
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    return this.props.children;
  }
}
