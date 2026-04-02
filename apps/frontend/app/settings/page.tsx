'use client';

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold mb-6 text-white">⚙️ Налаштування</h1>
      
      <div className="space-y-8">
        {/* Секція Телеграм Бота */}
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-slate-700">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-blue-400">
            <span>🤖</span> Зв&#39;язок з Telegram 
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-slate-400 mb-2">Твій Telegram ID (можна отримати в @userinfobot)</label>
              <input 
                type="text" 
                placeholder="Наприклад: 12345678"
                className="w-full bg-[#0f172a] border border-slate-700 p-3 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <button className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-xl font-bold transition-colors">
              Перевірити з&#39;єднання
            </button>
          </div>
        </div>

        {/* Секція Сповіщень */}
        <div className="bg-[#1e293b] p-6 rounded-2xl border border-slate-700">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2 text-orange-400">
            <span>🔔</span> Час нагадувань
          </h2>
          <div className="space-y-4 text-slate-300">
            <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-800 rounded-lg">
              <input type="checkbox" className="w-5 h-5 accent-purple-500" defaultChecked />
              <span>За 24 години до дедлайну</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer p-2 hover:bg-slate-800 rounded-lg">
              <input type="checkbox" className="w-5 h-5 accent-purple-500" defaultChecked />
              <span>За 2 години (режим паніки 🔥)</span>
            </label>
          </div>
        </div>

        {/* Збереження */}
        <div className="flex justify-end">
          <button className="bg-purple-600 hover:bg-purple-700 px-8 py-3 rounded-2xl font-bold shadow-lg shadow-purple-500/20 transition-all transform active:scale-95">
            Зберегти всі зміни
          </button>
        </div>
      </div>
    </div>
  );
}