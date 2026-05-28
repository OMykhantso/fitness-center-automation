import { Check, X } from 'lucide-react';
import Button from './Button';

interface PricingPlan {
  id: number;
  name: string;
  price: number;
  period: string;
  description: string;
  features: string[];
  excluded?: string[];
  popular?: boolean;
}

interface PricingProps {
  plans: PricingPlan[];
  title?: string;
}

export default function Pricing({ plans, title = 'Наші ціни' }: PricingProps) {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-4xl font-bold text-white mb-2">{title}</h2>
        <p className="text-slate-400">Виберіть план, який підходить вам</p>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-xl p-8 transition-all duration-300 ${
              plan.popular
                ? 'bg-gradient-to-br from-blue-600 to-cyan-600 border-2 border-blue-400 shadow-2xl shadow-blue-500/20 transform scale-105'
                : 'bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700/50 hover:border-blue-500/30 hover:shadow-xl hover:shadow-blue-500/10'
            }`}
          >
            {/* Popular Badge */}
            {plan.popular && (
              <div className="mb-4">
                <span className="bg-white text-blue-600 px-4 py-1 rounded-full text-sm font-bold">
                  ПОПУЛЯРНИЙ ✨
                </span>
              </div>
            )}

            {/* Plan Name */}
            <h3 className={`text-2xl font-bold mb-2 ${plan.popular ? 'text-white' : 'text-white'}`}>
              {plan.name}
            </h3>
            <p className={`mb-6 ${plan.popular ? 'text-blue-100' : 'text-slate-400'}`}>{plan.description}</p>

            {/* Price */}
            <div className="mb-6">
              <span className={`text-5xl font-bold ${plan.popular ? 'text-white' : 'text-white'}`}>
                {plan.price} ₴
              </span>
              <span className={`ml-2 ${plan.popular ? 'text-blue-100' : 'text-slate-400'}`}>
                {plan.period}
              </span>
            </div>

            {/* CTA Button */}
            <Button
              className="w-full mb-6"
              variant={plan.popular ? 'secondary' : 'primary'}
            >
              Вибрати план
            </Button>

            {/* Features */}
            <div className="space-y-3 border-t border-slate-700/30 pt-6">
              {plan.features.map((feature, idx) => (
                <div key={idx} className="flex items-start space-x-3">
                  <Check className={`w-5 h-5 flex-shrink-0 mt-0.5 ${plan.popular ? 'text-white' : 'text-green-400'}`} />
                  <span className={plan.popular ? 'text-white' : 'text-slate-300'}>{feature}</span>
                </div>
              ))}

              {/* Excluded Features */}
              {plan.excluded && plan.excluded.length > 0 && (
                <>
                  {plan.excluded.map((feature, idx) => (
                    <div key={`excluded-${idx}`} className="flex items-start space-x-3 opacity-50">
                      <X className="w-5 h-5 flex-shrink-0 mt-0.5 text-slate-600" />
                      <span className="text-slate-500">{feature}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
