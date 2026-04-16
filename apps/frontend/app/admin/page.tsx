'use client';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Share2, BookOpen, Activity, LayoutGrid, ArrowLeft } from 'lucide-react';
import { fetchWithAuth } from '@/lib/api';
import Link from 'next/link';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await fetchWithAuth('/admin/stats');
        if (res && res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 md:p-12">
      <div className="max-w-7xl mx-auto space-y-12">
        
        <header className="flex justify-between items-center">
           <div>
             <Link href="/dashboard" className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors mb-4 text-xs font-black uppercase tracking-widest">
               <ArrowLeft className="w-4 h-4" /> Назад до навчання
             </Link>
             <h1 className="text-4xl font-black tracking-tighter">Admin Panel v1.0</h1>
             <p className="text-gray-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">DIL-DO Management Console</p>
           </div>
           <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20">
             <Activity className="w-6 h-6 text-red-500" />
           </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatBox label="Користувачі" value={stats?.users} icon={Users} color="text-blue-500" />
          <StatBox label="Підключення" value={stats?.connections} icon={Share2} color="text-purple-500" />
          <StatBox label="Всього курсів" value={stats?.courses} icon={BookOpen} color="text-amber-500" />
          <StatBox label="Дій" value={stats?.totalSubmissions} icon={Activity} color="text-emerald-500" />
        </div>

        <section className="bg-white/[0.02] border border-white/10 rounded-[40px] p-8">
           <div className="flex items-center gap-3 mb-8">
             <LayoutGrid className="w-6 h-6 text-blue-500" />
             <h2 className="text-2xl font-black">Остання активність</h2>
           </div>

           <div className="space-y-4">
             {stats?.recentActivity.map((act: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-white/[0.03] rounded-2xl border border-white/5 group hover:bg-white/[0.05] transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-400 font-black">
                      {act.user?.[0] || '?'}
                    </div>
                    <div>
                      <p className="font-bold text-white uppercase text-sm tracking-tight">{act.user}</p>
                      <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">
                        Здав завдання через <span className="text-blue-400">{act.provider}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-gray-600">
                    {new Date(act.date).toLocaleTimeString('uk-UA')}
                  </span>
                </div>
             ))}
           </div>
        </section>

      </div>
    </div>
  );
}

function StatBox({ label, value, icon: Icon, color }: any) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="bg-white/[0.02] border border-white/10 p-6 rounded-[32px] space-y-4"
    >
      <div className={`w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h3 className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{label}</h3>
        <p className="text-3xl font-black tracking-tight">{value}</p>
      </div>
    </motion.div>
  );
}
