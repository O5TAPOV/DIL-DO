import { Navbar } from "@/components/navbar"
import Link from 'next/link' // Додаємо Link для навігації

export default function Home() {
  // Посилання на твій бекенд для логіну через Google
  const LOGIN_URL = `${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`;

  return (
    <main className="min-h-screen bg-background selection:bg-primary selection:text-primary-foreground overflow-x-hidden">
      <Navbar />
      <div className="container mx-auto flex flex-col items-center justify-center pt-24 pb-20 px-4 text-center">
        
        {/* ФІКС ШРИФТУ: міняємо 7xl на 5xl для мобілок, а 9xl на 8xl для десктопу */}
        <h1 className="text-5xl font-[1000] tracking-tighter leading-[1.1] sm:text-8xl mb-8 break-words">
          КЕРУЙ СВОЇМ <br />
          <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent italic">
            НАВЧАННЯМ
          </span>
        </h1>
        
        <p className="mx-auto mt-4 max-w-[700px] text-muted-foreground text-lg sm:text-2xl font-medium leading-relaxed">
          Твій персональний асистент для Google Classroom. <br className="hidden sm:block" /> 
          Більше ніяких пропущених дедлайнів, тільки чистий кайф.
        </p>

        <div className="mt-12 flex gap-4">
            {/* ФІКС КНОПКИ: тепер це реальне посилання на логін */}
            <Link 
              href={LOGIN_URL}
              className="p-[1px] bg-gradient-to-r from-primary to-purple-600 rounded-2xl group active:scale-95 transition-transform"
            >
                <div className="bg-background rounded-2xl px-8 py-4 sm:px-10 sm:py-5 text-lg sm:text-xl font-bold group-hover:bg-transparent transition-all cursor-pointer">
                  🚀 Спробувати безкоштовно
                </div>
            </Link>
        </div>
      </div>
    </main>
  )
}