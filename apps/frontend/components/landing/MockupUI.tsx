'use client';

import { motion } from 'framer-motion';
import { AlertCircle, Clock, FileText, Send, Cpu, Activity } from 'lucide-react';
import { useState, useEffect } from 'react';

// Animated Data Packet Component
const DataPacket = ({ delay = 0, text = "Data", color = "#3b82f6" }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.5, x: -100 }}
    animate={{ 
      opacity: [0, 1, 1, 0],
      scale: [0.8, 1, 1, 0.8],
      x: ["-180%", "180%"],
      y: [0, -15, 15, 0]
    }}
    transition={{ 
      duration: 3, 
      repeat: Infinity, 
      delay, 
      ease: "easeInOut" 
    }}
    className="absolute top-1/2 left-1/2 -translate-y-1/2 z-20 pointer-events-none hidden lg:flex items-center gap-2 px-3 py-1 bg-black/80 border rounded-full shadow-[0_0_15px_rgba(59,130,246,0.2)]"
    style={{ borderColor: `${color}44` }}
  >
    <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: color }} />
    <span className="text-[10px] font-black uppercase tracking-tighter text-white">{text}</span>
  </motion.div>
);

// Mobile Data Packet (Vertical flow)
const MobileDataPacket = ({ delay = 0, color = "#3b82f6" }) => (
  <motion.div
    initial={{ opacity: 0, y: -20 }}
    animate={{ 
      opacity: [0, 1, 0],
      y: [0, 150],
      scale: [1, 1.2, 1]
    }}
    transition={{ 
      duration: 2, 
      repeat: Infinity, 
      delay, 
      ease: "linear" 
    }}
    className="absolute left-1/2 -translate-x-1/2 lg:hidden z-20 pointer-events-none"
  >
    <div className="w-3 h-3 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.6)] border border-white/20" style={{ backgroundColor: color }} />
  </motion.div>
);

export function MockupUI() {
  const [isTyping, setIsTyping] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => setIsTyping(prev => !prev), 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="pt-12 lg:pt-20 pb-0 overflow-hidden">
      <div className="container mx-auto max-w-6xl relative px-6">
        
        {/* Connection Beam */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-px h-[500px] lg:w-[600px] lg:h-px bg-gradient-to-b lg:bg-gradient-to-r from-transparent via-blue-500/20 to-transparent -z-10" />

        <DataPacket delay={0} text="ЛР №4" color="#ef4444" />
        <DataPacket delay={1} text="Дедлайн" color="#f59e0b" />
        <DataPacket delay={2} text="Синхронізація..." color="#3b82f6" />
        
        <div className="lg:hidden absolute top-[35%] bottom-[25%] left-1/2 -translate-x-1/2">
          <MobileDataPacket delay={0} color="#ef4444" />
          <MobileDataPacket delay={1} color="#3b82f6" />
        </div>

        {/* Hub Core */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 z-20 hidden lg:flex items-center justify-center">
          <motion.div 
            animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-blue-500/10 border border-blue-500/20" 
          />
          <div className="w-10 h-10 rounded-xl bg-black border border-blue-500/40 backdrop-blur-xl flex items-center justify-center shadow-[0_0_20px_rgba(37,99,235,0.3)]">
            <Cpu className="w-5 h-5 text-blue-500" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-32 items-stretch">
          
          {/* Dashboard Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col h-full z-10"
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 flex items-center justify-center border border-blue-500/20">
                <FileText className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-[11px] font-black uppercase tracking-[0.25em] text-blue-400/80">Панель керування</span>
            </div>

            <div className="relative bg-[#080808] border border-white/10 rounded-[40px] p-8 shadow-2xl backdrop-blur-xl flex-1 flex flex-col hover:border-blue-500/30 transition-colors duration-500">
              <div className="flex justify-between items-end mb-8">
                <div>
                  <h3 className="text-3xl font-black text-white leading-none uppercase tracking-tighter">Архітектура ПЗ</h3>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-blue-500 mt-2 opacity-90">Курс 3 • Дедлайни</p>
                </div>
                <div className="text-4xl font-black text-amber-500 tabular-nums tracking-tighter leading-none italic">
                  85<span className="text-2xl ml-0.5 opacity-60 font-sans NOT-italic">%</span>
                </div>
              </div>
              
              <div className="h-2 w-full bg-white/5 rounded-full mb-10 overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }}
                  whileInView={{ width: "85%" }}
                  transition={{ duration: 1.2, delay: 0.3 }}
                  className="h-full bg-gradient-to-r from-blue-600 to-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.5)]" 
                />
              </div>

              <div className="space-y-4 flex-1">
                <div className="flex items-center gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20">
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-black text-white uppercase tracking-tight">ЛР №4: ПАТЕРНИ ПРОЄКТУВАННЯ</p>
                    <p className="text-[10px] font-bold text-red-500/80 uppercase tracking-widest mt-0.5">🔥 ЗАЛИШИЛОСЬ 2 ГОДИНИ</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                    <Clock className="w-5 h-5 text-amber-500" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-black text-white uppercase tracking-tight">ЛР №7: КЛІЄНТ-СЕРВЕРНІ СИСТЕМИ</p>
                    <p className="text-[10px] font-bold text-amber-500/80 uppercase tracking-widest mt-0.5">📅 ДО ЗАВТРА 23:59</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Telegram Bot */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col h-full z-10"
          >
            <div className="mb-4 flex items-center gap-3 lg:justify-end">
              <span className="text-[11px] font-black uppercase tracking-[0.25em] text-blue-400/80">Telegram Асистент</span>
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 flex items-center justify-center border border-blue-500/20">
                <Send className="w-4 h-4 text-blue-400" />
              </div>
            </div>

            <div className="bg-[#111] rounded-[40px] p-6 shadow-2xl border border-white/10 w-full max-w-sm md:max-w-md lg:max-w-none mx-auto lg:mr-0 flex-1 flex flex-col justify-between hover:border-blue-500/30 transition-colors duration-500">
              <div>
                <div className="flex items-center gap-4 mb-6 pb-5 border-b border-white/5">
                  <div className="relative">
                    <div className="w-11 h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/30 overflow-hidden transform rotate-3">
                       <span className="font-black text-lg text-white -rotate-3 uppercase tracking-tighter">D</span>
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-[#111111] rounded-full"></div>
                  </div>
                  <div>
                    <h4 className="font-black text-white text-base leading-tight uppercase tracking-tight">DIL-DO Bot</h4>
                    <p className="text-[10px] text-green-500 font-black uppercase tracking-widest mt-0.5">В МЕРЕЖІ</p>
                  </div>
                </div>

                <div className="bg-[#1a1a1a] rounded-3xl rounded-tl-none p-5 mb-5 text-[14px] text-gray-200 shadow-xl border border-white/5 font-medium leading-relaxed relative overflow-hidden">
                   🌅 **Щоденний дайджест:**
                  <br /><br />
                  ┣ 🎓 **Архітектура ПЗ**
                  <br />┃ ┣ ⏳ 10.04 | ЛР №4
                  <br />┃ ┗ ⏳ 12.04 | ЛР №5
                  <br /><br />
                  *У тебе 2 хвости. Пора закривати!*
                </div>
              </div>

              <div className="flex gap-3 mt-auto relative">
                <div className="flex-1 h-11 bg-white/5 rounded-2xl border border-white/10 flex items-center px-4 text-[13px] text-gray-400">
                  {isTyping ? "Бот пише..." : "Напишіть повідомлення..."}
                </div>
                <div className="w-11 h-11 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                  <Send className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          </motion.div>

        </div>
      </div>
    </section>

  );
}







