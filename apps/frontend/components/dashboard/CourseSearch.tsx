'use client';
import { Search, X } from 'lucide-react';

interface CourseSearchProps {
  value: string;
  onChange: (val: string) => void;
}

export const CourseSearch = ({ value, onChange }: CourseSearchProps) => {
  return (
    <div className="relative z-40 w-full md:w-80">
      <div className="relative group">
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 group-focus-within:text-blue-400 group-focus-within:scale-110 transition-all duration-300" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Пошук курсу або викладача..."
          className="w-full pl-12 pr-12 py-3.5 bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-[22px] text-sm text-white placeholder:text-gray-500 focus:bg-white/[0.06] focus:border-blue-500/30 focus:ring-2 focus:ring-blue-500/10 outline-none transition-all duration-300 group-hover:border-white/20"
        />
        {value && (
          <button
            onClick={() => onChange('')}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>
      
      {/* Підказка знизу */}
      <div className="absolute -bottom-6 left-5">
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest opacity-0 group-focus-within:opacity-100 transition-opacity">
           Смарт-пошук активовано
        </p>
      </div>
    </div>
  );
};
