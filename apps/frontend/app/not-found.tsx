import Link from 'next/link';
import { Ghost, Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center text-center px-6 selection:bg-blue-500/30">
      <div className="relative mb-8 group">
        <div className="absolute inset-0 bg-blue-500/20 blur-[50px] rounded-full opacity-50 group-hover:opacity-100 transition-opacity duration-700" />
        <div className="w-32 h-32 bg-white/[0.03] border border-white/10 backdrop-blur-2xl rounded-full flex items-center justify-center relative">
          <Ghost className="w-16 h-16 text-blue-500 group-hover:scale-110 transition-transform duration-500 animate-pulse" />
        </div>
      </div>
      
      <h1 className="text-6xl md:text-8xl font-black text-white tracking-tighter mb-4">404</h1>
      <h2 className="text-2xl md:text-3xl font-bold text-gray-300 tracking-tight mb-4">Сторінку не знайдено</h2>
      
      <p className="text-gray-500 max-w-md text-sm md:text-base leading-relaxed mb-10">
        Здається, ти зайшов у якусь невідому аудиторію. Давай повернемось на головну, поки препод не помітив твою відсутність.
      </p>
      
      <Link 
        href="/"
        className="flex items-center gap-3 px-8 py-4 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 rounded-2xl text-white font-bold transition-all active:scale-95 group/btn shadow-2xl shadow-black"
      >
        <Home className="w-5 h-5 text-blue-500 group-hover/btn:-translate-y-1 transition-transform" />
        На головну
      </Link>
    </div>
  );
}
