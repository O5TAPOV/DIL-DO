'use client';

import React, { ErrorInfo } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center p-8 bg-white/5 border border-red-500/20 rounded-[32px] text-center min-h-[300px]">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Ой, щось пішло не так!</h2>
          <p className="text-sm text-gray-400 max-w-md mb-6 leading-relaxed">
            Модуль стикнувся з непередбачуваною помилкою. Не панікуй, просто спробуй перезавантажити цей блок.
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="flex items-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 rounded-2xl text-sm font-bold text-white transition-all active:scale-95 border border-white/10"
          >
            <RefreshCw className="w-4 h-4 text-blue-400" />
            Спробувати знову
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
