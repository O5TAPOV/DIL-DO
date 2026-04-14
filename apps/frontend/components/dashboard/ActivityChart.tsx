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
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, BarChart3, LineChart } from 'lucide-react';


interface ActivityData {
  date: string;
  count: number;
}

export const ActivityChart = ({ data }: { data: ActivityData[] }) => {
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [type, setType] = useState<'bar' | 'area'>('bar');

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
        <div className="bg-zinc-950/90 backdrop-blur-xl border border-white/10 p-3 rounded-2xl shadow-2xl">
          <p className="text-[10px] font-black tracking-widest text-gray-500 uppercase mb-1">{label}</p>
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
      className="p-4 sm:p-8 bg-white/[0.03] backdrop-blur-xl rounded-[40px] border border-white/10 shadow-2xl mb-8 overflow-hidden relative"
    >
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-600/5 blur-[100px] rounded-full" />
      
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-10 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight uppercase italic">Activity Analytics</h3>
          </div>
          <p className="text-[11px] sm:text-sm font-bold text-gray-500">Динаміка зданих робіт у стилі крипто-біржі</p>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            {/* View Toggle */}
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <button
                    onClick={() => setType('bar')}
                    className={`p-2 rounded-lg transition-all ${type === 'bar' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Стовпчиковий графік"
                >
                    <BarChart3 className="w-4 h-4" />
                </button>
                <button
                    onClick={() => setType('area')}
                    className={`p-2 rounded-lg transition-all ${type === 'area' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Лінійний графік"
                >
                    <LineChart className="w-4 h-4" />
                </button>
            </div>

            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
            {[7, 14, 30].map((r) => (
                <button
                key={r}
                onClick={() => setRange(r as any)}
                className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                    range === r 
                    ? 'bg-white/10 text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
                >
                {r}D
                </button>
            ))}
            </div>
        </div>
      </div>


      <div className="h-[250px] sm:h-[350px] w-full relative z-10">
        <ResponsiveContainer width="100%" height="100%">
          {type === 'bar' ? (
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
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
          ) : (
            <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.0} />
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
                <Tooltip content={<CustomTooltip />} />
                <Area 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#areaGradient)" 
                    animationDuration={1500}
                />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

    </motion.div>
  );
};
