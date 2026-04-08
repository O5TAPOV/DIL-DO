'use client';
import { useEffect, useState } from 'react';
import { Navbar } from "@/components/navbar"
import Link from 'next/link'
import { Calendar, Zap, Bell } from 'lucide-react' // Додай lucide-react, він у тебе вже є в проекті

export default function Home() {
  const [isLogged, setIsLogged] = useState(false);
  const [loading, setLoading] = useState(true);
  const LOGIN_URL = `${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`;

  useEffect(() => {
    const handleMount = () => {
      const token = localStorage.getItem('google_access_token');
      if (token) {
        setIsLogged(true);
      }
      setLoading(false);
    };

    const frameId = requestAnimationFrame(handleMount);
    return () => cancelAnimationFrame(frameId); // Чистимо за собою, ми ж професіонали
  }, []);

  return (
    <main className="min-h-screen bg-background text-white overflow-x-hidden">
      <Navbar />
      
      <div className="container mx-auto flex flex-col items-center justify-center pt-24 pb-20 px-4 text-center">
        {/* Hero Section */}
        <h1 className="text-5xl font-[1000] tracking-tighter leading-[1.1] sm:text-8xl mb-8">
          КЕРУЙ СВОЇМ <br />
          <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent italic">
            НАВЧАННЯМ
          </span>
        </h1>
        
        <p className="mx-auto mt-4 max-w-[700px] text-muted-foreground text-lg sm:text-2xl font-medium">
          Твій персональний асистент для Google Classroom. <br className="hidden sm:block" />
          Всі дедлайни, курси та завдання в одному зручному місці.
        </p>

        <div className="mt-12">
          {loading ? (
            <div className="animate-pulse bg-gray-800 h-[70px] w-[280px] rounded-2xl mx-auto" />
          ) : (
            <Link 
              href={isLogged ? "/dashboard" : LOGIN_URL} 
              className="p-[1px] bg-gradient-to-r from-primary to-purple-600 rounded-2xl group active:scale-95 transition-all inline-block"
            >
              <div className="bg-[#050505] rounded-2xl px-10 py-5 text-xl font-bold group-hover:bg-transparent transition-all text-white">
                {isLogged ? "🚀 Перейти до кабінету" : "🚀 Спробувати безкоштовно"}
              </div>
            </Link>
          )}
        </div>

        {/* Features Grid — щоб сторінка не була порожньою */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 max-w-5xl w-full">
          <div className="p-6 rounded-2xl bg-secondary/20 border border-white/5">
            <Calendar className="h-10 w-10 text-primary mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Зручний графік</h3>
            <p className="text-muted-foreground">Всі завдання відсортовані за терміновістю.</p>
          </div>
          <div className="p-6 rounded-2xl bg-secondary/20 border border-white/5">
            <Zap className="h-10 w-10 text-purple-500 mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Швидка статистика</h3>
            <p className="text-muted-foreground">Твій прогрес та ефективність у реальному часі.</p>
          </div>
          <div className="p-6 rounded-2xl bg-secondary/20 border border-white/5">
            <Bell className="h-10 w-10 text-pink-500 mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-2">Telegram сповіщення</h3>
            <p className="text-muted-foreground">Наш бот нагадає про дедлайн, щоб ти нічого не проспав.</p>
          </div>
        </div>
      </div>
    </main>
  );
}