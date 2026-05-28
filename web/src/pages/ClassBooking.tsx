import React, { useState } from 'react';
import { Calendar, Clock, MapPin, Users, ArrowRight, Check } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';

export default function ClassBooking() {
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const classes = [
    {
      id: 1,
      name: 'Йога для початківців',
      instructor: 'Марія Петренко',
      schedule: 'ПН, СР, ПТ 09:00',
      capacity: 20,
      enrolled: 15,
      level: 'Початківець',
      description: 'Ідеальний клас для тих, хто тільки починає свій путь до здоров\'я. Базові асани та дихальні техніки.',
      price: '200 ₴',
    },
    {
      id: 2,
      name: 'Силовий тренінг',
      instructor: 'Сергій Морозов',
      schedule: 'ВТ, ЧТ, СБ 18:00',
      capacity: 25,
      enrolled: 22,
      level: 'Середній',
      description: 'Інтенсивне силове тренування для розвитку м\'язів та витривалості.',
      price: '250 ₴',
    },
    {
      id: 3,
      name: 'Кросфіт',
      instructor: 'Павло Олійник',
      schedule: 'ПН, СР, ПТ 17:00',
      capacity: 15,
      enrolled: 14,
      level: 'Середній',
      description: 'Варіативні функціональні рухи для покращення кардіо та силових показників.',
      price: '280 ₴',
    },
    {
      id: 4,
      name: 'Пілатес',
      instructor: 'Олена Щур',
      schedule: 'ВТ, ЧТ 10:00',
      capacity: 18,
      enrolled: 12,
      level: 'Початківець',
      description: 'Спокійні вправи для розвитку гнучкості та вирівнювання хребта.',
      price: '220 ₴',
    },
  ];

  const handleBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !selectedDate) return;

    // Вибухать API
    setSubmitted(true);
    setTimeout(() => {
      setSelectedClass(null);
      setSelectedDate('');
      setSubmitted(false);
    }, 3000);
  };

  const selectedClassData = classes.find(c => c.id === selectedClass);

  return (
    <>
      <PublicHeader />
      <main className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          {/* Header */}
          <div className="text-center mb-16">
            <h1 className="text-5xl font-bold text-white mb-4">Запиши на заняття</h1>
            <p className="text-xl text-slate-400">Виберіть клас та час, який підходить вам</p>
          </div>

          <div className="grid lg:grid-cols-3 gap-12">
            {/* Classes List */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-2xl font-bold text-white mb-6">Доступні класи</h2>

              {classes.map((cls) => (
                <div
                  key={cls.id}
                  onClick={() => setSelectedClass(cls.id)}
                  className={`p-6 rounded-xl border-2 transition-all cursor-pointer ${
                    selectedClass === cls.id
                      ? 'bg-blue-900/30 border-blue-600'
                      : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">{cls.name}</h3>
                      <p className="text-slate-400 mb-4">{cls.description}</p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        <div className="flex items-center space-x-2 text-slate-300">
                          <Users className="w-4 h-4 text-blue-400" />
                          <span className="text-sm">{cls.instructor}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-slate-300">
                          <Clock className="w-4 h-4 text-cyan-400" />
                          <span className="text-sm">{cls.schedule}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-slate-300">
                          <MapPin className="w-4 h-4 text-green-400" />
                          <span className="text-sm">{cls.enrolled}/{cls.capacity}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-slate-300">
                          <span className="px-2 py-1 bg-blue-900/50 rounded text-sm">{cls.level}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className="text-blue-400 font-bold text-lg">{cls.price}</span>
                        <span className="text-slate-400 text-sm">за одне заняття</span>
                      </div>
                    </div>

                    {selectedClass === cls.id && (
                      <div className="ml-4">
                        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                          <Check className="w-5 h-5 text-white" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Booking Form */}
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-8 h-fit sticky top-20">
              <h3 className="text-2xl font-bold text-white mb-6">Забронювати</h3>

              {selectedClass && selectedClassData ? (
                <form onSubmit={handleBooking} className="space-y-4">
                  {/* Selected Class */}
                  <div className="bg-blue-900/30 border border-blue-600 rounded-lg p-4 mb-6">
                    <p className="text-white font-bold mb-2">{selectedClassData.name}</p>
                    <p className="text-slate-400 text-sm">{selectedClassData.instructor}</p>
                    <p className="text-blue-400 font-bold mt-2">{selectedClassData.price}</p>
                  </div>

                  {/* Date Selection */}
                  <div>
                    <label className="block text-sm font-medium text-white mb-2">Виберіть дату</label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      required
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  {/* Time Slot */}
                  <div>
                    <label className="block text-sm font-medium text-white mb-2">Час</label>
                    <select className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all">
                      <option>Виберіть час...</option>
                      <option>09:00</option>
                      <option>17:00</option>
                      <option>18:00</option>
                    </select>
                  </div>

                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-white mb-2">Ваше ім'я</label>
                    <input
                      type="text"
                      placeholder="Введіть ім'я"
                      required
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-white mb-2">Email</label>
                    <input
                      type="email"
                      placeholder="email@example.com"
                      required
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-white mb-2">Телефон</label>
                    <input
                      type="tel"
                      placeholder="+380 (50) 123-45-67"
                      className="w-full px-4 py-3 bg-slate-900 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                    />
                  </div>

                  {/* Submit */}
                  <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2 mt-6"
                  >
                    <span>Забронювати</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {submitted && (
                    <div className="bg-green-900/30 border border-green-700 rounded-lg p-4 text-green-300">
                      ✓ Дякуємо! Перевірте вашу email для підтвердження.
                    </div>
                  )}
                </form>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-400">Виберіть клас для бронювання</p>
                </div>
              )}
            </div>
          </div>

          {/* Info Section */}
          <div className="mt-20 grid md:grid-cols-3 gap-8">
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="text-3xl font-bold text-blue-400 mb-2">12+</div>
              <p className="text-slate-300">Класів на тиждень</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="text-3xl font-bold text-cyan-400 mb-2">8</div>
              <p className="text-slate-300">Професійних тренерів</p>
            </div>
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 text-center">
              <div className="text-3xl font-bold text-green-400 mb-2">500+</div>
              <p className="text-slate-300">Задоволених членів</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-slate-900 border-t border-slate-700/50 mt-20 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-slate-500 text-sm">
            © 2026 FitCenter. Всі права захищені.
          </div>
        </footer>
      </main>
    </>
  );
}
