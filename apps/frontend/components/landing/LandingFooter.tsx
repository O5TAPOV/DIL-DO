import { GraduationCap, MessageSquareHeart } from 'lucide-react';
import Link from 'next/link';

export function LandingFooter() {
  return (
    <footer className="py-16 bg-black border-t border-white/5 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-64 h-32 bg-blue-600/10 blur-[80px] -z-10" />

      <div className="container mx-auto px-6">
        <div className="flex flex-col lg:flex-row justify-between items-center gap-12">
          
          <div className="flex flex-col items-center lg:items-start gap-4 flex-1">
            <Link href="/" className="flex items-center gap-3 group">
              <GraduationCap className="h-8 w-8 text-blue-500 group-hover:scale-110 transition-transform" />
              <span className="text-xl font-black tracking-tighter uppercase text-white">DIL-DO</span>
            </Link>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-600">
              Daily Integrated Learning & Data Optimizer
            </p>
          </div>

          <div className="flex-1 flex justify-center">
            <div className="px-6 py-4 rounded-[24px] bg-white/[0.03] border border-white/5 backdrop-blur-sm flex items-center gap-5 group hover:border-blue-500/30 transition-all duration-500 max-w-sm text-center lg:text-left">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0 border border-blue-500/20 group-hover:bg-blue-500/20 transition-colors">
                <MessageSquareHeart className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-[11px] font-bold text-gray-400 leading-relaxed uppercase tracking-wide">
                В Telegram-боті ви знайдете можливість для <span className="text-white">пропозицій та підтримки</span> проєкту
              </p>
            </div>
          </div>

          <div className="flex-1 flex lg:justify-end">
            <p className="text-gray-600 text-[10px] font-black uppercase tracking-widest text-center lg:text-right">
              © 2026 DIL-DO.<br className="hidden lg:block" /> Усі права захищені.
            </p>
          </div>

        </div>
      </div>
    </footer>
  );
}
