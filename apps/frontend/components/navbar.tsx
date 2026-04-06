"use client"

import { Moon, Sun, GraduationCap } from "lucide-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export function Navbar() {
  const { theme, setTheme } = useTheme()

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-20 items-center justify-between px-6"> {/* Збільшили висоту h-16 -> h-20 */}
        <div className="flex items-center gap-3">
          <GraduationCap className="h-10 w-10 text-primary" /> {/* Іконка більша */}
          <span className="text-2xl font-black tracking-tighter uppercase">DIL-DO</span> {/* Текст жирніший і більший */}
        </div>
        
        <div className="flex items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="rounded-full h-12 w-12 hover:bg-accent transition-all" // Більша кнопка теми
          >
            <Sun className="h-6 w-6 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-6 w-6 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
          
          {/* Посилання на твій NestJS бекенд */}
          <Button 
            asChild 
            variant="default" 
            className="rounded-xl px-8 py-6 text-lg font-bold shadow-lg hover:shadow-primary/20 transition-all active:scale-95"
          >
            <Link href={`${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`}> {/* URL твого бекенду */}
              Логін
            </Link>
          </Button>
        </div>
      </div>
    </nav>
  )
}