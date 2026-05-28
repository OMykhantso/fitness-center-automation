import React, { useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';

const MOTIVATIONAL_QUOTES = [
  { text: "Дисципліна — це міст між цілями та досягненнями.", author: "Jim Rohn" },
  { text: "Кожне тренування — крок до кращої версії себе.", author: "Elite Fitness" },
  { text: "Не зупиняйся, коли стає важко. Зупиняйся, коли закінчиш.", author: "Elite Fitness" },
  { text: "Тіло досягає того, чого прагне розум.", author: "Elite Fitness" },
  { text: "Прогрес, а не досконалість.", author: "Elite Fitness" },
  { text: "Важке сьогодні — легке завтра.", author: "Elite Fitness" },
  { text: "Твоє єдине обмеження — ти сам.", author: "Elite Fitness" },
];

export default function Home() {
  const plansRef = useRef<HTMLDivElement>(null);
  const [durations, setDurations] = useState<{ [key: string]: number }>({
    basic: 1,
    premium: 1,
    vip: 1,
  });

  const _h = new Date().getHours();
  const greeting =
    _h < 5  ? { text: "Добраніч", icon: "🌙" } :
    _h < 12 ? { text: "Доброго ранку", icon: "☀️" } :
    _h < 17 ? { text: "Добрий день", icon: "🌤️" } :
    _h < 21 ? { text: "Добрий вечір", icon: "🌆" } :
    { text: "Добраніч", icon: "🌙" };

  const dayOfYear = Math.floor(
    (new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  const todayQuote = MOTIVATIONAL_QUOTES[dayOfYear % MOTIVATIONAL_QUOTES.length];

  const stats = [
    { value: "5000+", label: "Клієнтів" },
    { value: "25+", label: "Тренерів" },
    { value: "50+", label: "Класів/тиж" },
    { value: "8", label: "Років" },
  ];

  const premiumFeatures = [
    {
      icon: "💪",
      title: "Тренажерна зала",
      desc: "Найновіше обладнання від топ-брендів без черг",
    },
    {
      icon: "🎓",
      title: "Групові заняття",
      desc: "50+ різних класів щотижня з сертифікованими тренерами",
      badge: "Premium",
    },
    {
      icon: "🤖",
      title: "AI-тренер + Харчування",
      desc: "Персональний AI-помічник та сканер КБЖУ 24/7",
      badge: "Premium",
    },
    {
      icon: "🏊",
      title: "Басейн та SPA",
      desc: "Сауна, хамам, масажні кабінети та джакузі",
      badge: "VIP",
    },
    {
      icon: "👤",
      title: "Персональний тренер",
      desc: "Індивідуальна програма та підтримка тренера",
      badge: "VIP",
    },
    {
      icon: "🔑",
      title: "VIP-зона",
      desc: "Окрема VIP-роздягальня та пріоритетна підтримка",
      badge: "VIP",
    },
  ];

  const plans = [
    {
      id: "basic",
      title: "Базовий",
      monthlyPrice: 1200,
      prices: { 1: 1200, 6: 1050, 12: 950 },
      color: "#64748b",
      features: ["Тренажерна зала", "Безлімітні відвідування", "Роздягальні та душові", "Wi-Fi"],
    },
    {
      id: "premium",
      title: "Преміум",
      monthlyPrice: 2000,
      prices: { 1: 2000, 6: 1700, 12: 1500 },
      color: "#00ff87",
      featured: true,
      badge: "Популярний",
      features: ["Все з Базового", "Групові заняття", "AI-тренер та КБЖУ сканер", "4 персон. тренування"],
    },
    {
      id: "vip",
      title: "VIP",
      monthlyPrice: 3500,
      prices: { 1: 3500, 6: 3000, 12: 2700 },
      color: "#f59e0b",
      features: ["Все з Преміум", "Басейн і SPA зона", "8 персон. тренувань", "VIP-роздягальня"],
    },
  ];

  const scrollToPlans = () => {
    plansRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="w-full min-h-screen bg-[#0a0a0a]" style={{ background: `linear-gradient(135deg, #0a0a0a 0%, #111111 100%)` }}>
      {/* Hero Section */}
      <div className="relative pt-20 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <span className="text-4xl">{greeting.icon}</span>
            <p className="text-lg text-slate-400">{greeting.text}!</p>
          </div>
          
          <h1 className="text-6xl sm:text-7xl font-black text-white mb-6 tracking-tight leading-none">
            ELITE<br />FITNESS
          </h1>

          <div className="bg-gradient-to-b from-[#00ff87]/10 to-transparent border border-[#00ff87]/20 rounded-xl p-6 mb-8 backdrop-blur-sm">
            <p className="text-xl text-white italic mb-2">"{todayQuote.text}"</p>
            <p className="text-sm text-slate-400">— {todayQuote.author}</p>
          </div>

          <button
            onClick={scrollToPlans}
            className="inline-flex items-center gap-2 px-8 py-4 bg-[#00ff87] text-[#0a0a0a] font-bold rounded-lg hover:bg-[#00dd7f] transition-all duration-200 text-lg"
          >
            Переглянути тарифи
            <ArrowDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <div className="px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <div
                key={i}
                className="bg-[#161616] border border-[rgba(255,255,255,0.07)] rounded-lg p-6 text-center hover:border-[#00ff87]/50 transition-colors"
              >
                <div className="text-2xl sm:text-3xl font-bold text-[#00ff87] mb-2">
                  {stat.value}
                </div>
                <div className="text-slate-400 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Premium Features Section */}
      <div className="px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[#00ff87] font-semibold mb-2">Що ти отримуєш</p>
            <h2 className="text-4xl sm:text-5xl font-bold text-white">Можливості клубу</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {premiumFeatures.map((feature, i) => (
              <div
                key={i}
                className={`bg-[#161616] border rounded-lg p-6 hover:border-[#00ff87]/50 transition-all ${
                  feature.badge === "VIP"
                    ? "border-[#f59e0b]/20"
                    : feature.badge === "Premium"
                    ? "border-[#00ff87]/20"
                    : "border-[rgba(255,255,255,0.07)]"
                }`}
              >
                <div className="flex gap-4">
                  <div
                    className={`text-3xl flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-lg ${
                      feature.badge === "VIP"
                        ? "bg-[#f59e0b]/10"
                        : feature.badge === "Premium"
                        ? "bg-[#00ff87]/10"
                        : "bg-[rgba(255,255,255,0.05)]"
                    }`}
                  >
                    {feature.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-white">{feature.title}</h3>
                      {feature.badge && (
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded border ${
                            feature.badge === "VIP"
                              ? "bg-[#f59e0b]/10 border-[#f59e0b]/40 text-[#f59e0b]"
                              : "bg-[#00ff87]/10 border-[#00ff87]/30 text-[#00ff87]"
                          }`}
                        >
                          {feature.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 text-sm">{feature.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Plans Section */}
      <div ref={plansRef} className="px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[#00ff87] font-semibold mb-2">Обери свій рівень</p>
            <h2 className="text-4xl sm:text-5xl font-bold text-white">Абонементи</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const duration = durations[plan.id] || 1;
              const price = plan.prices[duration as keyof typeof plan.prices];
              const totalPrice = price * duration;
              const isFeatured = plan.featured;

              return (
                <div
                  key={plan.id}
                  className={`rounded-lg p-6 bg-[#161616] transition-all ${
                    isFeatured
                      ? "border-2 ring-2 ring-[#00ff87]/20"
                      : plan.id === "vip"
                      ? "border border-[#f59e0b]/30"
                      : "border border-[rgba(255,255,255,0.07)]"
                  }`}
                  style={{
                    borderColor: isFeatured
                      ? plan.color
                      : plan.id === "vip"
                      ? "rgba(245,158,11,0.3)"
                      : "rgba(255,255,255,0.07)",
                  }}
                >
                  {plan.badge && (
                    <div
                      className="inline-block px-3 py-1 rounded-full text-sm font-semibold mb-4"
                      style={{
                        backgroundColor: `${plan.color}15`,
                        color: plan.color,
                      }}
                    >
                      ⭐ {plan.badge}
                    </div>
                  )}

                  <div className="mb-6">
                    <h3 style={{ color: isFeatured ? plan.color : "#f1f5f9" }} className="text-2xl font-bold mb-2">
                      {plan.title}
                    </h3>
                    <div className="flex items-baseline gap-2">
                      <span style={{ color: plan.color }} className="text-3xl font-bold">
                        {price.toLocaleString()}₴
                      </span>
                      <span className="text-slate-400">/ місяць</span>
                    </div>
                  </div>

                  {/* Duration Tabs */}
                  <div className="flex gap-2 mb-6">
                    {[
                      { months: 1, label: "1 міс" },
                      { months: 6, label: "6 міс", discount: "−13%" },
                      { months: 12, label: "12 міс", discount: "−21%" },
                    ].map((d) => (
                      <button
                        key={d.months}
                        onClick={() => setDurations({ ...durations, [plan.id]: d.months })}
                        className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold transition-all ${
                          duration === d.months
                            ? "text-[#0a0a0a]"
                            : "bg-transparent border border-[rgba(255,255,255,0.1)] text-slate-300 hover:border-[rgba(255,255,255,0.2)]"
                        }`}
                        style={{
                          backgroundColor: duration === d.months ? plan.color : "transparent",
                          color: duration === d.months ? "#0a0a0a" : "#cbd5e1",
                        }}
                      >
                        <div>{d.label}</div>
                        {d.discount && (
                          <div className="text-xs opacity-75">{d.discount}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  {duration > 1 && (
                    <div className="bg-[rgba(255,255,255,0.03)] rounded-lg p-3 mb-6 flex justify-between text-sm">
                      <span className="text-slate-400">Загальна сума за {duration} міс:</span>
                      <span style={{ color: plan.color }} className="font-bold">
                        {totalPrice.toLocaleString()}₴
                      </span>
                    </div>
                  )}

                  {/* Features */}
                  <div className="space-y-3 mb-6">
                    {plan.features.map((feature, j) => (
                      <div key={j} className="flex items-center gap-2">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: plan.color }}
                        />
                        <span className="text-white text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    className={`w-full py-3 rounded-lg font-bold transition-all ${
                      isFeatured
                        ? "text-[#0a0a0a]"
                        : `border text-white hover:border-[${plan.color}]`
                    }`}
                    style={{
                      backgroundColor: isFeatured ? plan.color : "transparent",
                      borderColor: plan.color,
                      color: isFeatured ? "#0a0a0a" : plan.color,
                    }}
                  >
                    Обрати {plan.title} · {duration} міс
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-[rgba(255,255,255,0.07)] px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-slate-400 text-sm">
            © 2026 Elite Fitness Center. Усі права захищені.
          </p>
        </div>
      </div>
    </div>
  );
}
