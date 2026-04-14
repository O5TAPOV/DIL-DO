"use client"

import { useEffect, useState } from "react"
import { Moon, Sun, GraduationCap } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function Navbar() {
const { theme, setTheme } = useTheme()
const [isLogged, setIsLogged] = useState(false)

const LOGIN_URL = `${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`

useEffect(() => {
  const token = localStorage.getItem('dil_app_token')
  if (token && token !== 'null') {
    // Використовуємо такий самий трюк із setTimeout, щоб заспокоїти ESLint
    setTimeout(() => {
      setIsLogged(true)
    }, 0)
  }
}, [])

const handleLogout = () => {
    localStorage.removeItem('dil_app_token');
    localStorage.removeItem('google_access_token'); // на всякий випадок чистимо старе
    localStorage.removeItem('user_name'); // якщо зберігаєш ім'я
    window.location.href = '/'; // рефреш сторінки, щоб скинути стейт
  };

return (
  <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
    <div className="container mx-auto flex h-20 items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
        <GraduationCap className="h-10 w-10 text-primary" />
        <span className="text-2xl font-black tracking-tighter uppercase">DIL-DO</span>
      </Link>
      
      <div className="flex items-center gap-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className="rounded-full h-12 w-12 hover:bg-accent transition-all"
        >
          <Sun className="h-6 w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-6 w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
        
        {isLogged ? (
          <div className="flex gap-2">
            <Button asChild variant="outline" className="rounded-xl px-8 py-6 text-lg font-bold transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <Link href="/dashboard">Кабінет</Link>
            </Button>
            <Button onClick={handleLogout} variant="ghost" className="rounded-xl px-4 py-6 text-muted-foreground transition-all">
              Вихід
            </Button>
          </div>
        ) : (
          <Button asChild className="rounded-xl px-8 py-6 text-lg font-bold shadow-lg">
            <Link href={LOGIN_URL}>Логін</Link>
          </Button>
        )}
      </div>
    </div>
  </nav>
  )
}