import { Navbar } from "@/components/navbar"

export default function Home() {
  return (
    <main className="min-h-screen bg-background selection:bg-primary selection:text-primary-foreground">
      <Navbar />
      <div className="container mx-auto flex flex-col items-center justify-center pt-32 pb-20 px-4 text-center">
        <h1 className="text-7xl font-[1000] tracking-tight leading-[1.1] sm:text-9xl mb-8">
          КЕРУЙ СВОЇМ <br />
          <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent italic">
            НАВЧАННЯМ
          </span>
        </h1>
        
        <p className="mx-auto mt-4 max-w-[700px] text-muted-foreground text-xl sm:text-2xl font-medium leading-relaxed">
          Твій персональний асистент для Google Classroom. <br /> 
          Більше ніяких пропущених дедлайнів, тільки чистий кайф.
        </p>

        <div className="mt-12 flex gap-4">
            <div className="p-[1px] bg-gradient-to-r from-primary to-purple-600 rounded-2xl">
                <div className="bg-background rounded-2xl px-10 py-5 text-xl font-bold hover:bg-transparent transition-all cursor-pointer">
                    Спробувати безкоштовно
                </div>
            </div>
        </div>
      </div>
    </main>
  )
}