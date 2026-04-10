'use client';
import { useState, useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar } from 'lucide-react';

interface ActivityData {
  date: string;
  count: number;
}

export const ActivityChart = ({ data }: { data: ActivityData[] }) => {
  const [range, setRange] = useState<7 | 14 | 30>(14);

  const chartData = useMemo(() => {
    const now = new Date();
    const result = [];
    
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const existing = data.find(item => item.date === dateStr);
      
      result.push({
        date: d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' }),
        count: existing ? existing.count : 0,
        fullDate: dateStr
      });
    }
    return result;
  }, [data, range]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900/90 backdrop-blur-md border border-white/10 p-3 rounded-2xl shadow-2xl">
          <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-1">{label}</p>
          <p className="text-xl font-black text-white">{payload[0].value} <span className="text-xs text-blue-400">Робіт</span></p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-8 bg-white/[0.03] backdrop-blur-xl rounded-[40px] border border-white/10 shadow-2xl mb-8 overflow-hidden relative"
    >
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-600/5 blur-[100px] rounded-full" />
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-xl font-black text-white tracking-tight italic uppercase italic">Activity Analytics</h3>
          </div>
          <p className="text-sm font-bold text-gray-500">Динаміка зданих робіт у стилі крипто-біржі</p>
        </div>

        <div className="flex bg-white/5 p-1.5 rounded-2xl border border-white/5">
          {[7, 14, 30].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r as any)}
              className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                range === r 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20 active:scale-95' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {r} Днів
            </button>
          ))}
        </div>
      </div>

      <div className="h-[350px] w-full relative z-10">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8} />
                <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#666', fontSize: 10, fontWeight: 800 }} 
              dy={15}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#666', fontSize: 10, fontWeight: 800 }} 
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
            <Bar 
              dataKey="count" 
              radius={[6, 6, 2, 2]} 
              fill="url(#barGradient)"
              animationDuration={1500}
            >
              {chartData.map((entry, index) => (
                 <Cell 
                    key={`cell-${index}`} 
                    fill={entry.count > 0 ? 'url(#barGradient)' : 'rgba(255,255,255,0.05)'} 
                 />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
