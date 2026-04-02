export default function TasksPage() {
  const tasks = [
    { id: 1, title: 'Курсова робота (Педагогіка)', deadline: 'Сьогодні, 23:59', priority: 'High' },
    { id: 2, title: 'Лабораторна №5', deadline: 'Завтра, 12:00', priority: 'Medium' },
    { id: 3, title: 'Аналіз тексту (English)', deadline: 'Пн, 10 квітня', priority: 'Low' },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Палаючі дедлайни 🔥</h1>
      <div className="bg-[#1e293b] rounded-2xl border border-slate-700 overflow-hidden">
        {tasks.map((task) => (
          <div key={task.id} className="p-4 border-b border-slate-700 last:border-0 flex justify-between items-center hover:bg-slate-800 transition-colors">
            <div>
              <div className="font-semibold text-lg">{task.title}</div>
              <div className="text-sm text-slate-400">📅 {task.deadline}</div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
              task.priority === 'High' ? 'bg-red-500/20 text-red-500' : 
              task.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-500' : 'bg-blue-500/20 text-blue-500'
            }`}>
              {task.priority}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}