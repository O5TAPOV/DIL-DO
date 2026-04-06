'use client';
import { useEffect, useState } from 'react';
import { Navbar } from "@/components/navbar"
import Link from 'next/link'

export default function Home() {
  // Початковий стан — false
  const [isLogged, setIsLogged] = useState(false);
  
  const LOGIN_URL = `${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`;

  useEffect(() => {
    const token = localStorage.getItem('google_access_token');
    if (token) {
      // Відкладаємо на 0 мс, щоб вийти з основного циклу рендеру
      setTimeout(() => {
        setIsLogged(true);
      }, 0);
    }
  }, []);

  return (
    <main className="min-h-screen bg-background text-white overflow-x-hidden">
      <Navbar />
      <div className="container mx-auto flex flex-col items-center justify-center pt-24 pb-20 px-4 text-center">
        
        <h1 className="text-5xl font-[1000] tracking-tighter leading-[1.1] sm:text-8xl mb-8">
          КЕРУЙ СВОЇМ <br />
          <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent italic">
            НАВЧАННЯМ
          </span>
        </h1>
        
        <p className="mx-auto mt-4 max-w-[700px] text-muted-foreground text-lg sm:text-2xl font-medium">
          Твій персональний асистент для Google Classroom.
        </p>

        <div className="mt-12">
            <Link 
              href={isLogged ? "/dashboard" : LOGIN_URL}
              className="p-[1px] bg-gradient-to-r from-primary to-purple-600 rounded-2xl group active:scale-95 transition-all inline-block"
            >
                <div className="bg-[#050505] rounded-2xl px-10 py-5 text-xl font-bold group-hover:bg-transparent transition-all text-white">
                  {isLogged ? "🚀 Перейти до кабінету" : "🚀 Спробувати безкоштовно"}
                </div>
            </Link>
        </div>
      </div>
    </main>
  )
}