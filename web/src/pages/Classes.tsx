import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Calendar, Users, Clock, List, LayoutGrid, RefreshCw } from 'lucide-react';
import { Card, Button, FormInput, Modal } from '../components';

interface Training {
  id: string;
  name: string;
  description?: string;
  instructor: string;
  days: string[];
  time: string;
  duration: number;
  capacity: number;
  enrolled: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  color: string;
}

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const FULL_DAYS: Record<string, string> = {
  Пн: 'Понеділок',
  Вт: 'Вівторок',
  Ср: 'Середа',
  Чт: 'Четвер',
  Пт: "П'ятниця",
  Сб: 'Субота',
  Нд: 'Неділя',
};

const TIME_SLOTS = [
  '07:00', '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00',
  '19:00', '20:00', '21:00',
];

const LEVEL_CONFIG = {
  beginner: { bg: 'bg-green-900/50', text: 'text-green-300', border: 'border-green-700/50', label: 'Початківець' },
  intermediate: { bg: 'bg-yellow-900/50', text: 'text-yellow-300', border: 'border-yellow-700/50', label: 'Середній' },
  advanced: { bg: 'bg-red-900/50', text: 'text-red-300', border: 'border-red-700/50', label: 'Просунутий' },
};

const COLORS = [
  'from-emerald-500 to-green-600',
  'from-red-500 to-rose-600',
  'from-purple-500 to-violet-600',
  'from-sky-500 to-blue-600',
  'from-orange-500 to-amber-500',
  'from-cyan-500 to-teal-600',
  'from-pink-500 to-fuchsia-600',
  'from-yellow-500 to-orange-600',
  'from-indigo-500 to-purple-600',
];

const API_BASE = 'http://localhost:3000';

const normalizeLevel = (value?: string): Training['level'] => {
  const normalized = String(value || '').toLowerCase();
  if (normalized.includes('inter')) return 'intermediate';
  if (normalized.includes('adv')) return 'advanced';
  return 'beginner';
};

const extractDays = (schedule: string) => schedule.match(/Пн|Вт|Ср|Чт|Пт|Сб|Нд/g) || [];
const extractTime = (schedule: string, fallback?: string) => {
  const scheduleTime = schedule.match(/(\d{1,2}:\d{2})/);
  const fallbackTime = String(fallback || '').match(/^(\d{1,2}:\d{2})/);
  return scheduleTime?.[1] || fallbackTime?.[1] || '09:00';
};

export default function Classes() {
  const [view, setView] = useState<'schedule' | 'list'>('schedule');
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    instructor: '',
    days: [] as string[],
    time: '09:00',
    duration: '60',
    capacity: '15',
    level: 'beginner' as Training['level'],
  });

  const token = () => localStorage.getItem('authToken') || localStorage.getItem('token');

  const fetchClasses = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch(`${API_BASE}/api/classes`);
      if (!response.ok) throw new Error('Не вдалося завантажити розклад');
      const data = await response.json();
      const mapped: Training[] = (data.classes || []).map((cls: any, index: number) => {
        const schedule = cls.schedule || '';
        return {
          id: cls.id,
          name: cls.name,
          description: cls.description || '',
          instructor: cls.instructor || '',
          days: extractDays(schedule),
          time: extractTime(schedule, cls.time),
          duration: Number(cls.duration) || 60,
          capacity: Number(cls.capacity) || 0,
          enrolled: Number(cls.enrolled) || 0,
          level: normalizeLevel(cls.level),
          color: COLORS[index % COLORS.length],
        };
      });
      setTrainings(mapped);
      setLastUpdated(new Date());
    } catch (e: any) {
      setError(e.message || 'Помилка завантаження розкладу');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
    const interval = setInterval(fetchClasses, 30000);
    return () => clearInterval(interval);
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({ name: '', description: '', instructor: '', days: [], time: '09:00', duration: '60', capacity: '15', level: 'beginner' });
    setIsModalOpen(true);
  };

  const openEdit = (t: Training) => {
    setEditingId(t.id);
    setForm({
      name: t.name,
      description: t.description || '',
      instructor: t.instructor,
      days: [...t.days],
      time: t.time,
      duration: String(t.duration),
      capacity: String(t.capacity),
      level: t.level,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Видалити заняття?')) return;
    const currentToken = token();
    if (!currentToken) {
      setError('Треба увійти як адміністратор');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/api/classes/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (!response.ok) throw new Error('Не вдалося видалити заняття');
      await fetchClasses();
    } catch (e: any) {
      setError(e.message || 'Помилка видалення');
    }
  };

  const toggleDay = (day: string) =>
    setForm((prev) => ({
      ...prev,
      days: prev.days.includes(day) ? prev.days.filter((d) => d !== day) : [...prev.days, day],
    }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.instructor || form.days.length === 0) return;

    const currentToken = token();
    if (!currentToken) {
      setError('Треба увійти як адміністратор');
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      instructor: form.instructor.trim(),
      level: form.level,
      schedule: form.days.join(', '),
      time: form.time,
      duration: Number(form.duration) || 60,
      capacity: Number(form.capacity) || 15,
    };

    try {
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `${API_BASE}/api/classes/${editingId}` : `${API_BASE}/api/classes`;
      const response = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Не вдалося зберегти заняття');
      }
      setIsModalOpen(false);
      await fetchClasses();
    } catch (e: any) {
      setError(e.message || 'Помилка збереження');
    }
  };

  const getCell = (day: string, slot: string) => trainings.find((t) => t.days.includes(day) && t.time === slot);
  const filtered = useMemo(
    () => trainings.filter((t) => t.name.toLowerCase().includes(searchTerm.toLowerCase()) || t.instructor.toLowerCase().includes(searchTerm.toLowerCase())),
    [trainings, searchTerm]
  );
  const totalEnrolled = trainings.reduce((s, t) => s + t.enrolled, 0);
  const totalCapacity = trainings.reduce((s, t) => s + t.capacity, 0);
  const totalSessions = trainings.reduce((s, t) => s + t.days.length, 0);
  const occupancy = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-white">Розклад занять</h1>
          <p className="text-slate-400 mt-2">Тут ти створюєш нові заняття, і вони одразу потрапляють у БД</p>
          <p className="text-slate-500 text-xs mt-2">
            {lastUpdated ? `Останнє оновлення: ${lastUpdated.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}` : 'Розклад ще не оновлювався'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
            <button onClick={() => setView('schedule')} className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${view === 'schedule' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
              <LayoutGrid className="w-4 h-4" /> Розклад
            </button>
            <button onClick={() => setView('list')} className={`px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${view === 'list' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}>
              <List className="w-4 h-4" /> Список
            </button>
          </div>
          <Button variant="secondary" icon={<RefreshCw className="w-4 h-4" />} onClick={fetchClasses}>Оновити</Button>
          <Button icon={<Plus className="w-4 h-4" />} onClick={openAdd}>Нове заняття</Button>
        </div>
      </div>

      {error && <Card className="border-red-700/30 bg-red-900/20 text-red-300">{error}</Card>}
      {loading && <Card className="border-slate-700/50 bg-slate-900/40 text-slate-300">Завантаження розкладу...</Card>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="border-blue-700/30 bg-gradient-to-br from-blue-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Усього занять</p>
              <p className="text-3xl font-bold text-white mt-1">{trainings.length}</p>
              <p className="text-slate-500 text-xs mt-1">{totalSessions} сесій/тиждень</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl"><Calendar className="w-6 h-6 text-white" /></div>
          </div>
        </Card>
        <Card className="border-purple-700/30 bg-gradient-to-br from-purple-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Записано осіб</p>
              <p className="text-3xl font-bold text-white mt-1">{totalEnrolled}</p>
              <p className="text-slate-500 text-xs mt-1">з {totalCapacity} місць</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-purple-500 to-violet-600 rounded-xl"><Users className="w-6 h-6 text-white" /></div>
          </div>
        </Card>
        <Card className="border-emerald-700/30 bg-gradient-to-br from-emerald-900/20 to-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Завантаженість</p>
              <p className="text-3xl font-bold text-white mt-1">{occupancy}%</p>
              <div className="w-full bg-slate-700 rounded-full h-1.5 mt-2">
                <div className="bg-gradient-to-r from-emerald-500 to-green-500 h-1.5 rounded-full" style={{ width: `${Math.min(occupancy, 100)}%` }} />
              </div>
            </div>
            <div className="p-3 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl"><Clock className="w-6 h-6 text-white" /></div>
          </div>
        </Card>
      </div>

      {view === 'schedule' && (
        <Card className="p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-700 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Розклад на тиждень</h2>
            <span className="text-slate-400 text-sm">Клікни на заняття щоб редагувати</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="w-20 px-4 py-3 text-left text-slate-400 text-sm font-medium bg-slate-900/50 sticky left-0 z-10">Час</th>
                  {DAYS.map((day) => (
                    <th key={day} className="px-3 py-3 text-center text-sm font-semibold bg-slate-900/50">
                      <div className="text-white">{day}</div>
                      <div className="text-slate-500 text-xs font-normal">{FULL_DAYS[day]}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIME_SLOTS.map((slot, i) => (
                  <tr key={slot} className={`border-b border-slate-800/50 ${i % 2 !== 0 ? 'bg-slate-900/20' : ''}`}>
                    <td className="px-4 py-2 text-slate-400 text-xs font-mono sticky left-0 bg-slate-950 z-10 border-r border-slate-800">{slot}</td>
                    {DAYS.map((day) => {
                      const t = getCell(day, slot);
                      return (
                        <td key={day} className="px-2 py-2 align-top min-w-[120px] h-14">
                          {t && (
                            <button onClick={() => openEdit(t)} className={`w-full h-full text-left rounded-lg p-2 bg-gradient-to-br ${t.color} border border-white/10 hover:border-white/40 hover:scale-[1.02] transition-all`}>
                              <div className="text-white text-xs font-bold truncate leading-tight">{t.name}</div>
                              <div className="text-white/70 text-xs truncate leading-tight">{t.instructor}</div>
                              <div className="flex items-center justify-between mt-0.5">
                                <span className="text-white/55 text-xs">{t.duration}хв</span>
                                <span className="text-white/55 text-xs">{t.enrolled}/{t.capacity}{t.enrolled >= t.capacity && <span className="text-white ml-0.5">●</span>}</span>
                              </div>
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3 border-t border-slate-700 flex flex-wrap gap-3 items-center">
            <span className="text-slate-500 text-xs mr-2">Рівень:</span>
            {Object.entries(LEVEL_CONFIG).map(([key, cfg]) => (
              <span key={key} className={`px-3 py-1 rounded-full text-xs font-medium ${cfg.bg} ${cfg.text} border ${cfg.border}`}>{cfg.label}</span>
            ))}
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-400 border border-slate-600 ml-2">● — заповнено</span>
          </div>
        </Card>
      )}

      {view === 'list' && (
        <div className="space-y-4">
          <FormInput
            type="text"
            placeholder="Пошук за назвою або тренером..."
            value={searchTerm}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
            icon={<Calendar className="w-5 h-5" />}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((t) => {
              const lvl = LEVEL_CONFIG[t.level];
              const pct = t.capacity > 0 ? Math.round((t.enrolled / t.capacity) * 100) : 0;
              return (
                <Card key={t.id} className="border-slate-700/50 hover:border-slate-600 transition-all group">
                  <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${t.color} mb-4`} />
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-white font-bold text-lg">{t.name}</h3>
                      <p className="text-slate-400 text-sm mt-0.5">{t.instructor}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${lvl.bg} ${lvl.text} border ${lvl.border}`}>{lvl.label}</span>
                  </div>
                  <div className="mt-4 space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-slate-300">
                      <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <span>{t.days.join(', ')} · {t.time}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-300">
                      <Clock className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <span>{t.duration} хвилин</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-300">
                      <Users className="w-4 h-4 text-slate-500 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <span>{t.enrolled} / {t.capacity} місць</span>
                          <span className={pct >= 100 ? 'text-red-400' : 'text-slate-400'}>{pct}%</span>
                        </div>
                        <div className="w-full bg-slate-700 rounded-full h-1.5">
                          <div className={`h-1.5 rounded-full bg-gradient-to-r ${pct >= 100 ? 'from-red-500 to-rose-500' : t.color}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4 pt-4 border-t border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(t)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium bg-blue-900/30 text-blue-300 hover:bg-blue-900/50 border border-blue-700/30 transition">
                      <Edit2 className="w-3 h-3" /> Редагувати
                    </button>
                    <button onClick={() => handleDelete(t.id)} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-medium bg-red-900/30 text-red-400 hover:bg-red-900/50 border border-red-700/30 transition">
                      <Trash2 className="w-3 h-3" /> Видалити
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} title={editingId !== null ? 'Редагувати заняття' : 'Нове заняття'} onClose={() => setIsModalOpen(false)} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormInput label="Назва заняття" placeholder="Наприклад, Кікбоксінг" value={form.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, name: e.target.value })} required />
          <FormInput label="Тренер" placeholder="Введіть ім'я тренера" value={form.instructor} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, instructor: e.target.value })} required />
          <FormInput label="Опис" placeholder="Короткий опис заняття" value={form.description} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, description: e.target.value })} />

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Дні тижня</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${form.days.includes(day) ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-blue-500' : 'bg-slate-800 text-slate-400 border-slate-600 hover:border-slate-500 hover:text-white'}`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Час початку</label>
              <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </div>
            <FormInput label="Тривалість (хв)" type="number" placeholder="60" value={form.duration} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, duration: e.target.value })} required />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Місткість" type="number" placeholder="15" value={form.capacity} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, capacity: e.target.value })} required />
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Рівень</label>
              <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as Training['level'] })} className="w-full bg-slate-800 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value="beginner">Початківець</option>
                <option value="intermediate">Середній</option>
                <option value="advanced">Просунутий</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-slate-700">
            <Button type="submit" className="flex-1">{editingId !== null ? 'Зберегти' : 'Створити'}</Button>
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setIsModalOpen(false)}>Скасувати</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}