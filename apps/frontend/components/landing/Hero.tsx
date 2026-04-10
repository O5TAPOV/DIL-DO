'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';

interface HeroProps {
  isLogged: boolean;
  loginUrl: string;
}

export function Hero({ isLogged, loginUrl }: HeroProps) {
  return (
    <section className="relative pt-20 pb-0 md:pt-32 md:pb-0 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[10%] right-[-5%] w-[30%] h-[30%] bg-purple-600/10 blur-[100px] rounded-full" />
      </div>

      <div className="container mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-8">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            <span className="text-xs md:text-sm font-black uppercase tracking-[0.15em] text-white/70">
              Daily Integrated Learning & Data Optimizer
            </span>
          </div>

          <h1 className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter leading-[0.85] uppercase mb-8">
            КЕРУЙ СВОЇМ<br />
            <span className="bg-gradient-to-b from-blue-400 to-blue-600 bg-clip-text text-transparent">
              НАВЧАННЯМ
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-lg md:text-xl text-gray-400 font-medium leading-relaxed mb-12">
            Твій персональний хаб для Google Classroom. <br className="hidden md:block" />
            Всі дедлайни, хвости та прогрес в одному суворому інтерфейсі.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href={isLogged ? "/dashboard" : loginUrl}
              className="w-full sm:w-auto px-10 py-5 bg-white text-black text-xl font-black uppercase rounded-2xl hover:bg-blue-500 hover:text-white transition-all active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.2)]"
            >
              {isLogged ? "🚀 У кабінет" : "🚀 Почати зараз"}
            </Link>
            
            <a
              href="#features"
              className="w-full sm:w-auto px-10 py-5 bg-white/5 text-white text-xl font-black uppercase rounded-2xl border border-white/10 hover:bg-white/10 transition-all active:scale-95"
            >
              Дізнатись більше
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
