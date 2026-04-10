'use client';

import { motion } from 'framer-motion';
import { Zap, Bell, Shield, Trophy } from 'lucide-react';

const features = [
  {
    title: "Розумний Синхрон",
    desc: "Миттєвий імпорт усіх ваших завдань з Google Classroom. Ніякого ручного введення.",
    icon: Zap,
    color: "text-blue-500",
    bg: "bg-blue-500/10"
  },
  {
    title: "Telegram Асистент",
    desc: "Щоденні дайджести та миттєві сповіщення про нові дедлайни прямо у вашому смартфоні.",
    icon: Bell,
    color: "text-amber-500",
    bg: "bg-amber-500/10"
  },
  {
    title: "Гейміфікація",
    desc: "Заробляйте XP за виконані завдання, підвищуйте рівень та змагайтесь з лінню.",
    icon: Trophy,
    color: "text-purple-500",
    bg: "bg-purple-500/10"
  },
  {
    title: "Конфіденційність",
    desc: "Ваші дані захищені. Ми використовуємо офіційний Google OAuth 2.0 для безпечного доступу.",
    icon: Shield,
    color: "text-green-500",
    bg: "bg-green-500/10"
  }
];

export function Features() {
  return (
    <section id="features" className="pt-20 pb-24 bg-[#050505]">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-4">Більше ніж просто список</h2>
          <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Функціонал, створений студентами для студентів</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="p-8 bg-white/[0.03] border border-white/5 rounded-[32px] hover:border-blue-500/30 transition-all group"
            >
              <div className={`w-14 h-14 ${f.bg} rounded-2xl flex items-center justify-center mb-6 border border-white/5 group-hover:scale-110 transition-transform`}>
                <f.icon className={`w-7 h-7 ${f.color}`} />
              </div>
              <h3 className="text-xl font-bold text-white mb-3 uppercase tracking-tight">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed font-medium">
                {f.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
