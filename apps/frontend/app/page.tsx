'use client';

import { useEffect, useState, Suspense } from 'react';
import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/landing/Hero";
import { MockupUI } from "@/components/landing/MockupUI";
import { Features } from "@/components/landing/Features";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { RotateCw } from 'lucide-react';

export default function Home() {
  const [isLogged, setIsLogged] = useState(false);
  const [loading, setLoading] = useState(true);
  const LOGIN_URL = `${process.env.NEXT_PUBLIC_API_URL || 'https://dil-do-backend.up.railway.app'}/auth/google`;

  useEffect(() => {
    const handleMount = () => {
      const token = localStorage.getItem('dil_app_token');
      if (token && token !== 'null') {
        setIsLogged(true);
      }
      setLoading(false);
    };

    const frameId = requestAnimationFrame(handleMount);
    return () => cancelAnimationFrame(frameId);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <RotateCw className="w-10 h-10 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#050505] text-white selection:bg-blue-500/30 overflow-x-hidden">
      <Navbar />
      
      <Hero isLogged={isLogged} loginUrl={LOGIN_URL} />
      
      <div id="demo" className="relative mt-16 md:mt-24 mb-12 z-10 px-6">
        <MockupUI />
      </div>
      
      <Features />

      {/* Trust Section */}
      <section className="py-20 bg-black/50 text-center">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="text-4xl md:text-5xl font-black text-blue-500 mb-2">10k+</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Завдань Синхронізовано</p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-black text-blue-500 mb-2">100%</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Автоматизація</p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-black text-blue-500 mb-2">24/7</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Telegram Контроль</p>
            </div>
            <div>
              <p className="text-4xl md:text-5xl font-black text-blue-500 mb-2">0₴</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Вартість для Студентів</p>
            </div>
          </div>
        </div>
      </section>

      <LandingFooter />
    </main>
  );
}