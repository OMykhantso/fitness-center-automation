import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  change?: number;
  description?: string;
}

export default function StatCard({ title, value, icon: Icon, color, change, description }: StatCardProps) {
  return (
    <div className="group relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl border border-slate-700/50 p-6 hover:border-slate-600 transition-all duration-300 hover:shadow-xl hover:shadow-slate-900/50">
      {/* Background gradient on hover */}
      <div className={`absolute inset-0 bg-gradient-to-br ${color} opacity-0 group-hover:opacity-5 rounded-xl transition-opacity duration-300`}></div>

      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-sm font-medium mb-2">{title}</p>
          <div className="flex items-baseline space-x-3">
            <h3 className="text-3xl font-bold text-white">{value}</h3>
            {change !== undefined && (
              <span className={`text-sm font-semibold ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {change >= 0 ? '↑' : '↓'} {Math.abs(change)}%
              </span>
            )}
          </div>
          {description && <p className="text-slate-500 text-xs mt-2">{description}</p>}
        </div>

        <div className={`p-3 bg-gradient-to-br ${color} rounded-lg group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}
