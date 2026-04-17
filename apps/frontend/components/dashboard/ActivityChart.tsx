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

export const ActivityChart = ({ 
  data, 
  autoData = [], 
  manualData = [], 
  statsFilter = 'all' 
}: { 
  data: ActivityData[], 
  autoData?: ActivityData[], 
  manualData?: ActivityData[],
  statsFilter?: string
}) => {
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [type, setType] = useState<'bar' | 'area'>('bar');

  const chartData = useMemo(() => {
    const now = new Date();
    const result = [];
    
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      
      const autoEntry = autoData.find(item => item.date === dateStr);
      const manualEntry = manualData.find(item => item.date === dateStr);
      
      result.push({
        date: d.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' }),
        autoCount: autoEntry ? autoEntry.count : 0,
        manualCount: manualEntry ? manualEntry.count : 0,
        fullDate: dateStr
      });
    }
    return result;
  }, [autoData, manualData, range]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950/90 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl space-y-3">
          <p className="text-[10px] font-black tracking-widest text-gray-500 uppercase">{label}</p>
          <div className="space-y-2">
            {payload.map((p: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between gap-8">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill }} />
                        <span className="text-xs font-bold text-gray-400">
                            {p.name === 'autoCount' ? 'Підключені' : 'Свої'}
                        </span>
                    </div>
                    <span className="text-sm font-black text-white">{p.value}</span>
                </div>
            ))}
          </div>
        </div>
      );
    }
    return null;
  };

  const showAuto = statsFilter === 'all' || statsFilter === 'automated';
  const showManual = statsFilter === 'all' || statsFilter === 'manual';

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-4 sm:p-8 bg-white/[0.03] backdrop-blur-xl rounded-[40px] border border-white/10 shadow-2xl mb-8 overflow-hidden relative"
    >
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-blue-600/5 blur-[100px] rounded-full" />
      <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-64 h-64 bg-purple-600/5 blur-[100px] rounded-full" />
      
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-10 relative z-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-lg border border-white/5">
                <TrendingUp className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white tracking-tight uppercase italic">Activity Analytics</h3>
          </div>
          <p className="text-[11px] sm:text-sm font-bold text-gray-400">Динаміка активності: <span className="text-blue-400">Підключені</span> та <span className="text-purple-400">Свої</span> курси</p>
        </div>

        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <div className="flex bg-white/5 p-1 rounded-xl border border-white/5">
                <button
                    onClick={() => setType('bar')}
                    className={`p-2 rounded-lg transition-all ${type === 'bar' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
                    title="Стовпчиковий графік"
                >
                    <BarChart3 className="w-4 h-4" />
                </button>
                <button
                    onClick={() => setType('area')}
                    className={`p-2 rounded-lg transition-all ${type === 'area' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500 hover:text-gray-300'}`}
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
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>

          {type === 'bar' ? (
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }} barGap={4}>
                <defs>
                    <linearGradient id="barGradientAuto" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.8} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.2} />
                    </linearGradient>
                    <linearGradient id="barGradientManual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.8} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0.2} />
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
                
                {showAuto && (
                    <Bar 
                        name="autoCount"
                        dataKey="autoCount" 
                        radius={[4, 4, 0, 0]} 
                        fill="url(#barGradientAuto)"
                        animationDuration={1500}
                    />
                )}
                
                {showManual && (
                    <Bar 
                        name="manualCount"
                        dataKey="manualCount" 
                        radius={[4, 4, 0, 0]} 
                        fill="url(#barGradientManual)"
                        animationDuration={1500}
                    />
                )}
            </BarChart>
          ) : (
            <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                <defs>
                    <linearGradient id="areaGradientAuto" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="areaGradientManual" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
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
                
                {showAuto && (
                    <Area 
                        type="monotone" 
                        name="autoCount"
                        dataKey="autoCount" 
                        stroke="#3b82f6" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#areaGradientAuto)" 
                        animationDuration={1500}
                    />
                )}
                
                {showManual && (
                    <Area 
                        type="monotone" 
                        name="manualCount"
                        dataKey="manualCount" 
                        stroke="#a855f7" 
                        strokeWidth={3}
                        fillOpacity={1} 
                        fill="url(#areaGradientManual)" 
                        animationDuration={1500}
                    />
                )}
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

    </motion.div>
  );
};

