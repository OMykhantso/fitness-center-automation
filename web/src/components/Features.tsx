import { LucideIcon } from 'lucide-react';
interface Feature {
  id: number;
  title: string;
  description: string;
  icon: LucideIcon;
}

interface FeaturesProps {
  features: Feature[];
  title?: string;
}

export default function Features({ features, title = 'Наші переваги' }: FeaturesProps) {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-white mb-2">{title}</h2>
        <p className="text-slate-400">Чому вибирають FitCenter</p>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.id}
              className="group relative bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-8 border border-slate-700/50 hover:border-blue-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/10"
            >
              {/* Icon Background */}
              <div className="absolute top-4 right-4 w-20 h-20 bg-gradient-to-br from-blue-600/20 to-cyan-600/20 rounded-full blur-xl group-hover:from-blue-600/30 group-hover:to-cyan-600/30 transition-all duration-300"></div>

              {/* Icon */}
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-cyan-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <Icon className="w-8 h-8 text-white" />
              </div>

              {/* Title */}
              <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>

              {/* Description */}
              <p className="text-slate-400 leading-relaxed">{feature.description}</p>

              {/* Border Animation */}
              <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" style={{
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2), rgba(34, 211, 238, 0.2))',
              }}></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
