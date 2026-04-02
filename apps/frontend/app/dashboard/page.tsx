'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function DashboardContent() {
  const searchParams = useSearchParams();
  
  const name = searchParams.get('name');
  const displayName = (name && name !== 'undefined') ? name : 'Друже';

  return (
    <div className="p-8 bg-[#0a0a0a] min-h-screen">
      <h1 className="text-3xl font-bold mb-2 text-white">Привіт, {displayName}! 👋</h1>
      <p className="text-slate-400 mb-8">Твій Classroom успішно підключено. Ось що у нас горить:</p>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Картка Дедлайнів */}
        <div className="bg-[#1a0505] border border-red-900/30 p-6 rounded-xl">
          <h2 className="text-4xl font-bold text-red-500 mb-2">3</h2>
          <p className="text-red-200/60 font-semibold text-sm uppercase tracking-wider">Дедлайни сьогодні</p>
        </div>

        {/* Картка Курсів */}
        <div className="bg-[#050a1a] border border-blue-900/30 p-6 rounded-xl">
          <h2 className="text-4xl font-bold text-blue-500 mb-2">12</h2>
          <p className="text-blue-200/60 font-semibold text-sm uppercase tracking-wider">Активних курсів</p>
        </div>

        {/* Картка Продуктивності */}
        <div className="bg-[#051a0a] border border-green-900/30 p-6 rounded-xl">
          <h2 className="text-4xl font-bold text-green-500 mb-2">85%</h2>
          <p className="text-green-200/60 font-semibold text-sm uppercase tracking-wider">Продуктивність</p>
        </div>
      </div>

      {/* Тут пізніше виведемо список самих курсів */}
      <div className="mt-12 text-slate-500 text-sm italic">
        * Дані поки що завантажені в тестовому режимі.
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="bg-[#0a0a0a] min-h-screen text-white text-2xl p-10 font-bold">Завантаження дашборду... 🚀</div>}>
      <DashboardContent />
    </Suspense>
  );
}