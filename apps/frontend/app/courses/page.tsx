'use client';

export default function CoursesPage() {
  const courses = [
    { id: '1', name: 'Педагогіка та психологія', teacher: 'Олександр Петренко', tasksCount: 4 },
    { id: '2', name: 'Штучний інтелект в освіті', teacher: 'Марія Сидоренко', tasksCount: 2 },
    { id: '3', name: 'English for IT', teacher: 'John Doe', tasksCount: 1 },
    { id: '4', name: 'Методика викладання', teacher: 'Олена Коваль', tasksCount: 0 },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6 text-white">📚 Мої Курси</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((course) => (
          <div key={course.id} className="bg-[#1e293b] p-6 rounded-2xl border border-slate-700 hover:border-purple-500 transition-all cursor-pointer group">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-purple-500/10 rounded-xl group-hover:bg-purple-500/20 transition-colors text-2xl">📖</div>
              <span className="text-xs font-bold px-2 py-1 bg-slate-800 rounded-md text-slate-400">
                {course.tasksCount} завдань
              </span>
            </div>
            <h3 className="text-xl font-bold mb-1 text-slate-100">{course.name}</h3>
            <p className="text-sm text-slate-400">{course.teacher}</p>
            <div className="mt-4 pt-4 border-t border-slate-700/50 flex justify-end">
              <button className="text-sm text-purple-400 font-semibold hover:underline">Переглянути деталі →</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}