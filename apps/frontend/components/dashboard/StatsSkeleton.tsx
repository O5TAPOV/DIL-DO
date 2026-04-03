// components/dashboard/StatsSkeleton.tsx
export const StatsSkeleton = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="p-6 bg-gray-100 rounded-2xl shadow-sm border border-gray-200">
          <div className="h-4 w-24 bg-gray-300 rounded mb-4"></div>
          <div className="h-8 w-16 bg-gray-400 rounded"></div>
        </div>
      ))}
    </div>
  );
};